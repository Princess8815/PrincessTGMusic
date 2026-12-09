// Pointer lock is only for ordinary desktop gameplay. The editor and
// inventory retain their existing pointer events and contextual menus.
export function mouseAction(button){return button===0?"interact":button===2?"use":null;}
export function mouseLookDelta(dx,dy){return {yaw:Math.max(-180,Math.min(180,Number.isFinite(dx)?dx:0))*.006,pitch:-Math.max(-180,Math.min(180,Number.isFinite(dy)?dy:0))*.005};}
export class DesktopMouse{
 constructor(game){
  this.g=game;this.canvas=game.canvas;this.doc=document;this.last=null;this.escapeAt=-Infinity;this.pending=false;this.unlocked=false;this.cursorMode=false;this.suppressUnlock=false;
  const c=this.canvas,d=this.doc;
  c.addEventListener("pointerdown",e=>this.down(e));
  c.addEventListener("contextmenu",e=>{if(this.enabled())e.preventDefault();});
  d.addEventListener("pointermove",e=>this.move(e));
  c.addEventListener("pointerleave",()=>{this.last=null;});
  d.addEventListener("pointerlockchange",()=>{this.pending=false;this.last=null;if(this.locked){this.wasLocked=true;this.unlocked=false;if(!this.enabled()||this.cursorMode)this.release();}else if(this.wasLocked){this.wasLocked=false;this.escapeAt=performance.now();if(!this.suppressUnlock){this.cursorMode=true;this.unlocked=true;}this.suppressUnlock=false;this.g.clearKeys();}this.syncCursor();});
  d.addEventListener("pointerlockerror",()=>{this.pending=false;this.lockUnavailable=true;this.unlocked=false;});
  window.addEventListener("blur",()=>this.release());d.addEventListener("visibilitychange",()=>this.release());
 }
 get locked(){return this.doc.pointerLockElement===this.canvas;}
 enabled(){const g=this.g;return !!(g.active&&g.world&&g.player&&g.loading.hidden&&!g.paused()&&!g.mobile?.menuOpen&&!g.developer?.active&&!g.developer?.busy);}
 release(){this.last=null;if(this.locked){this.suppressUnlock=true;try{this.doc.exitPointerLock();}catch{this.suppressUnlock=false;}}}
 syncCursor(){const g=this.g,capture=this.enabled()&&g.renderer.cameraAvailable&&!this.cursorMode&&g.mobile?.inputKind==="keyboard";g.screen.classList.toggle("rpg-mouselook",!!capture);g.screen.classList.toggle("rpg-free-cursor",!!(this.enabled()&&this.cursorMode));}
 update(){if(!this.enabled()||!this.g.renderer.view?.shown||this.g.gamepad?.active||this.cursorMode||this.g.mobile?.inputKind==="touch")this.release();this.syncCursor();}
 requestLock(){if(this.locked||this.pending||!this.canvas.requestPointerLock)return;this.pending=true;this.lockUnavailable=false;try{const r=this.canvas.requestPointerLock();r?.catch?.(()=>{this.pending=false;this.lockUnavailable=true;});}catch{this.pending=false;this.lockUnavailable=true;}setTimeout(()=>{if(this.pending){this.pending=false;if(!this.locked)this.lockUnavailable=true;}},800);}
 toggleCursor(){if(!this.enabled()||!this.g.renderer.cameraAvailable)return false;this.cursorMode=!this.cursorMode;this.unlocked=this.cursorMode;this.last=null;this.g.clearKeys();if(this.cursorMode)this.release();else{this.canvas.focus({preventScroll:true});this.requestLock();}this.syncCursor();return true;}
 escape(){if(this.locked||!this.cursorMode&&this.enabled()&&this.g.renderer.cameraAvailable){this.cursorMode=true;this.unlocked=true;this.release();this.syncCursor();return true;}return performance.now()-this.escapeAt<500;}
 down(e){
  if(e.pointerType!=="mouse"||!this.enabled()||!mouseAction(e.button)||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();const g=this.g;
  if(this.cursorMode&&g.renderer.cameraAvailable)return;
  if(e.button===0&&g.renderer.view?.shown&&!this.locked&&!this.pending&&!this.lockUnavailable&&this.canvas.requestPointerLock){this.requestLock();if(!this.lockUnavailable)return;}
  if(g.renderer.firstPersonActive)g.player.facing=g.renderer.cameraFacing?.()??g.player.facing;
  if(mouseAction(e.button)==="interact")g.interact();else g.useHotbar();
 }
 move(e){
  if(e.pointerType!=="mouse"||!this.enabled()||!this.g.renderer.view?.shown){this.last=null;return;}
  if(this.cursorMode||!this.locked&&e.target!==this.canvas){this.last=null;return;}
  let dx,dy;
  if(this.locked){dx=e.movementX;dy=e.movementY;}else{dx=this.last?e.clientX-this.last.x:0;dy=this.last?e.clientY-this.last.y:0;this.last={x:e.clientX,y:e.clientY};}
  const delta=mouseLookDelta(dx,dy),scale=this.g.mobile?.mouseSensitivity??.5;this.g.renderer.mouseLook(delta.yaw*scale,delta.pitch*scale);
 }
}
