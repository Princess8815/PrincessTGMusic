const KEY="ptg-chat-bubble-placement-v1",PAD=12;
export const clampBubble=(x,y,w,h,d=48)=>({
 x:Math.max(PAD,Math.min(x,w-d-PAD)),y:Math.max(PAD,Math.min(y,h-d-PAD))
});
// Prefer a full-height side panel when the bubble is mid-screen on desktop;
// otherwise use the larger side above/below it and keep both controls reachable.
export function chatPanelBounds(point,w,h,d){
 const width=Math.min(570,w-2*PAD),gap=10;
 const above=point.y-PAD-gap,below=h-point.y-d-PAD-gap;
 const roomRight=w-point.x-d-PAD-gap,roomLeft=point.x-PAD-gap;
 if(Math.max(above,below)<460&&Math.max(roomRight,roomLeft)>=width){
  const height=Math.min(650,h-2*PAD),left=roomLeft>=width?point.x-gap-width:point.x+d+gap;
  return {left,top:Math.max(PAD,Math.min(point.y+(d-height)/2,h-height-PAD)),height};
 }
 const up=above>=below,height=Math.max(1,Math.min(650,up?above:below));
 return {left:Math.max(PAD,Math.min(point.x+d-width,w-width-PAD)),top:up?point.y-gap-height:point.y+d+gap,height};
}
export function mountBubblePosition(widget,toggle,panel){
 const win=widget.ownerDocument.defaultView;
 let stored=null,drag=null,suppressUntil=0;
 try{const raw=JSON.parse(win.localStorage.getItem(KEY));if(raw&&Number.isFinite(raw.x)&&Number.isFinite(raw.y))stored=raw;}catch{}
 const dims=()=>({w:win.innerWidth,h:win.innerHeight,d:Math.round(toggle.getBoundingClientRect().width)||48});
 const resize=()=>{
  const {w,h,d}=dims();
  const point=stored?clampBubble(stored.x*(w-d),stored.y*(h-d),w,h,d):clampBubble(w-d-PAD,h-d-76,w,h,d);
  const card=chatPanelBounds(point,w,h,d);
  widget.style.setProperty("--gc-x",point.x+"px");widget.style.setProperty("--gc-y",point.y+"px");
  panel.style.setProperty("--gc-panel-x",card.left+"px");
  panel.style.setProperty("--gc-panel-top",card.top+"px");
  panel.style.setProperty("--gc-panel-bottom","auto");
  panel.style.setProperty("--gc-panel-height",card.height+"px");
 };
 function move(x,y,persist=false){
  const {w,h,d}=dims(),p=clampBubble(x,y,w,h,d);
  stored={x:p.x/Math.max(1,w-d),y:p.y/Math.max(1,h-d)};
  if(persist)try{win.localStorage.setItem(KEY,JSON.stringify(stored));}catch{}
  resize();
 }
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.moved){
   const r=toggle.getBoundingClientRect();
   move(r.left,r.top,true);suppressUntil=performance.now()+350;
  }
  drag=null;widget.classList.remove("gc-dragging");
 }
 toggle.addEventListener("pointerdown",e=>{
  if(!e.isPrimary||e.button!==0)return;
  const r=toggle.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};
  toggle.setPointerCapture?.(e.pointerId);
 });
 toggle.addEventListener("pointermove",e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<6)return;
  drag.moved=true;widget.classList.add("gc-dragging");move(drag.left+dx,drag.top+dy);
 });
 for(const name of ["pointerup","pointercancel","lostpointercapture"])toggle.addEventListener(name,finish);
 toggle.addEventListener("click",e=>{
  if(e.detail&&performance.now()<suppressUntil){e.stopImmediatePropagation();e.preventDefault();}
 },true);
 toggle.addEventListener("keydown",e=>{
  if(!e.shiftKey||!e.key.startsWith("Arrow"))return;
  e.preventDefault();
  const r=toggle.getBoundingClientRect();
  move(r.left+(e.key==="ArrowRight"?20:e.key==="ArrowLeft"?-20:0),r.top+(e.key==="ArrowDown"?20:e.key==="ArrowUp"?-20:0),true);
 });
 win.addEventListener("resize",resize);
 widget.ownerDocument.addEventListener("fullscreenchange",()=>requestAnimationFrame(resize));
 win.visualViewport?.addEventListener("resize",resize);
 resize();
 return {resize,reset(){stored=null;try{win.localStorage.removeItem(KEY);}catch{}resize();}};
}
