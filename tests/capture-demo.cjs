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
    for(const [name,setup] of [
      ["title","returnToTitle()"],
      ["world-map","game.mode='world-map';game.worldSelection=0"],
      ["spirit-raid","startWorldRaid(3,1,false);game.enemies[0].spawnDelay=0"],
      ["expedition","startExpedition(1327,'loops')"]
    ]){
      await evaluate("returnToTitle();"+setup+";drawScene();syncMenuControls();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))");
      const clip=await evaluate("(()=>{const c=canvas.getBoundingClientRect(),h=document.querySelector('.game-header').getBoundingClientRect();return {x:c.left,y:h.top,width:c.width,height:c.bottom-h.top,scale:1};})()");
      const shot=await call("Page.captureScreenshot",{format:"png",clip});
      fs.writeFileSync(path.join(output,name+".png"),Buffer.from(shot.data,"base64"));
    }
    await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:5});
    await evaluate("syncTouchControls()");
    const button=await evaluate("(()=>{const b=document.querySelector('[data-key=w]'),r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,visible:getComputedStyle(document.getElementById('touch-controls')).display!=='none'};})()");
    if(!button.visible)throw Error("Touch controls not visible");
    await call("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:button.x,y:button.y}]});
    if(!await evaluate("!!keys.w"))throw Error("Touch movement not pressed");
    await call("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    if(await evaluate("!!keys.w"))throw Error("Touch movement stuck");
    console.log("Captured four Canvas scenes; mobile touch press/release passed.");
  }finally{socket?.close();browser.kill();server.close();await sleep(200);fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
