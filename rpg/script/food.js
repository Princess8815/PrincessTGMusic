import {itemRequirement} from "./item-requirements.js";
export const REGEN_SECONDS=15, EAT_SECONDS=2;
export const isEdibleFood=item=>Boolean(item&&(item.heal>0||item.restoreStamina>0)&&!item.consumableCollectible);
export function firstFoodSlot(inventory,items,skills){
 if(!inventory||!items)return -1;
 return inventory.slots.findIndex((slot,i)=>i<inventory.unlockedSlots&&slot?.quantity>0&&isEdibleFood(items[slot.id])&&(!skills||!itemRequirement(items[slot.id],skills)));
}
export function eatFood(game,index){
 const slot=game.inventory.slots[index],item=slot&&game.world.items[slot.id],p=game.player;
 if(!game.inventory.isUnlocked(index)||!item||!(item.heal>0||item.restoreStamina>0))return {ok:false,reason:"No edible food available in that slot."};
 const blocked=itemRequirement(item,p.skills);if(blocked)return {ok:false,reason:blocked};
 const hot=Number.isInteger(item.healOverTime)&&item.healOverTime>0;
 const state=game.featureState??(game.featureState={});
 if(hot&&state.foodHealing?.seconds>0)return {ok:false,reason:"A healing meal is already active."};
 const healed=hot?0:Math.max(0,Math.min(item.heal??0,p.stats.maxHealth-p.stats.health)),restored=Math.max(0,Math.min(item.restoreStamina??0,p.stats.maxStamina-p.stats.stamina));if(!healed&&!restored&&!(hot&&p.stats.health<p.stats.maxHealth))return {ok:false,reason:"The relevant stats are already full."};
 if((game.eatCooldown??0)>0)return {ok:false,reason:"Wait before eating again."};
 if(item.nextBite?!game.inventory.consumeBite(index,slot.id,item.nextBite):!game.inventory.consumeSlot(index,slot.id))return {ok:false,reason:"Food unavailable."};
 if(hot){state.foodHealing={seconds:item.healOverTime,rate:item.heal};game.foodHealElapsed=0;}
 p.stats.health+=healed;p.stats.stamina+=restored;game.eatCooldown=EAT_SECONDS;game.regenElapsed=0;
 return {ok:true,healed,restored,name:item.name,healOverTime:hot?item.healOverTime:0,rate:hot?item.heal:0,bites:item.bites??1};
}
export function regenHealth(game,dt){
 game.eatCooldown=Math.max(0,(game.eatCooldown??0)-dt);
 const p=game.player,hot=game.featureState?.foodHealing;
 if(hot&&Number.isInteger(hot.seconds)&&hot.seconds>0&&hot.seconds<=60&&Number.isInteger(hot.rate)&&hot.rate>0&&hot.rate<=40){
  game.foodHealElapsed=(game.foodHealElapsed??0)+dt;
  const ticks=Math.min(hot.seconds,Math.floor(game.foodHealElapsed));
  if(ticks){p.stats.health=Math.min(p.stats.maxHealth,p.stats.health+ticks*hot.rate);hot.seconds-=ticks;game.foodHealElapsed-=ticks;}
  if(!hot.seconds)game.featureState.foodHealing={seconds:0,rate:0};
 }else if(hot&&(hot.seconds!==0||hot.rate!==0))game.featureState.foodHealing={seconds:0,rate:0};
 if((game.combat.target&&!game.combat.target.dummy)||(game.scene?.enemies??[]).some(e=>e.hp>0&&e.alert&&!e.dummy)||p.stats.health>=p.stats.maxHealth){game.regenElapsed=0;return;}
 game.regenElapsed=(game.regenElapsed??0)+dt;
 if(game.regenElapsed>=REGEN_SECONDS){const n=Math.floor(game.regenElapsed/REGEN_SECONDS);p.stats.health=Math.min(p.stats.maxHealth,p.stats.health+n);game.regenElapsed-=n*REGEN_SECONDS;}
}
export function deathPenalty(world,p){
 const r=world.regions.find(r=>r.id==="village"),t=world.tileSize;
 if(!r||!t)return 0;
 const interior=p.mapId&&p.mapId!=="outside",dungeon=interior&&world.interiors?.[p.mapId]?.dungeon;
 // Dungeon deaths use the outdoor entrance rather than local interior coordinates.
 if(interior&&!dungeon)return 0;
 const entrance=dungeon?world.returnPoints?.[p.mapId]:null;
 const x=entrance?entrance.x+.5:p.x/t,y=entrance?entrance.y+.5:p.y/t;
 const distance=Math.hypot(Math.max(r.startX-x,0,x-r.endX),Math.max(r.startY-y,0,y-r.endY));
 return Math.min(50,Math.max(dungeon?1:0,Math.ceil(distance/4)));
}
