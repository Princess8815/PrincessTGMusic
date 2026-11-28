import {produce,recipeRestriction} from "./recipes.js";
export function shopDay(minutes){return Math.floor((minutes-360)/1440);}
export function stockLeft(game,id){const s=game.world.shopStock[id],p=game.shopPurchases;return Math.max(0,s.stock-(p?.day===shopDay(game.clock.minutes)&&Number.isInteger(p[id])?Math.max(0,p[id]):0));}
export function buyItem(game,id){
 const s=game.world.shopStock[id];if(!s||stockLeft(game,id)<1)return "Sold out for today.";
 if(!game.inventory.exchange([{id:"coin",quantity:s.price}],[{id,quantity:1}]))return "Not enough village coins or inventory space.";
 const day=shopDay(game.clock.minutes);if(game.shopPurchases?.day!==day)game.shopPurchases={day};game.shopPurchases[id]=(game.shopPurchases[id]??0)+1;return "";
}
export class ProductionHUD{
 constructor(game){this.game=game;this.filter="crafting";}
 render(content,station){
  const g=this.game;const previous=content.querySelector(".production-feedback")?.textContent??"";content.replaceChildren();content.classList.add("production-content");
  const feedback=document.createElement("p");feedback.className="production-feedback";feedback.setAttribute("role","status");feedback.textContent=this.feedback??previous;content.append(feedback);
  const report=text=>{this.feedback=text;g.notify(text);};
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
 row(parent,name,detail,action,disabled,onClick){
  const row=document.createElement("div"),text=document.createElement("div"),title=document.createElement("strong"),description=document.createElement("p"),button=document.createElement("button");
  row.className="production-row";title.textContent=name;description.textContent=detail;text.append(title,description);button.type="button";button.textContent=action;button.disabled=disabled;button.addEventListener("click",onClick);row.append(text,button);parent.append(row);
 }
}
