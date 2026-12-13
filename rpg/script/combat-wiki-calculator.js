import {combatProfile, hitChance, STYLES} from "./combat.js";
import {isBow, rangedMaxHit} from "./archery.js";
import {combatTotals} from "./equipment-stats.js";
import {equipmentBonus} from "./monster-config.js";

const MAX_LEVEL=1_000_000;
const specs={
 attack:["Attack level",1,MAX_LEVEL,1],
 strength:["Strength level",1,MAX_LEVEL,1],
 ranged:["Ranged level",1,MAX_LEVEL,1],
 meleeAccuracy:["Best of stab, slash, or crush attack bonuses",0,80_000,0],
 strengthBonus:["Melee strength bonus",-80_000,80_000,0],
 rangedAttack:["Total ranged attack bonus",0,80_000,0],
 bowPower:["Bow power",0,10_000,0],
 arrowDamage:["Arrow damage",1,10_000,1],
 draw:["Bow draw (%)",0,100,100],
 mountAttack:["Mount attack bonus (%)",0,1000,0],
 defense:["Target Defense level",0,1000,0],
 equipmentDefense:["Target equipment defense bonus",0,10_000,0]
};
const bounded=(value,min,max,otherwise)=>Number.isFinite(Number(value))&&value!==null&&value!==""?Math.max(min,Math.min(max,Math.round(Number(value)))):otherwise;
export const COMBAT_WIKI_DEFAULTS=Object.freeze({style:"attack",...Object.fromEntries(Object.entries(specs).map(([id,[,,,initial]])=>[id,initial]))});

export function estimateCombat(input={}){
 const stats=Object.fromEntries(Object.entries(specs).map(([key,[,min,max,fallback]])=>[key,bounded(input[key],min,max,fallback)]));
 const ranged=input.style==="ranged",style=STYLES.includes(input.style)?input.style:"attack";
 const weapon=ranged
  ?{weaponClass:"bow",rangedAttack:stats.rangedAttack,rangedStrength:stats.bowPower}
  :{category:"Weapon",stabAttack:stats.meleeAccuracy,strengthBonus:stats.strengthBonus};
 const ammo={category:"Ammo",rangedStrength:stats.arrowDamage};
 const player={
  skills:Object.fromEntries(["attack","strength","ranged"].map(id=>[id,{level:stats[id]}])),
  equipment:{item:slot=>slot==="sword"?weapon:slot==="ammo"&&ranged?ammo:null},
  mount:{attack:stats.mountAttack}
 };
 const profile=combatProfile(player,style);
 // A projectile updates its full-draw profile to the actual charge at release.
 const maxHit=ranged&&stats.draw<100
  ?Math.max(1,Math.round(rangedMaxHit(weapon,ammo,stats.draw/100,stats.ranged)*(1+stats.mountAttack/100)))
  :profile.maxHit;
 const targetDefense=stats.defense+equipmentBonus(stats,"equipmentDefense");
 const chance=hitChance(profile.accuracy,targetDefense);
 const averageOnHit=(1+maxHit)/2;
 return {maxHit,averageOnHit,averageHit:chance*averageOnHit,hitChance:chance,accuracy:profile.accuracy,targetDefense};
}

