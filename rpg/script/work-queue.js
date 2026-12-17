import {cookingQuantity,cookingIngredients,cookingOutputs} from "./food-catalog.js";
import {produce,recipeRestriction} from "./recipes.js";
import {repairRod} from "./fisher-quest.js";
import {buildingOpen} from "./building-hours.js";
export const UNIT_MS=3000;
export function workDuration(recipe,station=["crafting","fletching"].includes(recipe.skill)?"portable":null){
 if(station!=="portable")return UNIT_MS*recipe.quantity;
 const value=recipe.durationMs;return Number.isInteger(value)&&value>=UNIT_MS&&value<=3600000?value:UNIT_MS;
}
export function workRestriction(game,id,station){
 const r=game.world.recipes[id];if(!r)return "Recipe unavailable.";
 if(station==="portable"){
  const p=game.player;
  if(p.mount||p.jumpActive||p.climb||p.swimY!=null||game.combat?.hostile?.())return "Find a safe spot outside combat and stand still to craft.";
  return recipeRestriction(game,r,station,id)||(!game.inventory.canExchange(r.ingredients,[{id,quantity:r.quantity}])?"Inventory full.":"");
 }
 if(game.player.mapId!==station||!buildingOpen(game.buildingHours,station,game.clock.minutes))return "The station is unavailable.";
 const object=game.scene.objects.find(o=>o.type==="service"&&o.service===station);
 const t=game.scene.tileSize;
 if(!object||Math.hypot(game.player.x-(object.x+.5)*t,game.player.y-(object.y+.5)*t)>=64)return "Move closer to the station.";
 return recipeRestriction(game,r,station,id)||(!game.inventory.canExchange(r.ingredients,[{id,quantity:r.quantity}])?"Inventory full.":"");
}
function rodRestriction(g){
 if(g.fisherQuest?.stage!==4||!g.inventory.count("broken_fishing_rod"))return "The quest rod is unavailable.";
 const station=g.scene.objects.find(o=>o.type==="service"&&o.service==="blacksmith"),t=g.scene.tileSize;
 if(g.player.mapId!=="blacksmith"||!station||Math.hypot(g.player.x-(station.x+.5)*t,g.player.y-(station.y+.5)*t)>=64||!buildingOpen(g.buildingHours,"blacksmith",g.clock.minutes))return "Move closer to the anvil.";
 return g.inventory.canExchange([{id:"broken_fishing_rod",quantity:1}],[{id:"repaired_fishing_rod",quantity:1}])?"":"Make room for the repaired rod.";
}
export class WorkQueue{
 constructor(game){this.game=game;this.job=null;this.panel=document.getElementById("work-progress");this.label=document.getElementById("work-label");this.bar=document.getElementById("work-bar");document.getElementById("work-stop").addEventListener("click",()=>this.cancel("Production stopped."));}
 start(id,station,count,now=performance.now()){
  if(this.job)return "Already working.";
  if(!Number.isInteger(count)||count<1||count>999)return "Choose 1–999 batches.";
  const g=this.game,reason=workRestriction(g,id,station);if(reason)return reason;
  const recipe=g.world.recipes[id];
  this.job={id,station,mapId:g.player.mapId,skill:recipe.skill,count,done:0,start:now,duration:workDuration(recipe,station),x:g.player.x,y:g.player.y};
  g.player.working=station==="portable"?recipe.skill:station;this.panel.hidden=false;this.paint(now);return "";
 }
 startCooking(fish,fire,count,now=performance.now()){
  const g=this.game,p=g.player;if(this.job)return "Already working.";
  if(!Number.isInteger(count)||count<1||count>cookingQuantity(g.inventory,fish))return "Choose a valid quantity.";
  if(p.skills.cooking.level<fish.cookLevel||!g.scene.objects.includes(fire)||fire.expiresAt<=now||g.combat.hostile())return "Cooking unavailable.";
  this.job={cooking:true,fish,fire,count,done:0,start:now,duration:2000,x:p.x,y:p.y,station:p.mapId,mapId:p.mapId};p.working="cooking";this.panel.hidden=false;this.paint(now);return "";
 }
 startRodRepair(now=performance.now()){
  if(this.job)return "Already working.";const g=this.game,reason=rodRestriction(g);if(reason)return reason;
  this.job={id:"repaired_fishing_rod",station:"blacksmith",mapId:g.player.mapId,questRepair:true,count:1,done:0,start:now,duration:3000,x:g.player.x,y:g.player.y,nextSound:now+650};g.player.working="blacksmith";this.panel.hidden=false;g.audio.playEffect("anvil-strike");this.paint(now);return "";
 }
 paint(now){const j=this.job;if(!j)return;if(j.cooking){this.label.textContent=(j.fish.preparation?j.fish.preparation+": ":"Cooking ")+this.game.world.items[j.fish.cooked].name+" · "+j.done+"/"+j.count;this.bar.value=Math.max(0,Math.min(1,(now-j.start)/j.duration));return;}if(j.questRepair){this.label.textContent="Repairing Old Fin’s fishing rod";this.bar.value=Math.max(0,Math.min(1,(now-j.start)/3000));return;}this.label.textContent=(j.station==="forge"?"Smelting ":j.station==="portable"?(j.skill==="fletching"?"Fletching ":"Crafting "):"Smithing ")+this.game.world.items[j.id].name+" · "+j.done+"/"+j.count+" batches";this.bar.value=Math.max(0,Math.min(1,(now-j.start)/j.duration));}
 cancel(message="Production stopped."){if(!this.job)return;this.job=null;this.game.player.working=null;this.panel.hidden=true;if(message)this.game.notify(message);}
 tick(now){
  const j=this.job;if(!j)return;const g=this.game;
  if(g.player.x!==j.x||g.player.y!==j.y||g.player.mapId!==(j.mapId??j.station)){this.cancel("Production stopped: you moved.");return;}
  if(g.paused()){this.cancel("Production stopped.");return;}
  if(j.cooking){
   const d=j.fish,p=g.player;if(!g.scene.objects.includes(j.fire)||j.fire.expiresAt<=now||g.combat.hostile()||p.skills.cooking.level<d.cookLevel||!cookingQuantity(g.inventory,d)){this.cancel("Cooking stopped: fire, combat or ingredients unavailable.");return;}
   if(now-j.start<j.duration){this.paint(now);return;}
   const burnt=!(d.raw&&g.tutorial?.guaranteedCook?.(d.raw))&&Math.random()*100<Math.max(0,d.burn-(p.skills.cooking.level-d.cookLevel)*2);
   const outputs=cookingOutputs(d);if(!g.inventory.exchange(cookingIngredients(d),burnt?outputs.filter(o=>o.id==="bucket"):outputs)){this.cancel("Inventory full.");return;}
   if(!burnt){g.tutorial?.cooked?.(d.raw);g.gainXp("cooking",d.cookXp);g.skillsHUD.render();}
   g.notify(burnt?"Food burnt.":(d.preparation?"Prepared ":"Cooked ")+g.world.items[d.cooked].name+" ×"+(d.quantity??1));j.done++;if(j.done>=j.count){this.cancel("");return;}j.start=now;this.paint(now);return;
  }
  if(j.questRepair){const reason=rodRestriction(g);if(reason){this.cancel(reason);return;}if(now-j.start<j.duration){if(now>=j.nextSound){g.audio.playEffect("anvil-strike");j.nextSound=now+650;}this.paint(now);return;}this.cancel("");if(repairRod(g)){g.audio.playEffect("pickup");}else g.notify("Unable to repair the rod.");return;}
  const reason=workRestriction(g,j.id,j.station);if(reason){this.cancel(reason);return;}
  if(now-j.start<j.duration){this.paint(now);return;}
  const result=produce(g,j.id,j.station);
  if(!result.ok){this.cancel(result.reason);return;}
  j.done++;g.skillsHUD.render();g.audio.playEffect("pickup");g.notify("Created "+g.world.items[j.id].name+" ×"+result.quantity+(result.gain?" · +"+result.gain.amount+" XP":""));
  if(j.done>=j.count){this.cancel("");return;}
  const next=workRestriction(g,j.id,j.station);if(next){this.cancel(next);return;}
  j.start=now;this.paint(now);
 }
}
