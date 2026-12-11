import {STAT_LABELS,statKeys} from "./item-stats.js";
import {seedGrowthText} from "./seed-info.js";
export const COMBAT_GROUPS=[
 ["Attack bonuses",["stabAttack","slashAttack","crushAttack","magicAttack","rangedAttack"]],
 ["Defense bonuses",["stabDefense","slashDefense","crushDefense","magicDefense","rangedDefense"]],
 ["Other bonuses",["strengthBonus","rangedStrength","magicDamage","prayer"]]
];
export const COMBAT_KEYS=COMBAT_GROUPS.flatMap(([,keys])=>keys);
export const STAT_SHORT={stabAttack:"Stab",slashAttack:"Slash",crushAttack:"Crush",magicAttack:"Magic",rangedAttack:"Ranged",stabDefense:"Stab",slashDefense:"Slash",crushDefense:"Crush",magicDefense:"Magic",rangedDefense:"Ranged",strengthBonus:"Melee strength",rangedStrength:"Ranged strength",magicDamage:"Magic damage",prayer:"Prayer"};
export function formatStat(key,value){if(COMBAT_KEYS.includes(key))return (value>=0?"+":"")+value+(key==="magicDamage"?"%":"");return String(value)+(key==="attackSpeed"?" ticks ("+(Math.round(value*600)/1000)+" s)":["radius","bowRange"].includes(key)?" tiles":"");}
export function combatTotals(equipment){
 const totals=Object.fromEntries(COMBAT_KEYS.map(k=>[k,0]));
 for(const slot of ["sword","head","chest","legs","boots","gloves","offhand","ammo"]){
  const item=equipment.item(slot);if(!item)continue;
  for(const k of COMBAT_KEYS)if(Number.isFinite(item[k])&&statKeys(item).includes(k))totals[k]+=item[k];
 }
 return {...totals,attackSpeed:equipment.item("sword")?.attackSpeed??null};
}
export function statSections(item){
 const keys=statKeys(item),sections=[];
 for(const [name,group] of COMBAT_GROUPS){const fields=group.filter(k=>keys.includes(k));if(fields.length)sections.push({name,fields:fields.map(k=>[k,item.weaponClass==="bow"&&k==="rangedAttack"?"Bow accuracy":item.weaponClass==="bow"&&k==="rangedStrength"?"Bow power":item.category==="Ammo"&&k==="rangedStrength"?"Arrow damage":STAT_SHORT[k],item[k]??0])});}
 if(item?.heal>0||item?.restoreStamina>0)sections.push({name:"Food",fields:[...(item.heal>0?[["heal",item.healOverTime?"HP per second":item.bites?"HP per bite":"Health restored",item.heal]]:[]),...(item.healOverTime?[["duration","Duration (seconds)",item.healOverTime]]:[]),...(item.bites?[["bites","Bites remaining",item.bites]]:[]),...(item.restoreStamina>0?[["restoreStamina","Stamina restored",item.restoreStamina]]:[])]});
 if(item?.growingInfo){const d=item.growingInfo;sections.push({name:"Growing information",fields:[["growth","Growth time",seedGrowthText(item)],["farmingLevel","Farming level",d.level],["seasons","Seasons",d.seasons.join(", ")]]});}
 const other=keys.filter(k=>!COMBAT_KEYS.includes(k));if(other.length)sections.push({name:"Properties",fields:other.map(k=>[k,item.weaponClass==="bow"&&k==="attackSpeed"?"Draw speed":STAT_LABELS[k],item[k]??0])});
 return sections;
}
export function appendStatSection(parent,name,fields){
 const section=document.createElement("section"),heading=document.createElement("h4"),list=document.createElement("dl");
 section.className="rpg-stat-section";heading.textContent=name;
 for(const [key,label,value] of fields){const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=label;dd.textContent=value===null?"—":formatStat(key,value);if(COMBAT_KEYS.includes(key)){if(value>0)dd.className="stat-positive";else if(value<0)dd.className="stat-negative";}list.append(dt,dd);}
 section.append(heading,list);parent.append(section);
}
// Choose a viewport-contained position beside the focused item, or above it
// when neither side has enough room. Keep the full tooltip on screen.
export function itemTooltipPosition(rect,width,height,vw,vh){
 const pad=8,gap=10,maxX=Math.max(pad,vw-width-pad),maxY=Math.max(pad,vh-height-pad);
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 let x,y;
 if(rect.right+gap+width<=vw-pad){x=rect.right+gap;y=rect.top;}
 else if(rect.left-gap-width>=pad){x=rect.left-gap-width;y=rect.top;}
 else{x=(rect.left+rect.right-width)/2;const above=rect.top-gap-height,below=rect.bottom+gap;y=above>=pad?above:below+height<=vh-pad?below:rect.top>=vh-rect.bottom?above:below;}
 return {left:clamp(x,pad,maxX),top:clamp(y,pad,maxY)};
}
export class ItemTooltip{
 constructor(dialog,tooltipId="rpg-item-tooltip"){this.dialog=dialog;this.element=document.getElementById(tooltipId);this.target=null;
  dialog.addEventListener("close",()=>this.hide());dialog.addEventListener("scroll",()=>{if(!this.target)return;if(document.activeElement===this.target)this.position();else this.hide();},true);window.addEventListener("resize",()=>{if(this.target)this.position();});
 }
 bind(button,item,quantity=1){
  if(!item)return;
  button.addEventListener("pointerenter",()=>this.show(button,item,quantity));button.addEventListener("pointerleave",()=>{if(document.activeElement!==button)this.hide(button);});
  button.addEventListener("focus",()=>this.show(button,item,quantity));button.addEventListener("blur",()=>this.hide(button));
  button.addEventListener("pointerdown",()=>this.hide(button));
 }
 show(target,item,quantity){
  if(!this.dialog.open||!target.isConnected)return;this.hide();this.target=target;
  const el=this.element,title=document.createElement("strong"),subtitle=document.createElement("p");title.textContent=item.name;subtitle.textContent=item.category+" · Quantity "+quantity;el.replaceChildren(title,subtitle);
  for(const section of statSections(item))appendStatSection(el,section.name,section.fields);
  el.hidden=false;target.setAttribute("aria-describedby",el.id);
  this.position();
 }
 position(){
  const target=this.target,el=this.element;if(!target?.isConnected||!this.dialog.open){this.hide();return;}
  const rect=target.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  const pos=itemTooltipPosition(rect,el.offsetWidth,el.offsetHeight,vw,vh);
  el.style.left=pos.left+"px";el.style.top=pos.top+"px";
 }
 hide(target){if(target&&target!==this.target)return;this.target?.removeAttribute("aria-describedby");this.target=null;this.element.hidden=true;}
}
