import {mountCombatSlotRow} from "./combat-slot-editor.js?v=ten-bar-slots-1";
const STYLES=Object.freeze([["melee","Melee"],["ranged","Ranged"],["magic","Magic"]]);
const elementalOrder=["air","water","earth","fire"];
const glyph={air:"◌",water:"◈",earth:"⬟",fire:"✦",cosmic:"✧",body:"✚",blood:"◆"};
const styleName=style=>STYLES.find(([id])=>id===style)?.[1]??"Melee";
const validStyle=style=>STYLES.some(([id])=>id===style);
const norm=text=>String(text??"").toLocaleLowerCase().trim();
const text=(tag,value,className)=>{
 const el=document.createElement(tag);el.textContent=value??"";
 if(className)el.className=className;return el;
};

export function filterLoadoutSpells(spells,query){
 const words=norm(query).split(/\s+/).filter(Boolean);
 return (spells??[]).filter(spell=>words.every(word=>norm([spell.name,spell.id,spell.category,spell.description,spell.level,spell.element,spell.group].filter(p=>p!=null).join(" ")).includes(word)));
}

function setOptions(select,rows,selected){
 const frag=document.createDocumentFragment();
 for(const [id,label] of rows){const option=text("option",label);option.value=id;frag.append(option);}
 select.replaceChildren(frag);select.value=selected??"";
}

function entries(list){
 if(Array.isArray(list))return list;
 return list&&typeof list==="object"?Object.values(list):[];
}

export function runeLabel(spell,items,freeRune=null){
 if(typeof spell.runes==="string")return spell.runes;
 const from=spell.runes??spell.requirements?.runes;
 const list=Array.isArray(from)?from:from?Object.entries(from).map(([id,quantity])=>({id,quantity})):[];
 const runes=list.map(row=>{
  if(typeof row==="string")return items[row]?.name??row;
  const id=row.id??row.item??row.rune??row.itemId;
  return (row.quantity??row.qty??row.amount??row.count??1)+" × "+(row.name??items[id]?.name??id??"Rune")+(id===freeRune?" (covered by equipped wand or staff)":"");
 });
 if(!runes.length&&spell.rune&&spell.cost)runes.push(`${spell.cost} × ${items[spell.rune]?.name??spell.rune}`);
 return runes.length?runes.join(", "):"None";
}

