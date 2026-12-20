// Pan the visible tile viewport without stealing a normal tile tap or keyboard click.
const finiteStep=(value,fallback)=>Number.isFinite(value)&&value>0?value:fallback;
export function mountMapDrag(grid,{pan,getStep,onDragStart}={}){
  if(!grid?.ownerDocument||typeof pan!=="function")return ()=>{};
  const doc=grid.ownerDocument, view=doc.defaultView;
  let frame=null, deltaX=0,deltaY=0;
  function flush(){
    if(frame!==null)view?.cancelAnimationFrame?.(frame);
    frame=null;const x=deltaX,y=deltaY;deltaX=0;deltaY=0;
    if(x||y)pan(x,y);
  }
  function requestPan(x,y){
    deltaX+=x;deltaY+=y;
    if(!view?.requestAnimationFrame){flush();return;}
    if(frame===null)frame=view.requestAnimationFrame(flush);
  }
  let gesture=null,suppressPointerClick=false;
  grid.dataset.mapDraggable="";
  function point(event){return {x:event.clientX,y:event.clientY};}
  function step(){
    const first=grid.firstElementChild?.getBoundingClientRect?.(), configured=getStep?.();
    const horizontal=typeof configured==="number"?configured:configured?.x??configured?.width;
    const vertical=typeof configured==="number"?configured:configured?.y??configured?.height;
    return {x:finiteStep(horizontal,finiteStep(first?.width,28)),y:finiteStep(vertical,finiteStep(first?.height,28))};
  }
  function down(event){
    if(gesture||event.isPrimary===false||event.button!==0)return;
    suppressPointerClick=false;
    gesture={id:event.pointerId,start:point(event),anchor:point(event),dragging:false,threshold:event.pointerType==="touch"?7:5};
  }
  function move(event){
    const g=gesture;
    if(!g||event.pointerId!==g.id)return;
    const at=point(event);
    if(!g.dragging){
      if(Math.hypot(at.x-g.start.x,at.y-g.start.y)<g.threshold)return;
      g.dragging=true;
      g.pitch=step();
      grid.dataset.mapDragging="";
      onDragStart?.();
      try{grid.setPointerCapture?.(g.id);}catch{/* Document handlers still own the gesture. */}
    }
    if(event.cancelable)event.preventDefault();
    const pitch=g.pitch,dx=Math.trunc((g.anchor.x-at.x)/pitch.x),dy=Math.trunc((g.anchor.y-at.y)/pitch.y);
    if(!dx&&!dy)return;
    g.anchor.x-=dx*pitch.x;
    g.anchor.y-=dy*pitch.y;
    requestPan(dx,dy);
  }
  function done(event,allowFinal){
    if(!gesture||event.pointerId!==gesture.id)return;
    if(allowFinal)move(event);
    flush();
    const g=gesture;
    gesture=null;
    if(g.dragging)suppressPointerClick=true;
    delete grid.dataset.mapDragging;
    if(grid.hasPointerCapture?.(g.id)){
      try{grid.releasePointerCapture(g.id);}catch{/* Some engines released it on pointerup. */}
    }
  }
  const up=event=>done(event,true);
  const cancel=event=>done(event,false);
  // Touch starts with implicit capture on the pressed tile. Transferring that
  // capture to the map must not cancel the map’s own gesture.
  const captureLost=event=>{if(event.target===grid)cancel(event);};
  function click(event){
    if(!suppressPointerClick||event.detail===0)return;
    suppressPointerClick=false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  grid.addEventListener("pointerdown",down);
  doc.addEventListener("pointermove",move,{capture:true,passive:false});
  doc.addEventListener("pointerup",up,true);
  doc.addEventListener("pointercancel",cancel,true);
  grid.addEventListener("lostpointercapture",captureLost);
  grid.addEventListener("click",click,true);
  function blur(){
    if(gesture)done({pointerId:gesture.id},false);
  }
  doc.defaultView?.addEventListener("blur",blur);
  return ()=>{
    blur();
    delete grid.dataset.mapDraggable;
    grid.removeEventListener("pointerdown",down);
    doc.removeEventListener("pointermove",move,true);
    doc.removeEventListener("pointerup",up,true);
    doc.removeEventListener("pointercancel",cancel,true);
    grid.removeEventListener("lostpointercapture",captureLost);
    grid.removeEventListener("click",click,true);
    doc.defaultView?.removeEventListener("blur",blur);
  };
}
