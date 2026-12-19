import {MAGIC_SPELLS,magicSpell} from "./magic.js";
import {staffAttackStats,targetSpell} from "./spell-combat.js";
import {combatProfile, staffStrikeProfile, hitChance, STYLES} from "./combat.js";
import {isBow,BOW_MIN_COMBAT_DRAW} from "./archery.js";
import {armorMatchup, bestMeleeType, defenseAgainst, isArcaneStaff, magicAttackProfile, MELEE_DAMAGE_TYPES} from "./combat-style-stats.js";
import {combatTotals} from "./equipment-stats.js";
import {equipmentBonus} from "./monster-config.js";
import {mountIncomingPanel} from "./combat-incoming-panel.js";
import {calculatorGearSlots,getCalculatorGear,listCalculatorGear} from "./combat-wiki-gear.js";

const MAX_LEVEL=1_000_000;
const specs={
 magic:["Magic level",1,MAX_LEVEL,1],
 magicAttack:["Magic attack bonus (accuracy)",-80_000,80_000,0],
 magicDamage:["Magic damage bonus (%)",-100,10_000,0],
 spellBase:["Spell base damage (test value)",1,10_000,1],
 attack:["Attack level",1,MAX_LEVEL,1],
 strength:["Strength level",1,MAX_LEVEL,1],
 ranged:["Ranged level",1,MAX_LEVEL,1],
 meleeAccuracy:["Melee attack bonus (accuracy)",-80_000,80_000,0],
 strengthBonus:["Melee strength bonus",-80_000,80_000,0],
 rangedAttack:["Total ranged attack bonus (accuracy)",-80_000,80_000,0],
 rangedStrength:["Extra ranged strength from gear",-80_000,80_000,0],
 bowPower:["Bow power",-10_000,10_000,0],
 arrowDamage:["Arrow damage",1,10_000,1],
 draw:["Bow draw (%)",0,100,100],
 mountAttack:["Mount attack bonus (%)",0,1000,0],
 defense:["Target Defense level",0,1000,0],
 equipmentDefense:["Target monster defense bonus",0,10_000,0],
 armorRating:["Target armor rating (preset strength)",0,10_000,20],
 armorBonus:["Target armor bonus vs this attack",-80_000,80_000,0]
};
const bounded=(value,min,max,otherwise)=>Number.isFinite(Number(value))&&value!==null&&value!==""?Math.max(min,Math.min(max,Math.round(Number(value)))):otherwise;
export const COMBAT_WIKI_DEFAULTS=Object.freeze({style:"attack",meleeType:"slash",armorType:"custom",...Object.fromEntries(Object.entries(specs).map(([id,[,,,initial]])=>[id,initial]))});

