import {COMBAT_ITEM_SLOTS} from "./combat-loadouts.js?v=bar-items-1";
import {magicSpell} from "./magic.js";
const slotNames={manualFood:"Food",equip1:"Equip 1",equip2:"Equip 2"};
const same=(a,b)=>a?.bar===b.bar&&a?.key===b.key;
const node=(tag,content,cls)=>{const el=document.createElement(tag);el.textContent=content??"";if(cls)el.className=cls;return el;};
export function mountCombatShortcutEditor(game,root=document.getElementById("inventory-combat-bars")){
 if(!root)return null;
 const {combatLoadouts:bars,inventory}=game;
 const title=node("h3","Combat bars"),toolbar=node("div","","shortcut-editor-toolbar"),list=node("div","","shortcut-editor-list"),
  message=node("p","","shortcut-editor-status");
 message.role="status";
 const modes=[["assign","Assign selected item"],["move","Move / swap"],["clear","Clear slot"]];
 let mode="assign",source=null,style=bars.currentStyle();
 const modeButtons=modes.map(([id,label])=>{
  const button=node("button",label);button.type="button";
  button.addEventListener("click",()=>{mode=id;source=null;describe();refresh();});
  toolbar.append(button);return [id,button];
 });
 const rows=Array.from({length:3},(_,bar)=>{
  const row=node("div","","shortcut-editor-row"),number=node("strong","Bar "+(bar+1)),spell=node("small","","shortcut-editor-spell");
  row.append(number,spell);
  const buttons=COMBAT_ITEM_SLOTS.map(key=>{
   const button=node("button");button.type="button";button.dataset.controllerKey="combat-bar:"+bar+":"+key;
   button.addEventListener("click",()=>choose({bar,key}));row.append(button);return button;
  });
  list.append(row);return {row,number,spell,buttons};
 });
 root.replaceChildren(title,toolbar,list,message);
 function describe(){
  message.textContent=mode==="move"?(source?"Choose a matching slot to move or swap with.":"Choose the assigned shortcut you want to move."):mode==="clear"?"Choose the shortcut to clear. Your item stays in your bag.":"Choose a food or gear item below, then choose its shortcut above.";
 }
 function choose(target){
  const {bar,key}=target;
  if(style!==bars.currentStyle()){style=bars.currentStyle();source=null;}
  if(mode==="assign"){
   const result=bars.assignItem(inventory.inspected,key,bar,style);message.textContent=result.reason;
  }else if(mode==="clear"){
   if(bars.setItemShortcut(bar,key,null,style))message.textContent=slotNames[key]+" cleared from Bar "+(bar+1)+".";
  }else if(!source){
   if(!bars.settings(style).bars[bar][key])return;
   source=target;describe();
  }else if(same(source,target)){
   source=null;describe();
  }else if(bars.moveItemShortcut(source,target,style)){
   source=null;message.textContent="Shortcuts rearranged. Nothing moved in your bag.";
  }else message.textContent="Food can only move to another Food slot. Equip shortcuts can swap with either Equip slot.";
  refresh();
 }
 function refresh(){
  if(style!==bars.currentStyle()){style=bars.currentStyle();source=null;describe();}
  const row=bars.settings(style),busy=Boolean(inventory.isBusy?.());
  title.textContent="Combat bars · "+style[0].toUpperCase()+style.slice(1);
  for(const [key,button] of modeButtons)button.setAttribute("aria-pressed",String(mode===key));
  rows.forEach(({row:el,number,spell,buttons},bar)=>{
   const data=row.bars[bar],active=bar===row.activeBar;
   number.textContent="Bar "+(bar+1)+(active?" · Active":"");el.classList.toggle("shortcut-current",active);
   spell.hidden=style!=="magic";spell.textContent=magicSpell(data.manualSpell)?.name??"No spell";
   buttons.forEach((button,i)=>{
    const key=COMBAT_ITEM_SLOTS[i],value=data[key],name=value&&(game.world.items[value]?.name??value);
    const state=key==="manualFood"?{index:bars.foodIndex(value)}:bars.equipmentShortcutState(value);
    button.textContent=slotNames[key]+" · "+(name??"Empty")+(state.equipped?" ✓":"");
    button.classList.toggle("shortcut-unavailable",Boolean(value)&&state.index<0&&!state.equipped);
    button.title=state.equipped?"Already equipped":value&&state.index<0?"Item not available to use; the shortcut is still saved":slotNames[key];
    button.setAttribute("aria-pressed",String(same(source,{bar,key})));
    button.disabled=busy||(mode==="assign"?!bars.canAssignItem(inventory.inspected,key):mode==="clear"?!value:!source?!value:(source.key==="manualFood")!==(key==="manualFood"));
   });
  });
 }
 inventory.onInspection=refresh;
 inventory.onCombatItemActions=(index,item,id)=>{
  const row=bars.settings();
  return COMBAT_ITEM_SLOTS.filter(key=>bars.canAssignItem(index,key)).map(key=>({
   label:"Assign "+slotNames[key]+" to Bar "+(row.activeBar+1),
   action:()=>{if(inventory.slots[index]?.id!==id)return;const result=bars.assignItem(index,key);message.textContent=result.reason;refresh();}
  }));
 };
 inventory.dialog.addEventListener("close",()=>{source=null;mode="assign";describe();});
 describe();refresh();return {refresh};
}
