// Capture actual Canvas scenes and check touch emulation using installed Chrome.
const http=require("node:http"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawn}=require("node:child_process");
const root=path.resolve(__dirname,".."),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost"),file=path.resolve(root,"."+ (url.pathname==="/"?"/index.html":url.pathname));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{const content=fs.readFileSync(file);res.writeHead(200,{"Content-Type":{".html":"text/html",".js":"text/javascript",".css":"text/css",".png":"image/png"}[path.extname(file)]||"application/octet-stream"}).end(content);}
  catch{res.writeHead(404).end();}
});
async function main(){
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"soulbound-demo-"));
  const browser=spawn(process.env.CHROME_BIN||"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ["--headless=new","--remote-debugging-port=0","--user-data-dir="+dir,"--no-first-run","about:blank"],{stdio:["ignore","ignore","pipe"]});
  let socket;
  try{
    const endpoint=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error("Chrome startup timed out")),15000);
      browser.on("error",reject);browser.stderr.on("data",chunk=>{
        const match=String(chunk).match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if(match){clearTimeout(timeout);resolve(match[1]);}
      });
    });
    socket=new WebSocket(endpoint);
    await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
    let id=0;const pending=new Map();
    socket.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);};
    const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
      const key=++id;pending.set(key,{resolve,reject});socket.send(JSON.stringify({id:key,method,params,sessionId}));
    });
    const target=await send("Target.createTarget",{url:"about:blank"});
    const {sessionId}=await send("Target.attachToTarget",{targetId:target.targetId,flatten:true});
    const call=(method,params)=>send(method,params,sessionId);
    const evaluate=async expression=>{
      const r=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;
    };
    await call("Emulation.setDeviceMetricsOverride",{width:1280,height:900,deviceScaleFactor:1,mobile:false});
    await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"});
    let ready=false;
    for(let i=0;i<100;i++){if(await evaluate("typeof game!=='undefined' && typeof syncTouchControls==='function'")){ready=true;break;}await sleep(100);}
    if(!ready)throw Error("Game did not load");
    const output=path.join(root,"docs","screenshots");fs.mkdirSync(output,{recursive:true});
    // Test the actual PNG pixels at both backing resolutions and four angles.
    const spriteChecks=await evaluate(`(async()=>{
      let checks=0;
      for(const id of ["crimson-sovereign","celestial-verdict"])for(let form=0;form<3;form++){
        const spec=weaponArtSpec(id,form);weaponImage(spec);
        const entry=weaponImageCache.get(spec.src);await entry.image.decode();
        if(!entry.ready)await new Promise((resolve,reject)=>{
          entry.image.addEventListener("load",resolve,{once:true});
          entry.image.addEventListener("error",reject,{once:true});
        });
        for(const scale of [1,2])for(let turn=0;turn<4;turn++){
          const sample=document.createElement("canvas");sample.width=sample.height=200*scale;
          const ctx=sample.getContext("2d");ctx.scale(scale,scale);ctx.translate(100,100);ctx.rotate(turn*Math.PI/2);
          if(!drawWeaponArt(ctx,id,form))throw Error("Missing sprite");
          const pixels=ctx.getImageData(0,0,sample.width,sample.height).data;
          let forward=false;
          for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){
            if(!pixels[(y*sample.width+x)*4+3])continue;
            const dx=x/scale-100,dy=y/scale-100;
            if([dx,dy,-dx,-dy][turn]>25)forward=true;
          }
          if(!forward)throw Error("Wrong pivot or orientation "+id+" "+form+" "+turn);
          checks++;
        }
      }
      return checks;
    })()`);
    if(spriteChecks!==48)throw Error("Incomplete sprite checks");
    async function screenshot(name) {
      const shot=await call("Page.captureScreenshot",{format:"png"});
      fs.writeFileSync(path.join(output,name+".png"),Buffer.from(shot.data,"base64"));
    }
    await evaluate(`(async()=>{
      openArmory();armoryForm=1;renderArmory();
      await Promise.all(["crimson-sovereign","celestial-verdict"].map(id=>{
        const spec=weaponArtSpec(id,1);weaponImage(spec);return weaponImageCache.get(spec.src).image.decode();
      }));
      document.getElementById("compare-first").value="crimson-sovereign";
      document.getElementById("compare-second").value="celestial-verdict";
      renderArmory();document.querySelector(".collection-window").scrollTop=0;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    })()`);
    await screenshot("armory-6.2");
    await evaluate(`(async()=>{
      closeArmory();handleKeyDown({key:"F1",preventDefault(){}});
      drawScene();syncMenuControls();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    })()`);
    await screenshot("tutorial-6.2");
    await evaluate(`(async()=>{
      returnToTitle();selectAwakening("crimson-sovereign");game.runType="training";resetRun(62);
      game.player.awakening.form=1;game.player.awakening.remaining=8;
      const spec=weaponArtSpec("crimson-sovereign",1);weaponImage(spec);await weaponImageCache.get(spec.src).image.decode();
      const e=game.enemies[0];e.x=game.player.x+75;e.y=game.player.y;
      mouse.x=e.x;mouse.y=e.y;swordAttack(game.player,e.x,e.y);
      for(let i=0;i<7;i++)game.player.update(keys,mouse,canvas,1/120);
      drawScene();syncMenuControls();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    })()`);
    await screenshot("crimson-combat-6.2");
    await evaluate("returnToTitle();openArmory()");
    await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
    const layout=await evaluate(`(()=>{const p=document.querySelector(".collection-window"),g=document.getElementById("collection-grid");
      return {width:p.getBoundingClientRect().width,viewport:innerWidth,columns:getComputedStyle(g).gridTemplateColumns};})()`);
    if(layout.width>layout.viewport||layout.columns.split(" ").length!==1)throw Error("Mobile armory layout "+JSON.stringify(layout));
    await screenshot("armory-mobile-6.2");
    await evaluate("closeArmory();game.runType='classic';resetRun(62);syncTouchControls()");
    await evaluate("document.querySelector('[data-key=w]').scrollIntoView({block:'center'});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
    const button=await evaluate("(()=>{const b=document.querySelector('[data-key=w]'),r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
    await call("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[button]});
    if(!await evaluate("!!keys.w"))throw Error("Touch movement not pressed");
    await call("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    if(await evaluate("!!keys.w"))throw Error("Touch movement stuck");
    console.log("Captured four 6.2 screenshots; mobile layout and touch passed.");
  }finally{socket?.close();browser.kill();server.close();await sleep(200);fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
