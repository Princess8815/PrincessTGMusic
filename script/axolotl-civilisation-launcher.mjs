
import {createPadReader} from "./axolotl-civilisation-controller.mjs?v=4";

const root=document.querySelector("#civ-launcher");
const options=[...root.querySelectorAll("[data-server]")];
const status=root.querySelector("[data-server-status]");
for(const option of options){
  if(option.getAttribute("aria-disabled")!=="true")continue;
  option.addEventListener("click",()=>{
    status.hidden=false;
    status.textContent=option.dataset.server==="noStore"
      ?"Server 3 is locked. Its $2 entry is not available yet."
      :"Server 2 is locked until multiplayer opens.";
  });
}
if(navigator.getGamepads){
  const read=createPadReader();
  const leave=()=>delete root.dataset.controller;
  root.addEventListener("pointerdown",leave);
  root.addEventListener("keydown",leave);
  function frame(time){
    requestAnimationFrame(frame);
    if(document.hidden||!document.hasFocus()){read(null,time);return;}
    let pad;
    try{pad=[...navigator.getGamepads()].find(p=>p?.connected&&p.mapping==="standard");}catch{return;}
    const action=read(pad,time);
    if(!action)return;
    const active=document.activeElement;
    if(!root.contains(active)&&active?.matches("a,button,input,select,textarea,[tabindex]"))return;
    const index=options.indexOf(active);
    root.dataset.controller="";
    if(action==="back"){root.querySelector("header a").focus();return;}
    if(action==="activate"){
      if(index<0)options[0].focus();else active.click();
      return;
    }
    if(["up","down","left","right"].includes(action)){
      const step=action==="right"||action==="down"?1:-1;
      options[index<0?0:(index+step+options.length)%options.length].focus();
    }
  }
  requestAnimationFrame(frame);
}