export function estimateCombat(input={}){
 const stats=Object.fromEntries(Object.entries(specs).map(([key,[,min,max,fallback]])=>[key,bounded(input[key],min,max,fallback)]));
 const ranged=input.style==="ranged",magic=input.style==="magic",style=STYLES.includes(input.style)?input.style:"attack";
 const meleeType=MELEE_DAMAGE_TYPES.includes(input.meleeType)?input.meleeType:"slash",damageType=ranged?"ranged":magic?"magic":meleeType;
 const weapon=ranged
  ?{weaponClass:"bow",rangedAttack:stats.rangedAttack,rangedStrength:stats.bowPower}
  :{category:"Weapon",damageType:meleeType,[meleeType+"Attack"]:stats.meleeAccuracy,strengthBonus:stats.strengthBonus};
 const ammo={category:"Ammo",rangedStrength:stats.arrowDamage};
 const gear=input.attackerGear;
 const equipped=slot=>{
  if(gear){
   if(slot==="sword")return gear.sword??(ranged?{weaponClass:"bow"}:{category:"Weapon",damageType:meleeType});
   if(slot==="ammo")return ranged?(gear.ammo??{category:"Ammo",rangedStrength:1}):null;
   return gear[slot]??null;
  }
  return slot==="sword"?weapon:slot==="ammo"&&ranged?ammo:slot==="chest"&&ranged?{category:"Armor",rangedStrength:stats.rangedStrength}:null;
 };
 const player={
  skills:Object.fromEntries(["attack","strength","ranged","magic"].map(id=>[id,{level:stats[id]}])),
  equipment:{item:equipped},magicSpell:input.magicSpell,
  mount:{attack:stats.mountAttack}
 };
 const chosen=magic?magicSpell(input.magicSpell):null;
 const damageSpell=chosen&&targetSpell(chosen)&&chosen.base>0?chosen:null;
 const profile=magic&&!isArcaneStaff(gear?.sword)?(damageSpell?
  staffAttackStats({arcaneStaff:true,arcaneBaseDamage:1},{magicAttack:stats.magicAttack,magicDamage:stats.magicDamage},stats.magic,damageSpell):
  magicAttackProfile({level:stats.magic,magicAttack:stats.magicAttack,magicDamage:stats.magicDamage,spellBase:stats.spellBase}))
  :magic&&!chosen?staffStrikeProfile(player):combatProfile(player,style,32,stats.draw/100,damageSpell);
 const {maxHit}=profile,actualDamageType=profile.damageType??damageType;
 const armorBonus=input.targetGear?combatTotals({item:slot=>input.targetGear[slot]})[actualDamageType+"Defense"]:input.armorType==="none"?0:["melee","ranged","magic"].includes(input.armorType)?armorMatchup(input.armorType,stats.armorRating)[actualDamageType+"Defense"]:stats.armorBonus;
 const targetDefense=defenseAgainst(stats.defense,armorBonus)+equipmentBonus(stats,"equipmentDefense");

 const chance=maxHit>0?hitChance(profile.accuracy,targetDefense):0;
 const averageOnHit=maxHit>0?(1+maxHit)/2:0;
 return {maxHit,averageOnHit,averageHit:chance*averageOnHit,hitChance:chance,accuracy:profile.accuracy,targetDefense,armorBonus,damageType:actualDamageType};
}

export function combatLevelSeries(input={}){
 const levelKey=input.style==="ranged"?"ranged":input.style==="magic"?"magic":"strength",selected=bounded(input[levelKey],1,MAX_LEVEL,1);
 const maxLevel=Math.min(MAX_LEVEL,Math.max(120,Math.ceil(selected/20)*20)),step=Math.ceil(maxLevel/120);
 const levels=new Set([1,maxLevel,selected]);
 for(let n=1;n<=maxLevel;n+=step)levels.add(n);
 return {levelKey,selected,maxLevel,points:[...levels].sort((a,b)=>a-b).map(level=>({level,...estimateCombat({...input,[levelKey]:level})}))};
}

const fm=new Intl.NumberFormat(undefined,{maximumFractionDigits:2});
const fmt=n=>fm.format(n);
const node=(tag,text,cls)=>{
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
};
const svg=(tag,attrs,text)=>{
 const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
 if(text!=null)el.textContent=text;
 return el;
};

