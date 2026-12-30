// Capture actual Canvas scenes and check touch emulation using installed Chrome.
const http=require("node:http"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawn}=require("node:child_process");
const root=path.resolve(__dirname,".."),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost"),relative=url.pathname.replace(/^\/Soulbound(?=\/|$)/,""),file=path.resolve(root,"."+ (!relative||relative==="/"?"/index.html":relative));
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
    await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/Soulbound/"});
    let ready=false;
    for(let i=0;i<100;i++){if(await evaluate("typeof game!=='undefined' && typeof syncTouchControls==='function'")){ready=true;break;}await sleep(100);}
    if(!ready)throw Error("Game did not load");

    const output=process.env.SPIRIT_SCREENSHOT_DIR || path.join(root,"docs","screenshots");fs.mkdirSync(output,{recursive:true});
    const click=async selector=>{
      const point=await evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(!b)throw Error("Missing button");
        b.scrollIntoView({block:"center"});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
      await call("Input.dispatchMouseEvent",{type:"mousePressed",button:"left",clickCount:1,...point});
      await call("Input.dispatchMouseEvent",{type:"mouseReleased",button:"left",clickCount:1,...point});
    };
    const key=async (key,code)=>{
      await call("Input.dispatchKeyEvent",{type:"keyDown",key,code});
      await call("Input.dispatchKeyEvent",{type:"keyUp",key,code});
    };
    const shot=async name=>{
      await evaluate("window.scrollTo({top:0,behavior:'instant'});new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
      const s=await call("Page.captureScreenshot",{format:"png"});
      fs.writeFileSync(path.join(output,name+".png"),Buffer.from(s.data,"base64"));
    };
    if(!process.env.MOBILE_ONLY){
    await click('[data-action="title-modes"]');
    await click('[data-action=";"]');
    if(await evaluate("game.mode")!=="spirit-war")throw Error("Mouse board navigation");
    await key("o","KeyO");
    if(await evaluate("game.mode")!=="spirit-operations")throw Error("Focused menu shortcut");
    await key("Escape","Escape");
    await shot("spirit-war-board");
    await click('[data-action="o"]');
    for(let i=0;i<3;i++)await click('[data-action="ArrowDown"]');
    await click('[data-action="Enter"]');
    if(await evaluate("game.mode")!=="spirit-atlas")throw Error("Atlas navigation");
    await shot("spirit-war-atlas");
    await click('[data-action="Escape"]');
    await click('[data-action="o"]');
    for(let i=0;i<6;i++)await click('[data-action="ArrowDown"]');
    await click('[data-action="Enter"]');
    if(await evaluate("game.mode")!=="spirit-gear")throw Error("Forge navigation");
    await shot("spirit-war-forge");
    await click('[data-action="Escape"]');
    await click('[data-action="v"]');
    if(!await evaluate("game.mode==='playing'&&!!game.worldRun.battlefield"))throw Error("Battle deployment");
    await evaluate("settings.reducedMotion=true;game.worldRun.battlefield.structures[0].timer=.5;syncWarStatus()");
    if(!await evaluate("document.getElementById('war-status').textContent.includes('Warning: turret')"))throw Error("Accessible warning");
    await evaluate("settings.reducedMotion=false;game.worldRun.battlefield.structures[0].timer=3");
    await sleep(2000);await shot("spirit-war-battlefield");
    await key("n","KeyN");
    if(await evaluate("game.worldRun.battlefield.order")!==1)throw Error("Squad command");
    // Position the player at an uncontested point, then use the real interact key.
    await evaluate("game.enemies=[];game.player.x=300;game.player.y=220");
    await key("f","KeyF");
    if(!await evaluate("game.worldRun.battlefield.points[0].active"))throw Error("Capture input");
    await key("p","KeyP");
    if(await evaluate("game.mode")!=="paused")throw Error("Pause input");
    // Exercise the full three-sector mission with real interact and attack input.
    await evaluate("returnToTitle();syncMenuControls()");
    await click('[data-action="title-modes"]');
    await click('[data-action=";"]');
    await click('[data-action="Enter"]');
    const waitFor=async expression=>{
      for(let i=0;i<80;i++){if(await evaluate(expression))return;await sleep(100);}
      throw Error("Timed out: "+expression);
    };
    for(const wave of [1,2]){
      await waitFor("game.wave==="+wave);
      // Arrange an uncontested beacon, then capture using the keyboard.
      await evaluate("game.enemies=[];game.player.x=game.worldRun.beacon.x;game.player.y=game.worldRun.beacon.y;canvas.focus()");
      await key("f","KeyF");
      await waitFor("game.wave==="+(wave+1));
    }
    await evaluate("game.bannerTime=0;const boss=game.enemies[0];boss.spawnDelay=0;boss.phaseBreak=0;boss.state='recover';boss.timer=100;boss.speed=0;game.player.x=480;game.player.y=300;boss.x=535;boss.y=300;canvas.focus()");
    const aim=await evaluate("(()=>{const r=canvas.getBoundingClientRect();return {x:r.left+535/960*r.width,y:r.top+300/540*r.height}})()");
    for(const phase of [1,2,3]){
      await evaluate("game.enemies[0].phaseBreak=0;game.enemies[0].health="+
        (phase===1?"Math.ceil(game.enemies[0].maxHealth*.55)+1":phase===2?"Math.ceil(game.enemies[0].maxHealth*.25)+1":"1")+
        ";game.player.attackTimer=0;game.player.swing=null");
      await call("Input.dispatchMouseEvent",{type:"mouseMoved",...aim});
      await call("Input.dispatchMouseEvent",{type:"mousePressed",button:"left",clickCount:1,...aim});
      await sleep(450);
      await call("Input.dispatchMouseEvent",{type:"mouseReleased",button:"left",clickCount:1,...aim});
      if(phase<3)await waitFor("game.enemies[0].phase==="+(phase+1));
      else await waitFor("game.mode==='victory'");
    }
    }
    await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
    await evaluate("returnToTitle();syncMenuControls()");
    const touch=async selector=>{
      await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:"center",behavior:"instant"});
        new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
      await sleep(100);
      const point=await evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)}),r=b.getBoundingClientRect();
        return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
      await call("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});
      await call("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    };
    await touch('[data-action="title-modes"]');
    await touch('[data-action=";"]');
    if(await evaluate("game.mode")!=="spirit-war")throw Error("Mobile board");
    await shot("spirit-war-mobile");
    await touch('[data-action="Enter"]');
    await evaluate("game.enemies=[];game.player.x=game.worldRun.beacon.x;game.player.y=game.worldRun.beacon.y;syncTouchControls()");
    await touch('[data-key="f"]');await sleep(200);
    if(!await evaluate("game.worldRun.beacon.active"))throw Error("Mobile interact");
    console.log("Subdirectory hosting, Chrome mouse and touch, beacon capture, phased boss combat and screenshots passed.");
  }finally{socket?.close();browser.kill();server.close();await sleep(200);fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
