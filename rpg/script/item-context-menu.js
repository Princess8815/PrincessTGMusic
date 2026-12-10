// One menu per inventory dialog. It never changes equipment until the action is chosen.
export function bindTouchContext(button){
 let timer=null,point=null,suppressUntil=0;
 const cancel=()=>{clearTimeout(timer);timer=null;point=null;};
 button.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;cancel();point={id:e.pointerId,x:e.clientX,y:e.clientY};timer=setTimeout(()=>{if(!point||!button.isConnected)return;const {x,y}=point;cancel();suppressUntil=performance.now()+800;button.dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:x,clientY:y}));},500);});
 button.addEventListener("pointermove",e=>{if(point&&e.pointerId===point.id&&Math.hypot(e.clientX-point.x,e.clientY-point.y)>10)cancel();});
 for(const name of ["pointerup","pointercancel","pointerleave","lostpointercapture"])button.addEventListener(name,cancel);
 button.addEventListener("contextmenu",e=>{if(!e.isTrusted)return;if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();return;}if(point){cancel();suppressUntil=performance.now()+800;}},true);
 button.addEventListener("click",e=>{if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
}
export class ItemContextMenu{
 constructor(dialog,tooltip,menuId="rpg-item-context"){
  this.dialog=dialog;this.tooltip=tooltip;this.menu=document.getElementById(menuId);this.target=null;
  dialog.addEventListener("pointerdown",e=>{if(!this.menu.contains(e.target))this.close();},true);
  dialog.addEventListener("keydown",e=>{if(e.key==="Escape"&&this.target){e.preventDefault();e.stopImmediatePropagation();this.close(true);}},true);
  dialog.addEventListener("cancel",e=>{if(this.target){e.preventDefault();this.close(true);}});
  dialog.addEventListener("close",()=>this.close());
  dialog.addEventListener("scroll",e=>{if(!this.menu.contains(e.target)&&!this.menu.contains(document.activeElement))this.close();},true);
  window.addEventListener("resize",()=>this.close());
 }
 bind(button,label,action){
  bindTouchContext(button);
  button.setAttribute("aria-haspopup","menu");
  button.addEventListener("contextmenu",e=>{if(!this.dialog.open)return;e.preventDefault();this.open(button,label,action,e.clientX,e.clientY);});
  button.addEventListener("keydown",e=>{if(e.key==="ContextMenu"||(e.shiftKey&&e.key==="F10")){e.preventDefault();e.stopPropagation();const rect=button.getBoundingClientRect();this.open(button,label,action,rect.left,rect.bottom);}});
 }
 open(target,label,action,x,y){
  if(!target.isConnected||!this.dialog.open)return;
  this.close();this.tooltip.hide();this.target=target;
  const actions=Array.isArray(label)?label:[{label,action}];
  const buttons=actions.map(item=>{const button=document.createElement("button");button.type="button";button.setAttribute("role","menuitem");button.textContent=item.label;button.addEventListener("click",()=>{if(this.target!==target||!target.isConnected)return;this.close();item.action();});return button;});
  this.menu.replaceChildren(...buttons);this.menu.hidden=false;
  const rect=target.getBoundingClientRect();if(x===0&&y===0){x=rect.left;y=rect.bottom;}
  this.menu.style.left=Math.max(8,Math.min(x,innerWidth-this.menu.offsetWidth-8))+"px";
  this.menu.style.top=Math.max(8,Math.min(y,innerHeight-this.menu.offsetHeight-8))+"px";
  buttons[0]?.focus({preventScroll:true});
 }
 close(restoreFocus=false){
  const target=this.target;this.target=null;this.menu.hidden=true;this.menu.replaceChildren();
  if(restoreFocus&&target?.isConnected)target.focus({preventScroll:true});
 }
}
