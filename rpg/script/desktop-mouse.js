// Pointer lock is only for ordinary desktop gameplay. The editor and
// inventory retain their existing pointer events and contextual menus.
export function mouseAction(button){return button===0?"interact":button===2?"use":null;}
export function mouseLookDelta(dx,dy){return {yaw:Math.max(-180,Math.min(180,Number.isFinite(dx)?dx:0))*.006,pitch:-Math.max(-180,Math.min(180,Number.isFinite(dy)?dy:0))*.005};}
export class DesktopMouse{
 constructor(game){
  this.g=game;this.canvas=game.canvas;this.doc=document;this.last=null;this.escapeAt=-Infinity;this.pending=false;this.unlocked=false;
  const c=this.canvas,d=this.doc;
  c.addEventListener("pointerdown",e=>this.down(e));
  c.addEventListener("contextmenu",e=>{if(this.enabled())e.preventDefault();});
  d.addEventListener("pointermove",e=>this.move(e));
  c.addEventListener("pointerleave",()=>{this.last=null;});
  d.addEventListener("pointerlockchange",()=>{this.pending=false;this.last=null;if(this.locked){this.wasLocked=true;this.unlocked=false;if(!this.enabled())this.release();}else if(this.wasLocked){this.wasLocked=false;this.escapeAt=performance.now();this.unlocked=true;this.g.clearKeys();}});
  d.addEventListener("pointerlockerror",()=>{this.pending=false;this.lockUnavailable=true;this.unlocked=false;});
  window.addEventListener("blur",()=>this.release());d.addEventListener("visibilitychange",()=>this.release());
 }
 get locked(){return this.doc.pointerLockElement===this.canvas;}
 enabled(){const g=this.g;return !!(g.active&&g.world&&g.player&&g.loading.hidden&&!g.paused()&&!g.developer?.active&&!g.developer?.busy);}
 release(){this.last=null;if(this.locked)try{this.doc.exitPointerLock();}catch{}}
 update(){if(!this.enabled()||!this.g.renderer.view?.shown||this.g.gamepad?.active)this.release();}
 escape(){if(this.locked){this.release();return true;}return performance.now()-this.escapeAt<500;}
 down(e){
  if(e.pointerType!=="mouse"||!this.enabled()||!mouseAction(e.button)||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();const g=this.g;
  if(e.button===0&&g.renderer.view?.shown&&!this.locked&&!this.pending&&!this.lockUnavailable&&this.canvas.requestPointerLock){
   // A deliberate click after a menu/escape reacquires mouse look without
   // accidentally attacking or consuming a selected item.
   this.pending=true;this.unlocked=false;try{const r=this.canvas.requestPointerLock();r?.catch?.(()=>{this.pending=false;this.lockUnavailable=true;});}catch{this.pending=false;this.lockUnavailable=true;}
   setTimeout(()=>{if(this.pending){this.pending=false;if(!this.locked)this.lockUnavailable=true;}},800);
   if(!this.lockUnavailable)return;
  }
  if(g.renderer.firstPersonActive)g.player.facing=g.renderer.cameraFacing?.()??g.player.facing;
  if(mouseAction(e.button)==="interact")g.interact();else g.useHotbar();
 }
 move(e){
  if(e.pointerType!=="mouse"||!this.enabled()||!this.g.renderer.view?.shown){this.last=null;return;}
  if(!this.locked&&((this.unlocked&&!this.lockUnavailable)||e.target!==this.canvas)){this.last=null;return;}
  let dx,dy;
  if(this.locked){dx=e.movementX;dy=e.movementY;}else{dx=this.last?e.clientX-this.last.x:0;dy=this.last?e.clientY-this.last.y:0;this.last={x:e.clientX,y:e.clientY};}
  const delta=mouseLookDelta(dx,dy);this.g.renderer.mouseLook(delta.yaw,delta.pitch);
 }
}
