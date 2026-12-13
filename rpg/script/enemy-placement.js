import {validMonster,MONSTER_FIELDS,MONSTER_EQUIPMENT_FIELDS} from "./monster-config.js";
import {SPECIALS,validSpecials} from "./enemy-specials.js";
export function spawnSettings(base,raw={}){
 if(!base)return null;
 const out={...base};for(const key of [...Object.keys(MONSTER_FIELDS),...Object.keys(MONSTER_EQUIPMENT_FIELDS),"name","aggressive","specials","lootTable"])if(raw[key]!==undefined)out[key]=raw[key];
 return validMonster("spawn",out)?out:null;
}
export function configureEnemy(base,initial,done){
 const d=document.createElement("dialog"),form=document.createElement("form"),h=document.createElement("h3");h.textContent="Enemy placement settings";form.append(h);d.append(form);document.body.append(d);
 const value=spawnSettings(base,initial)??base,inputs={};const field=(key,label,type,min,max)=>{const l=document.createElement("label"),input=document.createElement("input");l.textContent=label;input.type=type;input.name=key;if(type==="checkbox")input.checked=value[key]===true;else{input.value=value[key]??"";if(type==="number"){input.min=min;input.max=max;input.step=1;}}l.append(input);form.append(l);inputs[key]=input;};
 field("name","Name","text");inputs.name.maxLength=40;field("aggressive","Aggressive","checkbox");for(const [key,[label,min,max]] of Object.entries(MONSTER_FIELDS))field(key,label,"number",min,max);
 const boss=document.createElement("label"),bossInput=document.createElement("input");bossInput.type="checkbox";bossInput.checked=initial?.boss===true;boss.append("Dungeon boss ",bossInput);form.append(boss);
 const specs=document.createElement("fieldset"),legend=document.createElement("legend");legend.textContent="Special mechanics (choose any)";specs.append(legend);const boxes=[];
 for(const [id,s] of Object.entries(SPECIALS)){const l=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.value=id;c.checked=value.specials?.includes(id)??false;l.append(c," "+s.name+" ("+s.warning/1000+"s warning)");specs.append(l);boxes.push(c);}form.append(specs);
 const error=document.createElement("p"),ok=document.createElement("button"),cancel=document.createElement("button");ok.textContent="Use settings";cancel.type="button";cancel.textContent="Cancel";cancel.onclick=()=>d.close();form.append(error,ok,cancel);d.style.cssText="max-height:85vh;max-width:min(700px,95vw);overflow:auto;color:#fff0ce;background:#23484c";form.style.cssText="display:grid;gap:8px";specs.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px";
 form.onsubmit=e=>{e.preventDefault();const raw=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.type==="number"?v.valueAsNumber:v.type==="checkbox"?v.checked:v.value.trim()]));raw.specials=boxes.filter(c=>c.checked).map(c=>c.value);if(!spawnSettings(base,raw)){error.textContent="Check the name and numeric ranges.";return;}done({...raw,boss:bossInput.checked});d.close();};d.addEventListener("close",()=>d.remove(),{once:true});d.showModal();
}
