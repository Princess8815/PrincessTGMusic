import {ARMOR_SLOTS,equipRestriction,isStackedEquipment,isTwoHanded} from "./equipment.js";
import {isBow,isWeaponSheathed} from "./archery.js";
import {isArcaneStaff} from "./combat-style-stats.js";
import {EAT_SECONDS,isEdibleFood} from "./food.js";
import {MAGIC_GLOBAL_COOLDOWN_MS} from "./spell-combat.js?v=manual-aim-1";
import {itemRequirement} from "./item-requirements.js";
import {MAGIC_SPELLS,magicSpell} from "./magic.js";
import {itemArtUrl} from "./item-art.js";
import {HOTBAR_SLOTS} from "./inventory-capacity.js";

export function cooldownSweep({cooldownMs=0,cooldownTotal=0}={}){
 return cooldownMs>0&&cooldownTotal>0?Math.round(Math.min(1,Math.max(0,1-cooldownMs/cooldownTotal))*360):null;
}
function setCooldown(slot,state){
 const angle=cooldownSweep(state),value=angle===null?"":angle+"deg";
 if(slot.style.getPropertyValue("--combat-recovered")!==value){
  if(value)slot.style.setProperty("--combat-recovered",value);
  else slot.style.removeProperty("--combat-recovered");
 }
 slot.classList.toggle("combat-recharging",angle!==null);
}

