export function restoreGameplayAfterMenu(game,doc=document){
 if(!game.active||!game.world||!game.player||doc.hidden||!doc.hasFocus()||game.paused()||game.mobile?.menuOpen||game.developer?.active||game.developer?.busy)return false;
 // Don't steal focus from a different, still-visible input such as chat.
 const focused=doc.activeElement;
 if(focused?.matches?.("input,select,textarea,[contenteditable=true]")&&focused.getClientRects?.().length&&!focused.closest?.("dialog:not([open])"))return false;
 game.clearKeys();
 game.gamepad?.restoreGameplayFocus?.();
 game.canvas.focus({preventScroll:true});
 game.desktopMouse?.syncCursor();
 return true;
}
export function installMenuMovementResume(game,doc=document,frame=requestAnimationFrame){
 let queued=false;
 doc.addEventListener("close",event=>{
  if(event.target?.tagName!=="DIALOG"||event.target.open||!game.active||queued)return;
  queued=true;
  // A close handler may immediately open the next menu. Respect that handoff.
  frame(()=>{queued=false;restoreGameplayAfterMenu(game,doc);});
 },true);
}

// Screenshots taken in a menu or modal should leave it and its focus intact.
export function resumeScreenshotGameplay(g){
 if(!g.active||g.mobile?.menuOpen||g.paused()||g.developer?.active)return false;
 g.gamepad?.clearFocus();
 g.desktopMouse?.resumeAfterScreenshot();
 return true;
}
// Pointer lock is only for ordinary desktop gameplay. The editor and
// inventory retain their existing pointer events and contextual menus.
export function mouseAction(button){return button===0?"interact":button===2?"use":null;}
export function mouseLookDelta(dx,dy){return {yaw:Math.max(-180,Math.min(180,Number.isFinite(dx)?dx:0))*.006,pitch:-Math.max(-180,Math.min(180,Number.isFinite(dy)?dy:0))*.005};}
export class DesktopMouse{
 constructor(game){
  this.g=game;this.canvas=game.canvas;this.doc=document;this.pending=false;this.cursorMode=false;this.escapeAt=-Infinity;this.lockSerial=0;
  this.resume=document.getElementById("rpg-resume-camera");
  this.resume?.addEventListener("click",()=>this.capture());
  const c=this.canvas,d=this.doc;
  c.addEventListener("pointerdown",e=>this.down(e));
  d.addEventListener("pointerup",e=>{if(e.pointerType==="mouse"&&e.button===0)this.g.combat.releaseBow("mouse");});
  c.addEventListener("contextmenu",e=>{if(this.enabled()&&this.locked)e.preventDefault();});
  d.addEventListener("mousemove",e=>this.move(e));
  d.addEventListener("pointerlockchange",()=>{
   this.pending=false;this.lockSerial++;
   if(this.locked){this.wasLocked=true;if(!this.enabled()||this.cursorMode||!this.keyboard())this.release();}
   else if(this.wasLocked){this.wasLocked=false;if(this.keyboard()){this.cursorMode=true;this.escapeAt=performance.now();}}
   this.syncCursor();
  });
  d.addEventListener("pointerlockerror",()=>this.captureFailed(this.lockSerial));
  window.addEventListener("blur",()=>{this.g.clearKeys();this.release();});
  d.addEventListener("visibilitychange",()=>{if(d.hidden){this.g.clearKeys();this.release();}});
  d.addEventListener("fullscreenchange",()=>{this.g.clearKeys();this.syncCursor();});
 }
 get locked(){return this.doc.pointerLockElement===this.canvas;}
 keyboard(){return this.g.mobile?.inputKind==="keyboard";}
 enabled(){const g=this.g;return !!(g.active&&g.world&&g.player&&g.loading.hidden&&(!g.paused()||g.player.bossCinematic||g.player.deepGateSequence)&&!g.mobile?.menuOpen&&!g.developer?.active&&!g.developer?.busy);}
 release(){
  if(this.pending){this.pending=false;this.lockSerial++;this.cursorMode=true;}
  if(this.locked){this.cursorMode=true;try{this.doc.exitPointerLock();}catch{}}
  this.syncCursor();
 }
 syncCursor(){
  const ready=this.enabled()&&this.g.renderer.cameraAvailable&&this.keyboard(),capture=ready&&this.locked&&!this.cursorMode;
  this.g.screen.classList.toggle("rpg-mouselook",!!capture);
  this.g.screen.classList.toggle("rpg-free-cursor",!!(ready&&!capture));
  if(this.resume){this.resume.hidden=!ready||capture||this.pending;this.resume.textContent=this.cursorMode?"Resume camera (Enter)":"Capture mouse (Enter)";}
 }
 update(){if(!this.enabled()||!this.g.renderer.cameraAvailable||!this.keyboard()||this.cursorMode){if(this.locked||this.pending)this.release();}this.syncCursor();}
 captureFailed(serial){
  if(serial!==this.lockSerial||this.locked)return;
  this.pending=false;this.cursorMode=true;this.syncCursor();
 }
 capture({preserveKeys=false}={}){
  if(!this.enabled()||!this.g.renderer.cameraAvailable||!this.keyboard())return false;
  if(this.locked){this.cursorMode=false;this.syncCursor();return true;}
  if(this.pending)return true;
  this.cursorMode=false;if(!preserveKeys)this.g.clearKeys();this.canvas.focus({preventScroll:true});
  const serial=++this.lockSerial;this.pending=true;this.syncCursor();
  if(!this.canvas.requestPointerLock){this.captureFailed(serial);return false;}
  try{const r=this.canvas.requestPointerLock();r?.catch?.(()=>this.captureFailed(serial));}catch{this.captureFailed(serial);return false;}
  setTimeout(()=>{if(this.pending&&serial===this.lockSerial&&!this.locked)this.captureFailed(serial);},1200);
  return true;
 }
 resumeController(){
  if(this.keyboard()||(!this.cursorMode&&!this.locked&&!this.pending))return;
  this.release();this.cursorMode=false;this.syncCursor();
 }
 resumeAfterScreenshot(){
  if(!this.enabled())return;
  this.canvas.focus({preventScroll:true});
  if(!this.keyboard()){this.resumeController();return;}
  this.resumeFromInput();
 }
 resumeFromInput(){
  if(this.cursorMode&&this.keyboard()&&!this.locked)this.capture({preserveKeys:true});
 }
 toggleCursor(){
  if(!this.enabled()||!this.g.renderer.cameraAvailable)return false;
  if(this.locked||this.pending){this.cursorMode=true;this.g.clearKeys();this.release();return true;}
  return this.capture();
 }
 escape(){
  if(this.locked||this.pending){this.cursorMode=true;this.g.clearKeys();this.release();return true;}
  return performance.now()-this.escapeAt<500;
 }
 down(e){
  if(this.g.player?.bossCinematic||this.g.player?.deepGateSequence||e.pointerType!=="mouse"||!this.enabled()||!mouseAction(e.button)||e.ctrlKey||e.metaKey||e.altKey)return;
  const g=this.g;
  if(g.renderer.cameraAvailable&&!this.locked){
   // The first gameplay click resumes the camera, never attacks or uses an item.
   if(e.button===0||this.cursorMode){e.preventDefault();this.capture({preserveKeys:true});}
   return;
  }
  if(this.cursorMode&&g.renderer.cameraAvailable)return;
  e.preventDefault();
  if(g.renderer.firstPersonActive)g.player.facing=g.renderer.cameraFacing?.()??g.player.facing;
  if(mouseAction(e.button)==="interact")g.beginInteraction("mouse");else g.useHotbar();
 }
 move(e){
  // Never use absolute cursor coordinates or an unlocked mouse for camera movement.
  if(this.g.player?.bossCinematic||this.g.player?.deepGateSequence||!this.locked||this.cursorMode||!this.enabled()||!this.keyboard()||!this.g.renderer.cameraAvailable)return;
  const delta=mouseLookDelta(e.movementX,e.movementY),scale=this.g.mobile?.mouseSensitivity??.5;
  this.g.renderer.mouseLook(delta.yaw*scale,delta.pitch*scale);
 }
}
