import {ARMOR_SLOTS,equipRestriction,isTwoHanded} from "./equipment.js";
import {isBow,isWeaponSheathed} from "./archery.js";
import {isArcaneStaff} from "./combat-style-stats.js";
import {isEdibleFood} from "./food.js";
import {itemRequirement} from "./item-requirements.js";
import {MAGIC_SPELLS,magicSpell} from "./magic.js";

export const LOADOUT_STYLES=["melee","ranged","magic"];
export const LOADOUT_SLOTS=["sword",...ARMOR_SLOTS.map(([id])=>id)];
const tools=new Set(["pickaxe","hatchet","hoe","watering_can","fishing_rod"]);
const id=value=>typeof value==="string"&&/^[a-z0-9_]{1,80}$/.test(value)?value:null;
const pct=value=>Number.isFinite(Number(value))&&value!==null?Math.min(100,Math.max(1,Math.round(Number(value)))):45;
const styleOf=weapon=>isArcaneStaff(weapon)?"magic":isBow(weapon)?"ranged":"melee";
export const COMBAT_BAR_COUNT=3;
const barIndex=value=>Number.isInteger(value)&&value>=0&&value<COMBAT_BAR_COUNT?value:0;
const cleanBar=(style,row={})=>({manualSpell:style==="magic"?magicSpell(id(row?.manualSpell))?.id??null:null,manualFood:id(row?.manualFood)});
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
 if(!value?.styles&&legacySpell)rows.magic.manualSpell=rows.magic.bars[0].manualSpell=magicSpell(legacySpell)?.id??null;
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
 constructor(game,state,legacySpell){this.game=game;this.data=restoreCombatLoadouts(state,legacySpell);this.hud=null;}
 get active(){const g=this.game,p=g.player;return !!(g.active&&p&&p.equipment.item("sword")&&!isWeaponSheathed(p)&&!p.railSeated&&!p.climb&&p.swimY==null&&!g.rangeRun&&!g.arcadeRun&&!g.hallBowling?.holding&&!g.scene?.arcade&&!g.scene?.arcadeBar&&!g.doorTravel&&!g.developer?.active&&!g.developer?.busy&&!g.dying&&!g.saves?.blocked);}
 currentStyle(){return styleOf(this.game.player?.equipment.item("sword"));}
 settings(style=this.currentStyle()){return this.data.styles[style]??empty();}
 update(style,patch){
  if(!LOADOUT_STYLES.includes(style))return;
  const row=this.settings(style);
  const bars=row.bars.map((bar,i)=>i===row.activeBar?cleanBar(style,{...bar,...patch}):bar);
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
 render(){
  if(typeof document==="undefined")return;
  const el=document.getElementById("rpg-combat-loadout-bar");if(!el)return;
  el.hidden=!this.active;if(!this.active)return;
  const g=this.game,style=this.currentStyle(),row=this.settings(style),isMagic=style==="magic";
  const keys=g.gamepad?.active?g.gamepad.labels():{lt:"Use",rt:"Attack"};
  if(this.hud?.el!==el){
   const attack=document.createElement("strong"),strip=document.createElement("div");
   strip.className="combat-bar-tabs";
   const tabs=Array.from({length:COMBAT_BAR_COUNT},(_,i)=>{
    const button=document.createElement("button");button.type="button";
    button.addEventListener("click",()=>{if(this.active&&!g.paused())this.selectBar(i);});strip.append(button);return button;
   });
   const hint=document.createElement("small");hint.className="combat-bar-keys";el.replaceChildren(attack,strip,hint);
   this.hud={el,attack,tabs,hint};
  }
  const set=(el,label)=>{if(el.textContent!==label)el.textContent=label;};
  const cool=state=>state?.cooldownMs>0?" · "+(state.cooldownMs/1000).toFixed(1)+"s":"";
  const auto=isMagic?g.combat.magicCastState?.("auto"):null,manual=isMagic?g.combat.magicCastState?.("manual"):null;
  const atk=isMagic?(auto?.strike?"Staff strike":auto?.spell?.name??"Staff strike")+cool(auto):style==="ranged"?"Draw / release":"Attack";
  set(this.hud.attack,keys.rt+" · "+atk);
  for(const [i,b] of row.bars.entries()){
   const tab=this.hud.tabs[i],on=i===row.activeBar,name=magicSpell(b.manualSpell)?.name??g.world.items[b.manualFood]?.name??"Empty";
   const label=(i+1)+" · "+name+(on&&b.manualSpell?cool(manual):"");
   set(tab,label);if(tab.getAttribute("aria-pressed")!==String(on)){tab.setAttribute("aria-pressed",String(on));tab.title="Combat bar "+(i+1);}
  }
  set(this.hud.hint,(g.gamepad?.active?"D-pad ↑ / ↓: Switch  ·  ":"")+keys.lt+": Use selected bar"+(row.autoEat?"  ·  Auto-eat "+row.autoEatBelow+"%":""));
 }
}
