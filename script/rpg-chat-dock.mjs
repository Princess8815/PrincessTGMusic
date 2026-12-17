const FIELD_HEIGHT=34,GAP=8,HUD_GAP=18;
export function rpgChatDockGeometry({width,height,bow,upper=[]}){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||!bow||bow.width<=0||bow.height<=0)return null;
 const right=8,bottomInset=4,bottom=height-bottomInset;
 // The feed is now entirely beside the bow, so it can use the whole right column.
 const bowEdge=Number.isFinite(bow.right)?bow.right:bow.left+bow.width;
 const left=Math.max(4,Math.min(Math.ceil(bowEdge)+GAP,width-right-104));
 const hudBottom=Math.max(8,...upper.filter(r=>r.width>0&&r.height>0&&r.right>left).map(r=>r.bottom));
 const top=Math.max(4,Math.min(Math.ceil(hudBottom)+HUD_GAP,bottom-120));
 return {top,left,right,bottomInset,feedGap:FIELD_HEIGHT+4};
}
export function mountRpgChatDock(doc,win,screen,panel){
 const bow=screen.querySelector("#mobile-interact");
 const hud=[screen.querySelector(".rpg-map-rail"),screen.querySelector("#mobile-menu-toggle")].filter(Boolean);
 if(!bow)return ()=>{};
 let frame=0;
 function measure(){
  frame=0;
  if(screen.hidden||panel.hidden||doc.body.classList.contains("touch-rpg")||win.matchMedia("(pointer: coarse)").matches)return;
  const bowRect=bow.getBoundingClientRect();
  const b=rpgChatDockGeometry({width:doc.documentElement.clientWidth,height:win.innerHeight,bow:bowRect,upper:hud.map(e=>e.getBoundingClientRect())});
  if(b)for(const [k,v] of Object.entries({top:b.top,left:b.left,right:b.right,bottom:b.bottomInset,"feed-gap":b.feedGap}))panel.style.setProperty("--rpg-dock-"+k,v+"px");
 }
 const request=()=>{if(!frame)frame=win.requestAnimationFrame(measure);};
 if(win.ResizeObserver){
  const observer=new win.ResizeObserver(request);
  for(const target of [screen,bow,screen.querySelector(".game-bottom"),...hud])if(target)observer.observe(target);
 }
 win.addEventListener("resize",request);
 doc.addEventListener("fullscreenchange",request);
 request();return request;
}
