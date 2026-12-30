// Keyboard and controller share these menu actions with the native menu buttons.
function awakeningMenuKey(key) {
  if (game.mode === "title" && key === "x") {
    game.mode="art-preview"; game.artSelection=0; game.artForm=0; return true;
  }
  if (game.mode === "art-preview") {
    if (key==="escape" || key==="x") game.mode="title";
    if (key==="arrowup") game.artSelection=(game.artSelection+5)%6;
    if (key==="arrowdown") game.artSelection=(game.artSelection+1)%6;
    if (key==="arrowleft") game.artForm=(game.artForm+2)%3;
    if (key==="arrowright") game.artForm=(game.artForm+1)%3;
    return true;
  }
  if (game.mode === "title" && key === "z") {
    game.labConfig=null;game.runType="training"; resetRun(); return true;
  }
  if (game.mode === "title" && ["w","m"].includes(key)) {
    game.mode=key==="w"?"weapons":"mastery"; game.awakeningSelection=0; return true;
  }
  if (!["weapons","mastery"].includes(game.mode)) return false;
  const count=game.mode==="weapons"?7:6;
  if (key==="escape" || key==="w" || key==="m") game.mode="title";
  else if (key==="arrowup" || key==="arrowleft") game.awakeningSelection=(game.awakeningSelection+count-1)%count;
  else if (key==="arrowdown" || key==="arrowright") game.awakeningSelection=(game.awakeningSelection+1)%count;
  else if (key==="enter" && game.mode==="weapons") {
    const path=AWAKENING_PATHS[game.awakeningSelection-1];
    selectAwakening(path?.id||null); game.mode="title";
  } else if (key==="c" && game.mode==="mastery") {
    const path=AWAKENING_PATHS[game.awakeningSelection], data=game.mastery;
    const current=data.cosmetics[path.id]||0;
    for(let i=1;i<=3;i++){
      const next=(current+i)%3;
      if(!next || data.claimed[path.id]?.includes(next===1?1:6)){
        data.cosmetics[path.id]=next; saveAwakeningMastery(data); break;
      }
    }
  }
  return true;
}
function awakeningMenuStatus() {
  const i=game.awakeningSelection||0;
  if(game.mode==="weapons"){
    const path=AWAKENING_PATHS[i-1];
    return path?path.name+". "+path.trade+". "+path.awaken+" / "+path.ultimate:"Original starter blade";
  }
  const path=AWAKENING_PATHS[i]||AWAKENING_PATHS[0];
  return path.name+" · "+(game.mastery.claimed[path.id]?.length||0)+"/10 milestones";
}
function drawAwakeningMenu(ctx) {
  const master=game.mode==="mastery", i=game.awakeningSelection||0;
  ctx.save();ctx.fillStyle="rgba(41,45,50,.97)";ctx.fillRect(52,28,856,484);
  ctx.textAlign="left";ctx.fillStyle="#d5bf8f";ctx.font="bold 25px Trebuchet MS, sans-serif";
  ctx.fillText(master?"Awakening mastery":"Choose a spiritual sword",84,70);
  const entries=master?AWAKENING_PATHS:[{name:"Original blade",color:"#d0ccbf"},...AWAKENING_PATHS];
  ctx.font="17px Trebuchet MS, sans-serif";
  entries.forEach((path,n)=>{
    const y=113+n*45;
    if(n===i){ctx.fillStyle="#28203e";ctx.fillRect(78,y-23,275,35);}
    ctx.fillStyle=path.color;ctx.fillText((n===i?"▸ ":"   ")+path.name,92,y);
  });
  ctx.fillStyle="#777769";ctx.fillRect(372,90,2,354);
  const path=AWAKENING_PATHS[master?i:i-1];
  if(path){
    ctx.fillStyle=path.color;ctx.font="bold 21px Trebuchet MS, sans-serif";ctx.fillText(path.name,400,115);
    ctx.font="15px Trebuchet MS, sans-serif";ctx.fillStyle="#e2e8f0";
    if(master){
      masteryMilestones(path.id).forEach(([event,goal,label],n)=>{
        const count=game.mastery.progress[path.id]?.[event]||0;
        const done=game.mastery.claimed[path.id]?.includes(n);
        ctx.fillStyle=done?"#86efac":"#cbd5e1";
        ctx.fillText((done?"✓ ":"· ")+label+"  "+Math.min(count,goal)+"/"+goal,400,145+n*27,475);
      });
      ctx.fillStyle=path.color;ctx.fillText("5 · "+MASTERY_TECHNIQUES[path.id]+"  /  2, 7 · colors",400,433,475);
    }else{
      ctx.fillText(path.trade,400,151,475);
      ctx.fillText("E · "+path.awaken+"  (level 3, 24 spirit)",400,195,475);
      ctx.fillText("R · "+path.ultimate+"  (level 6, 60 spirit)",400,225,475);
      ctx.fillText("Hold right mouse for a charged technique.",400,275,475);
      ctx.fillText("G · directional parry",400,305);
      ctx.fillText("E cancels a form. Finishers trigger the ultimate signature.",400,345,475);
      ctx.save();ctx.translate(448,408);ctx.scale(.9,.9);
      if(!drawWeaponArt(ctx,path.id,0)){
        ctx.fillStyle=path.color;ctx.fillRect(0,-2,42,4);
      }
      ctx.restore();
    }
  }else{ctx.fillStyle="#cbd5e1";ctx.fillText("The classic blade uses the original level-based evolution.",400,150,475);}
  ctx.fillStyle="#d0ccbf";ctx.font="14px Trebuchet MS, sans-serif";
  ctx.fillText(master?"Arrows · browse  /  C · cycle unlocked colors  /  Esc · back":
    "Arrows · browse  /  Enter · equip  /  Esc · back",84,481);
  ctx.restore();
}

