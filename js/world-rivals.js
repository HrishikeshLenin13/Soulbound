// Rival windups lock their aim. Every attack has a recovery interval.
class WorldRival extends Enemy {
  constructor(index,x,y,scale=1) {
    super(x,y,"brute",1);
    this.index=index;this.form=WORLD_RIVALS[index];this.name=this.form.name;
    this.type="boss";this.color=this.form.color;this.radius=22;this.spawnDelay=.65;
    this.maxHealth=this.health=Math.round(this.form.health*scale);
    this.speed=this.form.speed;this.damage=Math.round(10*scale);this.phase=1;
    this.phaseBreak=0;this.state="recover";this.timer=1;this.patternIndex=0;
    this.style="";this.guardedStyle="";this.styleCount=0;this.styleTime=0;this.guardTime=0;
    this.pattern="slash";this.lockAngle=0;this.lockX=x;this.lockY=y;
  }
  takeHit(amount,sourceX,sourceY,attack) {
    if(!this.alive||this.phaseBreak>0)return false;
    const style=attack?.charged?"charged":attack?.finisher?"finisher":attack?.angle!==undefined?"swing":"ranged";
    if(style===this.style&&this.styleTime>0)this.styleCount++;
    else {this.style=style;this.styleCount=1;}
    this.styleTime=2.5;
    if(this.state==="windup"&&this.phase>1&&
      (attack?.charged||attack?.finisher)&&!this.clashCooldown&&
      Math.abs(angleDiff(Math.atan2(sourceY-this.y,sourceX-this.x),this.lockAngle))<1){
      this.state="recover";this.timer=1.2;this.clashCooldown=2;
      if(typeof game!=="undefined"&&game.player){game.player.awakening.recovery=.2;game.player.gainEnergy(3);}
      amount*=.65;
    }
    // A repeated technique opens a brief guard. Changing technique bypasses it.
    if(this.styleCount>=3&&this.guardTime<=0&&this.state==="recover"){
      this.guardTime=.65;this.guardedStyle=style;this.styleCount=0;
    }
    if(this.guardTime>0&&style===this.guardedStyle&&style!=="charged"&&style!=="finisher")amount*=.6;
    const threshold=this.phase===1?.55:this.phase===2?.25:0;
    if(threshold&&this.health-amount<=this.maxHealth*threshold){
      this.health=Math.ceil(this.maxHealth*threshold);this.phase++;this.phaseBreak=.75;
      this.state="recover";this.timer=1;this.guardTime=0;this.speed*=1.08;
      return false;
    }
    return super.takeHit(Math.max(1,Math.round(amount)));
  }
  update(dt,player,world) {
    this.hitFlash=Math.max(0,this.hitFlash-dt);
    if(this.spawnDelay>0){this.spawnDelay-=dt;return;}
    this.phaseBreak=Math.max(0,this.phaseBreak-dt);
    this.clashCooldown=Math.max(0,(this.clashCooldown||0)-dt);
    this.styleTime=Math.max(0,this.styleTime-dt);this.guardTime=Math.max(0,this.guardTime-dt);
    if(this.phaseBreak>0)return;
    this.timer-=dt;
    if(this.state==="windup"){
      if(this.timer<=0){this.releaseAttack(player,world);this.state="recover";this.timer=this.phase===3?.75:this.phase===2?.9:1.15;}
      return;
    }
    const dx=player.x-this.x,dy=player.y-this.y,dist=Math.hypot(dx,dy)||1;
    this.facing=Math.atan2(dy,dx);
    if(this.timer<=0){
      this.pattern=this.form.patterns[this.patternIndex++%this.form.patterns.length];
      if(this.phase===2&&this.patternIndex%3===0)this.pattern=this.form.patterns[1];
      this.lockAngle=this.facing;this.lockX=this.x;this.lockY=this.y;
      this.state="windup";this.timer=this.phase===3?.6:this.phase===2?.75:.9;return;
    }
    if(this.state==="recover"&&this.timer<.55){
      const radial=dist>this.form.range?1:dist<this.form.range*.65?-.7:0;
      const side=this.index%2?1:-1;
      const vx=dx/dist*radial-dy/dist*.45*side,vy=dy/dist*radial+dx/dist*.45*side;
      this.x=Math.max(this.radius,Math.min(GAME_WIDTH-this.radius,this.x+vx*this.speed*dt));
      this.y=Math.max(this.radius,Math.min(GAME_HEIGHT-this.radius,this.y+vy*this.speed*dt));
    }
  }
  releaseAttack(player,world) {
    const a=this.lockAngle;
    if(this.pattern==="slash"){
      const d=Math.hypot(player.x-this.x,player.y-this.y);
      if(d<88+player.radius&&Math.abs(angleDiff(Math.atan2(player.y-this.y,player.x-this.x),a))<.8)
        player.takeDamage(this.damage,this.name,this);
    }else if(this.pattern==="dash"){
      const x=Math.max(this.radius,Math.min(GAME_WIDTH-this.radius,this.x+Math.cos(a)*120));
      const y=Math.max(this.radius,Math.min(GAME_HEIGHT-this.radius,this.y+Math.sin(a)*120));
      if(segmentHitsCircle(this.x,this.y,x,y,player.x,player.y,player.radius+this.radius))
        player.takeDamage(this.damage,this.name,this);
      this.x=x;this.y=y;
    }else if(this.pattern==="ring"){
      const d=Math.hypot(player.x-this.lockX,player.y-this.lockY);
      if(Math.abs(d-72)<18+player.radius)player.takeDamage(this.damage,this.name,this);
    }else {
      const offsets=this.pattern==="cross"?[0,Math.PI/2,Math.PI,Math.PI*1.5]:[-.35,0,.35];
      for(const offset of offsets){
        const angle=a+offset;
        world.projectiles.push({x:this.x,y:this.y,vx:Math.cos(angle)*190,vy:Math.sin(angle)*190,
          radius:5,damage:this.damage,life:3,owner:"enemy",source:this.name,color:this.color});
      }
    }
  }
  draw(ctx) {
    super.draw(ctx);
    ctx.save();ctx.strokeStyle=this.color;ctx.lineWidth=2;
    if(this.guardTime>0){ctx.beginPath();ctx.arc(this.x,this.y,this.radius+7,0,Math.PI*2);ctx.stroke();}
    if(this.state==="windup"){
      ctx.strokeStyle="#fb7185";ctx.setLineDash([5,5]);ctx.beginPath();
      if(this.pattern==="ring")ctx.arc(this.lockX,this.lockY,72,0,Math.PI*2);
      else if(this.pattern==="slash")ctx.arc(this.x,this.y,88,this.lockAngle-.8,this.lockAngle+.8);
      else {ctx.moveTo(this.x,this.y);ctx.lineTo(this.x+Math.cos(this.lockAngle)*160,this.y+Math.sin(this.lockAngle)*160);}
      ctx.stroke();
    }
    ctx.restore();
  }
}
