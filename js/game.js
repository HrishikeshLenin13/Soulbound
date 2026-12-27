const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const keys = {};
const mouse = {
  x: canvas.width/2,
  y: canvas.height/2
};

const player = new Player(canvas.width/2,canvas.height/2);

window.addEventListener("keydown",function(event){
  keys[event.key.toLowerCase()] = true;
});

window.addEventListener("keyup",function(event){
  keys[event.key.toLowerCase()] = false;
});
window.addEventListener("blur",function(){
  for(let key in keys){
    keys[key] = false;
  }
});

canvas.addEventListener("mousemove",function(event){
  const rect = canvas.getBoundingClientRect();

  MouseEvent.x = (event.clientX - rect.left)
      * canvas.width / rect.width;
  MouseEvent.y = (event.clientY - rect.top)
      * canvas.height / rect.height;

});

function drawArena(){
  ctx.strokeStyle = "#1c1c2e";
  ctx.lineWidth = 1;

  for(let x=0;x<canvas.width;x+=40){
    ctx.beginPath();
    ctx.moveTo(x,0);
    ctx.lineTo(x,canvas.height);
    ctx.stroke();
  }
  for(let y=0;y<canvas.height;y+=40){
    ctx.beginPath();
    ctx.moveTo(0,y);
    ctx.lineTo(canvas.width,y);
    ctx.stroke();
  }
}

function gameLoop(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawArena();
  player.update(keys,mouse,canvas);
  player.draw(ctx);
  drawUI(ctx,player);
  requestAnimationFrame(gameLoop);
}
gameLoop();

