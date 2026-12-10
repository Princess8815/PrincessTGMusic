export const REGEN_SECONDS=15, EAT_SECONDS=2;
export function eatFood(game,index){
 const slot=game.inventory.slots[index],item=slot&&game.world.items[slot.id],p=game.player;
 if(!game.inventory.isUnlocked(index)||!item||!(item.heal>0||item.restoreStamina>0))return {ok:false,reason:"Select a food item."};
 const healed=Math.max(0,Math.min(item.heal??0,p.stats.maxHealth-p.stats.health)),restored=Math.max(0,Math.min(item.restoreStamina??0,p.stats.maxStamina-p.stats.stamina));if(!healed&&!restored)return {ok:false,reason:"The relevant stats are already full."};
 if((game.eatCooldown??0)>0)return {ok:false,reason:"Wait before eating again."};
 if(!game.inventory.consumeSlot(index,slot.id))return {ok:false,reason:"Food unavailable."};
 p.stats.health+=healed;p.stats.stamina+=restored;game.eatCooldown=EAT_SECONDS;game.regenElapsed=0;
 return {ok:true,healed,restored,name:item.name};
}
export function regenHealth(game,dt){
 game.eatCooldown=Math.max(0,(game.eatCooldown??0)-dt);
 const p=game.player;if((game.combat.target&&!game.combat.target.dummy)||(game.scene?.enemies??[]).some(e=>e.hp>0&&e.alert&&!e.dummy)||p.stats.health>=p.stats.maxHealth){game.regenElapsed=0;return;}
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
