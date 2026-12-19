import {itemArtUrl} from "./item-art.js";
import {moonlightArtIcon} from "./moonlight-claw-catalog.js";
import {cropItemIcon} from "./crop-item-icons.js";
import {ItemTooltip,statSections,appendStatSection} from "./equipment-stats.js";
import {seedDescription} from "./seed-info.js";
import {ItemContextMenu,bindTouchContext} from "./item-context-menu.js";
import {stackLimit} from "./item-stacking.js";
import {isEdibleFood} from "./food.js";
import {HOTBAR_SLOTS,INVENTORY_MAX,INVENTORY_PAGE,inventoryPrice} from "./inventory-capacity.js";
export {HOTBAR_SLOTS};
export const EXTRA_ROWS=9;
export const SLOT_COUNT=INVENTORY_MAX;
export const STARTING_SLOTS=HOTBAR_SLOTS;
// Rotate complete unlocked rows, including empty positions. The actual first
// ten slots remain the hotbar, so existing saves and all item users agree.
export function rotateHotbarRows(slots,unlockedSlots){
 if(!Number.isInteger(unlockedSlots)||unlockedSlots<2*HOTBAR_SLOTS||unlockedSlots>slots.length||unlockedSlots%HOTBAR_SLOTS!==0)return false;
 const first=slots.slice(0,HOTBAR_SLOTS);
 for(let i=0;i<unlockedSlots-HOTBAR_SLOTS;i++)slots[i]=slots[i+HOTBAR_SLOTS];
 for(let i=0;i<HOTBAR_SLOTS;i++)slots[unlockedSlots-HOTBAR_SLOTS+i]=first[i];
 return true;
}
// Explicit sorting never runs as a side effect of a transfer.
export function inventoryType(id,item){
 if(item.equipmentSlot?.startsWith("fishing_")||item.fishingMethod||item.toolType==="fishing_rod")return "Fishing";
 if(item.category==="Weapon"||item.toolType==="sword")return "Weapons";
 if(item.category==="Armor")return "Armor";
 if(item.category==="Ammo"||/arrow|bow_string|_bow_u/.test(id))return "Archery";
 if(item.category==="Tool")return "Tools";
 if(item.category==="Seed"||id.endsWith("_seed"))return "Seeds";
 if(item.category==="Food")return "Food";
 if(item.category==="Ore"||["stone","coal"].includes(id))return "Ores";
 if(item.category==="Bar")return "Bars";
 if(id==="wood"||id.endsWith("_log")||id.endsWith("_plank"))return "Wood";
 if(item.category==="Material"||item.category==="Supply")return "Materials";
 return "Other";
}
export const INVENTORY_TYPES=["Weapons","Armor","Archery","Tools","Fishing","Food","Seeds","Ores","Bars","Wood","Materials","Other"];
export function sortedInventory(slots,items,unlocked,start=0){
 const entries=slots.slice(start,unlocked).filter(Boolean);
 entries.sort((a,b)=>INVENTORY_TYPES.indexOf(inventoryType(a.id,items[a.id]??{}))-INVENTORY_TYPES.indexOf(inventoryType(b.id,items[b.id]??{}))||String(items[a.id]?.name??a.id).localeCompare(String(items[b.id]?.name??b.id))||a.id.localeCompare(b.id));
 return [...slots.slice(0,start),...entries,...Array(Math.max(0,unlocked-start-entries.length)).fill(null),...slots.slice(unlocked)];
}
export class Inventory {
  constructor(element,label,items,onSelect) {
    this.element=element;this.label=label;this.items=items;this.onSelect=onSelect;
    this.slots=Array(SLOT_COUNT).fill(null);this.coins=0;
    this.unlockedSlots=STARTING_SLOTS;this.selected=0;this.inspected=0;this.page=0;
    this.dialog=document.getElementById("inventory-dialog");
    this.grid=document.getElementById("inventory-grid");
    this.capacityLabel=document.getElementById("inventory-capacity");
    this.detail=document.getElementById("inventory-detail");this.tooltip=new ItemTooltip(this.dialog);this.contextMenu=new ItemContextMenu(this.dialog,this.tooltip);this.equipButton=document.getElementById("equip-inventory-item");this.stats=document.getElementById("inventory-item-stats");
    this.pages=document.getElementById("inventory-pages");this.upgrade=document.getElementById("inventory-upgrade");this.upgrade.onclick=()=>this.onUpgrade?.();this.sortButton=document.getElementById("inventory-sort");this.sortButton.onclick=()=>this.sortByType();this.keepHotbar=document.getElementById("inventory-keep-hotbar");this.tabButtons=[...this.dialog.querySelectorAll("[data-inventory-tab]")];this.tabButtons.forEach(b=>b.onclick=()=>this.setTab(b.dataset.inventoryTab));this.setTab("items");this.render();
  }
  setTab(tab){
    this.tab=tab==="equipment"?"equipment":"items";
    this.contextMenu?.close();this.tooltip?.hide();
    for(const b of this.tabButtons)b.setAttribute("aria-pressed",String(b.dataset.inventoryTab===this.tab));
    for(const panel of this.dialog.querySelectorAll("[data-inventory-panel]"))panel.hidden=panel.dataset.inventoryPanel!==this.tab;
    this.dialog.scrollTop=0;this.onTab?.(this.tab);
  }
  sortByType(){
    if(this.isBusy?.())return false;
    this.slots=sortedInventory(this.slots,this.items,this.unlockedSlots,this.keepHotbar.checked?Math.min(HOTBAR_SLOTS,this.unlockedSlots):0);
    this.render();this.onFeedback?.("Inventory sorted by type.");return true;
  }
  exchangeSlot(index,quantity,outputs=[]){
    const entry=this.slots[index];if(!this.isUnlocked(index)||!entry||!Number.isInteger(quantity)||quantity<1||quantity>entry.quantity)return false;
    const original=structuredClone(this.slots),coins=this.coins;
    entry.quantity-=quantity;if(!entry.quantity)this.slots[index]=null;
    for(const out of outputs)if(!this.add(out.id,out.quantity,false)){this.slots=original;this.coins=coins;this.render();return false;}
    this.render();return true;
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
  count(id){if(id==="coin")return this.coins;return this.slots.slice(0,this.unlockedSlots).reduce((n,s)=>n+(s?.id===id?s.quantity:0),0);}
  stackLimit(id){return stackLimit(id,this.items[id]);}
  capacityFor(id){if(id==="coin")return Math.max(0,1000000000-this.coins);const limit=this.stackLimit(id);return this.slots.slice(0,this.unlockedSlots).reduce((n,s)=>n+(!s?limit:s.id===id?Math.max(0,limit-s.quantity):0),0);}
  canExchange(cost,outputs){return this.exchange(cost,outputs,false);}
  exchange(cost,outputs,commit=true){
    const original=structuredClone(this.slots),originalCoins=this.coins;const counts=new Map();for(const {id,quantity} of cost)counts.set(id,(counts.get(id)??0)+quantity);
    if([...counts].some(([id,n])=>!Number.isInteger(n)||n<1||this.count(id)<n))return false;
    for(const [id,n] of counts){if(id==="coin"){this.coins-=n;continue;}let left=n;for(let i=0;i<this.unlockedSlots&&left;i++){const s=this.slots[i];if(s?.id!==id)continue;const take=Math.min(s.quantity,left);s.quantity-=take;left-=take;if(!s.quantity)this.slots[i]=null;}}
    for(const {id,quantity} of outputs)if(!this.add(id,quantity,false)){this.slots=original;this.coins=originalCoins;if(commit)this.render();return false;}
    if(!commit){this.slots=original;this.coins=originalCoins;}else this.render();return true;
  }
  // Only unlocked slots contribute to capacity; insertion remains all-or-nothing.
  add(id,quantity=1,render=true) {
    if(!this.items[id]||!Number.isInteger(quantity)||quantity<=0)return false;
    if(id==="coin"){if(quantity>this.capacityFor(id))return false;this.coins+=quantity;if(render)this.render();return true;}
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
  // A partially eaten meal stays in the selected slot whenever possible.
  consumeBite(index,id,next){
    if(!this.isUnlocked(index)||this.slots[index]?.id!==id||!this.items[next])return false;
    const slot=this.slots[index];
    if(slot.quantity===1){this.slots[index]={id:next,quantity:1};this.render();return true;}
    const before=structuredClone(this.slots);
    if(!this.consumeSlot(index,id,false)||!this.add(next,1,false)){this.slots=before;this.render();return false;}
    this.render();return true;
  }
  // Consume exactly the chosen slot, then replenish it with the same item from the backpack.
  consumeSlot(index,id,refill=true){
    if(!this.isUnlocked(index)||this.slots[index]?.id!==id||this.slots[index].quantity<1)return false;
    if(--this.slots[index].quantity===0){this.slots[index]=null;if(refill&&index<HOTBAR_SLOTS){const source=this.slots.findIndex((s,i)=>i>=HOTBAR_SLOTS&&i<this.unlockedSlots&&s?.id===id);if(source>=0){this.slots[index]=this.slots[source];this.slots[source]=null;}}}
    this.render();return true;
  }
  select(index) {
    if(!this.isUnlocked(index)||index>=HOTBAR_SLOTS)return false;
    this.selected=index;this.inspected=index;this.updateSelection();this.onSelect?.();return true;
  }
  updateSelection(){
    for(const [parent,selected] of [[this.element,this.selected],[this.grid,this.inspected]])for(const [index,button] of [...parent.children].entries()){
      const slotIndex=Number(button.dataset.slotIndex??index);const active=this.isUnlocked(slotIndex)&&slotIndex===selected;button.classList.toggle("selected",active);button.setAttribute("aria-pressed",String(active));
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
    this.inspected=this.selected;this.page=0;this.setTab("items");
    this.render();
    if(!this.dialog.open){this.dialog.showModal();this.onOpen?.();}
  }
  setFarmContext(active){active=!!active;if(this.farmContext===active)return;this.farmContext=active;this.element.classList.toggle("hide-farm-items",!active);this.render();}
  makeSlot(index,expanded=false) {
    const slot=this.slots[index],locked=!this.isUnlocked(index);
    const button=document.createElement("button");
    button.type="button";button.className="inventory-slot";button.dataset.slotIndex=String(index);button.classList.toggle("hotbar-slot",expanded&&index<HOTBAR_SLOTS);
    button.classList.toggle("locked",locked);if(!expanded&&slot&&(["hoe","watering_can"].includes(this.items[slot.id]?.toolType)||slot.id.endsWith("_seed")))button.classList.add("farm-only-slot");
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
      const cropIcon=moonlightArtIcon(item.moonlightPlush)??cropItemIcon(slot.id);if(cropIcon)icon.replaceChildren(cropIcon);else if(item.iconAsset||item.albumArt){const img=document.createElement("img");img.referrerPolicy="no-referrer";img.src=itemArtUrl(item,import.meta.url);img.alt="";img.addEventListener("error",()=>{icon.textContent=item.icon;},{once:true});icon.replaceChildren(img);}
      const count=document.createElement("span");count.className="slot-count";count.textContent=slot.quantity;
      button.append(icon,count);if(expanded){const name=document.createElement("span");name.className="inventory-slot-name";name.textContent=item.name;button.append(name);}
    }
    const description=this.describe(index);
    const seed=slot?seedDescription(this.items[slot.id]):"";if(!expanded||!slot)button.title=description+(seed?"\n"+seed:"");if(expanded&&slot)this.tooltip.bind(button,this.items[slot.id],slot.quantity);button.setAttribute("aria-label","Slot "+(index+1)+": "+description+(seed?"\n"+seed:""));
    button.addEventListener("click",()=>expanded?this.inspect(index):this.select(index));
    if(expanded&&slot){
      const item=this.items[slot.id],actions=[];
      if(item.equipmentSlot&&!isEdibleFood(item)){const equip=()=>{if(this.slots[index]?.id!==slot.id)return;this.inspect(index);this.equipButton.click();};button.addEventListener("dblclick",equip);actions.push({label:"Equip "+item.name,action:equip});}
      if(item.arcaneLocator)actions.push({label:"Use "+item.name,action:()=>this.onUse?.(index)});
      if(slot.id==="bucket")actions.push({label:"Use bucket (seawater / owned cow)",action:()=>this.onUse?.(index)});
      if(slot.id==="combat_xp_lamp")actions.push({label:"Use Combat XP Lamp",action:()=>this.onUse?.(index)});
      if(item.heal||item.restoreStamina||item.deepConsumable||item.consumableCollectible)actions.push({label:"Consume "+item.name,action:()=>{if(this.slots[index]?.id===slot.id)this.onEat?.(index);}});
      actions.push(...(this.onCombatItemActions?.(index,item,slot.id)??[]));
      actions.push({label:index<HOTBAR_SLOTS?"Move out of hotbar":"Move to hotbar",action:()=>this.moveHotbar(index)});
      this.contextMenu.bind(button,actions);
    }
    if(!expanded&&slot)bindTouchContext(button);
    if(!expanded&&slot)button.addEventListener("contextmenu",event=>{event.preventDefault();if(this.isBusy?.())return;this.open();this.inspect(index);const target=this.grid.querySelector('[data-slot-index="'+index+'"]');if(target)this.contextMenu.open(target,[{label:"Move out of hotbar",action:()=>this.moveHotbar(index)}],null,event.clientX,event.clientY);});
    return button;
  }
  cycleHotbar(){
    if(this.isBusy?.()||!rotateHotbarRows(this.slots,this.unlockedSlots))return false;
    this.render();this.onSelect?.();return true;
  }
  moveHotbar(index){
    if(!this.isUnlocked(index)||!this.slots[index]||this.isBusy?.())return false;
    const from=this.slots[index],start=index<HOTBAR_SLOTS?HOTBAR_SLOTS:0,end=index<HOTBAR_SLOTS?this.unlockedSlots:HOTBAR_SLOTS;
    let dest=-1;for(let n=start;n<end;n++)if(this.slots[n]?.id===from.id&&this.slots[n].quantity+from.quantity<=this.stackLimit(from.id)){dest=n;break;}
    if(dest<0)for(let n=start;n<end;n++)if(!this.slots[n]){dest=n;break;}
    if(dest<0){this.onFeedback?.("No room in the destination. Free a slot first.");return false;}
    if(this.slots[dest])this.slots[dest].quantity+=from.quantity;else this.slots[dest]=from;
    this.slots[index]=null;this.inspected=index;this.render();return true;
  }
  render(){
    const pouch=document.getElementById("village-coin-pouch"),hud=document.getElementById("village-coin-hud");if(pouch)pouch.textContent=this.coins.toLocaleString()+" Village Coins";if(hud)hud.textContent="◈ "+this.coins.toLocaleString()+" Village Coins";
    this.contextMenu?.close();this.tooltip?.hide();
    this.element.replaceChildren(...Array.from({length:HOTBAR_SLOTS},(_,i)=>this.makeSlot(i)));
    this.label.textContent=this.describe(this.selected)==="Empty"?"Empty slot":this.describe(this.selected);
    const shown=Math.min(SLOT_COUNT,this.unlockedSlots+10),pageCount=Math.ceil(shown/INVENTORY_PAGE);this.page=Math.min(this.page,pageCount-1);
    this.grid.replaceChildren(...Array.from({length:Math.min(INVENTORY_PAGE,shown-this.page*INVENTORY_PAGE)},(_,n)=>this.makeSlot(this.page*INVENTORY_PAGE+n,true)));
    this.pages.replaceChildren(...Array.from({length:pageCount},(_,n)=>{const button=document.createElement("button");button.type="button";button.className="inventory-close";button.dataset.controllerKey="inventory-page:"+n;button.textContent="Page "+(n+1)+(n===0?" (Hotbar)":"");button.setAttribute("aria-pressed",String(n===this.page));button.onclick=()=>{this.page=n;this.render();};return button;}));
    this.capacityLabel.textContent=this.slots.slice(0,this.unlockedSlots).filter(Boolean).length+" / "+this.unlockedSlots+" used · "+SLOT_COUNT+" maximum";
    const price=inventoryPrice(this.unlockedSlots);this.upgrade.textContent=price===null?"Inventory fully unlocked":"Buy 10 slots · "+price.toLocaleString()+" Star Coins";this.upgrade.disabled=price===null||!this.onUpgrade||!this.canUpgrade?.()||this.isBusy?.();
    this.renderInspection();
  }
  renderInspection(){
    const inspected=this.slots[this.inspected],item=inspected?this.items[inspected.id]:null;
    this.detail.textContent="Slot "+(this.inspected+1)+": "+this.describe(this.inspected)+(item?" · "+(this.stackLimit(inspected.id)>1?"Stackable (max "+this.stackLimit(inspected.id)+")":"Not stackable"):"");
    this.sortButton.disabled=!!this.isBusy?.();this.equipButton.disabled=!item?.equipmentSlot||isEdibleFood(item);this.equipButton.textContent=item?.equipmentSlot&&!isEdibleFood(item)?"Equip "+item.name:"Equip selected item";
    this.stats.replaceChildren();if(item)for(const section of statSections(item))appendStatSection(this.stats,section.name,section.fields);
    this.onInspection?.(this.inspected);
  }
}