export function mountCombatLoadoutUI(game){
 const by=id=>document.getElementById(id);
 const dialogs={spellbook:by("rpg-spellbook-dialog"),loadouts:by("rpg-combat-loadouts-dialog"),settings:by("combat-settings-dialog")};
 const search=by("spellbook-search"),spellList=by("spellbook-list"),detail=by("spellbook-details"),spellState=by("spellbook-status");
 const autoSpell=by("spellbook-assign-auto"),manualSpell=by("spellbook-assign-manual"),barPreview=by("spellbook-bar-preview"),slotRoot=by("spellbook-combat-slots");
 const loadoutStyle=by("loadout-style"),equipped=by("loadout-saved-gear"),capture=by("loadout-capture"),apply=by("loadout-apply"),loadoutState=by("loadout-status");
 const settingsStyle=by("combat-settings-loadout-style"),food=by("combat-manual-food"),autoFood=by("combat-auto-food"),autoEat=by("combat-auto-eat"),threshold=by("combat-auto-eat-below"),below=by("combat-auto-eat-lower"),above=by("combat-auto-eat-higher"),summary=by("combat-assignment-summary"),foodInput=by("combat-settings-use-food"),settingsState=by("combat-loadout-settings-status");
 const spellSlots=by("combat-settings-spell-slots"),settingsAutoSpell=by("combat-loadout-auto-spell"),settingsManualSpell=by("combat-loadout-manual-spell");
 const api=()=>game.combatLoadouts;
 const getItems=()=>game.world?.items??{};
 const itemsLabel=id=>getItems()[id]?.name??id?.replaceAll("_"," ")??"Not assigned";
 let style="melee",spellId=null,spellGridStamp="",slotChoice=null,moveSource=null;
 const slotRow=mountCombatSlotRow(slotRoot,chooseSpellbookSlot);
 const freeRune=()=>game.player?.equipment.item("sword")?.freeRune;
 const runeCost=spell=>runeLabel(spell,getItems(),freeRune());
 function changeStyle(id){style=validStyle(id)?id:style;refresh();}
 const getSettings=()=>api()?.settings(style)??{};
 const getSpells=()=>entries(api()?.getUiSpells());
 const spellName=id=>id==null||id===""?"Not assigned":getSpells().find(spell=>spell.id===id)?.name??itemsLabel(id);
 function status(el,message,failed=false){
  el.textContent=message??"";el.classList.toggle("loadout-error",Boolean(failed));
 }
 function withResult(result,onSuccess){
  const success=result!==false&&result?.ok!==false;
  return {ok:success,text:success?onSuccess:result?.reason??"This change isn’t available right now."};
 }
 function update(patch,report,success){
  if(!api())return status(report,"Load a character to change these settings.",true);
  const result=withResult(api().update(style,patch),success);
  refresh();status(report,result.text,!result.ok);
 }
 function clearState(){for(const el of [spellState,loadoutState,settingsState])status(el,"");}
 function renderSpellDetails(spell){
  const settings=getSettings(),number=(settings.activeBar??0)+1;
  renderBarSlots();
  for(const [i,button] of [...barPreview.children].entries()){
   button.textContent="Bar "+(i+1);
   button.setAttribute("aria-pressed",String(i===number-1));
  }
  by("spellbook-clear-auto").disabled=!settings.autoSpell;
  by("spellbook-clear-bar").disabled=!(slotChoice===null?settings.manualSpell:settings.bars?.[number-1]?.slots[slotChoice]);
  if(!spell){detail.replaceChildren(text("p","No spells match your search."));autoSpell.disabled=manualSpell.disabled=true;return;}
  const title=text("h3",spell.name);
  const description=text("p",spell.description??"");
  const properties=document.createElement("dl");
  function property(name,value){properties.append(text("dt",name),text("dd",String(value)));}
  if(spell.category??spell.group)property("Spell type",spell.category??spell.group);
  if(spell.level!=null)property("Magic level",spell.level);
  if(spell.base!=null)property("Base damage",spell.base);
  if(spell.range>0)property("Range",`${spell.range} tiles`);
  if(spell.cooldownMs)property("Cooldown",`${(spell.cooldownMs/1000).toFixed(2).replace(/0+$/,"").replace(/\.$/,"")} seconds`);
  property("Rune cost",runeCost(spell));
  property("Requirements",spell.castable===false?(spell.reason??"Not met"):spell.castable===true?"Level and membership met · needs staff and runes":"Check your staff, level, and runes");
  detail.replaceChildren(title,description,properties);
  autoSpell.textContent=settings.autoSpell===spell.id?"RT · Auto spell set":"RT · Set auto spell";
  manualSpell.textContent="LT · Assign to Bar "+number+(slotChoice===null?"":" slot "+((slotChoice+1)%10));
  manualSpell.disabled=!api()||spell.assignable===false;autoSpell.disabled=manualSpell.disabled||spell.autoAssignable===false;
 }
 function pickSpell(id){
  spellId=id;
  for(const button of spellList.querySelectorAll("button[data-spell-id]"))button.setAttribute("aria-pressed",String(button.dataset.spellId===id));
  renderSpellDetails(getSpells().find(spell=>spell.id===id));
 }
 function focusSpell(focus=button=>button.focus({preventScroll:true})){
  const cell=[...spellList.children].find(button=>button.dataset.spellId===spellId);
  if(cell)focus(cell);
 }
 function renderSpellbook(){
  const filtered=filterLoadoutSpells(getSpells(),search.value).sort((a,b)=>(a.rank??8)-(b.rank??8)||((a.rank&&b.rank)?elementalOrder.indexOf(a.element)-elementalOrder.indexOf(b.element):a.level-b.level));
  const focused=document.activeElement?.dataset?.spellId,stamp=filtered.map(s=>s.id).join(",");
  if(!filtered.some(s=>s.id===spellId))spellId=filtered[0]?.id??null;
  if(stamp!==spellGridStamp){
   spellGridStamp=stamp;
   const list=document.createDocumentFragment();
   for(const spell of filtered){
    const button=text("button","","loadout-spell-choice");button.type="button";button.dataset.spellId=spell.id;button.dataset.controllerKey="spell:"+spell.id;button.dataset.element=spell.element??"arcane";
    const rune=text("span",glyph[spell.element]??"✧","spell-glyph");rune.setAttribute("aria-hidden","true");
    button.append(rune,text("strong",spell.name,"spell-name"),text("small","Lv "+spell.level+(spell.rank?" · "+spell.rank+"/7":"")));
    button.addEventListener("focus",()=>pickSpell(spell.id));
    button.addEventListener("click",()=>pickSpell(spell.id));
    list.append(button);
   }
   spellList.replaceChildren(list);
   if(focused)focusSpell();
  }
  const auto=getSettings().autoSpell;
  const byId=new Map(filtered.map(spell=>[spell.id,spell]));
  for(const button of spellList.children){
   const assigned=button.dataset.spellId===auto;
   button.classList.toggle("spell-auto-assigned",assigned);
   const name=button.querySelector("strong").textContent;
   const cost="Rune cost: "+runeCost(byId.get(button.dataset.spellId));
   button.title=cost;button.setAttribute("aria-label",name+(assigned?", auto attack spell. ":". ")+cost);
  }
  pickSpell(spellId);
 }
 function renderBarSlots(){
  const bar=getSettings().activeBar??0;
  slotRow.render(api()?.combatHotbarEntries("magic",bar)??[],{selected:slotChoice,source:moveSource?.bar===bar?moveSource.slot:null});
 }
 function chooseSpellbookSlot(slot){
  const bar=getSettings().activeBar??0,here={bar,slot};
  if(moveSource){
   if(moveSource.bar===bar&&moveSource.slot===slot){moveSource=null;slotChoice=slot;status(spellState,"Move canceled.");}
   else if(api().moveCombatSlot(moveSource,here,"magic")){moveSource=null;slotChoice=slot;status(spellState,"Shortcut moved.");}
  }else{
   slotChoice=slot;
   if(getSettings().bars?.[bar]?.slots[slot]){
    moveSource=here;status(spellState,"Choose a destination to move or swap, even on another bar. LT replaces this slot.");
   }else status(spellState,"Select a spell, then press LT to assign it here.");
  }
  renderSpellDetails(getSpells().find(spell=>spell.id===spellId));
 }
 function assign(key){
  if(!spellId)return;
  const spell=getSpells().find(row=>row.id===spellId);if(!spell||spell.assignable===false||key==="autoSpell"&&spell.autoAssignable===false)return;
  const bar=getSettings().activeBar??0;
  if(key==="autoSpell"){update({autoSpell:spellId},spellState,spell.name+" assigned to the auto attack.");return;}
  const result=api().assignCombatSpell(spellId,bar,slotChoice);
  if(result.ok){moveSource=null;slotChoice=null;}
  refresh();status(spellState,result.ok?spell.name+" assigned to Bar "+(bar+1)+", slot "+((result.slot+1)%10)+".":result.reason,!result.ok);
 }
 function chooseBar(direction,index=null){
  if(index==null)api().stepBar(direction,"magic");else api().selectBar(index,"magic");
  slotChoice=null;refresh();
 }
 function gridStep(dx,dy,focus=button=>button.focus()){
  const current=document.activeElement,tabs=[...barPreview.children],row=slotRow.cells.map(cell=>cell.button),cells=[...spellList.children];
  const activate=(nodes,index)=>{const cell=nodes[Math.max(0,Math.min(nodes.length-1,index))];if(cell){cell.scrollIntoView({block:"nearest",inline:"nearest"});focus(cell);}return Boolean(cell);};
  if(tabs.includes(current)){if(dx)return activate(tabs,tabs.indexOf(current)+dx);if(dy>0)return activate(row,Math.round(tabs.indexOf(current)*4.5));return false;}
  if(row.includes(current)){const index=row.indexOf(current);if(dx)return activate(row,index+dx);if(dy<0)return activate(tabs,Math.round(index/4.5));if(dy>0)return activate(cells,Math.round(index/3));}
  const actions=[autoSpell,manualSpell,by("spellbook-clear-auto"),by("spellbook-clear-bar")].filter(button=>!button.disabled);
  if(dy<0&&actions.includes(current))return activate(cells,cells.length-1);
  const at=cells.indexOf(current);if(at<0)return false;
  const columns=getComputedStyle(spellList).gridTemplateColumns.split(/ +/).length;
  if(dy<0&&at<columns)return activate(row,Math.round(at*9/Math.max(1,columns-1)));
  const next=at+dx+dy*columns;
  if(dy>0&&next>=cells.length)return activate(actions,0);
  if(next>=0&&next<cells.length&&(!dx||Math.floor(at/columns)===Math.floor(next/columns)))activate(cells,next);
  return true;
 }
 dialogs.spellbook.spellbookController=({edge,focus})=>{
  if(edge(4)||edge(5)){chooseBar(edge(4)?-1:1);return true;}
  if(edge(6)||edge(7)){assign(edge(7)?"autoSpell":"manualSpell");focusSpell(focus);return true;}
  const dx=Number(edge(15))-Number(edge(14)),dy=Number(edge(13))-Number(edge(12));
  return Boolean((dx||dy)&&gridStep(dx,dy,focus));
 };
 function currentProfile(){return validStyle(api()?.currentStyle())?api().currentStyle():style;}
 function renderLoadouts(){
  const settings=getSettings(),gear=settings.gear??settings.equipment??{},active=currentProfile();
  by("loadout-current-style").textContent=`Equipped combat style: ${styleName(active)}`;
  const slots=[["sword","Weapon"],["head","Head"],["chest","Body"],["legs","Legs"],["boots","Boots"],["gloves","Gloves"],["offhand","Off hand"],["ammo","Ammo"]];
  const list=document.createElement("dl");
  for(const [key,label] of slots){
   const value=gear[key],id=typeof value==="string"?value:value?.id;
   list.append(text("dt",label),text("dd",id?itemsLabel(id):"—"));
  }
  equipped.replaceChildren(list);
  by("loadout-saved-inputs").textContent=`Auto spell: ${spellName(settings.autoSpell)} · Selected bar spell: ${spellName(settings.manualSpell)} · Selected bar food: ${itemsLabel(settings.manualFood)} · Auto food: ${itemsLabel(settings.autoFood)}`;
  capture.disabled=!api();apply.disabled=!api()||!Object.values(gear).some(Boolean);
 }
 function foodOptions(select,id){
  const list=entries(api()?.getUiFoods()),rows=[["","Not assigned"],...list.map(f=>[f.id,`${f.name}${f.count==null?"":` · ${f.count} available`}`])];
  if(id&&!rows.some(([key])=>key===id))rows.push([id,`${itemsLabel(id)} · not in inventory`]);
  setOptions(select,rows,id);
 }
 function renderSettings(){
  const settings=getSettings();
  foodOptions(food,settings.manualFood);
  foodOptions(autoFood,settings.autoFood);
  autoEat.checked=settings.autoEat===true;
  threshold.value=String(settings.autoEatBelow??45);
  spellSlots.hidden=style!=="magic";
  if(style==="magic"){
   const available=getSpells().filter(spell=>spell.assignable!==false).map(spell=>[spell.id,spell.name]);
   setOptions(settingsAutoSpell,[["","No auto spell"],...available.filter(([id])=>getSpells().find(s=>s.id===id)?.autoAssignable!==false)],settings.autoSpell);
   setOptions(settingsManualSpell,[["","No manual spell"],...available],settings.manualSpell);
  }
  for(const control of [food,autoFood,autoEat,threshold,below,above])control.disabled=!api();
  summary.textContent=`Auto spell: ${spellName(settings.autoSpell)} · Selected bar spell: ${spellName(settings.manualSpell)}`;
  foodInput.hidden=style!=="magic"||!settings.manualSpell||!settings.manualFood;
 }
 function refresh(){
  for(const selector of [loadoutStyle,settingsStyle])selector.value=style;
  if(dialogs.spellbook.open)renderSpellbook();
  if(dialogs.loadouts.open)renderLoadouts();
  if(dialogs.settings.open)renderSettings();
 }
 function open(key,{useCurrent=true}={}){
  const d=dialogs[key];
  if(!d||!game.active||!api()||game.developer?.active||game.developer?.busy)return false;
  if(d.open){refresh();return true;}
  const current=Object.values(dialogs).find(dialog=>dialog.open);if(current)current.close();
  if(key==="spellbook")style="magic";
  else if(useCurrent)style=currentProfile();
  if(document.querySelector("dialog[open]"))return false;
  clearState();if(key==="spellbook"){search.value="";slotChoice=null;moveSource=null;spellId=getSettings().manualSpell??getSettings().autoSpell??null;}
  game.clearKeys();game.mobile?.setMenu(false);game.desktopMouse?.release();
  d.showModal();refresh();
  if(key==="spellbook")([...spellList.children].find(el=>el.dataset.spellId===spellId)??search).focus();
  return true;
 }
 function thresholdBy(delta){
  const next=Math.max(1,Math.min(100,Number(threshold.value||45)+delta));
  update({autoEatBelow:next},settingsState,`Auto-eat threshold: ${next}%.`);
 }
 search.addEventListener("input",renderSpellbook);
 for(const [i,button] of [...barPreview.children].entries())button.addEventListener("click",()=>chooseBar(0,i));
 by("spellbook-clear-auto").addEventListener("click",()=>update({autoSpell:null},spellState,"Auto spell cleared."));
 by("spellbook-clear-bar").addEventListener("click",()=>{
  const row=getSettings(),bar=row.activeBar??0,slot=slotChoice??row.bars[bar].slots.findIndex(e=>e?.key==="manualSpell");
  if(api().setCombatSlot(bar,slot,null,"magic")){moveSource=null;refresh();status(spellState,"Shortcut cleared.");}
 });
 dialogs.spellbook.addEventListener("keydown",e=>{const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(dir&&gridStep(...dir)){e.preventDefault();e.stopPropagation();}});
 for(const selector of [loadoutStyle,settingsStyle]){
  setOptions(selector,STYLES,style);selector.addEventListener("change",()=>{clearState();changeStyle(selector.value);});
 }
 autoSpell.addEventListener("click",()=>assign("autoSpell"));
 manualSpell.addEventListener("click",()=>assign("manualSpell"));
 capture.addEventListener("click",()=>{
  const result=withResult(api()?.capture(style),`${styleName(style)} preset saved from your equipped gear and assigned inputs.`);
  refresh();status(loadoutState,result.text,!result.ok);
 });
 apply.addEventListener("click",()=>{
  const result=withResult(api()?.apply(style),`${styleName(style)} preset equipped.`);
  refresh();status(loadoutState,result.text,!result.ok);
 });
 settingsAutoSpell.addEventListener("change",()=>update({autoSpell:settingsAutoSpell.value||null},settingsState,"Auto spell updated."));
 settingsManualSpell.addEventListener("change",()=>update({manualSpell:settingsManualSpell.value||null},settingsState,"Manual spell updated."));
 food.addEventListener("change",()=>update({manualFood:food.value||null},settingsState,"Manual food updated."));
 autoFood.addEventListener("change",()=>update({autoFood:autoFood.value||null},settingsState,"Auto-eat food updated."));
 autoEat.addEventListener("change",()=>update({autoEat:autoEat.checked},settingsState,autoEat.checked?"Auto-eat enabled.":"Auto-eat disabled."));
 threshold.addEventListener("change",()=>thresholdBy(0));
 below.addEventListener("click",()=>thresholdBy(-5));
 above.addEventListener("click",()=>thresholdBy(5));
 foodInput.addEventListener("click",()=>update({manualSpell:null},settingsState,"Manual spell cleared. The manual input now uses your assigned food."));
 by("combat-settings-spellbook").addEventListener("click",()=>open("spellbook",{useCurrent:false}));
 by("loadout-spellbook").addEventListener("click",()=>open("spellbook",{useCurrent:false}));
 by("loadout-settings").addEventListener("click",()=>open("settings",{useCurrent:false}));
 for(const key of ["spellbook","loadouts"])dialogs[key].addEventListener("close",()=>{
  if(game.active&&!document.querySelector("dialog[open]"))game.canvas.focus({preventScroll:true});
 });
 refresh();
 return {open,refresh};
}
