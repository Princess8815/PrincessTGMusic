import {estimateIncomingCombat} from "./combat-incoming.js";
import {DAMAGE_TYPES} from "./combat-style-stats.js";

const byName=new Intl.Collator(undefined,{numeric:true,sensitivity:"base"});
const fmt=n=>new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(n);
const titleCase=s=>s.charAt(0).toUpperCase()+s.slice(1);
const node=(name,text,cls)=>{const el=document.createElement(name);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
function options(select,entries){
 const prior=select.value;
 select.replaceChildren(...entries.map(([id,name])=>{const option=node("option",name);option.value=id;return option;}));
 if(entries.some(([id])=>id===prior))select.value=prior;
}
function field(text,input,host,key){
 const el=node("label",text,"combat-calc-field");input.setAttribute("aria-label",text);
 input.dataset.controllerKey="calc-taken:"+key;el.append(input);host.append(el);return {el,input};
}
function fold(title,host){
 const detail=node("details",null,"combat-calc-fold"),summary=node("summary",title),body=node("div",null,"combat-calc-controls");
 summary.tabIndex=0;detail.append(summary,body);host.append(detail);return body;
}
const SLOT_NAMES=["sword","ammo","head","chest","legs","boots","gloves","offhand"];
const bounded=(value,min,max,fallback)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;

export function mountIncomingPanel(panel,game,monsters={}){
 const root=node("section",null,"calc-taken"),intro=node("p","See what an ordinary enemy attack does to your character after defense and armor.");
 const summary=node("div",null,"combat-calc-summary");summary.setAttribute("aria-live","polite");
 const resultFields=[["averageHit","Average per attack"],["averageOnHit","Average when damaged"],["maxHit","Max damage taken"],["damageChance","Chance to take damage"]];
 const values={};for(const [key,label] of resultFields){
  const box=node("div"),value=node("strong");value.dataset.takenMetric=key;values[key]=value;box.append(node("span",label),value);summary.append(box);
 }
 const reminder=node("p","Average per attack includes misses and fully blocked hits.","calc-result-note");
 const enemyGroup=node("section",null,"calc-card"),defenderGroup=node("section",null,"calc-card");
 const enemyGrid=node("div",null,"combat-calc-controls"),userGrid=node("div",null,"combat-calc-controls");
 enemyGroup.append(node("h4","Enemy"),enemyGrid);defenderGroup.append(node("h4","Your defense"),userGrid);
 const sorted=Object.entries(monsters).filter(([,m])=>m&&Number.isFinite(m.maxHit)&&Number.isFinite(m.attack)).sort((a,b)=>byName.compare(a[1].name??a[0],b[1].name??b[0]));
 const {input:enemy}=field("Enemy preset",node("select"),enemyGrid,"enemy");
 options(enemy,[["","Custom enemy"],...sorted.map(([id,m])=>[id,m.name??id])]);
 enemy.parentElement.classList.add("calc-field-wide");
 const custom=node("div",null,"combat-calc-controls calc-field-wide");
 const presetInfo=node("p",null,"calc-field-wide");
 presetInfo.id="rpg-incoming-preset-info";
 enemyGrid.append(custom,presetInfo);
 const fields={};
 function number(key,caption,def,min,max,host){
  const input=node("input");input.type="number";input.min=min;input.max=max;input.step=1;input.value=def;input.dataset.defaultValue=def;
  const obj=field(caption,input,host,key);fields[key]=obj;return obj;
 }
 function read(key){
  const {input}=fields[key];return bounded(input.valueAsNumber,Number(input.min),Number(input.max),Number(input.dataset.defaultValue));
 }
 number("attack","Enemy Attack",12,1,1000,custom);
 number("maxHit","Enemy base max hit",8,1,10000,custom);
 const advancedEnemy=fold("Custom enemy bonuses",custom);
 advancedEnemy.parentElement.classList.add("calc-field-wide");
 number("strength","Enemy Strength",1,1,1000,advancedEnemy);
 number("equipmentAttack","Enemy accuracy bonus",0,0,10000,advancedEnemy);
 number("equipmentStrength","Enemy damage bonus",0,0,10000,advancedEnemy);
 const {input:type}=field("Enemy damage type",node("select"),advancedEnemy,"type");
 options(type,DAMAGE_TYPES.map(k=>[k,titleCase(k)]));type.value="crush";
 number("defense","Your Defense level",1,0,1000,userGrid);
 const {input:armor}=field("Your armor",node("select"),userGrid,"armor");
 number("bonus","Armor bonus vs this attack",0,-80000,80000,userGrid);
 const advancedDefense=fold("More defense options",defenderGroup);
 number("mount","Mount defense bonus (%)",0,0,1000,advancedDefense);
 const {input:style}=field("Defensive stance",node("select"),advancedDefense,"stance");
 options(style,[["standard","Off"],["defense","On"]]);
 const equip=node("button","Use my equipped gear");equip.type="button";equip.disabled=!game?.player?.equipment;
 const reset=node("button","Reset damage taken");reset.type="button";
 const actions=node("div",null,"combat-calc-actions");actions.append(equip,reset);
 const details=fold("What counts in this estimate?",root);
 const exact=node("p"),limits=node("p","This models ordinary attacks, not boss specials, dodging, damage absorbed by your mount, or your current HP.");
 details.append(exact,limits);
 root.prepend(intro,summary,reminder,enemyGroup,defenderGroup,actions);panel.replaceChildren(root);
 let setList=[],currentGear=null;
 function changeArmor(){
  options(armor,[["none","No armor"],["custom","Enter an armor bonus"],...(currentGear?[["current","My equipped gear"]]:[]),
   ...setList.map(set=>["set:"+set.id,set.name])]);
 }
 function render(){
  const preset=monsters[enemy.value];
  custom.hidden=!!preset;presetInfo.hidden=!preset;
  if(preset)presetInfo.textContent=`Attack ${preset.attack} · base max hit ${preset.maxHit} · ${titleCase(preset.damageType??"crush")}`;
  const monster=preset??{attack:read("attack"),maxHit:read("maxHit"),strength:read("strength"),
   equipmentAttack:read("equipmentAttack"),equipmentStrength:read("equipmentStrength"),damageType:type.value};
  const selected=setList.find(set=>"set:"+set.id===armor.value);
  const defenderGear=armor.value==="current"?currentGear:selected?.slots;
  fields.bonus.el.hidden=armor.value!=="custom";
  const result=estimateIncomingCombat({monster,defenderLevel:read("defense"),armorBonus:armor.value==="custom"?read("bonus"):0,
   defenderGear,defenseStyle:style.value==="defense",mountDefense:read("mount")});
  for(const [key] of resultFields)values[key].textContent=key==="damageChance"?fmt(result[key]*100)+"%":fmt(result[key]);
  exact.textContent=`Effective defense: ${fmt(result.defense)}. Flat reduction: ${fmt(result.reduction)} damage from each landed hit. “Average when damaged” excludes attacks that deal zero damage.`;
 }
 root.addEventListener("input",render);root.addEventListener("change",render);
 reset.onclick=()=>{
  for(const {input} of Object.values(fields))input.value=input.dataset.defaultValue;
  enemy.value="";armor.value="none";type.value="crush";style.value="standard";render();
 };
 equip.onclick=()=>{
  const player=game?.player;if(!player?.equipment)return;
  currentGear=Object.fromEntries(SLOT_NAMES.map(slot=>[slot,player.equipment.item(slot)]));
  changeArmor();armor.value="current";fields.defense.input.value=player.skills?.defense?.level??1;
  fields.mount.input.value=player.mount?.defense??0;style.value=player.combatStyle==="defense"?"defense":"standard";render();
 };
 changeArmor();render();
 return {setGear(catalogue){setList=catalogue?.armorSets??[];changeArmor();render();},
  setEnemy(m,id){const match=sorted.find(([key,preset])=>key===id||preset===m)??sorted.find(([,preset])=>preset.name===m?.name);
   if(match){enemy.value=match[0];render();}
  }
 };
}