function plot(chart,data,selectedResult){
 const x0=56,x1=626,y0=14,y1=174,levelTitle=data.levelKey==="ranged"?"Ranged level":data.levelKey==="magic"?"Magic level":"Strength level";
 const maxDamage=Math.max(4,...data.points.map(p=>p.maxHit));
 const grid=Math.max(1,Math.ceil(maxDamage/4)),yMax=4*grid;
 const x=l=>x0+(l-1)/(data.maxLevel-1)*(x1-x0);
 const y=n=>y1-n/yMax*(y1-y0);
 chart.replaceChildren(svg("title",{},`Damage by ${levelTitle.toLowerCase()}`),svg("desc",{},`At level ${data.selected}, max damage is ${fmt(selectedResult.maxHit)} and expected average damage per attack is ${fmt(selectedResult.averageHit)}.`));
 for(let i=0;i<=4;i++){
  const damage=i*grid,py=y(damage),level=Math.round(1+i*(data.maxLevel-1)/4),px=x(level);
  const damageLabel=damage>=1_000_000?new Intl.NumberFormat(undefined,{notation:"compact"}).format(damage):fmt(damage);
  chart.append(svg("line",{x1:x0,y1:py,x2:x1,y2:py,class:"combat-calc-grid"}),svg("text",{x:x0-7,y:py+4,"text-anchor":"end"},damageLabel),svg("text",{x:px,y:y1+17,"text-anchor":"middle"},fmt(level)));
 }
 chart.append(svg("line",{x1:x(data.selected),y1:y0,x2:x(data.selected),y2:y1,class:"combat-calc-marker"}),svg("text",{x:(x0+x1)/2,y:y1+36,"text-anchor":"middle"},levelTitle));
 for(const [metric,cls] of [["maxHit","combat-calc-max"],["averageHit","combat-calc-average"]]){
  const points=data.points.map(p=>`${x(p.level)},${y(p[metric])}`).join(" ");
  chart.append(svg("polyline",{points,class:cls,"vector-effect":"non-scaling-stroke"}),svg("circle",{cx:x(data.selected),cy:y(selectedResult[metric]),r:4,class:cls}));
 }
}

