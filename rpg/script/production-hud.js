import {repairRod} from "./fisher-quest.js";
import {renderBank} from "./bank.js";
import {workDuration,workRestriction} from "./work-queue.js";
import {produce,recipeRestriction} from "./recipes.js";
export function shopDay(minutes){return Math.floor((minutes-360)/1440);}
export function stockLeft(game,id){const s=game.world.shopStock[id],p=game.shopPurchases;return Math.max(0,s.stock-(p?.day===shopDay(game.clock.minutes)&&Number.isInteger(p[id])?Math.max(0,p[id]):0));}
export function buyItem(game,id){
 const s=game.world.shopStock[id];if(!s||stockLeft(game,id)<1)return "Sold out for today.";
 if(!game.inventory.exchange([{id:"coin",quantity:s.price}],[{id,quantity:1}]))return "Not enough village coins or inventory space.";
 const day=shopDay(game.clock.minutes);if(game.shopPurchases?.day!==day)game.shopPurchases={day};game.shopPurchases[id]=(game.shopPurchases[id]??0)+1;return "";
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
  const img=document.createElement("img");img.src=new URL("../"+item.iconAsset,import.meta.url).href;img.alt="";
  img.addEventListener("error",()=>{icon.textContent=item.icon??"▰";},{once:true});icon.append(img);
 }else icon.textContent=item?.icon??"⚒";
 return icon;
}
export class ProductionHUD{
 constructor(game){this.game=game;this.filter="crafting";}
 render(content,station){
  const g=this.game;const previous=content.querySelector(".production-feedback")?.textContent??"";content.replaceChildren();content.classList.add("production-content");content.classList.remove("station-catalogue");
  const feedback=document.createElement("p");feedback.className="production-feedback";feedback.setAttribute("role","status");feedback.textContent=this.feedback??previous;content.append(feedback);
  const report=text=>{this.feedback=text;g.notify(text);};
  if(station==="bank"){renderBank(g,content);return;}
  if(station==="blacksmith"&&g.fisherQuest?.stage===4&&g.inventory.count("broken_fishing_rod")){this.row(content,"Repair broken fishing rod","Quest repair","Repair",false,()=>{if(repairRod(g)){g.servicesHUD.close();void (async()=>{await g.saves?.pending;await g.saves?.save();})();}else report("Unable to repair the fishing rod. Check your inventory.");});this.row(content,"Smithing","Open regular anvil","Open",false,()=>this.stationCatalogue(content,station));return;}
  if(station==="forge"||station==="blacksmith"){this.stationCatalogue(content,station);return;}
  if(station==="shop"){
   const wallet=document.createElement("p");wallet.textContent="Village coins: "+g.inventory.count("coin")+" · Stock resets at 6 AM";content.append(wallet);
   for(const [id,s] of Object.entries(g.world.shopStock)){
    this.row(content,g.world.items[id].name,s.price+" coin(s) · "+stockLeft(g,id)+" / "+s.stock+" remaining","Buy",stockLeft(g,id)<1,()=>{const err=buyItem(g,id);report(err||"Bought "+g.world.items[id].name+".");this.render(content,station);});
   }
   const title=document.createElement("h3");title.textContent="Sell basic resources";content.append(title);
   for(const id of ["wood","stone","oak_log","pine_log","tin_ore","copper_ore","iron_ore","coal"]){if(!g.inventory.count(id))continue;this.row(content,g.world.items[id].name,"1 village coin each","Sell",false,()=>{const ok=g.inventory.exchange([{id,quantity:1}],[{id:"coin",quantity:1}]);report(ok?"Sold "+g.world.items[id].name+".":"Not enough inventory space.");this.render(content,station);});}
   return;
  }
  if(station==="portable"){
   const tabs=document.createElement("div");tabs.className="production-tabs";for(const id of ["crafting","fletching"]){const button=document.createElement("button");button.type="button";button.textContent=id[0].toUpperCase()+id.slice(1);button.setAttribute("aria-pressed",String(id===this.filter));button.onclick=()=>{this.filter=id;this.render(content,station);};tabs.append(button);}content.append(tabs);
  }
  const kind=station==="forge"?"smelting":station==="blacksmith"?"smithing":this.filter;
  for(const [id,r] of Object.entries(g.world.recipes).filter(([,r])=>r.skill===kind).sort((a,b)=>a[1].level-b[1].level||g.world.items[a[0]].name.localeCompare(g.world.items[b[0]].name))){
   const restriction=recipeRestriction(g,r,station);
   const materials=r.ingredients.map(i=>g.world.items[i.id].name+" "+g.inventory.count(i.id)+"/"+i.quantity).join(", ")+(r.requires.length?" · Requires "+r.requires.map(id=>g.world.items[id].name).join(", "):"");
   this.row(content,g.world.items[id].name+" ×"+r.quantity,"Lv "+r.level+" · "+r.xp+" base XP · "+materials+(restriction?" · "+restriction:""),kind==="smelting"?"Smelt":"Make",!!restriction,()=>{const result=produce(g,id,station);report(result.ok?"Created "+g.world.items[id].name+" ×"+result.quantity+(result.gain?" · +"+result.gain.amount+" XP":""):result.reason);g.skillsHUD.render();this.render(content,station);});
  }
 }
 stationCatalogue(content,station,material=null){
  const g=this.game,kind=station==="forge"?"smelting":"smithing";
  const entries=Object.entries(g.world.recipes).filter(([id,r])=>r.skill===kind&&(station!=="forge"||g.world.items[id].category==="Bar")).sort((a,b)=>a[1].level-b[1].level||g.world.items[a[0]].name.localeCompare(g.world.items[b[0]].name));
  content.replaceChildren();content.classList.add("production-content","station-catalogue");
  const group=station==="blacksmith"?smithingMaterials(g.world.items,entries):null;
  const selected=group?.find(m=>m.id===material);
  const heading=document.createElement("p");heading.className="station-hint";heading.textContent=station==="forge"?"Choose a metal bar to smelt.":selected?"Choose an item to smith: "+selected.name:"Choose a material to smith.";content.append(heading);
  if(selected){
   const back=document.createElement("button");back.type="button";back.className="station-back";back.textContent="‹ Back to materials";back.onclick=()=>this.stationCatalogue(content,station);content.prepend(back);
  }
  const search=document.createElement("input");search.type="search";search.placeholder=group&&!selected?"Search materials":station==="forge"?"Search bars":"Search "+selected.name+" items";search.setAttribute("aria-label",search.placeholder);search.className="station-search";content.append(search);
  const grid=document.createElement("div");grid.className="station-grid";content.append(grid);
  const card=(item,label,detail,action)=>{
   const b=document.createElement("button");b.type="button";b.className="station-item";
   const image=stationIcon(item),name=document.createElement("strong"),meta=document.createElement("small");name.textContent=label;meta.textContent=detail;b.append(image,name,meta);b.addEventListener("click",action);grid.append(b);
  };
  const draw=()=>{
   grid.replaceChildren();const q=search.value.toLowerCase().trim();
   if(group&&!selected){for(const m of group){if(!m.name.toLowerCase().includes(q))continue;card(m,m.name,m.entries.length+" recipes",()=>this.stationCatalogue(content,station,m.id));}}
   else for(const [id,r] of selected?.entries??entries){const item=g.world.items[id];if(!item.name.toLowerCase().includes(q))continue;card(item,item.name,"Level "+r.level,()=>this.stationDetail(content,station,id,selected?.id??null));}
   if(!grid.children.length){const empty=document.createElement("p");empty.className="station-empty";empty.textContent=selected?.id==="misc"&&!q?"No miscellaneous smithing recipes yet.":"No matching recipes.";grid.append(empty);}
  };search.addEventListener("input",draw);draw();content.scrollTop=0;
 }
 stationDetail(content,station,id,material=null){
  const g=this.game,r=g.world.recipes[id],item=g.world.items[id];content.replaceChildren();content.classList.remove("station-catalogue");content.scrollTop=0;
  const back=document.createElement("button");back.type="button";back.textContent="‹ Back to items";back.className="station-back";back.onclick=()=>this.stationCatalogue(content,station,material);content.append(back);
  const title=document.createElement("h3");title.className="station-recipe-title";title.append(stationIcon(item),document.createTextNode(item.name));content.append(title);
  const meta=document.createElement("p");meta.textContent="Smithing level "+r.level+" · "+r.xp+" base XP per batch · "+(workDuration(r)/1000)+" sec per batch";content.append(meta);
  const label=document.createElement("label"),quantity=document.createElement("input");quantity.type="number";quantity.min="1";quantity.max="999";quantity.step="1";quantity.value="1";label.className="station-quantity";label.append("Quantity (batches)",quantity);content.append(label);
  const presets=document.createElement("div");presets.className="production-tabs";
  for(const n of [1,5,10]){const b=document.createElement("button");b.type="button";b.textContent=String(n);b.onclick=()=>{quantity.value=n;paint();};presets.append(b);}
  const all=document.createElement("button");all.type="button";all.textContent="All materials";all.onclick=()=>{quantity.value=Math.max(1,Math.min(999,...r.ingredients.map(i=>Math.floor(g.inventory.count(i.id)/i.quantity))));paint();};presets.append(all);content.append(presets);
  const costs=document.createElement("div");costs.className="station-costs";content.append(costs);
  const summary=document.createElement("p"),feedback=document.createElement("p"),make=document.createElement("button");feedback.setAttribute("role","status");make.type="button";make.className="station-make";make.textContent=station==="forge"?"Start smelting":"Start smithing";content.append(summary,feedback,make);
  function paint(){
   const n=quantity.valueAsNumber,valid=Number.isInteger(n)&&n>=1&&n<=999;costs.replaceChildren();
   for(const i of r.ingredients){const line=document.createElement("p"),needed=valid?i.quantity*n:i.quantity,have=g.inventory.count(i.id);line.textContent=g.world.items[i.id].name+" · "+have+" / "+needed;line.className=have>=needed?"cost-ready":"cost-short";costs.append(line);}
   if(r.requires.length){const tools=document.createElement("p");tools.textContent="Reusable: "+r.requires.map(id=>g.world.items[id].name).join(", ");costs.append(tools);}
   summary.textContent=valid?"Output: "+n*r.quantity+" · Total time: "+n*workDuration(r)/1000+" seconds":"Enter 1–999 batches.";
   const reason=workRestriction(g,id,station);feedback.textContent=reason||"Stops automatically when materials or inventory space run out.";make.disabled=!valid||!!reason;
  }
  quantity.addEventListener("input",paint);make.onclick=()=>{const error=g.workQueue.start(id,station,quantity.valueAsNumber);if(error){feedback.textContent=error;return;}g.servicesHUD.close();g.clearKeys();g.canvas.focus();};paint();
 }
 row(parent,name,detail,action,disabled,onClick){
  const row=document.createElement("div"),text=document.createElement("div"),title=document.createElement("strong"),description=document.createElement("p"),button=document.createElement("button");
  row.className="production-row";title.textContent=name;description.textContent=detail;text.append(title,description);button.type="button";button.textContent=action;button.disabled=disabled;button.addEventListener("click",onClick);row.append(text,button);parent.append(row);
 }
}
