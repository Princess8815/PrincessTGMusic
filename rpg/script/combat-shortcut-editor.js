import {mountCombatSlotRow} from "./combat-slot-editor.js?v=ten-bar-slots-1";
const slotNames={manualFood:"Food",equip1:"Equip 1",equip2:"Equip 2"};
const same=(a,b)=>a?.bar===b.bar&&a?.slot===b.slot;
const node=(tag,content,cls)=>{const el=document.createElement(tag);el.textContent=content??"";if(cls)el.className=cls;return el;};
export function mountCombatShortcutEditor(game,root=document.getElementById("inventory-combat-bars")){
 if(!root)return null;
 const {combatLoadouts:bars,inventory}=game;
 const title=node("h3","Combat bars"),toolbar=node("div","","shortcut-editor-toolbar"),tabs=node("nav","","spellbook-bar-preview"),
  grid=node("div","","inventory-bar combat-slot-editor"),message=node("p","","shortcut-editor-status");
 grid.id="inventory-combat-slots";grid.setAttribute("role","group");grid.setAttribute("aria-label","Edit combat bar, ten slots");
 tabs.setAttribute("aria-label","Combat bars");
 message.role="status";
 const modes=[["assign","Assign selected item"],["move","Move / swap"],["clear","Clear slot"]];
 let mode="assign",source=null,chosen=null,style=bars.currentStyle(),bar=bars.settings(style).activeBar;
 const modeButtons=modes.map(([id,label])=>{
  const button=node("button",label);button.type="button";
  button.addEventListener("click",()=>{mode=id;source=null;describe();refresh();});toolbar.append(button);return [id,button];
 });
 const barButtons=Array.from({length:3},(_,i)=>{
  const button=node("button","Bar "+(i+1));button.type="button";
  button.addEventListener("click",()=>{bar=i;chosen=null;refresh();});tabs.append(button);return button;
 });
 const slotRow=mountCombatSlotRow(grid,choose);
 root.replaceChildren(title,tabs,grid,toolbar,message);
 function describe(){
  message.textContent=mode==="move"?(source?"Choose a destination on this or another bar.":"Choose a shortcut to move."):mode==="clear"?"Choose a shortcut to clear. Your item stays in your bag.":"Select food or equipment in inventory, then click any combat slot.";
 }
 function choose(slot){
  const entry=bars.settings(style).bars[bar].slots[slot],target={bar,slot};
  chosen=slot;
  if(mode==="assign"){
   message.textContent=bars.assignCombatItem(inventory.inspected,bar,slot,style)?"Shortcut assigned. The item is still in your bag.":"Select food or equipment in your bag first.";
  }else if(mode==="clear"){
   if(entry&&bars.setCombatSlot(bar,slot,null,style))message.textContent="Shortcut cleared.";
  }else if(!source){
   if(entry)source=target;describe();
  }else if(same(source,target)){
   source=null;describe();
  }else if(bars.moveCombatSlot(source,target,style)){
   source=null;message.textContent="Shortcuts rearranged. Nothing moved in your bag.";
  }
  refresh();
 }
 function refresh(){
  if(style!==bars.currentStyle()){style=bars.currentStyle();source=null;bar=bars.settings(style).activeBar;describe();}
  const row=bars.settings(style);
  title.textContent="Combat bars · "+style[0].toUpperCase()+style.slice(1);
  for(const [key,button] of modeButtons)button.setAttribute("aria-pressed",String(mode===key));
  barButtons.forEach((button,i)=>{
   button.setAttribute("aria-pressed",String(i===bar));button.textContent="Bar "+(i+1)+(i===row.activeBar?" · Active":"");
  });
  slotRow.render(bars.combatHotbarEntries(style,bar),{selected:chosen,source:source?.bar===bar?source.slot:null});
 }
 inventory.onInspection=refresh;
 inventory.onCombatItemActions=(index,item,id)=>Object.keys(slotNames).filter(key=>bars.canAssignItem(index,key)).map(key=>({
   label:"Assign "+slotNames[key]+" to Bar "+(bar+1),
   action:()=>{if(inventory.slots[index]?.id!==id)return;const result=bars.assignItem(index,key,bar,style);message.textContent=result.reason;refresh();}
 }));
 const reset=()=>{style=bars.currentStyle();source=null;chosen=null;bar=bars.settings().activeBar;mode="assign";describe();refresh();};
 inventory.onOpen=reset;
 inventory.dialog.addEventListener("close",reset);
 describe();refresh();return {refresh};
}