export function combatLevelSeries(input={}){
 const levelKey=input.style==="ranged"?"ranged":"strength",selected=bounded(input[levelKey],1,MAX_LEVEL,1);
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
 const x0=56,x1=626,y0=14,y1=174,levelTitle=data.levelKey==="ranged"?"Ranged level":"Strength level";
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

export function mountCombatWikiCalculator(container,game){
 const calculator=node("section",null,"combat-calc");
 const heading=node("h3","Combat calculator");
 const intro=node("p","Change the attacker’s stats or target’s defense to compare max hit and average damage. The target starts at zero defense.");
 const controls=node("div",null,"combat-calc-controls");
 const styleLabel=node("label","Attack type or style","combat-calc-style"),style=node("select");
 for(const [id,label] of [["attack","Melee · Attack (accuracy)"],["strength","Melee · Strength (damage)"],["defense","Melee · Defense"],["ranged","Ranged · Bow and arrow"]]){
  const o=node("option",label);o.value=id;style.append(o);
 }
 styleLabel.append(style);controls.append(styleLabel);
 const inputs={},quickSliders={attack:120,strength:120,ranged:120,defense:120,equipmentDefense:120},defaults={...COMBAT_WIKI_DEFAULTS};
 for(const [key, [caption,min,max,initial]] of Object.entries(specs)){
  const box=node("div",null,"combat-calc-field"),label=node("label",caption),input=node("input");
  input.type=key==="draw"?"range":"number";input.min=String(min);input.max=String(max);input.step="1";input.value=String(initial);
  input.dataset.combatCalc=key;
  label.append(input);box.append(label);
  let slider=null;
  if(quickSliders[key]){
   slider=node("input");slider.type="range";slider.min=min;slider.max=quickSliders[key];slider.step=1;slider.value=initial;slider.setAttribute("aria-label",caption+" slider");
   slider.addEventListener("input",()=>{input.value=slider.value;input.dispatchEvent(new Event("input"));});box.append(slider);
  }
  inputs[key]={input,label:box,slider};controls.append(box);
 }
 const actions=node("div",null,"combat-calc-actions"),reset=node("button","Reset to defaults"),load=node("button","Use my current stats"),drawText=node("span");
 for(const button of [load,reset])button.type="button";
 load.disabled=!game?.player?.equipment;
 actions.append(load,reset,drawText);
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
 const notes=node("details",null,"combat-calc-notes");
 const formula=node("p"), scope=node("p","The graph shows an ordinary hit attempt. A miss counts as zero for the per-attack average. Shields, phase rules, projectile travel, and remaining target HP aren’t modeled.");
 notes.append(node("summary","How this calculation works"),formula,scope);
 calculator.append(heading,intro,targetNote,summary,chartFrame,controls,actions,notes);container.replaceChildren(calculator);
 const read=()=>({...Object.fromEntries(Object.entries(inputs).map(([key,{input}])=>[key,input.value])),style:style.value});
 function render(){
  const input=read(),ranged=input.style==="ranged";
  for(const key of ["attack","strength","meleeAccuracy","strengthBonus"])inputs[key].label.hidden=ranged;
  for(const key of ["ranged","rangedAttack","bowPower","arrowDamage","draw"])inputs[key].label.hidden=!ranged;
  drawText.textContent=ranged?`Draw: ${input.draw}%`:"";
  for(const [key,{slider}] of Object.entries(inputs))if(slider)slider.value=String(Math.min(quickSliders[key],Number(input[key])));
  const result=estimateCombat(input),series=combatLevelSeries(input);
  for(const [id] of labels)values[id].textContent=id==="hitChance"?fmt(result[id]*100)+"%":fmt(result[id]);
  plot(chart,series,result);
  formula.textContent=(ranged
   ?"Bow accuracy = 12 + 1.2 × Ranged level + 0.8 × ranged attack. Base max hit = arrow damage × bow power factor × draw factor × Ranged skill factor, rounded down (minimum 1)."
   :"Melee accuracy = Attack level + best attack bonus ÷ 4. Base max hit = 1 + (Strength level + melee strength bonus) ÷ 4, rounded down (minimum 1). Attack style adds 3 accuracy; Strength style adds 4 inside the damage brackets.")
   +` Effective accuracy: ${fmt(result.accuracy)}; target defense: ${fmt(result.targetDefense)}. Hit chance is (accuracy + 2) ÷ (accuracy + defense + 4), clamped to 10–95%. Average on a hit is (max hit + 1) ÷ 2. Multiply that by hit chance for the average per attack.`;
 }
 for(const [key,{input}] of Object.entries(inputs))input.addEventListener("input",()=>{
  if(key==="defense"||key==="equipmentDefense")targetNote.hidden=true;
  render();
 });
 style.addEventListener("change",render);
 const apply=(settings)=>{
  style.value=settings.style;
  for(const [key,{input}] of Object.entries(inputs))input.value=String(settings[key]);
  render();
 };
 reset.addEventListener("click",()=>{targetNote.hidden=true;apply(defaults);});
 load.addEventListener("click",()=>{
  const player=game?.player,equipment=player?.equipment;if(!equipment)return;
  const totals=combatTotals(equipment),weapon=equipment.item("sword"),ammo=equipment.item("ammo");
  apply({...defaults,
   style:isBow(weapon)?"ranged":STYLES.includes(player.combatStyle)?player.combatStyle:"attack",
   attack:player.skills?.attack?.level??1,strength:player.skills?.strength?.level??1,ranged:player.skills?.ranged?.level??1,
   meleeAccuracy:Math.max(0,totals.stabAttack,totals.slashAttack,totals.crushAttack),
   strengthBonus:totals.strengthBonus,rangedAttack:Math.max(0,totals.rangedAttack),
   bowPower:Math.max(0,weapon?.rangedStrength??0),arrowDamage:Math.max(1,ammo?.rangedStrength??1),
   mountAttack:Math.max(0,player.mount?.attack??0),defense:inputs.defense.input.value,equipmentDefense:inputs.equipmentDefense.input.value
  });
 });
 apply(defaults);
 return {element:calculator,setTarget(monster,label=monster?.name){
  const [, min,max]=specs.defense;
  inputs.defense.input.value=String(bounded(monster?.defense,min,max,0));
  inputs.equipmentDefense.input.value=String(equipmentBonus(monster,"equipmentDefense"));
  targetNote.textContent=label?`Target: ${label}`:"";targetNote.hidden=!label;render();
 }};
}
