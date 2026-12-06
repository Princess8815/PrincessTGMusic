// Two independent pointer-controlled sticks. Both thumbs can remain down
// while the camera-relative movement conversion runs in the existing game loop.
export function dragDirections(dx,dy,deadZone=9){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<deadZone)return [];
 const sector=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
 return [["d"],["d","s"],["s"],["a","s"],["a"],["a","w"],["w"],["d","w"]][sector];
}
export function stickVector(dx,dy,radius=42,deadZone=9){
 if(![dx,dy,radius,deadZone].every(Number.isFinite)||radius<=deadZone||deadZone<0)return {x:0,y:0};
 const d=Math.hypot(dx,dy);if(d<=deadZone)return {x:0,y:0};
 const strength=Math.min(1,(d-deadZone)/(radius-deadZone));
 return {x:dx/d*strength,y:dy/d*strength};
}
export function touchControlAt(x,left,width,classic=false){return classic||x-left<width/2?"move":"look";}
export class MobileControls{
 constructor(game){
  this.game=game;this.keys=new Set();this.pointers={move:null,look:null};this.axes={move:{x:0,y:0},look:{x:0,y:0}};this.sprint=false;
  this.media=matchMedia("(pointer: coarse)");this.orientation=matchMedia("(orientation: portrait)");this.hasTouched=false;
  this.rotate=document.getElementById("rpg-rotate-dialog");
  this.sticks={move:document.getElementById("rpg-touch-stick"),look:document.getElementById("rpg-look-stick")};
  this.actions=document.querySelector(".game-actions");this.menu=document.getElementById("mobile-menu-toggle");
  this.menu.onclick=()=>this.setMenu(this.menu.getAttribute("aria-expanded")!=="true");
  this.actions.addEventListener("click",e=>{if(this.touch&&e.target.closest("button"))this.setMenu(false);});
  document.getElementById("mobile-interact").onclick=()=>this.act(()=>game.interact());
  document.getElementById("mobile-use").onclick=()=>this.act(()=>game.useHotbar());
  document.getElementById("mobile-jump").onclick=()=>this.act(()=>game.jump());
  document.getElementById("mobile-camera").onclick=()=>this.act(()=>{this.release("look");game.renderer.cycleMode();});
  const sprint=document.getElementById("mobile-sprint");sprint.onclick=()=>this.act(()=>{this.sprint=!this.sprint;sprint.setAttribute("aria-pressed",String(this.sprint));});
  document.getElementById("mobile-food").onclick=()=>this.act(()=>game.quickEat());
  this.rotate?.addEventListener("cancel",e=>e.preventDefault());
  document.getElementById("rpg-rotate-exit").onclick=()=>{this.rotate.close();void game.leave().finally(()=>this.sync());};
  for(const [kind,el] of Object.entries(this.sticks)){
   el.addEventListener("pointerdown",e=>this.down(e,kind,el));
   el.addEventListener("pointermove",e=>this.move(e));
   for(const event of ["pointerup","pointercancel","lostpointercapture"])el.addEventListener(event,e=>this.end(e));
  }
  // Canvas gestures also work: left side moves, right side looks. Controls
  // never take over mouse or developer-editor pointers.
  game.canvas.addEventListener("pointerdown",e=>{if(!this.isTouch(e))return;const r=game.canvas.getBoundingClientRect();this.down(e,touchControlAt(e.clientX,r.left,r.width,!game.renderer.cameraAvailable),game.canvas);});
  game.canvas.addEventListener("pointermove",e=>this.move(e));
  for(const event of ["pointerup","pointercancel","lostpointercapture"])game.canvas.addEventListener(event,e=>this.end(e));
  game.canvas.addEventListener("contextmenu",e=>{if(this.touch&&!game.developer?.active)e.preventDefault();});
  this.media.addEventListener?.("change",()=>this.sync());this.orientation.addEventListener?.("change",()=>{this.stop();this.sync();});
  window.addEventListener("resize",()=>this.sync());document.addEventListener("fullscreenchange",()=>this.sync());
  window.addEventListener("blur",()=>this.stop());document.addEventListener("visibilitychange",()=>{this.stop();game.lastTime=performance.now();});this.sync();
 }
 get touch(){return this.media.matches||this.hasTouched||((navigator.maxTouchPoints??0)>0&&!matchMedia("(any-pointer: fine)").matches);}
 // Portrait and landscape both support gameplay; unsupported fullscreen
 // and orientation APIs are not reasons to block access.
 get blocked(){return false;}
 isTouch(e){return e.pointerType==="touch"||e.pointerType==="pen";}
 enabled(){const g=this.game;return g.active&&g.world&&g.loading.hidden&&!g.paused()&&!g.developer?.active&&!g.developer?.busy;}
 setMenu(open){this.menu.setAttribute("aria-expanded",String(open));this.actions.classList.toggle("mobile-open",open);if(open)this.stop();}
 sync(){
  document.body.classList.toggle("touch-rpg",this.touch);
  if(!this.touch)this.setMenu(false);
  if(this.rotate?.open)this.rotate.close();
  this.syncGameplay();
 }
 syncGameplay(){
  const g=this.game,visible=!!(this.touch&&g.active&&!g.developer?.active&&!g.developer?.busy);
  g.screen.classList.toggle("touch-gameplay",visible);
  g.screen.classList.toggle("touch-classic",!g.renderer.cameraAvailable);
  if(!visible||g.paused()){if(this.pointers.move||this.pointers.look||this.sprint||this.keys.size)this.stop();}else if(!g.renderer.cameraAvailable&&this.pointers.look)this.release("look");
 }
 async requestLandscape(){
  if(!this.touch)return;
  try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();this.ownsFullscreen=true;}}catch{}finally{if(!this.game.active)this.releaseLandscape();else this.sync();}
 }
 releaseLandscape(){
  if(this.ownsFullscreen&&document.fullscreenElement===document.documentElement){try{document.exitFullscreen?.()?.catch(()=>{});}catch{}}
  this.ownsFullscreen=false;this.stop();this.setMenu(false);this.sync();
 }
 act(action){if(this.enabled())action();}
 down(e,kind,target){
  if(!this.isTouch(e)||this.game.developer?.active||this.game.developer?.busy)return;
  if(!this.hasTouched){this.hasTouched=true;this.sync();}
  if(!this.enabled()||this.pointers[kind]!==null||kind==="look"&&!this.game.renderer.cameraAvailable)return;
  e.preventDefault();const r=target.getBoundingClientRect(),dedicated=target===this.sticks[kind];
  this.pointers[kind]={id:e.pointerId,target,x:dedicated?r.left+r.width/2:e.clientX,y:dedicated?r.top+r.height/2:e.clientY,radius:dedicated?Math.max(24,r.width*.40):42};
  try{target.setPointerCapture(e.pointerId);}catch{}
  this.move(e);
 }
 move(e){
  const kind=Object.keys(this.pointers).find(k=>this.pointers[k]?.id===e.pointerId);if(!kind)return;
  if(!this.enabled()){this.stop();return;}e.preventDefault();
  const p=this.pointers[kind],dx=e.clientX-p.x,dy=e.clientY-p.y,d=Math.hypot(dx,dy),scale=d>p.radius?p.radius/d:1;
  this.axes[kind]=stickVector(dx,dy,p.radius);
  this.sticks[kind].querySelector("span").style.transform="translate(calc(-50% + "+dx*scale+"px),calc(-50% + "+dy*scale+"px))";
  if(kind==="move"){
   const dirs=dragDirections(dx,dy);
   if(dirs.length&&!this.keys.size&&this.game.workQueue?.job)this.game.workQueue.cancel("Production stopped: you moved.");
   this.keys=new Set(dirs);
  }
 }
 end(e){for(const kind of Object.keys(this.pointers))if(this.pointers[kind]?.id===e.pointerId)this.release(kind);}
 release(kind){
  const p=this.pointers[kind];this.pointers[kind]=null;this.axes[kind]={x:0,y:0};
  if(kind==="move")this.keys.clear();
  const knob=this.sticks[kind]?.querySelector("span");if(knob)knob.style.transform="translate(-50%,-50%)";
  if(p){try{if(p.target.hasPointerCapture(p.id))p.target.releasePointerCapture(p.id);}catch{}}
 }
 stop(){this.sprint=false;document.getElementById("mobile-sprint")?.setAttribute("aria-pressed","false");this.release("move");this.release("look");}
 update(dt){
  this.syncGameplay();if(!this.enabled())return;
  const {x,y}=this.axes.look;if(x||y)this.game.renderer.look(x,y,Math.max(0,Math.min(.05,dt)));
 }
 movement(keyboard){return new Set([...keyboard,...this.keys,...(this.sprint?["sprint"]:[])]);}
 shouldRender(now,scene){if(!this.touch||this.lastScene!==scene||now-(this.lastRender??-Infinity)>=1000/30-1){this.lastScene=scene;this.lastRender=now;return true;}return false;}
}
