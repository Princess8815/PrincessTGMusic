import {ARCANE_SKILL,itemMembershipRestriction} from "./arcane-catalog.js";
import {itemRequirement} from "./item-requirements.js";
import {isBow} from "./archery.js";
import {COMBAT_GROUPS,STAT_SHORT,combatTotals,appendStatSection} from "./equipment-stats.js";
// The loadout is the single source of truth for worn gear and the five tool slots.
export const TOOL_TYPES=["sword","hatchet","pickaxe","hoe","watering_can","fishing_rod"];
export const ARMOR_SLOTS=[
  ["head","Head"],["chest","Chest"],["legs","Legs"],["boots","Boots"],
  ["gloves","Gloves"],["offhand","Offhand"],["ammo","Ammo"]
];
export const TOOL_SLOTS=[
  ["sword","Weapon"],["hatchet","Hatchet"],["pickaxe","Pickaxe"],["hoe","Hoe"],["watering_can","Watering Can"],["fishing_rod","Fishing Rod"]
];
export const FISHING_SLOTS=[["fishing_bait","Bait / fly feathers"],["fishing_hook","Hook"],["fishing_addon","Rod attachment"]];
export const isStackedEquipment=slot=>slot==="ammo"||slot==="fishing_bait";
export class Equipment {
  constructor(items,currentSkills=null,currentPlayer=null){
    this.currentPlayer=currentPlayer;
    this.currentSkills=currentSkills;
    this.items=items;
    this.slots=Object.fromEntries([...ARMOR_SLOTS,...TOOL_SLOTS,...FISHING_SLOTS].map(([id])=>[id,null]));
    for(const type of TOOL_TYPES){
      const id="rusty_"+type;
      if(items[id]?.toolType===type)this.slots[type]={id,quantity:1};
    }
  }
  get(slot){return Object.hasOwn(this.slots,slot)?this.slots[slot]:null;}
  item(slot){const entry=this.get(slot),item=entry?this.items[entry.id]:null,skills=this.currentSkills?.();return item&&(itemMembershipRestriction(item,this.currentPlayer?.())||skills&&((item.arcaneLevel>(skills[ARCANE_SKILL]?.level??1))||itemRequirement(item,skills,"equip")||itemRequirement(item,skills,"use")))?null:item;}
  accepts(slot,id,quantity=1){
    if(!Object.hasOwn(this.slots,slot)||!Object.hasOwn(this.items,id)||!Number.isInteger(quantity)||quantity<1)return false;
    const item=this.items[id];
    if(slot==="sword")return quantity===1&&(item.toolType==="sword"||item.category==="Weapon"&&item.equipmentSlot==="sword");
    if(TOOL_TYPES.includes(slot))return item.category==="Tool"&&item.toolType===slot&&quantity===1;
    return item.equipmentSlot===slot&&quantity<=(isStackedEquipment(slot)?(item.maxStack??99):1);
  }
}
export function equipRestriction(item,skills,player){
 const member=itemMembershipRestriction(item,player);if(member)return member;
 if(item.arcaneLevel>(skills?.[ARCANE_SKILL]?.level??1))return "Arcane Crafting level "+item.arcaneLevel+" required.";
 if((item.fishingLevel??1)>(skills.fishing?.level??1))return "Fishing level "+item.fishingLevel+" required.";
 if((item.rangedLevel??1)>(skills.ranged?.level??1))return "Ranged level "+item.rangedLevel+" required.";
 if(!isBow(item)&&(item.attackLevel??1)>(skills.attack?.level??1))return "Attack level "+item.attackLevel+" required.";
 if((item.strengthLevel??1)>(skills.strength?.level??1))return "Strength level "+item.strengthLevel+" required.";
 if((item.defenseLevel??1)>(skills.defense?.level??1))return "Defense level "+item.defenseLevel+" required.";
 return itemRequirement(item,skills,"equip");
}
// Enforce handedness by weapon class as well as the catalogue flag.
export const isTwoHanded=item=>Boolean(item&&(item.twoHanded===true||isBow(item)||["maul","two_handed_sword"].includes(item.weaponClass)));
// Atomic inventory/equipment transfers. Unequipped items remain in inventory.
export function equipFromInventory(equipment,inventory,index,skills){
 const entry=inventory.slots[index],item=entry&&equipment.items[entry.id],slot=item?.equipmentSlot;
 if(!inventory.isUnlocked(index)||!slot||!equipment.accepts(slot,entry.id,1))return {ok:false,reason:"Select an equippable item."};
 const denied=equipRestriction(item,skills,equipment.currentPlayer?.());if(denied)return {ok:false,reason:denied};
 const displacedWeapon=slot==="offhand"&&isTwoHanded(equipment.items[equipment.get("sword")?.id])?equipment.get("sword"):null;
 const offhand=slot==="sword"&&isTwoHanded(item)?equipment.get("offhand"):null;
 const previous=equipment.get(slot);
 const sameAmmo=isStackedEquipment(slot)&&previous?.id===entry.id;
 const amount=isStackedEquipment(slot)?Math.min(entry.quantity,(item.maxStack??99)-(sameAmmo?previous.quantity:0)):1;
 if(amount<1)return {ok:false,reason:"Equipment stack is full."};
 if(!inventory.exchangeSlot(index,amount,[...(previous&&!sameAmmo?[previous]:[]),...(offhand?[offhand]:[]),...(displacedWeapon?[displacedWeapon]:[])]))return {ok:false,reason:"Inventory full",code:"inventory-full"};
 if(offhand)equipment.slots.offhand=null;
 if(displacedWeapon)equipment.slots.sword=null;
 equipment.slots[slot]={id:entry.id,quantity:amount+(sameAmmo?previous.quantity:0)};
 return {ok:true,slot,name:item.name,removedOffhand:offhand?equipment.items[offhand.id]?.name:null,removedWeapon:displacedWeapon?equipment.items[displacedWeapon.id]?.name:null};
}
export function unequipToInventory(equipment,inventory,slot){
 const entry=equipment.get(slot);if(!entry)return {ok:false,reason:"Select equipped gear first."};
 if(!inventory.exchange([],[entry]))return {ok:false,reason:"Not enough inventory space."};
 equipment.slots[slot]=null;return {ok:true,slot,name:equipment.items[entry.id].name};
}
export class EquipmentHUD {
  constructor(equipment,tools,tooltip,onUnequip,contextMenu,inventory,onEquip){
    this.equipment=equipment;this.tools=tools;this.tooltip=tooltip;this.contextMenu=contextMenu;this.selectedSlot=null;this.onUnequip=onUnequip;this.inventory=inventory;this.onEquip=onEquip;
    this.totals=document.getElementById("combat-stats");this.unequip=document.getElementById("unequip-gear");this.unequip.addEventListener("click",()=>this.onUnequip(this.selectedSlot));
    this.armor=document.getElementById("armor-grid");this.toolGrid=document.getElementById("tools-grid");
    this.detail=document.getElementById("equipment-detail");this.fishing=document.getElementById("fishing-gear-grid");this.picker=document.getElementById("equipment-picker");this.pickerLabel=document.getElementById("equipment-picker-label");this.pickerSelect=document.getElementById("equipment-picker-select");this.pickerButton=document.getElementById("equipment-picker-equip");this.pickerButton.onclick=()=>{const raw=this.pickerSelect.value;if(raw==="")return;const index=Number(raw);const s=this.inventory.slots[index];if(s&&this.equipment.items[s.id]?.equipmentSlot===this.selectedSlot)this.onEquip?.(index);};
    this.render();
  }
  makeSlot(type,label,isTool){
    const activeItem=this.equipment.item(type),entry=this.equipment.get(type),item=entry?this.equipment.items[entry.id]:null;
    const button=document.createElement("button");button.type="button";button.className="gear-slot";button.dataset.controllerKey="gear:"+type;
    const active=Boolean(activeItem&&isTool&&this.tools.currentType===type);
    button.classList.toggle("gear-selected",this.selectedSlot===type);button.classList.toggle("gear-active",active);button.classList.toggle("gear-empty",!item);
    button.setAttribute("aria-pressed",String(active));
    button.setAttribute("aria-label",label+": "+(item?item.name:"Empty")+(active?", active tool":""));
    const image=document.createElement("span");image.className="gear-icon";
    if(item?.iconAsset){
      const icon=document.createElement("img");icon.alt="";icon.src=new URL("../"+item.iconAsset,import.meta.url).href;
      icon.addEventListener("error",()=>{image.textContent=item.icon||"—";});
      image.append(icon);
    }else{
      image.textContent=item?.icon||"—";image.setAttribute("aria-hidden","true");
    }
    const title=document.createElement("span");title.className="gear-label";title.textContent=label;
    const name=document.createElement("span");name.className="gear-name";name.textContent=item?item.name+(isStackedEquipment(type)?" ×"+entry.quantity:"")+(!activeItem?" · Locked":""):"Empty";
    button.append(image,title,name);
    if(active){const mark=document.createElement("span");mark.className="gear-current";mark.textContent="Active";button.append(mark);}
    this.tooltip?.bind(button,item,entry?.quantity??1);
    if(item){
      button.dataset.controllerSlot="";
      const remove=()=>{if(this.equipment.get(type)?.id===entry.id)this.onUnequip(type);};
      this.contextMenu?.bind(button,"Unequip "+item.name,remove);
      button.addEventListener("keydown",e=>{if(e.key==="Delete"){e.preventDefault();remove();}});
      button.title="Right-click or press Delete to unequip "+item.name;
    }
    button.addEventListener("click",()=>{
      this.selectedSlot=type;
      if(!isTool||!activeItem||!this.tools.selectType(type))this.render();
    });
    return button;
  }
  renderPicker(){
    const type=this.selectedSlot,label=[...ARMOR_SLOTS,...TOOL_SLOTS,...FISHING_SLOTS].find(([id])=>id===type)?.[1];this.picker.hidden=!label;if(!label)return;
    const before=this.pickerSelect.value,choices=[];
    for(const [i,s] of this.inventory.slots.slice(0,this.inventory.unlockedSlots).entries())if(s&&this.equipment.accepts(type,s.id,1)){const o=document.createElement("option");o.value=String(i);o.textContent=this.equipment.items[s.id].name+" ×"+s.quantity+" · Slot "+(i+1);choices.push(o);}
    if(!choices.length){const o=document.createElement("option");o.value="";o.textContent="No compatible items in inventory";choices.push(o);}
    this.pickerLabel.textContent="Equip to "+label;
    this.pickerSelect.replaceChildren(...choices);if(choices.some(o=>o.value===before))this.pickerSelect.value=before;
    this.pickerButton.setAttribute("aria-disabled",String(!this.pickerSelect.value.length));
  }
  render(){
    this.contextMenu?.close();this.tooltip?.hide();
    this.armor.replaceChildren(...ARMOR_SLOTS.map(([type,label])=>this.makeSlot(type,label,false)));
    this.toolGrid.replaceChildren(...TOOL_SLOTS.map(([type,label])=>this.makeSlot(type,label,true)));
    this.fishing.replaceChildren(...FISHING_SLOTS.map(([type,label])=>this.makeSlot(type,label,false)));
    this.renderPicker();
    const entry=this.equipment.get(this.selectedSlot),selected=entry?this.equipment.items[entry.id]:null;
    this.unequip.disabled=!selected;this.unequip.textContent=selected?"Unequip "+selected.name:"Unequip selected gear";
    this.detail.textContent=selected?"Selected: "+selected.name:"Active tool: "+(this.tools.current?.name||"None");
    const totals=combatTotals(this.equipment);this.totals.replaceChildren();
    for(const [name,keys] of COMBAT_GROUPS)appendStatSection(this.totals,name,keys.map(k=>[k,STAT_SHORT[k],totals[k]]));
    appendStatSection(this.totals,"Weapon",[["attackSpeed","Attack speed",totals.attackSpeed]]);
  }
}
