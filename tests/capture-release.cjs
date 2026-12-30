// Capture actual Canvas scenes and check touch emulation using installed Chrome.
const http=require("node:http"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {spawn}=require("node:child_process");
const root=path.resolve(__dirname,".."),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,"http://localhost"),relative=url.pathname.replace(/^\/Soulbound(?=\/|$)/,""),file=path.resolve(root,"."+ (!relative||relative==="/"?"/index.html":relative));
  if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{const content=fs.readFileSync(file);res.writeHead(200,{"Content-Type":{".html":"text/html",".js":"text/javascript",".css":"text/css",".png":"image/png",".svg":"image/svg+xml"}[path.extname(file)]||"application/octet-stream"}).end(content);}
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
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;
    };
    await call("Emulation.setDeviceMetricsOverride",{width:1280,height:900,deviceScaleFactor:1,mobile:false});
    await call("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/Soulbound/"});
    let ready=false;
    for(let i=0;i<100;i++){if(await evaluate("typeof game!=='undefined' && typeof syncTouchControls==='function'")){ready=true;break;}await sleep(100);}
    if(!ready)throw Error("Game did not load");
    const output=path.join(root,"docs","screenshots");fs.mkdirSync(output,{recursive:true});
    const run=fn=>evaluate("("+fn.toString()+")()");
    const redesign = process.argv.includes("--redesign");
    const viewportShot = async name => {
      if (!redesign) return;
      await run(async () => {
        syncMenuControls();
        window.scrollTo(0, 0);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const {data} = await call("Page.captureScreenshot", {format: "png"});
      fs.writeFileSync(path.join(output, "redesign-" + name + ".png"), Buffer.from(data, "base64"));
    };
    await run(async () => {
      const landscape = new Image();
      landscape.src = "./assets/presentation/yondershrine.svg";
      await landscape.decode();
    });
    await viewportShot("title-desktop");
    await run(() => {
      const menu = document.getElementById("menu-controls");
      if (menu.querySelector('[data-action="5"],[data-action="7"]')) throw Error("Continue on a fresh profile");
      menu.querySelector('[data-action="title-modes"]').click();
      if (!menu.querySelector('[data-action=";"]')) throw Error("Spirit War missing from Game Modes");
      menu.querySelector('[data-action="title-back"]').click();
    });
    const checks=await run(async()=>{
      let count=0;
      for(const id of ["crimson-sovereign","celestial-verdict"])for(let form=0;form<3;form++){
        const spec=weaponArtSpec(id,form);weaponImage(spec);
        const entry=weaponImageCache.get(spec.src);await entry.image.decode();
        for(const scale of [1,2])for(let turn=0;turn<4;turn++){
          const sample=document.createElement("canvas");sample.width=sample.height=200*scale;
          const c=sample.getContext("2d");c.scale(scale,scale);c.translate(100,100);c.rotate(turn*Math.PI/2);
          if(!drawWeaponArt(c,id,form))throw Error("Missing artwork");
          const pixels=c.getImageData(0,0,sample.width,sample.height).data;let forward=false;
          for(let y=0;y<sample.height;y++)for(let x=0;x<sample.width;x++){
            if(!pixels[(y*sample.width+x)*4+3])continue;
            const dx=x/scale-100,dy=y/scale-100;
            if([dx,dy,-dx,-dy][turn]>25)forward=true;
          }
          if(!forward)throw Error("Artwork orientation "+id+" "+form+" "+turn);
          count++;
        }
      }
      openArmory();
      if(document.getElementById("weapon-collection").hidden)throw Error("Armory did not open");
      const a=document.getElementById("compare-first"),b=document.getElementById("compare-second");
      a.value="crimson-sovereign";b.value="celestial-verdict";b.dispatchEvent(new Event("change"));
      if(document.querySelectorAll(".comparison-row").length!==4)throw Error("Comparison missing");
      document.querySelector(".weapon-card button").click();
      if(game.mastery.selected!=="crimson-sovereign")throw Error("Equip failed");
      settings.reducedMotion=true;saveSettings();
      const particles=[];spawnParticles(particles,0,0,10,"#fff");
      if(document.documentElement.dataset.reducedMotion!=="true"||particles.length)throw Error("Reduced motion failed");
      settings.reducedMotion=false;saveSettings();
      return count;
    });
    if(checks!==48)throw Error("Incomplete sprite checks");
    const capture=async name=>{
      if (redesign) return viewportShot(name.replace("release-", ""));
      const data=await evaluate("drawScene();canvas.toDataURL('image/png').split(',')[1]");
      fs.writeFileSync(path.join(output,name+".png"),Buffer.from(data,"base64"));
    };
    // Freeze only this isolated browser's simulation to capture reproducible scene fixtures.
    await run(()=>{
      updatePlaying=()=>{};
      returnToTitle();selectAwakening(null);game.worldRun=null;game.runType="classic";resetRun(1907);
      game.bannerTime=0;game.wave=3;
      game.enemies=["thorn","wisp","cinder"].map((type,i)=>createRealmEnemy(type,538+i*95,270+(i?i*35:0),3));
      game.enemies.forEach(e=>e.spawnDelay=0);
      const swing=swordAttack(game.player,538,270);
      if(swing){swing.previousProgress=.2;swing.progress=.72;if(checkSwordHit(swing,game.enemies[0],game.player))resolveHit(swing,game.enemies[0],game.player,worldState());}
    });
    await capture("release-classic");
    await run(async()=>{
      returnToTitle();selectAwakening("crimson-sovereign");game.runType="classic";resetRun(1907);
      game.player.awakening.form=1;game.player.awakening.remaining=8;game.bannerTime=0;
      const spec=weaponArtSpec("crimson-sovereign",1);weaponImage(spec);await weaponImageCache.get(spec.src).image.decode();
      game.enemies=["bulwark","thorn","cinder"].map((type,i)=>createRealmEnemy(type,538+i*95,270+(i?i*35:0),4));
      game.enemies.forEach(e=>e.spawnDelay=0);
      const swing=swordAttack(game.player,538,270,true);
      if(swing){swing.previousProgress=.2;swing.progress=.72;if(checkSwordHit(swing,game.enemies[0],game.player))resolveHit(swing,game.enemies[0],game.player,worldState());}
    });
    await capture("release-crimson");
    await run(async()=>{
      returnToTitle();selectAwakening("celestial-verdict");startWorldRaid(4,1);
      game.player.awakening.form=2;game.player.awakening.remaining=8;game.bannerTime=0;
      const spec=weaponArtSpec("celestial-verdict",2);weaponImage(spec);await weaponImageCache.get(spec.src).image.decode();
      const boss=game.enemies[0];boss.spawnDelay=0;boss.phaseBreak=0;boss.x=550;boss.y=270;
      const swing=swordAttack(game.player,550,270,true);
      if(swing){swing.previousProgress=.2;swing.progress=.72;if(checkSwordHit(swing,boss,game.player))resolveHit(swing,boss,game.player,worldState());}
    });
    await capture("release-celestial-raid");
    await run(()=>{
      returnToTitle();selectAwakening(null);
      if(!startSpiritMission(0,2,"defend",null,true))throw Error("Spirit mission failed");
      beginSpiritWave(1);game.bannerTime=0;
      game.enemies.forEach(e=>e.spawnDelay=0);
      const target=game.enemies[0];target.x=540;target.y=270;
      const swing=swordAttack(game.player,target.x,target.y);
      if(swing){swing.previousProgress=.2;swing.progress=.72;
        if(checkSwordHit(swing,target,game.player))resolveHit(swing,target,game.player,worldState());}
    });
    await capture("release-spirit-war");
    if (redesign) {
      await run(() => { returnToTitle(); handleKeyDown({key: ";", preventDefault(){}}); });
      await viewportShot("war-board");
    }
    await run(()=>{
      returnToTitle();game.worldRun=null;game.runType="dungeon";resetRun(54321);
      const room=game.dungeon.rooms.find(r=>r.type==="combat");
      if(!room)throw Error("No dungeon combat room");
      enterDungeonRoom(room.id,null);game.bannerTime=0;game.enemies.forEach(e=>e.spawnDelay=0);
    });
    await capture("release-dungeon");
    await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
    await run(() => returnToTitle());
    await viewportShot("title-mobile");
    const layout=await run(()=>{
      returnToTitle();openArmory();
      const panel=document.querySelector(".collection-window"),grid=document.getElementById("collection-grid");
      return {width:panel.getBoundingClientRect().width,viewport:innerWidth,columns:getComputedStyle(grid).gridTemplateColumns};
    });
    await viewportShot("armory-mobile");
    if(layout.width>layout.viewport||layout.columns.split(" ").length!==1)throw Error("Mobile armory "+JSON.stringify(layout));
    await run(()=>{
      closeArmory();game.worldRun=null;game.runType="classic";resetRun(1907);
      const r=canvas.getBoundingClientRect();
      updateMousePosition({clientX:r.left+r.width/2,clientY:r.top+r.height/2});
      if(Math.abs(mouse.screenX-480)>1||Math.abs(mouse.screenY-270)>1)throw Error("Pointer center");
      syncTouchControls();
    });
    await viewportShot("classic-mobile");
    const point=await evaluate("(()=>{const b=document.querySelector('[data-key=w]');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
    await call("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});
    if(!await evaluate("!!keys.w"))throw Error("Touch input");
    await call("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    if(await evaluate("!!keys.w"))throw Error("Stuck touch input");
    console.log("48 artwork checks, armory comparison/equip, reduced motion, mobile pointer and touch passed; five scene captures saved.");
  }finally{socket?.close();browser.kill();server.close();await sleep(200);fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
