import {itemArtUrl} from "./item-art.js";
import {renderBuildBench,renderFurnitureShop} from "./construction.js";
import {renderBank} from "./bank.js?v=item-art";
import {renderSawmill} from "./sawmill.js";
import {renderGeneralStore} from "./general-store.js";
import {workDuration,workRestriction} from "./work-queue.js";
import {essenceQuestStage,RUNE_STAGE} from "./essence-quest.js";
import {FOCUS_SPINDLE} from "./rune-quest-items.js";
import {productionSkill} from "./recipes.js";
export function shopDay(minutes){return Math.floor((minutes-360)/1440);}
export function stockLeft(game,id){const s=game.world.shopStock[id],p=game.shopPurchases;return Math.max(0,s.stock-(p?.day===shopDay(game.clock.minutes)&&Number.isInteger(p[id])?Math.max(0,p[id]):0));}
export function buyItem(game,id){
 const s=game.world.shopStock[id];if(!s||stockLeft(game,id)<(s.bundle??1))return "Sold out for today.";
 const n=s.bundle??1;if(!game.inventory.exchange([{id:"coin",quantity:s.price*n}],[{id,quantity:n}]))return "Not enough village coins or inventory space.";
 const day=shopDay(game.clock.minutes);if(game.shopPurchases?.day!==day)game.shopPurchases={day};game.shopPurchases[id]=(game.shopPurchases[id]??0)+n;return "";
}
// Longest prefix first: stainless_steel must not be classified as steel.
export function smithingMaterials(items,entries){
 const metals=Object.entries(items).filter(([id,item])=>id.endsWith("_bar")&&item.category==="Bar").map(([id,item])=>({id:id.slice(0,-4),name:item.name.replace(/ Bar$/i,""),bar:item}));
 metals.sort((a,b)=>b.id.length-a.id.length);
 const groups=new Map();
 for(const entry of entries){
  const [id]=entry,material=metals.find(m=>id.startsWith(m.id+"_"));
  const key=material?.id??"misc";
  if(!groups.has(key))groups.set(key,{id:key,name:material?.name??"Misc",icon:material?.bar.icon??"⚒",iconAsset:material?.bar.iconAsset,entries:[]});
  groups.get(key).entries.push(entry);
 }
 const list=[...groups.values()].filter(g=>g.id!=="misc").sort((a,b)=>{
  const tier=g=>Math.min(...g.entries.map(([id,r])=>items[id].tier??r.level));
  return tier(a)-tier(b)||a.name.localeCompare(b.name);
 });
 list.push(groups.get("misc")??{id:"misc",name:"Misc",icon:"⚒",entries:[]});
 return list;
}
// Use the same item asset in the smeltery, material menu and recipe detail.
function stationIcon(item){
 const icon=document.createElement("span");icon.className="station-icon";
 if(item?.iconAsset){
  const img=document.createElement("img");img.src=itemArtUrl(item,import.meta.url);img.alt="";
  img.addEventListener("error",()=>{icon.textContent=item.icon??"▰";},{once:true});icon.append(img);
 }else icon.textContent=item?.icon??"⚒";
 return icon;
}
export class ProductionHUD{
 constructor(game){this.game=game;this.filter="crafting";this.portableSearch={};}
 render(content,station){
  const g=this.game;const previous=content.querySelector(".production-feedback")?.textContent??"";content.replaceChildren();content.classList.add("production-content");content.classList.remove("station-catalogue");
  const feedback=document.createElement("p");feedback.className="production-feedback";feedback.setAttribute("role","status");feedback.textContent=this.feedback??previous;content.append(feedback);
  const report=text=>{this.feedback=text;g.notify(text);};
  if(station==="bank"){renderBank(g,content);return;}
  if(station==="build-bench"){renderBuildBench(g,content);return;}
  if(station==="ikea"){renderFurnitureShop(g,content);return;}
  if(station==="sawmill"){renderSawmill(g,content);return;}
  if(station==="blacksmith"&&g.fisherQuest?.stage===4&&g.inventory.count("broken_fishing_rod")){this.row(content,"Repair broken fishing rod","Quest repair","Repair",false,()=>{const error=g.workQueue.startRodRepair();if(error){report(error);return;}g.servicesHUD.close();g.clearKeys();g.canvas.focus();});this.row(content,"Smithing","Open regular anvil","Open",false,()=>this.stationCatalogue(content,station));return;}
  if(station==="forge"||station==="blacksmith"){this.stationCatalogue(content,station);return;}
  if(station==="shop"){renderGeneralStore(g,content,stockLeft,buyItem,shopDay);return;}
  if(station==="portable")this.stationCatalogue(content,station);
 }
 recipeTabs(content){
  const tabs=document.createElement("div");tabs.className="production-tabs";tabs.setAttribute("aria-label","Production skills");
  for(const id of ["crafting","fletching"]){
   const b=document.createElement("button");b.type="button";b.textContent=id[0].toUpperCase()+id.slice(1);b.dataset.controllerKey="production-tab:"+id;b.setAttribute("aria-pressed",String(id===this.filter));
   b.onclick=()=>{this.filter=id;this.stationCatalogue(content,"portable");};tabs.append(b);
  }
  content.append(tabs);
 }
 stationCatalogue(content,station,material=null,focusRecipe=null){
  const g=this.game,portable=station==="portable",kind=portable?this.filter:station==="forge"?"smelting":"smithing";
  const entries=Object.entries(g.world.recipes).filter(([id,r])=>r.skill===kind&&(id!==FOCUS_SPINDLE||essenceQuestStage(g)===RUNE_STAGE.FLETCH)&&(station!=="forge"||g.world.items[id].category==="Bar")).sort((a,b)=>(a[0]===FOCUS_SPINDLE?-1:b[0]===FOCUS_SPINDLE?1:0)||a[1].level-b[1].level||g.world.items[a[0]].name.localeCompare(g.world.items[b[0]].name));
  content.replaceChildren();content.classList.add("production-content","station-catalogue");
  if(portable)this.recipeTabs(content);
  const group=station==="blacksmith"?smithingMaterials(g.world.items,entries):null;
  const selected=group?.find(m=>m.id===material);
  const heading=document.createElement("p");heading.className="station-hint";heading.textContent=portable?(kind==="fletching"?"Choose what to fletch.":"Choose what to craft."):station==="forge"?"Choose a metal bar to smelt.":selected?"Choose an item to smith: "+selected.name:"Choose a material to smith.";content.append(heading);
  if(selected){
   const back=document.createElement("button");back.type="button";back.className="station-back";back.textContent="‹ Back to materials";back.onclick=()=>this.stationCatalogue(content,station);content.prepend(back);
  }
  const search=document.createElement("input");search.type="search";search.placeholder=portable?"Search "+kind+" recipes":group&&!selected?"Search materials":station==="forge"?"Search bars":"Search "+selected.name+" items";search.setAttribute("aria-label",search.placeholder);search.className="station-search";if(portable)search.value=this.portableSearch[kind]??"";content.append(search);
  const grid=document.createElement("div");grid.className="station-grid";content.append(grid);
  let previousRecipe=null;
  const card=(item,label,detail,action,id=null)=>{
   const b=document.createElement("button");b.type="button";b.className="station-item";if(id)b.dataset.controllerKey="production-recipe:"+id;if(id&&id===focusRecipe)previousRecipe=b;
   const image=stationIcon(item),name=document.createElement("strong"),meta=document.createElement("small");name.textContent=label;meta.textContent=detail;b.append(image,name,meta);b.addEventListener("click",action);grid.append(b);
  };
  const draw=()=>{
   grid.replaceChildren();const q=search.value.toLowerCase().trim();
   if(group&&!selected){for(const m of group){if(!m.name.toLowerCase().includes(q))continue;card(m,m.name,m.entries.length+" recipes",()=>this.stationCatalogue(content,station,m.id));}}
   else for(const [id,r] of selected?.entries??entries){const item=g.world.items[id];if(!item.name.toLowerCase().includes(q))continue;card(item,item.name,"Level "+r.level,()=>this.stationDetail(content,station,id,selected?.id??null),id);}
   if(!grid.children.length){const empty=document.createElement("p");empty.className="station-empty";empty.textContent=selected?.id==="misc"&&!q?"No miscellaneous smithing recipes yet.":"No matching recipes.";grid.append(empty);}
  };search.addEventListener("input",()=>{if(portable)this.portableSearch[kind]=search.value;draw();});draw();content.scrollTop=0;if(previousRecipe){previousRecipe.dataset.productionFocus="";previousRecipe.focus();}
 }
 stationDetail(content,station,id,material=null){
  const g=this.game,r=g.world.recipes[id],item=g.world.items[id],portable=station==="portable";content.replaceChildren();content.classList.remove("station-catalogue");content.scrollTop=0;
  if(portable)this.recipeTabs(content);
  const back=document.createElement("button");back.type="button";back.textContent=portable?"Back to recipes":"‹ Back to items";back.className="station-back";if(portable)back.dataset.productionBack="";back.onclick=()=>this.stationCatalogue(content,station,material,portable?id:null);content.append(back);
  const title=document.createElement("h3");title.className="station-recipe-title";title.append(stationIcon(item),document.createTextNode(item.name));content.append(title);
  const meta=document.createElement("p");const skill=productionSkill(r.skill);meta.textContent=skill[0].toUpperCase()+skill.slice(1)+" level "+r.level+" · "+r.xp+" base XP per batch · "+(workDuration(r,station)/1000)+" sec per batch";content.append(meta);
  const label=document.createElement("label"),quantity=document.createElement("input");quantity.type="number";quantity.min="1";quantity.max="999";quantity.step="1";quantity.value="1";if(portable){quantity.dataset.productionFocus="";quantity.dataset.controllerKey="production-quantity";}label.className="station-quantity";label.append("Quantity (batches)",quantity);content.append(label);
  const presets=document.createElement("div");presets.className="production-tabs";
  for(const n of [1,5,10]){const b=document.createElement("button");b.type="button";b.textContent=String(n);b.onclick=()=>{quantity.value=n;paint();};presets.append(b);}
  const all=document.createElement("button");all.type="button";all.textContent="All materials";all.onclick=()=>{quantity.value=Math.max(1,Math.min(999,...r.ingredients.map(i=>Math.floor(g.inventory.count(i.id)/i.quantity))));paint();};presets.append(all);content.append(presets);
  const costs=document.createElement("div");costs.className="station-costs";content.append(costs);
  const summary=document.createElement("p"),feedback=document.createElement("p"),make=document.createElement("button");feedback.setAttribute("role","status");make.type="button";make.className="station-make";make.textContent=station==="forge"?"Start smelting":station==="blacksmith"?"Start smithing":r.skill==="fletching"?"Start fletching":"Start crafting";content.append(summary,feedback,make);
  function paint(){
   const n=quantity.valueAsNumber,valid=Number.isInteger(n)&&n>=1&&n<=999;costs.replaceChildren();
   for(const i of r.ingredients){const line=document.createElement("p"),needed=valid?i.quantity*n:i.quantity,have=g.inventory.count(i.id);line.textContent=g.world.items[i.id].name+" · "+have+" / "+needed;line.className=have>=needed?"cost-ready":"cost-short";costs.append(line);}
   if(r.requires.length){const tools=document.createElement("p");tools.textContent="Reusable: "+r.requires.map(id=>g.world.items[id].name).join(", ");costs.append(tools);}
   summary.textContent=valid?"Output: "+n*r.quantity+" · Total time: "+n*workDuration(r,station)/1000+" seconds":"Enter 1–999 batches.";
   const reason=workRestriction(g,id,station);feedback.textContent=reason||"Moving, running out of materials, or filling your inventory stops production.";make.disabled=!valid||!!reason;
  }
  quantity.addEventListener("input",paint);make.onclick=()=>{const error=g.workQueue.start(id,station,quantity.valueAsNumber);if(error){feedback.textContent=error;return;}g.servicesHUD.close();g.clearKeys();g.canvas.focus();};paint();if(portable)quantity.focus({preventScroll:true});
 }
 row(parent,name,detail,action,disabled,onClick){
  const row=document.createElement("div"),text=document.createElement("div"),title=document.createElement("strong"),description=document.createElement("p"),button=document.createElement("button");
  row.className="production-row";title.textContent=name;description.textContent=detail;text.append(title,description);button.type="button";button.textContent=action;button.disabled=disabled;button.addEventListener("click",onClick);row.append(text,button);parent.append(row);
 }
}
