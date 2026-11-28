import {ItemTooltip,statSections,appendStatSection} from "./equipment-stats.js";
import {ItemContextMenu} from "./item-context-menu.js";
// The hotbar is row 1 of the same inventory, not a separate container.
export const HOTBAR_SLOTS=10;
export const EXTRA_ROWS=2;
export const SLOT_COUNT=HOTBAR_SLOTS*(1+EXTRA_ROWS);
export const STARTING_SLOTS=HOTBAR_SLOTS;
export class Inventory {
  constructor(element,label,items,onSelect) {
    this.element=element;this.label=label;this.items=items;this.onSelect=onSelect;
    this.slots=Array(SLOT_COUNT).fill(null);
    this.unlockedSlots=STARTING_SLOTS;this.selected=0;this.inspected=0;
    this.dialog=document.getElementById("inventory-dialog");
    this.grid=document.getElementById("inventory-grid");
    this.capacityLabel=document.getElementById("inventory-capacity");
    this.detail=document.getElementById("inventory-detail");this.tooltip=new ItemTooltip(this.dialog);this.contextMenu=new ItemContextMenu(this.dialog,this.tooltip);this.equipButton=document.getElementById("equip-inventory-item");this.stats=document.getElementById("inventory-item-stats");
    this.render();
  }
  isUnlocked(index) {
    return Number.isInteger(index)&&index>=0&&index<this.unlockedSlots;
  }
  // Reserved for future progression. Each expansion unlocks a full row.
  unlockNextRow() {
    if(this.unlockedSlots>=SLOT_COUNT)return false;
    this.unlockedSlots=Math.min(SLOT_COUNT,this.unlockedSlots+HOTBAR_SLOTS);
    this.render();return true;
  }
  count(id){return this.slots.slice(0,this.unlockedSlots).reduce((n,s)=>n+(s?.id===id?s.quantity:0),0);}
  stackLimit(id){const item=this.items[id];return !item?1:["wood","stone"].includes(id)?99:["Tool","Weapon","Armor","Ammo","Material","Ore","Fuel","Bar","Forage","Supply","Food"].includes(item.category)?1:(item.maxStack??99);}
  capacityFor(id){const limit=this.stackLimit(id);return this.slots.slice(0,this.unlockedSlots).reduce((n,s)=>n+(!s?limit:s.id===id?Math.max(0,limit-s.quantity):0),0);}
  canExchange(cost,outputs){return this.exchange(cost,outputs,false);}
  exchange(cost,outputs,commit=true){
    const original=structuredClone(this.slots);const counts=new Map();for(const {id,quantity} of cost)counts.set(id,(counts.get(id)??0)+quantity);
    if([...counts].some(([id,n])=>!Number.isInteger(n)||n<1||this.count(id)<n))return false;
    for(const [id,n] of counts){let left=n;for(let i=0;i<this.unlockedSlots&&left;i++){const s=this.slots[i];if(s?.id!==id)continue;const take=Math.min(s.quantity,left);s.quantity-=take;left-=take;if(!s.quantity)this.slots[i]=null;}}
    for(const {id,quantity} of outputs)if(!this.add(id,quantity,false)){this.slots=original;if(commit)this.render();return false;}
    if(!commit)this.slots=original;else this.render();return true;
  }
  // Only unlocked slots contribute to capacity; insertion remains all-or-nothing.
  add(id,quantity=1,render=true) {
    if(!this.items[id]||!Number.isInteger(quantity)||quantity<=0)return false;
    const limit=this.stackLimit(id);
    const capacity=this.slots.slice(0,this.unlockedSlots).reduce((n,s)=>n+(!s?limit:s.id===id?Math.max(0,limit-s.quantity):0),0);
    if(capacity<quantity)return false;
    let remaining=quantity;
    for(let i=0;i<this.unlockedSlots&&remaining>0;i++){
      const slot=this.slots[i];
      if(slot?.id!==id)continue;
      const take=Math.min(Math.max(0,limit-slot.quantity),remaining);
      slot.quantity+=take;remaining-=take;
    }
    for(let i=0;i<this.unlockedSlots&&remaining>0;i++){
      if(this.slots[i])continue;
      const take=Math.min(limit,remaining);
      this.slots[i]={id,quantity:take};remaining-=take;
    }
    if(render)this.render();return true;
  }
  select(index) {
    if(!this.isUnlocked(index)||index>=HOTBAR_SLOTS)return false;
    this.selected=index;this.inspected=index;this.updateSelection();this.onSelect?.();return true;
  }
  updateSelection(){
    for(const [parent,selected] of [[this.element,this.selected],[this.grid,this.inspected]])for(const [index,button] of [...parent.children].entries()){
      const active=this.isUnlocked(index)&&index===selected;button.classList.toggle("selected",active);button.setAttribute("aria-pressed",String(active));
    }
    this.label.textContent=this.describe(this.selected)==="Empty"?"Empty slot":this.describe(this.selected);
    this.renderInspection();
  }
  describe(index) {
    if(!this.isUnlocked(index))return "Locked";
    const slot=this.slots[index];
    return slot?this.items[slot.id].name+" ×"+slot.quantity:"Empty";
  }
  inspect(index) {
    if(!this.isUnlocked(index))return;
    if(index<HOTBAR_SLOTS){this.select(index);return;}
    this.inspected=index;this.updateSelection();
  }
  open() {
    this.inspected=this.selected;
    this.render();
    if(!this.dialog.open)this.dialog.showModal();
  }
  makeSlot(index,expanded=false) {
    const slot=this.slots[index],locked=!this.isUnlocked(index);
    const button=document.createElement("button");
    button.type="button";button.className="inventory-slot";
    button.classList.toggle("locked",locked);
    const active=!locked&&index===(expanded?this.inspected:this.selected);
    button.classList.toggle("selected",active);
    button.setAttribute("aria-pressed",String(active));
    const number=document.createElement("span");number.className="slot-number";
    number.textContent=expanded?String(index+1):(this.hotbarLabel?.(index)??String((index+1)%10));
    button.append(number);
    if(locked){
      const lock=document.createElement("span");lock.className="inventory-lock";lock.setAttribute("aria-hidden","true");
      button.append(lock);button.disabled=true;
    }else if(slot){
      const icon=document.createElement("span");icon.className="slot-icon";const item=this.items[slot.id];icon.textContent=item.icon;icon.setAttribute("aria-hidden","true");
      if(item.category==="Bar"&&item.iconAsset){const img=document.createElement("img");img.src=new URL("../"+item.iconAsset,import.meta.url).href;img.alt="";img.addEventListener("error",()=>{icon.textContent=item.icon;},{once:true});icon.replaceChildren(img);}
      const count=document.createElement("span");count.className="slot-count";count.textContent=slot.quantity;
      button.append(icon,count);
    }
    const description=this.describe(index);
    if(!expanded||!slot)button.title=description;if(expanded&&slot)this.tooltip.bind(button,this.items[slot.id],slot.quantity);button.setAttribute("aria-label","Slot "+(index+1)+": "+description);
    button.addEventListener("click",()=>expanded?this.inspect(index):this.select(index));
    if(expanded&&slot&&this.items[slot.id].equipmentSlot){
      const equip=()=>{if(this.slots[index]?.id!==slot.id)return;this.inspect(index);this.equipButton.click();};
      button.addEventListener("dblclick",equip);
      this.contextMenu.bind(button,"Equip "+this.items[slot.id].name,equip);
    }
    if(expanded&&slot&&this.items[slot.id].heal){const item=this.items[slot.id];this.contextMenu.bind(button,[{label:"Eat "+item.name,action:()=>{if(this.slots[index]?.id===slot.id)this.onEat?.(index);}},{label:"Assign to quick eat",action:()=>this.onQuickFood?.(slot.id)}]);}
    return button;
  }
  render(){
    this.contextMenu?.close();this.tooltip?.hide();
    this.element.replaceChildren(...Array.from({length:HOTBAR_SLOTS},(_,i)=>this.makeSlot(i)));
    this.label.textContent=this.describe(this.selected)==="Empty"?"Empty slot":this.describe(this.selected);
    this.grid.replaceChildren(...Array.from({length:SLOT_COUNT},(_,i)=>this.makeSlot(i,true)));
    this.capacityLabel.textContent=this.unlockedSlots+" / "+SLOT_COUNT+" slots unlocked";
    this.renderInspection();
  }
  renderInspection(){
    const inspected=this.slots[this.inspected],item=inspected?this.items[inspected.id]:null;
    this.detail.textContent="Slot "+(this.inspected+1)+": "+this.describe(this.inspected);
    this.equipButton.disabled=!item?.equipmentSlot;this.equipButton.textContent=item?.equipmentSlot?"Equip "+item.name:"Equip selected item";
    this.stats.replaceChildren();if(item)for(const section of statSections(item))appendStatSection(this.stats,section.name,section.fields);
  }
}