function drawAwakeningAura(ctx, player) {
  const path=activeAwakening(player), a=player.awakening;
  if(!path || (!a.form && !a.transition)) return;
  ctx.save();ctx.translate(player.x,player.y);ctx.strokeStyle=path.color;
  ctx.globalAlpha=a.form===2 ? .65 : .35;ctx.lineWidth=a.form===2?3:2;
  const radius=player.radius+8+a.form*4+(settings.reducedMotion?0:a.transition*24);
  ctx.beginPath();
  const sides=[8,4,6,3,5,7][AWAKENING_PATHS.indexOf(path)];
  for(let i=0;i<=sides;i++){
    const angle=i*Math.PI*2/sides+(settings.reducedMotion?0:game.visualTime||0)*.2;
    const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
    if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.stroke();
  if(!settings.reducedMotion&&a.transition>0){
    ctx.globalAlpha=Math.min(.45,a.transition*1.2);ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,radius+8+(1-a.transition)*20,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=a.form===2 ? .65 : .35;
  }
  if(!settings.reducedMotion&&a.transition>0&&(path.id==="crimson-sovereign"||path.id==="celestial-verdict")){
    const r=radius+6,phase=a.transition*5;
    ctx.lineWidth=2;ctx.beginPath();
    if(path.id==="crimson-sovereign"){
      for(let i=0;i<3;i++){
        const y=(i-1)*8;ctx.moveTo(-r*.7,y+4);ctx.lineTo(r*.7,y-4);
      }
    }else{
      for(let i=0;i<4;i++){
        const angle=i*Math.PI/2+phase,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
        ctx.moveTo(x,y-4);ctx.lineTo(x+3,y);ctx.lineTo(x,y+4);ctx.lineTo(x-3,y);ctx.closePath();
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawWeaponPreview(ctx) {
  const path=AWAKENING_PATHS[game.artSelection], form=game.artForm;
  ctx.save();ctx.fillStyle="rgba(41,45,50,.97)";ctx.fillRect(52,28,856,484);
  ctx.textAlign="left";ctx.fillStyle=path.color;ctx.font="bold 25px Trebuchet MS, sans-serif";
  ctx.fillText("Weapon artwork preview",84,72);
  ctx.font="17px Trebuchet MS, sans-serif";
  AWAKENING_PATHS.forEach((p,i)=>{
    ctx.fillStyle=i===game.artSelection?p.color:"#d0ccbf";
    ctx.fillText((i===game.artSelection?"▸ ":"   ")+p.name,88,120+i*44);
  });
  ctx.fillStyle="#cbd5e1";ctx.fillText(["Sealed","Awakened","Ultimate"][form],410,125);
  ctx.save();ctx.translate(470,260);ctx.scale(5,5);
  const loaded=drawWeaponArt(ctx,path.id,form);
  if (!loaded) {
    ctx.fillStyle=path.color;ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(36+form*5,-3-form);
    ctx.lineTo(44+form*5,0);ctx.lineTo(0,3);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle="#d0ccbf";ctx.fillText(loaded?"PNG artwork":"Procedural fallback",410,386);
  ctx.fillText("Up/down · weapon   Left/right · form   Esc · back",84,480);
  ctx.restore();
}

// Small, path-specific accents stay inside the blade sweep.
function drawPathTrail(ctx,player,swing,angle) {
  const path=activeAwakening(player);
  if(!path||settings.reducedMotion)return;
  const index=AWAKENING_PATHS.indexOf(path), r=swing.range;
  ctx.save();ctx.rotate(angle);ctx.strokeStyle=path.color;ctx.lineWidth=2;
  ctx.shadowBlur=0;ctx.beginPath();
  if(index===0){ctx.arc(0,0,r-12,-.22,.12);ctx.stroke();}
  if(index===1){
    ctx.arc(0,0,r-9,-.3,.18);ctx.stroke();ctx.beginPath();
    ctx.moveTo(r-15,-8);ctx.lineTo(r+4,0);ctx.lineTo(r-12,7);ctx.stroke();
  }
  if(index===2){ctx.moveTo(r-19,-9);ctx.lineTo(r-7,-3);ctx.lineTo(r-13,2);ctx.lineTo(r+3,8);ctx.stroke();}
  if(index===3){ctx.moveTo(r-12,-7);ctx.lineTo(r+3,0);ctx.lineTo(r-12,7);ctx.lineTo(r-18,0);ctx.closePath();ctx.stroke();}
  if(index===4){
    ctx.moveTo(r-17,-7);ctx.lineTo(r+3,0);ctx.lineTo(r-17,7);
    ctx.moveTo(r-8,-10);ctx.lineTo(r-5,0);ctx.lineTo(r-8,10);ctx.stroke();
  }
  if(index===5){ctx.arc(r-10,0,7,0,Math.PI*2);ctx.moveTo(r+4,0);ctx.lineTo(r-10,0);ctx.stroke();}
  ctx.restore();
}
function drawMasteryNotice(ctx) {
  if(!game.masteryNoticeTime||game.runType==="trial")return;
  ctx.save();ctx.fillStyle="rgba(12,10,24,.94)";ctx.fillRect(337,92,286,34);
  ctx.fillStyle="#e3c99a";ctx.textAlign="center";ctx.font="bold 14px Trebuchet MS, sans-serif";
  ctx.fillText(game.masteryNotice,480,114,268);ctx.restore();
}
