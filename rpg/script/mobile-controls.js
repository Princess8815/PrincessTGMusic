import {restoreGameplayAfterMenu} from "./desktop-mouse.js?v=menu-return-1";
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
  this.game=game;this.keys=new Set();this.pointers={move:null,look:null};this.axes={move:{x:0,y:0},look:{x:0,y:0}};this.sprint=false;this.lookSensitivity=.35;this.moveSensitivity=.75;this.filteredLook={x:0,y:0};
  this.media=matchMedia("(pointer: coarse)");this.orientation=matchMedia("(orientation: portrait)");this.hasTouched=false;
  this.rotate=document.getElementById("rpg-rotate-dialog");
  this.sticks={move:document.getElementById("rpg-touch-stick"),look:document.getElementById("rpg-look-stick")};
  this.actions=document.querySelector(".game-actions");this.menu=document.getElementById("mobile-menu-toggle");
  this.inputKind=this.touch?"touch":"keyboard";
  this.menu.onclick=()=>this.setMenu(!this.menuOpen);
  for(const id of ["rpg-fullscreen","rpg-fullscreen-options"])document.getElementById(id)?.addEventListener("click",()=>void this.toggleFullscreen());
  this.actions.addEventListener("click",e=>{if(e.target.closest("button"))this.setMenu(false);},true);
  document.addEventListener("pointerdown",e=>{if(!e.isTrusted)return;this.setInput(this.isTouch(e)?"touch":"keyboard");if(this.menuOpen&&!this.actions.contains(e.target)&&!this.menu.contains(e.target))this.setMenu(false);},true);
  document.addEventListener("pointermove",e=>{
   // Controller-generated map events are synthetic: never reveal the mouse
   // pointer for them. Even a tiny real mouse movement restores mouse input.
   if(!e.isTrusted||e.pointerType!=="mouse")return;
   const previous=this.lastMousePoint;this.lastMousePoint={x:e.clientX,y:e.clientY};
   if(Math.abs(e.movementX??0)+Math.abs(e.movementY??0)>0||
      previous&&(previous.x!==e.clientX||previous.y!==e.clientY))this.setInput("keyboard");
  },true);
  document.addEventListener("keydown",e=>{if(e.isTrusted&&!["F7","PrintScreen"].includes(e.key))this.setInput("keyboard");},true);
  for(const [id,out,prop,fallback] of [["rpg-touch-look-sensitivity","rpg-touch-look-value","lookSensitivity",35],["rpg-touch-move-sensitivity","rpg-touch-move-value","moveSensitivity",75],["rpg-mouse-sensitivity","rpg-mouse-value","mouseSensitivity",50]]){
   const input=document.getElementById(id),label=document.getElementById(out);let value=fallback;try{const saved=localStorage.getItem("axolotl-rpg:"+prop);if(saved!==null&&Number.isFinite(Number(saved)))value=Number(saved);}catch{}
   input.value=String(Math.max(Number(input.min),Math.min(Number(input.max),value)));
   const apply=()=>{this[prop]=Number(input.value)/100;label.textContent=input.value+"%";try{localStorage.setItem("axolotl-rpg:"+prop,input.value);}catch{}};
   input.addEventListener("input",apply);apply();
  }
  this.setInput(this.inputKind);
  const interact=document.getElementById("mobile-interact");
  interact.addEventListener("pointerdown",e=>{if(!this.enabled())return;e.preventDefault();interact.setPointerCapture(e.pointerId);this.act(()=>game.beginInteraction("touch"));});
  interact.addEventListener("pointerup",()=>game.combat.releaseBow("touch"));
  for(const event of ["pointercancel","lostpointercapture"])interact.addEventListener(event,()=>{if(game.combat.draw?.source==="touch")game.combat.cancelBowDraw();});
  interact.onclick=e=>{if(e.detail===0)this.act(()=>game.interact());};
  document.getElementById("mobile-use").onclick=()=>this.act(()=>game.useHotbar());
  document.getElementById("mobile-jump").onclick=()=>this.act(()=>game.jump());
  document.getElementById("mobile-camera").onclick=()=>this.act(()=>{this.release("look");game.renderer.cycleMode();});
  document.getElementById("mobile-sheath").onclick=()=>this.act(()=>game.toggleWeaponSheath());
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
  window.addEventListener("resize",()=>this.sync());document.addEventListener("fullscreenchange",()=>{this.game.clearKeys();this.syncFullscreen();this.sync();});
  window.addEventListener("blur",()=>this.stop());document.addEventListener("visibilitychange",()=>{this.stop();game.lastTime=performance.now();});this.sync();
 }
 get touch(){return this.media.matches||this.hasTouched||((navigator.maxTouchPoints??0)>0&&!matchMedia("(any-pointer: fine)").matches);}
 // Portrait and landscape both support gameplay; unsupported fullscreen
 // and orientation APIs are not reasons to block access.
 get blocked(){return false;}
 get menuOpen(){return this.menu.getAttribute("aria-expanded")==="true";}
 setInput(kind){if(this.inputKind===kind&&this.menu.dataset.input===kind)return;this.inputKind=kind;if(kind==="keyboard"||kind==="touch"){const pad=this.game.gamepad;if(pad?.active){pad.active=false;pad.keys.clear();pad.clearFocus();pad.help.hidden=true;pad.status.hidden=true;document.body.classList.remove("rpg-controller-active");}}this.menu.dataset.input=kind;this.menu.textContent=kind==="touch"?"Menu":kind==="xbox"?"Menu (☰)":kind==="playstation"?"Menu (Options)":"Menu (Tab)";this.syncFullscreen();this.syncGameplay();this.game.tutorial?.refreshInputPrompt();}
 isTouch(e){return e.pointerType==="touch"||e.pointerType==="pen";}
 enabled(){const g=this.game;return g.active&&g.world&&g.loading.hidden&&!g.paused()&&!this.menuOpen&&!g.developer?.active&&!g.developer?.busy;}
 setMenu(open){if(open&&(!this.game.active||this.game.player?.bossCinematic||this.game.player?.deepGateSequence)||open===this.menuOpen)return;this.menu.setAttribute("aria-expanded",String(open));this.actions.hidden=!open;this.actions.classList.toggle("mobile-open",open);if(open){this.game.clearKeys();if(this.game.gamepad?.active)this.game.gamepad.focusPause();else this.game.desktopMouse?.release();if(this.inputKind==="keyboard")this.actions.querySelector("button:not([hidden]):not(:disabled)")?.focus({preventScroll:true});}else restoreGameplayAfterMenu(this.game);}
 sync(){
  document.body.classList.toggle("touch-rpg",this.touch);
  if(!this.game.active&&this.menuOpen)this.setMenu(false);
  if(this.rotate?.open)this.rotate.close();
  this.syncGameplay();
 }
 syncGameplay(){
  const g=this.game,visible=!!(this.touch&&this.inputKind==="touch"&&g.active&&!g.developer?.active&&!g.developer?.busy);
  g.screen.classList.toggle("touch-gameplay",visible);
  g.screen.classList.toggle("touch-classic",!g.renderer.cameraAvailable);
  if(!visible||g.paused()||this.menuOpen){if(this.pointers.move||this.pointers.look||this.sprint||this.keys.size)this.stop();}else if(!g.renderer.cameraAvailable&&this.pointers.look)this.release("look");
 }
 syncFullscreen(){const full=!!document.fullscreenElement;for(const id of ["rpg-fullscreen","rpg-fullscreen-options"]){const b=document.getElementById(id);if(!b)continue;b.textContent=(full?"Exit fullscreen":"Fullscreen")+(this.inputKind==="keyboard"?" (F10)":"");b.setAttribute("aria-pressed",String(full));}}
 async toggleFullscreen(){
  const g=this.game,wasCaptured=!!g.desktopMouse?.locked;g.clearKeys();
  try{if(document.fullscreenElement){await document.exitFullscreen();this.ownsFullscreen=false;}else if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();this.ownsFullscreen=true;}else throw Error("Fullscreen is not supported by this browser.");}
  catch(error){if(g.active)g.notify("Fullscreen unavailable: "+String(error.message??error),true);else document.getElementById("rpg-camera-status").textContent="Fullscreen is unavailable in this browser.";}
  finally{this.syncFullscreen();this.sync();if(g.active&&!g.paused()){g.canvas.focus({preventScroll:true});if(wasCaptured&&!g.desktopMouse.locked)g.desktopMouse.capture();}}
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
  if(!this.hasTouched){this.hasTouched=true;this.sync();}this.setInput("touch");
  if(!this.enabled()||this.pointers[kind]!==null||kind==="look"&&!this.game.renderer.cameraAvailable)return;
  e.preventDefault();const r=target.getBoundingClientRect(),dedicated=target===this.sticks[kind];
  this.pointers[kind]={id:e.pointerId,target,x:e.clientX,y:e.clientY,radius:dedicated?Math.max(48,r.width*.52):64};
  try{target.setPointerCapture(e.pointerId);}catch{}
  this.move(e);
 }
 move(e){
  const kind=Object.keys(this.pointers).find(k=>this.pointers[k]?.id===e.pointerId);if(!kind)return;
  if(!this.enabled()){this.stop();return;}e.preventDefault();
  const p=this.pointers[kind],dx=e.clientX-p.x,dy=e.clientY-p.y,d=Math.hypot(dx,dy),knobRadius=p.radius*.62,scale=d>knobRadius?knobRadius/d:1;
  const raw=stickVector(dx,dy,p.radius,Math.max(12,p.radius*.25));const mag=Math.hypot(raw.x,raw.y),curve=mag?Math.pow(mag,1.65)/mag:0;this.axes[kind]={x:raw.x*curve,y:raw.y*curve};
  this.sticks[kind].querySelector("span").style.transform="translate(calc(-50% + "+dx*scale+"px),calc(-50% + "+dy*scale+"px))";
  if(kind==="move"){
   const dirs=dragDirections(dx,dy,Math.max(12,p.radius*.25));
   if(dirs.length&&!this.keys.size&&this.game.workQueue?.job)this.game.workQueue.cancel("Production stopped: you moved.");
   this.keys=new Set(dirs);
  }
 }
 end(e){for(const kind of Object.keys(this.pointers))if(this.pointers[kind]?.id===e.pointerId)this.release(kind);}
 release(kind){
  const p=this.pointers[kind];this.pointers[kind]=null;this.axes[kind]={x:0,y:0};
  if(kind==="move")this.keys.clear();else this.filteredLook={x:0,y:0};
  const knob=this.sticks[kind]?.querySelector("span");if(knob)knob.style.transform="translate(-50%,-50%)";
  if(p){try{if(p.target.hasPointerCapture(p.id))p.target.releasePointerCapture(p.id);}catch{}}
 }
 stop(){this.sprint=false;document.getElementById("mobile-sprint")?.setAttribute("aria-pressed","false");this.release("move");this.release("look");}
 update(dt){
  this.syncGameplay();if(!this.enabled())return;
  const {x,y}=this.axes.look,alpha=1-Math.exp(-Math.max(0,dt)*18);this.filteredLook.x+=(x-this.filteredLook.x)*alpha;this.filteredLook.y+=(y-this.filteredLook.y)*alpha;if(Math.hypot(this.filteredLook.x,this.filteredLook.y)>.002)this.game.renderer.look(this.filteredLook.x*this.lookSensitivity,this.filteredLook.y*this.lookSensitivity,Math.max(0,Math.min(.05,dt)));
 }
 movement(keyboard){const keys=new Set([...keyboard,...this.keys,...(this.sprint?["sprint"]:[])]);if(this.keys.size&&!["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].some(k=>keyboard.has(k)))keys.touchVector={...this.axes.move,speed:this.moveSensitivity};return keys;}
 shouldRender(now,scene){if(!this.touch||this.lastScene!==scene||now-(this.lastRender??-Infinity)>=1000/30-1){this.lastScene=scene;this.lastRender=now;return true;}return false;}
}
