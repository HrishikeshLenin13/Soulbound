// Reused broad-phase grid. Exact swept-circle tests still decide collisions.
class EnemySpatialIndex {
  constructor(size=64) { this.size=size;this.cells=new Map();this.buckets=[];this.results=[];this.maxRadius=0; }
  clear() {
    for(const bucket of this.cells.values()){bucket.length=0;this.buckets.push(bucket);}
    this.cells.clear();this.maxRadius=0;
  }
  build(enemies) {
    this.clear();
    for(let i=0;i<enemies.length;i++){
      const e=enemies[i];if(!e.alive||e.spawnDelay>0||e.phaseBreak>0)continue;
      this.maxRadius=Math.max(this.maxRadius,e.radius);
      const key=Math.floor(e.x/this.size)+","+Math.floor(e.y/this.size);
      let bucket=this.cells.get(key);
      if(!bucket){bucket=this.buckets.pop()||[];this.cells.set(key,bucket);}
      bucket.push(i);
    }
    return this;
  }
  queryShot(shot) {
    const x=shot.previousX??shot.x,y=shot.previousY??shot.y,r=this.maxRadius+shot.radius;
    const left=Math.floor((Math.min(x,shot.x)-r)/this.size),right=Math.floor((Math.max(x,shot.x)+r)/this.size);
    const top=Math.floor((Math.min(y,shot.y)-r)/this.size),bottom=Math.floor((Math.max(y,shot.y)+r)/this.size);
    const out=this.results;out.length=0;
    for(let cy=top;cy<=bottom;cy++)for(let cx=left;cx<=right;cx++){
      const bucket=this.cells.get(cx+","+cy);
      if(bucket)for(const i of bucket)out.push(i);
    }
    // Preserve the original enemy order when several targets overlap.
    out.sort((a,b)=>a-b);return out;
  }
}
const projectileEnemyIndex=new EnemySpatialIndex();

// Separate from projectile queries because each index reuses its result buffer.
const enemyNeighborIndex=new EnemySpatialIndex();