export const LOADOUT_STYLES=["melee","ranged","magic"];
export const LOADOUT_SLOTS=["sword",...ARMOR_SLOTS.map(([id])=>id)];
const tools=new Set(["pickaxe","hatchet","hoe","watering_can","fishing_rod"]);
const id=value=>typeof value==="string"&&/^[a-z0-9_]{1,80}$/.test(value)?value:null;
const pct=value=>Number.isFinite(Number(value))&&value!==null?Math.min(100,Math.max(1,Math.round(Number(value)))):45;
const styleOf=weapon=>isArcaneStaff(weapon)?"magic":isBow(weapon)?"ranged":"melee";
export const COMBAT_BAR_COUNT=3;
export const COMBAT_ITEM_SLOTS=Object.freeze(["manualFood","equip1","equip2"]);
const COMBAT_HOTBAR_ACTIONS=["manualSpell",...COMBAT_ITEM_SLOTS];
export const COMBAT_HOTBAR_SIZE=HOTBAR_SLOTS;
const barIndex=value=>Number.isInteger(value)&&value>=0&&value<COMBAT_BAR_COUNT?value:0;
const validSlot=i=>Number.isInteger(i)&&i>=0&&i<HOTBAR_SLOTS;
const cleanEntry=(style,entry)=>{
 const key=entry?.key;
 if(!COMBAT_HOTBAR_ACTIONS.includes(key))return null;
 const value=key==="manualSpell"?(style==="magic"?magicSpell(id(entry.id))?.id:null):id(entry.id);
 return value?{key,id:value}:null;
};
const cleanBar=(style,row={})=>{
 const slots=Array.from({length:HOTBAR_SLOTS},(_,i)=>cleanEntry(style,Array.isArray(row?.slots)?row.slots[i]:{key:COMBAT_HOTBAR_ACTIONS[i],id:row?.[COMBAT_HOTBAR_ACTIONS[i]]}));
 return {...Object.fromEntries(COMBAT_HOTBAR_ACTIONS.map(key=>[key,slots.find(entry=>entry?.key===key)?.id??null])),slots};
};
function patchBar(style,bar,patch){
 const slots=bar.slots.slice();
 for(const [preferred,key] of COMBAT_HOTBAR_ACTIONS.entries()){
  if(!Object.hasOwn(patch,key))continue;
  const existing=slots.findIndex(entry=>entry?.key===key),entry=cleanEntry(style,{key,id:patch[key]});
  if(existing>=0)slots[existing]=entry;
  else if(entry){
   const index=!slots[preferred]?preferred:slots.indexOf(null);
   if(index<0)return null;
   slots[index]=entry;
  }
 }
 return cleanBar(style,{slots});
}
const empty=()=>({autoSpell:null,manualSpell:null,manualFood:null,autoFood:null,autoEat:false,autoEatBelow:45,gear:null,activeBar:0,bars:Array.from({length:COMBAT_BAR_COUNT},()=>cleanBar())});
export function restoreCombatLoadouts(value,legacySpell){
 const rows=Object.fromEntries(LOADOUT_STYLES.map(style=>{
  const x=value?.styles?.[style]??{},data=empty();
  if(style==="magic"){const auto=magicSpell(id(x.autoSpell));data.autoSpell=auto&&auto.kind!=="teleport"?auto.id:null;}
  data.activeBar=barIndex(x.activeBar);
  data.bars=Array.from({length:COMBAT_BAR_COUNT},(_,i)=>cleanBar(style,x.bars?.[i]??(i===0?x:null)));
  Object.assign(data,data.bars[data.activeBar]);data.autoFood=id(x.autoFood);data.autoEat=x.autoEat===true;data.autoEatBelow=pct(x.autoEatBelow);
  if(x.gear&&id(x.gear.sword))data.gear=Object.fromEntries(LOADOUT_SLOTS.map(k=>[k,id(x.gear[k])]));
  return [style,data];
 }));
 if(!value?.styles&&legacySpell){rows.magic.bars[0]=cleanBar("magic",{manualSpell:legacySpell});Object.assign(rows.magic,rows.magic.bars[0]);}
 return {styles:rows,lastTool:tools.has(value?.lastTool)?value.lastTool:null};
}
export function swapCombatGear(game,style,gear){
 const p=game.player,e=p.equipment,i=game.inventory,items=e.items;
 if(!gear||!gear.sword)return {ok:false,reason:"No equipment saved for this style."};
 if(i.isBusy?.()||game.rangeRun)return {ok:false,reason:"Equipment is unavailable right now."};
 if(!items[gear.sword]||styleOf(items[gear.sword])!==style)return {ok:false,reason:"The saved weapon does not match the loadout style."};
 const costs=[],returns=[],next={};
 for(const s of LOADOUT_SLOTS){
  const previous=e.get(s),want=s==="offhand"&&isTwoHanded(items[gear.sword])?null:gear[s];
  if(want&&(!items[want]||!e.accepts(s,want)))return {ok:false,reason:"A saved item no longer fits this loadout."};
  if(want){const error=equipRestriction(items[want],p.skills,p)||itemRequirement(items[want],p.skills,"use");if(error)return {ok:false,reason:error};}
  if((previous?.id??null)===(want??null)){next[s]=previous;continue;}
  const count=want?i.count(want):0,amount=s==="ammo"&&want?Math.min(count,items[want].maxStack??99):want?1:0;
  if(want&&s!=="ammo"&&!count)return {ok:false,reason:"Bring "+items[want].name+" in your inventory."};
  if(amount){costs.push({id:want,quantity:amount});next[s]={id:want,quantity:amount};}else next[s]=null;
  if(previous)returns.push(previous);
 }
 if((costs.length||returns.length)&&!i.exchange(costs,returns))return {ok:false,reason:"Not enough inventory space to swap combat gear."};
 Object.assign(e.slots,next);
 return {ok:true};
}

