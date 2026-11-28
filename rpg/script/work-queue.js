import {produce,recipeRestriction} from "./recipes.js";
import {buildingOpen} from "./building-hours.js";
export const UNIT_MS=3000;
export function workDuration(recipe){return UNIT_MS*recipe.quantity;}
export function workRestriction(game,id,station){
 const r=game.world.recipes[id];if(!r)return "Recipe unavailable.";
 if(game.player.mapId!==station||!buildingOpen(game.buildingHours,station,game.clock.minutes))return "The station is unavailable.";
 const object=game.scene.objects.find(o=>o.type==="service"&&o.service===station);
 const t=game.scene.tileSize;
 if(!object||Math.hypot(game.player.x-(object.x+.5)*t,game.player.y-(object.y+.5)*t)>=64)return "Move closer to the station.";
 return recipeRestriction(game,r,station)||(!game.inventory.canExchange(r.ingredients,[{id,quantity:r.quantity}])?"Inventory full.":"");
}
export class WorkQueue{
 constructor(game){this.game=game;this.job=null;this.panel=document.getElementById("work-progress");this.label=document.getElementById("work-label");this.bar=document.getElementById("work-bar");document.getElementById("work-stop").addEventListener("click",()=>this.cancel("Production stopped."));}
 start(id,station,count,now=performance.now()){
  if(this.job)return "Already working.";
  if(!Number.isInteger(count)||count<1||count>999)return "Choose 1–999 batches.";
  const g=this.game,reason=workRestriction(g,id,station);if(reason)return reason;
  this.job={id,station,count,done:0,start:now,duration:workDuration(g.world.recipes[id]),x:g.player.x,y:g.player.y};
  g.player.working=station;this.panel.hidden=false;this.paint(now);return "";
 }
 paint(now){const j=this.job;if(!j)return;this.label.textContent=(j.station==="forge"?"Smelting ":"Smithing ")+this.game.world.items[j.id].name+" · "+j.done+"/"+j.count+" batches";this.bar.value=Math.max(0,Math.min(1,(now-j.start)/j.duration));}
 cancel(message="Production stopped."){if(!this.job)return;this.job=null;this.game.player.working=null;this.panel.hidden=true;if(message)this.game.notify(message);}
 tick(now){
  const j=this.job;if(!j)return;const g=this.game;
  if(g.player.x!==j.x||g.player.y!==j.y||g.player.mapId!==j.station){this.cancel("Production stopped: you moved.");return;}
  if(g.paused()){this.cancel("Production stopped.");return;}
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
