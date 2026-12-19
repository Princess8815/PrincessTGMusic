import {extendDeepMineWiki} from "./deep-mine-wiki.js";
import {registerArcaneItems} from "./arcane-crafting.js";
import {loadMonsters} from "./monster-config.js";
import {loadLootTables} from "./loot-tables.js";
import {registerFoodItems,registerFishingGear} from "./food-catalog.js";
import {registerTextileItems} from "./textile-workshops.js";
import {registerArcheryItems} from "./archery.js";
import {watchStaffRole} from "../../script/staff-auth.js";

const byId=id=>document.getElementById(id);
async function pregameCatalogue(){
 const response=await fetch(new URL("../json/items.json",import.meta.url));
 if(!response.ok)throw Error("Catalogue unavailable");
 const items=await response.json(),shop={};
 registerFoodItems(items);registerFishingGear(items,shop);registerTextileItems(items,shop);registerArcheryItems(items,shop);registerArcaneItems(items,shop);
 const [monsters,lootTables]=await Promise.all([loadMonsters(),loadLootTables(items)]);
 return {monsters,lootTables,items};
}

export function installRpgWiki(game){
 const dialog=byId("rpg-wiki-dialog"),scroll=byId("rpg-wiki-scroll"),catalogue=byId("rpg-wiki-catalogue"),calculator=byId("rpg-wiki-calculator"),editor=byId("rpg-wiki-editor"),editHost=byId("rpg-wiki-edit-host"),nav=byId("rpg-wiki-nav");
 const bestiaryTab=byId("rpg-wiki-bestiary-tab"),calcTab=byId("rpg-wiki-calculator-tab");
 let staff=false,view="catalogue",book=null,math=null,world=null,pregame=null,lastOpen=null,visit=0,editEpoch=0;
 const changes=new Map();
 const editAllowed=()=>staff&&dialog.open;
 function renderView(name){
  view=name;catalogue.hidden=name!=="catalogue";calculator.hidden=name!=="calculator";editor.hidden=name!=="editor";nav.hidden=name==="editor";
  bestiaryTab.setAttribute("aria-pressed",String(name==="catalogue"));calcTab.setAttribute("aria-pressed",String(name==="calculator"));
  scroll.scrollTop=0;
 }
 function returnToBook(){
  editEpoch++;editHost.replaceChildren();renderView("catalogue");book?.refresh?.();bestiaryTab.focus();
 }
 watchStaffRole(allowed=>{
  const next=allowed===true;if(next===staff)return;staff=next;
  if(!staff&&view==="editor")returnToBook();else book?.refresh?.();
 });
 async function edit(action){
  if(!editAllowed()||!world||!action)return;
  const isTable=action.kind==="table";
  if(isTable?(!Object.hasOwn(world.lootTables,action.id)||world.wikiReadOnlyTables?.includes(action.id)):(!Object.hasOwn(world.monsters,action.id)||(world.monsters[action.id].wikiProcedural&&!world.monsters[action.id].wikiEditable)))return;
  const run=++editEpoch;renderView("editor");byId("rpg-wiki-edit-back").focus();
  const live=()=>run===editEpoch&&dialog.open&&view==="editor";
  try{
   const {openWikiEditor}=await import("./wiki-admin-editor.js");if(!live())return;
   await openWikiEditor(editHost,world,action,{canEdit:editAllowed,isCurrent:live,onSaved(result){
    if(!live())return;changes.set(result.id?"monster:"+result.id:"table:"+result.tableId,result);if(result.id){world.monsters[result.id]={...world.monsters[result.id],...result.stats};if(world.wikiMonsters?.[result.id])world.wikiMonsters[result.id]=world.monsters[result.id];}
    if(result.tableId)world.lootTables[result.tableId]=result.table;
   }});
  }catch(error){
   console.warn("RPG wiki editor could not open:",error);
   if(live())editHost.textContent="Could not load this entry for editing. Return to the wiki and try again.";
  }
 }
 async function show(source,initial="catalogue"){
  if(dialog.open||document.querySelector("dialog[open]"))return;
  const run=++visit;lastOpen=source;book?.destroy?.();book=null;math=null;world=null;
  game.clearKeys();if(game.active){game.mobile?.setMenu(false);game.desktopMouse?.release();}
  renderView(initial==="calculator"?"calculator":"catalogue");catalogue.textContent="Loading monster catalogue…";calculator.textContent="Loading combat formulas…";dialog.showModal();
  try{
   const [sourceWorld,{mountMonsterWikiCatalog},{mountCombatWikiCalculator}]=await Promise.all([game.world??(pregame??=pregameCatalogue().catch(error=>{pregame=null;throw error;})),import("./monster-wiki-catalog.js"),import("./combat-wiki-calculator.js?v=staff-strike-1")]);
   if(run!==visit||!dialog.open)return;
   const extended=extendDeepMineWiki(sourceWorld);
   world={...extended,wikiMonsters:{...extended.wikiMonsters},monsters:{...extended.monsters,...extended.wikiMonsters},lootTables:{...extended.lootTables,...extended.wikiLootTables}};
   for(const result of changes.values()){
    if(result.id){world.monsters[result.id]={...world.monsters[result.id],...result.stats};if(world.wikiMonsters?.[result.id])world.wikiMonsters[result.id]=world.monsters[result.id];}if(result.tableId)world.lootTables[result.tableId]=result.table;
   }
   math=mountCombatWikiCalculator(calculator,game,world);
   book=mountMonsterWikiCatalog(catalogue,{world,player:game.player},{
    canEdit:editAllowed,onEdit:edit,onSimulate(monster,id){renderView("calculator");math?.setTarget(monster,monster.name,id);calcTab.focus();}
   });
  }catch(error){
   console.warn("RPG wiki could not load:",error);
   if(run===visit&&dialog.open){catalogue.textContent="The catalogue couldn’t load. Close and reopen the wiki to retry.";calculator.textContent="The calculator couldn’t load. Close and reopen the wiki to retry.";}
  }
 }
 bestiaryTab.onclick=()=>renderView("catalogue");
 calcTab.onclick=()=>renderView("calculator");
 byId("rpg-wiki-edit-back").onclick=returnToBook;
 for(const id of ["rpg-wiki-main-menu","open-rpg-wiki"])byId(id).onclick=e=>void show(e.currentTarget);
 dialog.addEventListener("close",()=>{
  visit++;editEpoch++;editHost.replaceChildren();game.clearKeys();
  if(game.active&&!document.querySelector("dialog[open]"))game.canvas.focus({preventScroll:true});else lastOpen?.focus({preventScroll:true});
 });
 return {show};
}
