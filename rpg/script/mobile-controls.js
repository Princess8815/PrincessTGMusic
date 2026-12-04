export function dragDirections(dx,dy,deadZone=9){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<deadZone)return [];
 const sector=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
 return [["d"],["d","s"],["s"],["a","s"],["a"],["a","w"],["w"],["d","w"]][sector];
}
export class MobileControls{
 constructor(game){
  this.game=game;this.keys=new Set();this.pointer=null;
  this.media=matchMedia("(pointer: coarse)");this.orientation=matchMedia("(orientation: portrait)");
  this.rotate=document.getElementById("rpg-rotate-dialog");this.stick=document.getElementById("rpg-touch-stick");this.knob=this.stick.querySelector("span");
  this.actions=document.querySelector(".game-actions");this.menu=document.getElementById("mobile-menu-toggle");
  this.menu.onclick=()=>this.setMenu(this.menu.getAttribute("aria-expanded")!=="true");
  this.actions.addEventListener("click",e=>{if(this.touch&&e.target.closest("button"))this.setMenu(false);});
  document.getElementById("mobile-interact").onclick=()=>this.act(()=>game.interact());
  document.getElementById("mobile-use").onclick=()=>this.act(()=>game.useHotbar());
  document.getElementById("mobile-jump").onclick=()=>this.act(()=>game.jump());
  const sprint=document.getElementById("mobile-sprint");sprint.onclick=()=>this.act(()=>{this.sprint=!this.sprint;sprint.setAttribute("aria-pressed",String(this.sprint));});
  document.getElementById("mobile-food").onclick=()=>this.act(()=>game.quickEat());
  this.rotate.addEventListener("cancel",e=>e.preventDefault());
  document.getElementById("rpg-rotate-exit").onclick=()=>{this.rotate.close();void game.leave().finally(()=>this.sync());};
  game.canvas.addEventListener("pointerdown",e=>this.down(e));
  game.canvas.addEventListener("pointermove",e=>this.move(e));
  for(const event of ["pointerup","pointercancel","lostpointercapture"])game.canvas.addEventListener(event,e=>{if(e.pointerId===this.pointer)this.stop();});
  game.canvas.addEventListener("contextmenu",e=>{if(this.touch)e.preventDefault();});
  this.media.addEventListener?.("change",()=>this.sync());this.orientation.addEventListener?.("change",()=>this.sync());
  window.addEventListener("resize",()=>this.sync());document.addEventListener("fullscreenchange",()=>this.sync());
  document.addEventListener("visibilitychange",()=>{this.stop();game.lastTime=performance.now();});this.sync();
 }
 get touch(){return this.media.matches;}
 get blocked(){return this.touch&&this.game.active&&this.orientation.matches;}
 setMenu(open){this.menu.setAttribute("aria-expanded",String(open));this.actions.classList.toggle("mobile-open",open);}
 sync(){
  document.body.classList.toggle("touch-rpg",this.touch);
  if(!this.touch)this.setMenu(false);
  const blocked=this.blocked;
  if(blocked&&!this.rotate.open){this.game.clearKeys();this.game.workQueue?.cancel("Production stopped: rotate to continue.");this.rotate.showModal();}
  else if(!blocked&&this.rotate.open)this.rotate.close();
  if(blocked!==this.wasBlocked){this.game.lastTime=performance.now();this.wasBlocked=blocked;}
 }
 async requestLandscape(){
  if(!this.touch)return;
  try{
   if(!document.fullscreenElement&&document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();this.ownsFullscreen=true;}
   if(this.game.active)await screen.orientation?.lock?.("landscape");else this.releaseLandscape();
  }catch{}finally{this.sync();}
 }
 releaseLandscape(){
  if(this.touch){try{screen.orientation?.unlock?.();}catch{}}
  if(this.ownsFullscreen&&document.fullscreenElement===document.documentElement){try{document.exitFullscreen?.()?.catch(()=>{});}catch{}}
  this.ownsFullscreen=false;this.stop();this.setMenu(false);this.sync();
 }
 act(action){if(this.game.active&&this.game.world&&!this.game.paused())action();}
 down(e){
  if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;
  if(this.pointer!==null||!this.game.active||!this.game.world||this.game.paused())return;
  e.preventDefault();this.pointer=e.pointerId;this.origin={x:e.clientX,y:e.clientY};this.keys.clear();
  try{this.game.canvas.setPointerCapture(e.pointerId);}catch{}
  this.stick.style.left=e.clientX+"px";this.stick.style.top=e.clientY+"px";this.stick.hidden=false;this.knob.style.transform="translate(-50%,-50%)";
 }
 move(e){
  if(e.pointerId!==this.pointer)return;if(this.game.paused()){this.stop();return;}e.preventDefault();
  const dx=e.clientX-this.origin.x,dy=e.clientY-this.origin.y,len=Math.hypot(dx,dy),scale=len>42?42/len:1,dirs=dragDirections(dx,dy);
  if(dirs.length&&!this.keys.size&&this.game.workQueue.job)this.game.workQueue.cancel("Production stopped: you moved.");
  this.keys=new Set(dirs);this.knob.style.transform="translate(calc(-50% + "+dx*scale+"px),calc(-50% + "+dy*scale+"px))";
 }
 stop(){this.sprint=false;document.getElementById("mobile-sprint")?.setAttribute("aria-pressed","false");const pointer=this.pointer;this.pointer=null;this.keys.clear();this.stick.hidden=true;if(pointer!==null){try{if(this.game.canvas.hasPointerCapture(pointer))this.game.canvas.releasePointerCapture(pointer);}catch{}}}
 movement(keyboard){return new Set([...keyboard,...this.keys,...(this.sprint?["sprint"]:[])]);}
 shouldRender(now,scene){if(!this.touch||this.lastScene!==scene||now-(this.lastRender??-Infinity)>=1000/30-1){this.lastScene=scene;this.lastRender=now;return true;}return false;}
}