export function mountCombatWikiCalculator(container,game,world){
 const calculator=node("section",null,"combat-calc");
 const heading=node("h3","Combat calculator");
 const intro=node("p","Change the attacker’s stats or target’s defense to compare max hit and average damage. The target starts at zero defense.");
 const controls=node("div",null,"combat-calc-controls"),targetControls=node("div",null,"combat-calc-controls");
 const offense=node("section",null,"calc-card"),target=node("section",null,"calc-card");
 offense.append(node("h4","Attacker"),controls);target.append(node("h4","Target defense"),targetControls);
 const advanced=node("details",null,"combat-calc-fold"),advancedToggle=node("summary","Manual bonuses & bow draw");
 advancedToggle.tabIndex=0;
 const advancedControls=node("div",null,"combat-calc-controls");advanced.append(advancedToggle,advancedControls);
 const dealt=node("div",null,"calc-dealt"),taken=node("div",null,"calc-incoming");taken.hidden=true;
 const modes=node("nav",null,"calc-mode-tabs");modes.setAttribute("aria-label","Combat calculator view");
 const views=[["dealt","Damage dealt",dealt],["taken","Damage taken",taken]];
 modes.append(...views.map(([id,label])=>{
  const tab=node("button",label);tab.type="button";tab.dataset.controllerKey="calc-mode:"+id;tab.dataset.calcMode=id;tab.setAttribute("aria-pressed",String(id==="dealt"));
  tab.onclick=()=>showMode(id);return tab;
 }));
 function showMode(selected){
  for(const [id,,section] of views)section.hidden=id!==selected;
  for(const tab of modes.children)tab.setAttribute("aria-pressed",String(tab.dataset.calcMode===selected));
 }
 const incoming=mountIncomingPanel(taken,game,world?.monsters??{});
 const styleLabel=node("label","Attack type or style","combat-calc-style"),style=node("select");
 for(const [id,label] of [["attack","Melee · Attack (accuracy)"],["strength","Melee · Strength (damage)"],["defense","Melee · Defense"],["ranged","Ranged · Bow and arrow"],["magic","Magic · Staff / spell test"]]){
  const o=node("option",label);o.value=id;style.append(o);
 }
 style.setAttribute("aria-label","Attack type or style");styleLabel.append(style);controls.append(styleLabel);
 const makeSelect=(caption,options,host=controls)=>{
  const label=node("label",caption,"combat-calc-style"),field=node("select");
  for(const [id,title] of options){const option=node("option",title);option.value=id;field.append(option);}
  field.setAttribute("aria-label",caption);label.append(field);host.append(label);return {label,field};
 };
 const spell=makeSelect("Staff spell",[["","No spell / custom"],...Object.values(MAGIC_SPELLS).filter(s=>targetSpell(s)&&s.base>0).map(s=>[s.id,s.name+" · Magic "+s.level])]);
 const melee=makeSelect("Melee damage type",[["stab","Stab"],["slash","Slash"],["crush","Crush"]]);
 const targetOptions=[["custom","Custom bonus (starts at 0)"],["none","No armor"],["melee","Melee armor"],["ranged","Ranged armor"],["magic","Magic armor (preview)"]];
 const targetArmor=makeSelect("Target armor",targetOptions,targetControls);
 const gearBlock=node("section",null,"combat-calc-gear"),gearOpen=node("button","Gear loadout (optional)"),gearPanel=node("div",null,"combat-calc-gear-panel");
 const gearMessage=node("p","Use game items to test a loadout. It won’t change what you have equipped.","combat-calc-gear-message");
 gearOpen.type="button";gearOpen.dataset.controllerKey="calc-gear-toggle";gearOpen.setAttribute("aria-expanded","false");
 gearPanel.hidden=true;gearPanel.id="rpg-calc-gear-panel";gearOpen.setAttribute("aria-controls",gearPanel.id);
 const attackerArmor=makeSelect("Attacker armor set",[["","No set"]],gearPanel);
 const gearWeapon=makeSelect("Attacker weapon",[["","No weapon selected"]],gearPanel);
 const gearAmmo=makeSelect("Attacker arrows",[["","Practice damage (1)"]],gearPanel);
 gearPanel.append(gearMessage);gearBlock.append(gearOpen,gearPanel);
 let catalogue=null,gearStyle=null;
 const options=(select,choices)=>{
  const previous=select.value;
  select.replaceChildren(...choices.map(([id,title])=>{const o=node("option",title);o.value=id;return o;}));
  if(choices.some(([id])=>id===previous))select.value=previous;
 };
 function renderGearChoices(combatKind){
  if(!catalogue||gearStyle===combatKind)return;
  gearStyle=combatKind;
  options(gearWeapon.field,[["",combatKind==="ranged"?"Practice bow (0 power)":"No weapon selected"],...catalogue.weapons.filter(w=>w.style===combatKind).map(w=>[w.id,w.name])]);
 }
 function applyCatalogue(choices){
  if(!gearBlock.isConnected)return;
  catalogue=choices;gearStyle=null;incoming.setGear(choices);
  const armor=choices.armorSets.map(set=>["set:"+set.id,`${set.name} · ${Object.keys(set.slots).length} pieces`]);
  options(attackerArmor.field,[["","No set"],...armor]);
  options(targetArmor.field,[...targetOptions,...armor]);
  options(gearAmmo.field,[["","Practice damage (1)"],...choices.arrows.map(a=>[a.id,a.name])]);
  for(const {field} of [attackerArmor,gearWeapon,gearAmmo])field.disabled=false;
  render();
 }
 for(const {field} of [attackerArmor,gearWeapon,gearAmmo])field.disabled=true;
 gearOpen.onclick=()=>{gearPanel.hidden=!gearPanel.hidden;gearOpen.setAttribute("aria-expanded",String(!gearPanel.hidden));};


 const inputs={},quickSliders={attack:120,strength:120,ranged:120,magic:120,defense:120,equipmentDefense:120,armorRating:120},defaults={...COMBAT_WIKI_DEFAULTS};
 for(const [key, [caption,min,max,initial]] of Object.entries(specs)){
  const box=node("div",null,"combat-calc-field"),label=node("label",caption),input=node("input");
  input.type=key==="draw"?"range":"number";input.min=String(min);input.max=String(max);input.step="1";input.value=String(initial);
  input.dataset.combatCalc=key;input.dataset.controllerKey="calc-value:"+key;input.setAttribute("aria-label",caption);
  label.append(input);box.append(label);
  let slider=null;
  if(quickSliders[key]){
   slider=node("input");slider.type="range";slider.min=min;slider.max=quickSliders[key];slider.step=1;slider.value=initial;slider.dataset.controllerKey="calc-slider:"+key;slider.setAttribute("aria-label",caption+" slider");
   slider.addEventListener("input",()=>{input.value=slider.value;input.dispatchEvent(new Event("input"));});box.append(slider);
  }
  inputs[key]={input,label:box,slider};
  const host=["defense","armorRating","armorBonus"].includes(key)?targetControls:
   ["attack","strength","ranged","magic","spellBase"].includes(key)?controls:advancedControls;
  host.append(box);
 }
 const actions=node("div",null,"combat-calc-actions"),reset=node("button","Reset to defaults"),load=node("button","Use my current stats"),drawText=node("span");
 for(const button of [load,reset])button.type="button";
 load.disabled=!game?.player?.equipment;
 actions.append(load,reset,drawText);
 const matchupNote=node("p",null,"combat-calc-target");
 const targetNote=node("p",null,"combat-calc-target");targetNote.hidden=true;
 const summary=node("div",null,"combat-calc-summary");summary.setAttribute("aria-live","polite");
 const labels=[["maxHit","Max hit"],["averageHit","Average per attack"],["averageOnHit","Average on a hit"],["hitChance","Chance to hit"]];
 const values={};
 for(const [id,label] of labels){
  const card=node("div"), value=node("strong");values[id]=value;
  card.append(node("span",label),value);summary.append(card);
 }
 const chart=svg("svg",{viewBox:"0 0 655 219",role:"img","aria-label":"Max and average damage chart"});
 const chartFrame=node("figure",null,"combat-calc-chart"),legend=node("figcaption",null,"combat-calc-legend");
 legend.append(node("span","Max hit","combat-calc-key-max"),node("span","Average per attack","combat-calc-key-average"),node("span","Selected level","combat-calc-key-selected"));
 chartFrame.append(chart,legend);
 const chartFold=node("details",null,"combat-calc-fold calc-chart-fold"),chartToggle=node("summary","Damage chart by level");
 chartToggle.tabIndex=0;chartFold.append(chartToggle,chartFrame);
 chartFold.addEventListener("toggle",()=>{if(chartFold.open)render();});
 const notes=node("details",null,"combat-calc-notes");
 const formula=node("p"), scope=node("p","The graph shows an ordinary hit attempt. A miss counts as zero for the per-attack average. Shields, phase rules, projectile travel, and remaining target HP aren’t modeled.");
 const formulaToggle=node("summary","How this calculation works");formulaToggle.tabIndex=0;notes.append(formulaToggle,formula,scope);
 const summaryNote=node("p","Average per attack includes misses.","calc-result-note");
 dealt.append(intro,targetNote,summary,summaryNote,actions,offense,gearBlock,target,advanced,matchupNote,chartFold,notes);
 calculator.append(heading,modes,dealt,taken);container.replaceChildren(calculator);
 const read=()=>({...Object.fromEntries(Object.entries(inputs).map(([key,{input}])=>[key,input.value])),style:style.value,meleeType:melee.field.value,armorType:targetArmor.field.value});
 function render(){
  const input={...read(),magicSpell:spell.field.value},ranged=input.style==="ranged",magic=input.style==="magic";
  renderGearChoices(magic?"magic":ranged?"ranged":"melee");
  gearAmmo.label.hidden=!ranged;
  const attackSet=catalogue?.armorSets.find(set=>"set:"+set.id===attackerArmor.field.value);
  const setWeapon=catalogue?.weapons.find(w=>w.id===gearWeapon.field.value)?.item;
  const setAmmo=ranged?catalogue?.arrows.find(a=>a.id===gearAmmo.field.value)?.item:null;
  const targetSet=catalogue?.armorSets.find(set=>"set:"+set.id===input.armorType);
  if((!magic&&(attackSet||setWeapon||setAmmo))||(magic&&isArcaneStaff(setWeapon)))
   input.attackerGear=calculatorGearSlots(attackSet,setWeapon??(ranged?{weaponClass:"bow"}:null),setAmmo??(ranged?{category:"Ammo",rangedStrength:1}:null));
  if(targetSet)input.targetGear=calculatorGearSlots(targetSet);
  const usingGear=!!input.attackerGear;
  gearOpen.textContent=usingGear?`Gear loadout · ${attackSet?.name??setWeapon?.name??setAmmo?.name}`:"Gear loadout (optional)";
  gearMessage.textContent=usingGear?"Game item bonuses replace the custom bonus fields. Your equipment is unchanged.":"Use game items to test a loadout. It won’t change what you have equipped.";

  melee.label.hidden=ranged||magic||!!setWeapon;
  for(const key of ["attack","strength"])inputs[key].label.hidden=ranged||magic;
  for(const key of ["meleeAccuracy","strengthBonus"])inputs[key].label.hidden=ranged||magic||usingGear;
  for(const key of ["ranged","draw"])inputs[key].label.hidden=!ranged;
  for(const key of ["rangedAttack","rangedStrength","bowPower","arrowDamage"])inputs[key].label.hidden=!ranged||usingGear;
  const actualStaff=magic&&isArcaneStaff(setWeapon);
  spell.label.hidden=!magic;
  inputs.magic.label.hidden=!magic;
  for(const key of ["magicAttack","magicDamage","spellBase"])inputs[key].label.hidden=!magic||actualStaff||(key==="spellBase"&&!!input.magicSpell);
  inputs.mountAttack.label.hidden=magic&&!actualStaff;
  chartFold.hidden=false;
  inputs.armorRating.label.hidden=!["melee","ranged","magic"].includes(input.armorType);
  inputs.armorBonus.label.hidden=input.armorType!=="custom";
  drawText.textContent=ranged?`Draw: ${input.draw}%${Number(input.draw)<100*BOW_MIN_COMBAT_DRAW?" (too low to fire)":""}`:magic?(actualStaff?"Staff power and your Magic level both affect damage.":"Custom spell test. Choose a staff under Gear loadout for its real damage."):"";
  for(const [key,{slider}] of Object.entries(inputs))if(slider)slider.value=String(Math.min(quickSliders[key],Number(input[key])));
  const result=estimateCombat(input);
  matchupNote.textContent=`${targetSet?targetSet.name+" · ":""}Armor vs ${result.damageType}: ${result.armorBonus>0?"+":""}${fmt(result.armorBonus)}. Melee armor is weak to magic; ranged armor to melee; magic armor to ranged.`;
  for(const [id] of labels)values[id].textContent=id==="hitChance"?fmt(result[id]*100)+"%":fmt(result[id]);
  if(chartFold.open&&!chartFold.hidden)plot(chart,combatLevelSeries(input),result);
  formula.textContent=(magic
   ?(input.magicSpell?"Magic accuracy = Magic level + magic attack bonus ÷ 4. Rune spells get most of their damage from spell power, with small capped bonuses from skill and high-end gear.":"Magic accuracy = Magic level + magic attack bonus ÷ 4. An equipped staff without a spell strikes in melee for up to 2 crush damage. Without a staff preset, custom magic test values are used.")
   :ranged
   ?"Bow accuracy = 12 + 1.2 × Ranged level + 0.8 × ranged attack bonus. Full-draw damage adds 1 base, half the arrow damage, a quarter of bow power and ranged gear strength, plus 0.085 per Ranged level after level 1. The draw percentage scales the total before rounding. Combat shots need at least 25% draw; quick releases may have brief recovery."
   :"Melee accuracy = Attack level + selected melee attack bonus ÷ 4. Base max hit = 1 + (Strength level + melee strength bonus) ÷ 4, rounded down. Attack style adds 3 accuracy; Strength style adds 4 inside the damage brackets.")
   +` Effective accuracy: ${fmt(result.accuracy)}; target defense: ${fmt(result.targetDefense)}. Target defense is Defense level + monster defense bonus + the relevant armor bonus ÷ 4. Negative total defense adds to accuracy instead. Hit chance is (accuracy + 2) ÷ (accuracy + defense + 4), clamped to 10–95%. Average on a hit is (max hit + 1) ÷ 2. Multiply that by hit chance for average per attack.`;

 }
 for(const [key,{input}] of Object.entries(inputs))input.addEventListener("input",()=>{
  if(["defense","equipmentDefense","armorRating","armorBonus"].includes(key))targetNote.hidden=true;
  render();
 });
 style.addEventListener("change",render);
 melee.field.addEventListener("change",render);
 spell.field.addEventListener("change",render);
 targetArmor.field.addEventListener("change",()=>{targetNote.hidden=true;render();});
 for(const {field} of [attackerArmor,gearWeapon,gearAmmo])field.addEventListener("change",render);
 function clearGear(){for(const {field} of [attackerArmor,gearWeapon,gearAmmo])field.value="";}
 const apply=(settings)=>{
  style.value=settings.style;spell.field.value=settings.magicSpell??"";melee.field.value=settings.meleeType;targetArmor.field.value=settings.armorType;
  for(const [key,{input}] of Object.entries(inputs))input.value=String(settings[key]);
  render();
 };
 reset.addEventListener("click",()=>{targetNote.hidden=true;clearGear();apply(defaults);});
 load.addEventListener("click",()=>{
  const player=game?.player,equipment=player?.equipment;if(!equipment)return;
  const totals=combatTotals(equipment),weapon=equipment.item("sword"),ammo=equipment.item("ammo"),meleeType=bestMeleeType(totals,weapon?.damageType);
  clearGear();
  apply({...read(),
   style:isBow(weapon)?"ranged":isArcaneStaff(weapon)?"magic":STYLES.includes(player.combatStyle)?player.combatStyle:"attack",
   magic:player.skills?.magic?.level??1,magicSpell:game.combatLoadouts?.settings("magic").manualSpell??"",magicAttack:totals.magicAttack,magicDamage:totals.magicDamage,spellBase:weapon?.arcaneBaseDamage??1,
   attack:player.skills?.attack?.level??1,strength:player.skills?.strength?.level??1,ranged:player.skills?.ranged?.level??1,
   meleeType,meleeAccuracy:totals[meleeType+"Attack"],
   strengthBonus:totals.strengthBonus,rangedAttack:totals.rangedAttack,
   rangedStrength:totals.rangedStrength-(weapon?.rangedStrength??0)-(ammo?.rangedStrength??0),
   bowPower:weapon?.rangedStrength??0,arrowDamage:Math.max(1,ammo?.rangedStrength??1),
   mountAttack:Math.max(0,player.mount?.attack??0),defense:inputs.defense.input.value,equipmentDefense:inputs.equipmentDefense.input.value
  });
  if(isArcaneStaff(weapon)){
   const id=equipment.get?.("sword")?.id;
   if(id&&catalogue?.weapons.some(w=>w.id===id)){gearWeapon.field.value=id;render();}
  }
 });
 apply(defaults);
 if(game?.world?.items)applyCatalogue(listCalculatorGear(game.world.items));
 else getCalculatorGear(game).then(applyCatalogue).catch(()=>{if(gearBlock.isConnected)gearMessage.textContent="Gear sets couldn’t load. The manual calculator still works.";});
 return {element:calculator,setTarget(monster,label=monster?.name,id){
  incoming.setEnemy(monster,id);showMode("dealt");
  const [, min,max]=specs.defense;
  inputs.defense.input.value=String(bounded(monster?.defense,min,max,0));
  inputs.equipmentDefense.input.value=String(equipmentBonus(monster,"equipmentDefense"));
  targetArmor.field.value="custom";inputs.armorBonus.input.value="0";
  targetNote.textContent=label?`Target: ${label}`:"";targetNote.hidden=!label;render();
 }};
}