export class CombatLoadouts {
 constructor(game,state,legacySpell){this.game=game;this.data=restoreCombatLoadouts(state,legacySpell);this.hud=null;this.hotbarSelection=new Map();}
 get active(){const g=this.game,p=g.player;return !!(g.active&&p&&p.equipment.item("sword")&&!isWeaponSheathed(p)&&!p.railSeated&&!p.chairSeat&&!p.climb&&p.swimY==null&&!g.rangeRun&&!g.arcadeRun&&!g.hallBowling?.holding&&!g.scene?.arcade&&!g.scene?.arcadeBar&&!g.doorTravel&&!g.developer?.active&&!g.developer?.busy&&!g.dying&&!g.saves?.blocked);}
 currentStyle(){return styleOf(this.game.player?.equipment.item("sword"));}
 settings(style=this.currentStyle()){return this.data.styles[style]??empty();}
 update(style,patch){
  if(!LOADOUT_STYLES.includes(style))return;
  const row=this.settings(style);
  const active=patchBar(style,row.bars[row.activeBar],patch);if(!active)return {ok:false,reason:"This bar is full. Choose a slot to replace."};
  const bars=row.bars.map((bar,i)=>i===row.activeBar?active:bar);
  this.data.styles[style]=restoreCombatLoadouts({styles:{[style]:{...row,...patch,bars,gear:row.gear}}}).styles[style];
  void this.game.saves?.save();
 }
 selectBar(index,style=this.currentStyle()){
  if(!LOADOUT_STYLES.includes(style))return false;
  const row=this.settings(style),next=barIndex(index);if(next===row.activeBar)return true;
  row.activeBar=next;Object.assign(row,row.bars[next]);
  void this.game.saves?.save();this.render();return true;
 }
 stepBar(delta,style=this.currentStyle()){
  return this.selectBar((this.settings(style).activeBar+(delta<0?-1:1)+COMBAT_BAR_COUNT)%COMBAT_BAR_COUNT,style);
 }
 cycleBar(delta){
  if(!this.active||this.game.paused())return false;
  this.stepBar(delta);this.game.audio?.playEffect("select");return true;
 }
 assignItem(index,key,bar=this.settings().activeBar,style=this.currentStyle()){
  const g=this.game,entry=g.inventory?.slots[index],item=g.world?.items[entry?.id];
  if(!this.canAssignItem(index,key))return {ok:false,reason:key==="manualFood"?"Select food in your inventory first.":"Select equippable gear in your inventory first."};
  return this.setItemShortcut(bar,key,entry.id,style)?{ok:true,reason:item.name+" assigned to Bar "+(bar+1)+"."}:{ok:false,reason:"Combat bar is unavailable."};
 }
 canAssignItem(index,key){
  const g=this.game,entry=g.inventory?.slots[index],item=g.world?.items[entry?.id];
  if(!COMBAT_ITEM_SLOTS.includes(key)||!g.inventory?.isUnlocked(index)||g.inventory.isBusy?.()||!(entry?.quantity>0)||!item)return false;
  return key==="manualFood"?Boolean(isEdibleFood(item)):Boolean(item.equipmentSlot&&g.player.equipment.accepts(item.equipmentSlot,entry.id,1));
 }
 setItemShortcut(bar,key,itemId,style=this.currentStyle()){
  const row=this.settings(style);
  if(!LOADOUT_STYLES.includes(style)||!COMBAT_ITEM_SLOTS.includes(key)||!row.bars[bar]||this.game.inventory?.isBusy?.())return false;
  const next=patchBar(style,row.bars[bar],{[key]:itemId});if(!next)return false;
  row.bars[bar]=next;Object.assign(row,row.bars[row.activeBar]);
  void this.game.saves?.save();this.render();return true;
 }
 moveItemShortcut(from,to,style=this.currentStyle()){
  const row=this.settings(style);
  if(!LOADOUT_STYLES.includes(style)||![from.key,to.key].every(key=>COMBAT_ITEM_SLOTS.includes(key))||
    (from.key==="manualFood")!==(to.key==="manualFood")||!row.bars[from.bar]?.[from.key]||!row.bars[to.bar]||this.game.inventory?.isBusy?.())return false;
  return this.moveCombatSlot({bar:from.bar,slot:row.bars[from.bar].slots.findIndex(s=>s?.key===from.key)},{bar:to.bar,slot:row.bars[to.bar].slots.findIndex(s=>s?.key===to.key)},style,{targetKey:to.key});
 }
 assignCombatSpell(spellId,bar,slot=null){
  const row=this.settings("magic"),slots=row.bars[bar]?.slots,entry=cleanEntry("magic",{key:"manualSpell",id:spellId});
  if(!slots||!entry)return {ok:false,reason:"Choose a valid spell and combat bar."};
  const existing=slots.findIndex(e=>e?.key===entry.key&&e.id===entry.id),next=slot??(existing>=0?existing:slots.indexOf(null));
  if(!validSlot(next))return {ok:false,reason:"This bar is full. Choose one of its ten slots to replace."};
  return this.setCombatSlot(bar,next,entry,"magic")?{ok:true,slot:next}:{ok:false,reason:"The combat bar is unavailable."};
 }
 assignCombatItem(index,bar,slot,style=this.currentStyle()){
  const key=this.canAssignItem(index,"manualFood")?"manualFood":this.canAssignItem(index,"equip1")?"equip1":null;
  if(!key)return false;
  return this.setCombatSlot(bar,slot,{key,id:this.game.inventory.slots[index].id},style);
 }
 setCombatSlot(bar,slot,entry,style=this.currentStyle()){
  const row=this.settings(style),current=row.bars[bar],clean=cleanEntry(style,entry);
  if(!LOADOUT_STYLES.includes(style)||!current||!validSlot(slot)||(entry&&!clean)||this.game.inventory?.isBusy?.())return false;
  const slots=current.slots.slice();slots[slot]=clean;
  row.bars[bar]=cleanBar(style,{slots});Object.assign(row,row.bars[row.activeBar]);
  void this.game.saves?.save();this.render();return true;
 }
 moveCombatSlot(from,to,style=this.currentStyle(),{targetKey=null}={}){
  const row=this.settings(style),a=row.bars[from.bar],b=row.bars[to.bar];
  if(!LOADOUT_STYLES.includes(style)||!a||!b||!validSlot(from.slot)||!a.slots[from.slot]||this.game.inventory?.isBusy?.())return false;
  const aSlots=a.slots.slice(),bSlots=a===b?aSlots:b.slots.slice();
  const preferred=COMBAT_HOTBAR_ACTIONS.indexOf(targetKey);
  const goal=validSlot(to.slot)?to.slot:targetKey?(!bSlots[preferred]?preferred:bSlots.indexOf(null)):-1;
  if(!validSlot(goal))return false;
  const original=aSlots[from.slot],other=bSlots[goal];
  aSlots[from.slot]=targetKey&&other?{key:original.key,id:other.id}:other;
  bSlots[goal]=targetKey?{key:targetKey,id:original.id}:original;
  row.bars[from.bar]=cleanBar(style,{slots:aSlots});if(a!==b)row.bars[to.bar]=cleanBar(style,{slots:bSlots});
  Object.assign(row,row.bars[row.activeBar]);void this.game.saves?.save();this.render();return true;
 }
 equipmentShortcutState(itemId){
  const g=this.game,item=g.world?.items[itemId],slot=item?.equipmentSlot,gear=g.player.equipment;
  if(!slot||!gear.accepts(slot,itemId,1))return {index:-1,equipped:false};
  const entry=gear.get(slot),equipped=entry?.id===itemId&&(!isStackedEquipment(slot)||entry.quantity>=(item.maxStack??99));
  if(equipped||g.inventory.isBusy?.()||equipRestriction(item,g.player.skills,g.player)||itemRequirement(item,g.player.skills,"use"))return {index:-1,equipped};
  const index=g.inventory.slots.findIndex((s,i)=>i<g.inventory.unlockedSlots&&s?.id===itemId&&s.quantity>0);
  return {index,equipped};
 }
 useEquipmentShortcut(slot){
  if(!this.active||this.game.paused())return false;
  return this.useGearShortcut(this.settings()[slot===0?"equip1":slot===1?"equip2":null]);
 }
 useGearShortcut(itemId){
  const g=this.game;if(!itemId)return false;
  const {index,equipped}=this.equipmentShortcutState(itemId);
  if(index>=0){if(g.equipIndex(index))void g.saves?.save();}
  else if(!equipped)g.flashHotbar("Assigned gear is unavailable.");
  return true;
 }
 capture(style){
  const p=this.game.player,weapon=p?.equipment.item("sword");
  if(!weapon||styleOf(weapon)!==style)return {ok:false,reason:"Equip a "+style+" weapon before saving this loadout."};
  this.settings(style).gear=Object.fromEntries(LOADOUT_SLOTS.map(slot=>[slot,p.equipment.get(slot)?.id??null]));
  void this.game.saves?.save();
  return {ok:true};
 }
 apply(style){
  const g=this.game;if(!g.active||!g.player)return {ok:false,reason:"Start the game first."};
  const result=swapCombatGear(g,style,this.settings(style).gear);
  if(result.ok){g.combat.stop();g.tools.refresh(g.player.weaponSheathed?(this.data.lastTool??g.tools.currentType):"sword");g.equipmentHUD?.render();}
  return result;
 }
 drawWeapon(){
  const g=this.game;if(g.rangeRun)return;
  this.rememberTool(g.tools.currentType);
  const style=this.currentStyle(),row=this.settings(style);
  if(row.gear){const result=this.apply(style);if(!result.ok)g.notify(result.reason,true);}
  g.tools.refresh("sword");
 }
 rememberTool(type){if(tools.has(type))this.data.lastTool=type;}
 stowWeapon(){const g=this.game;if(!g.rangeRun&&this.data.lastTool)g.tools.refresh(this.data.lastTool);}
 getUiFoods(){
  const g=this.game;if(!g.inventory)return [];
  return [...new Set(g.inventory.slots.slice(0,g.inventory.unlockedSlots).map(s=>s?.id).filter(Boolean))].filter(id=>isEdibleFood(g.world.items[id]))
   .map(id=>({id,name:g.world.items[id].name,count:g.inventory.count(id)})).sort((a,b)=>a.name.localeCompare(b.name));
 }
 getUiSpells(){
  const g=this.game,level=g.player?.skills.magic?.level??1;
  return Object.values(MAGIC_SPELLS).map(s=>({...s,category:s.kind==="damage"?(s.element?s.element+" magic":"Elemental"):s.kind??"Elemental",
   autoAssignable:s.kind!=="teleport",description:s.description??(s.base>0?"Power "+s.base+" · "+s.range+" tiles":"Utility spell"),
   castable:level>=s.level&&(!s.memberOnly||g.player?.paidMembership===true),
   reason:s.memberOnly&&!g.player?.paidMembership?"Paid membership required.":level<s.level?"Magic level "+s.level+" required.":""}));
 }
 foodIndex(id){const g=this.game;return id&&isEdibleFood(g.world.items[id])&&!itemRequirement(g.world.items[id],g.player.skills)?g.inventory.slots.findIndex((s,i)=>i<g.inventory.unlockedSlots&&s?.id===id&&s.quantity>0):-1;}
 eatManual(){
  const g=this.game,id=this.settings().manualFood;if(!id)return false;
  const index=this.foodIndex(id);if(index<0)g.flashHotbar("Loadout food is unavailable.");else g.eat(index);
  return true;
 }
 tickFood(){
  const g=this.game,p=g.player;if(!this.active||g.paused()||p.mount||g.eatCooldown>0||p.stats.health<=0||p.stats.health>=p.stats.maxHealth||!g.combat.hostile())return;
  const row=this.settings();if(!row.autoEat||p.stats.health*100>p.stats.maxHealth*row.autoEatBelow)return;
  const index=this.foodIndex(row.autoFood??row.manualFood),item=index<0?null:g.world.items[g.inventory.slots[index]?.id];
  if(!item||!(item.heal>0)||item.healOverTime&&g.featureState?.foodHealing?.seconds>0)return;
  g.eat(index);
 }
 hotbarKey(){const style=this.currentStyle();return style+":"+this.settings(style).activeBar;}
 selectedHotbarIndex(){return this.hotbarSelection.get(this.hotbarKey())??0;}
 selectHotbar(index){
  if(!this.active||this.game.paused()||!Number.isInteger(index)||index<0||index>=HOTBAR_SLOTS)return false;
  this.hotbarSelection.set(this.hotbarKey(),index);this.game.audio?.playEffect("select");this.game.canvas?.focus({preventScroll:true});this.render();return true;
 }
 stepHotbar(delta){return this.selectHotbar((this.selectedHotbarIndex()+delta+HOTBAR_SLOTS)%HOTBAR_SLOTS);}
 selectedHotbarAction(){return this.settings().slots[this.selectedHotbarIndex()]?.key??null;}
 useSelectedHotbar(){
  const g=this.game;if(!this.active||g.paused())return false;
  const entry=this.settings().slots[this.selectedHotbarIndex()];
  if(!entry){g.flashHotbar("Empty combat slot.");return true;}
  if(entry.key==="manualSpell"){g.combat.manualCast(entry.id);return true;}
  if(g.combat.time<(g.combat.magicGlobalUntil??0))return true;
  if(entry.key==="manualFood"){
   const index=this.foodIndex(entry.id);if(index<0)g.flashHotbar("Loadout food is unavailable.");else {
    const before=g.eatCooldown??0;g.eat(index);
    if((g.eatCooldown??0)>before)g.combat.magicGlobalUntil=g.combat.time+MAGIC_GLOBAL_COOLDOWN_MS;
   }
   return true;
  }
  const available=this.equipmentShortcutState(entry.id).index>=0;
  const used=this.useGearShortcut(entry.id);
  if(available&&this.equipmentShortcutState(entry.id).equipped)g.combat.magicGlobalUntil=g.combat.time+MAGIC_GLOBAL_COOLDOWN_MS;
  return used;
 }
 combatHotbarEntries(style=this.currentStyle(),bar=this.settings(style).activeBar){
  const g=this.game,row=this.settings(style),items=g.world.items;
  return row.bars[bar].slots.map(entry=>{
   if(!entry)return null;
   const {key,id:value}=entry;
   if(key==="manualSpell"){
    const spell=magicSpell(value);if(!spell)return null;
    const state=g.combat.magicCastState?.("manual",value),rune=items[spell.runes[0]?.id];
    const shortage=Boolean(state?.strike),cooldown=state?.cooldownMs??0;
    return {key,id:value,name:spell.name,item:rune,icon:"✦",unavailable:shortage,cooldown:{cooldownMs:cooldown,cooldownTotal:state?.cooldownTotal},caption:shortage?"No runes · staff strike":""};
   }
   const item=items[value],food=key==="manualFood";
   const state=food?{index:this.foodIndex(value)}:this.equipmentShortcutState(value);
   const global=Math.max(0,(g.combat.magicGlobalUntil??0)-(g.combat.time??0)),foodMs=food?Math.max(0,(g.eatCooldown??0)*1000):0;
   const cooldown={cooldownMs:Math.max(global,foodMs),cooldownTotal:foodMs>=global?EAT_SECONDS*1000:MAGIC_GLOBAL_COOLDOWN_MS};
   return {key,id:value,cooldown,name:item?.name??"Unavailable item",item,icon:food?"●":"◈",unavailable:state.index<0&&!state.equipped,caption:food?"":state.equipped?"✓":"",quantity:food&&state.index>=0?g.inventory.count(value):0};
  });
 }
 render(){
  if(typeof document==="undefined")return;
  const el=document.getElementById("rpg-combat-loadout-bar"),label=document.getElementById("selected-combat-item"),inventory=document.getElementById("inventory-bar"),inventoryLabel=document.getElementById("selected-item");
  if(!el||!label||!inventory||!inventoryLabel)return;
  const show=this.active,weaponSlot=document.getElementById("combat-weapon-slot"),tool=document.getElementById("tool-slot");
  if(weaponSlot&&weaponSlot.hidden===show)weaponSlot.hidden=!show;
  tool?.classList.toggle("combat-tool-hidden",show);
  if(el.hidden===show)el.hidden=!show;if(label.hidden===show)label.hidden=!show;
  if(inventory.hidden!==show)inventory.hidden=show;if(inventoryLabel.hidden!==show)inventoryLabel.hidden=show;
  if(!show)return;
  const g=this.game,row=this.settings(),selected=this.selectedHotbarIndex();
  if(weaponSlot){
   const weapon=g.player.equipment.item("sword"),name=weapon?.name??"Weapon",icon=weaponSlot.querySelector(".slot-icon");
   const art=weapon&&(weapon.iconAsset||weapon.albumArt)?itemArtUrl(weapon,import.meta.url):"";
   const glyph=weapon?.icon??"⚔";
   if(weaponSlot.dataset.art!==(art||glyph)){
    weaponSlot.dataset.art=art||glyph;
    if(art){const img=document.createElement("img");img.alt="";img.src=art;img.addEventListener("error",()=>{if(weaponSlot.dataset.art===art)icon.textContent=glyph;},{once:true});icon.replaceChildren(img);}
    else icon.textContent=glyph;
   }
   const title=name+" · Weapon special";
   if(weaponSlot.title!==title){weaponSlot.title=title;weaponSlot.setAttribute("aria-label",title);}
   if(!weaponSlot.onclick)weaponSlot.onclick=()=>g.useWeaponSpecial();
   setCooldown(weaponSlot,g.combat.weaponCastState?.());
  }
  if(this.hud?.el!==el){
   const slots=Array.from({length:HOTBAR_SLOTS},(_,i)=>{
    const button=document.createElement("button");button.type="button";button.className="inventory-slot";button.dataset.combatSlot=String(i);
    const number=document.createElement("span");number.className="slot-number";
    const icon=document.createElement("span");icon.className="slot-icon";icon.setAttribute("aria-hidden","true");
    const count=document.createElement("span");count.className="slot-count";
    button.append(number,icon,count);
    button.addEventListener("click",()=>this.selectHotbar(i));return {button,number,icon,count,art:null};
   });
   el.replaceChildren(...slots.map(s=>s.button));this.hud={el,slots};
  }
  const entries=this.combatHotbarEntries(),set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
  for(const [i,s] of this.hud.slots.entries()){
   const entry=entries[i],selectedHere=i===selected,name=entry?.name??"Empty slot";
   const key=g.inventory.hotbarLabel?.(i)??String((i+1)%10);
   set(s.number,key);s.button.classList.toggle("selected",selectedHere);
   s.button.classList.toggle("combat-slot-unavailable",Boolean(entry?.unavailable));
   setCooldown(s.button,entry?.cooldown);
   const pressed=String(selectedHere);
   if(s.button.getAttribute("aria-pressed")!==pressed)s.button.setAttribute("aria-pressed",pressed);
   const title=key+": "+name+(entry?.unavailable?", unavailable":"");
   if(s.button.title!==title){s.button.title=title;s.button.setAttribute("aria-label",title);}
   const item=entry?.item,art=item?.iconAsset||item?.albumArt?itemArtUrl(item,import.meta.url):item?.icon??entry?.icon??"";
   if(s.art!==art){
    s.art=art;
    if(item?.iconAsset||item?.albumArt){const img=document.createElement("img");img.alt="";img.src=art;img.addEventListener("error",()=>{if(s.art===art)s.icon.textContent=item.icon??entry.icon;},{once:true});s.icon.replaceChildren(img);}
    else set(s.icon,art);
   }
   s.icon.classList.toggle("combat-slot-rune",entry?.key==="manualSpell");
   set(s.count,entry?.quantity?String(entry.quantity):entry?.caption==="✓"?"✓":"");
  }
  const entry=entries[selected];
  set(label,"Combat "+(row.activeBar+1)+"/"+COMBAT_BAR_COUNT+" · "+(entry?.name??"Empty slot")+(entry?.caption&&entry.caption!=="✓"?" · "+entry.caption:entry?.unavailable?" · Unavailable":""));
 }
}
