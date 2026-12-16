const FIELD_HEIGHT=34,GAP=5;
export function rpgChatDockGeometry({width,height,bow,upper=[]}){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||!bow||bow.width<=0||bow.height<=0)return null;
 const right=8,left=Math.max(4,Math.min(Math.round(bow.left),width-right-Math.min(220,width*.48)));
 const composeY=Math.min(Math.max(0,Math.floor(height)-4)-FIELD_HEIGHT,Math.ceil(bow.bottom)+GAP);
 const bottom=composeY+FIELD_HEIGHT;
 const hudBottom=Math.max(8,...upper.filter(r=>r.width>0&&r.height>0&&r.right>left).map(r=>r.bottom));
 const top=Math.max(4,Math.min(Math.ceil(hudBottom)+8,bottom-120));
 const feedBottom=Math.max(top+60,Math.min(composeY-3,Math.floor(bow.top)-GAP));
 return {top,left,right,bottomInset:Math.max(0,height-bottom),feedGap:Math.max(FIELD_HEIGHT,bottom-feedBottom)};
}
export function mountRpgChatDock(doc,win,screen,panel){
 const bow=screen.querySelector("#mobile-interact");
 const hud=[screen.querySelector(".rpg-map-rail"),screen.querySelector("#mobile-menu-toggle")].filter(Boolean);
 if(!bow)return ()=>{};
 let frame=0;
 function measure(){
  frame=0;
  if(screen.hidden||panel.hidden||doc.body.classList.contains("touch-rpg")||win.matchMedia("(pointer: coarse)").matches)return;
  let bowRect=bow.getBoundingClientRect();
  if(!bowRect.width||!bowRect.height)return;
  // Reserve only the extra space required to get the field below the RT label.
  const current=Number.parseFloat(screen.style.getPropertyValue("--rpg-chat-hotbar-reserve"))||25;
  const reserve=Math.max(25,current+Math.ceil(bowRect.bottom)+GAP+FIELD_HEIGHT-(Math.floor(win.innerHeight)-4));
  if(reserve!==current){
   screen.style.setProperty("--rpg-chat-hotbar-reserve",reserve+"px");
   bowRect=bow.getBoundingClientRect();
  }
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
