// Touch controls share the keyboard actions and pointer aiming used by desktop play.
const touchHeld=new Map();
let touchAim=null;
function releaseTouchControls() {
  for(const key of touchHeld.values())keys[key]=false;
  touchHeld.clear();touchAim=null;
  mouse.down=false;
  if(mouse.charging)releaseChargedStrike();
}
function syncTouchControls() {
  const panel=document.getElementById("touch-controls");
  if(!panel)return;
  panel.hidden=game.mode!=="playing";
  for(const button of panel.querySelectorAll?.("[data-war-control]")||[])button.hidden=game.worldRun?.kind!=="war";
  if(panel.hidden&&(touchHeld.size||touchAim!==null))releaseTouchControls();
}
function initializeTouchControls() {
  const panel=document.getElementById("touch-controls");
  if(!panel)return;
  panel.addEventListener("pointerdown",event=>{
    const button=event.target.closest("button[data-key]");
    if(!button||game.mode!=="playing")return;
    event.preventDefault();button.setPointerCapture(event.pointerId);
    const key=button.dataset.key;touchHeld.set(event.pointerId,key);
    if(key==="charge"){mouse.charging=true;game.player.chargeTime=0;}
    else handleKeyDown({key,repeat:false,preventDefault(){}});
  });
  function release(event) {
    const key=touchHeld.get(event.pointerId);if(!key)return;
    touchHeld.delete(event.pointerId);
    if(key==="charge")releaseChargedStrike();
    else if(![...touchHeld.values()].includes(key))keys[key]=false;
  }
  panel.addEventListener("pointerup",release);
  panel.addEventListener("pointercancel",release);
  panel.addEventListener("lostpointercapture",release);
  canvas.addEventListener("pointerdown",event=>{
    if(event.pointerType!=="touch"||game.mode!=="playing"||touchAim!==null)return;
    event.preventDefault();touchAim=event.pointerId;canvas.setPointerCapture(event.pointerId);
    inputMethod="pointer";updateMousePosition(event);mouse.down=true;mouse.attackBuffer=.14;
  });
  canvas.addEventListener("pointermove",event=>{
    if(event.pointerId===touchAim){event.preventDefault();inputMethod="pointer";updateMousePosition(event);}
  });
  function releaseAim(event) {
    if(event.pointerId===touchAim){touchAim=null;mouse.down=false;}
  }
  canvas.addEventListener("pointerup",releaseAim);
  canvas.addEventListener("pointercancel",releaseAim);
  canvas.addEventListener("lostpointercapture",releaseAim);
  window.addEventListener("blur",releaseTouchControls);
}
initializeTouchControls();
