import {itemArtUrl} from "./item-art.js";
import {HOTBAR_SLOTS} from "./inventory-capacity.js";

export function mountCombatSlotRow(root,onChoose){
 const cells=Array.from({length:HOTBAR_SLOTS},(_,i)=>{
  const button=document.createElement("button");button.type="button";button.className="inventory-slot combat-editor-slot";
  button.dataset.controllerKey=root.id+":"+i;button.dataset.editorSlot=String(i);
  const number=document.createElement("span");number.className="slot-number";number.textContent=String((i+1)%HOTBAR_SLOTS);
  const icon=document.createElement("span");icon.className="slot-icon";icon.setAttribute("aria-hidden","true");
  button.append(number,icon);button.addEventListener("click",()=>onChoose(i));return {button,icon,art:null};
 });
 root.replaceChildren(...cells.map(cell=>cell.button));
 return {cells,focus(i){cells[i]?.button.focus();},render(entries,{selected=null,source=null}={}){
  for(const [i,{button,icon}] of cells.entries()){
   const entry=entries[i],item=entry?.item,file=item?.iconAsset||item?.albumArt?itemArtUrl(item,import.meta.url):null;
   const art=file??item?.icon??entry?.icon??"";
   if(cells[i].art!==art){
    cells[i].art=art;
    if(file){
     const img=document.createElement("img");img.alt="";img.src=file;img.addEventListener("error",()=>{if(cells[i].art===art)icon.textContent=item?.icon??entry?.icon??"";},{once:true});icon.replaceChildren(img);
    }else icon.textContent=art;
   }
   const label="Slot "+String((i+1)%HOTBAR_SLOTS)+": "+(entry?.name??"Empty")+(source===i?" · Moving":"");
   if(button.title!==label){button.title=label;button.setAttribute("aria-label",label);}
   button.classList.toggle("selected",i===selected);button.classList.toggle("combat-editor-moving",i===source);
   button.classList.toggle("combat-editor-unavailable",Boolean(entry?.unavailable));
   button.setAttribute("aria-pressed",String(i===selected));
  }
 }};
}
