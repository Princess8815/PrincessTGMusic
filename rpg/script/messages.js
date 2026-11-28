import {calendarAt,validGameTime} from "./calendar.js";
export const MESSAGE_LIMIT=100;
const kinds=["system","dialogue"];
export function sanitizeMessages(entries){
 if(!Array.isArray(entries))return [];
 return entries.filter(e=>e&&kinds.includes(e.kind)&&typeof e.text==="string"&&e.text.trim()&&validGameTime(e.minute)).slice(-MESSAGE_LIMIT).map(e=>({kind:e.kind,text:e.text.slice(0,500),minute:e.minute,read:e.read===true}));
}
export class MessageCenter{
 constructor(game){
  this.game=game;this.entries=[];this.filter="all";
  this.dialog=document.getElementById("messages-dialog");this.list=document.getElementById("rpg-message-list");this.count=document.getElementById("rpg-message-count");this.button=document.getElementById("open-messages");this.select=document.getElementById("rpg-message-filter");
  this.button.addEventListener("click",()=>this.toggle());document.getElementById("close-messages").addEventListener("click",()=>this.close());
  this.select.addEventListener("change",()=>{this.filter=this.select.value;this.render();});
  document.getElementById("rpg-mark-read").addEventListener("click",()=>{for(const e of this.entries)e.read=true;this.render();});
  this.dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});
 }
 restore(entries){this.entries=sanitizeMessages(entries);this.updateCount();}
 snapshot(){return sanitizeMessages(this.entries);}
 add(text,kind="system"){
  if(!this.game.clock||typeof text!=="string"||!text.trim())return;
  const last=this.entries.at(-1);
  if(last?.text===text&&last.kind===kind&&last.minute===this.game.clock.minutes)return;
  this.entries.push({kind,text:text.slice(0,500),minute:this.game.clock.minutes,read:this.dialog.open});
  if(this.entries.length>MESSAGE_LIMIT)this.entries.shift();
  if(this.dialog.open)this.render();else this.updateCount();
 }
 updateCount(){const n=this.entries.filter(e=>!e.read).length;this.count.textContent=n>99?"99+":String(n);this.count.hidden=!n;this.button.setAttribute("aria-label","Messages (J), "+n+" unread");}
 toggle(){
  if(!this.game.active||!this.game.world||document.querySelector("dialog[open]:not(#messages-dialog)"))return;
  this.game.clearKeys();if(this.dialog.open){this.close();return;}this.filter="all";this.select.value="all";this.render();this.dialog.showModal();
 }
 close(){if(this.dialog.open)this.dialog.close();}
 render(){
  const entries=this.entries.filter(e=>this.filter==="all"||e.kind===this.filter).slice().reverse();
  this.list.replaceChildren();
  if(!entries.length){const p=document.createElement("p");p.className="rpg-message-empty";p.textContent="No messages in this category yet.";this.list.append(p);}
  for(const entry of entries){
   const li=document.createElement("li"),head=document.createElement("div"),type=document.createElement("strong"),time=document.createElement("span"),body=document.createElement("p");
   head.className="rpg-message-meta";type.textContent=entry.kind==="dialogue"?"Conversation":"Game";if(!entry.read)li.classList.add("unread");
   const d=calendarAt(entry.minute);time.textContent=d.month+" "+d.date+", "+d.year+" · "+d.time;body.textContent=entry.text;
   head.append(type,time);li.append(head,body);this.list.append(li);
  }
  this.updateCount();
 }
}
