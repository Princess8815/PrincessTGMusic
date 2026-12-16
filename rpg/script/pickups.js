import {achievementEvent} from "./achievements.js";
import {collectDungeonLoot,dungeonCapacity} from "./fisher-quest.js";
import {areaAccess} from "./expansion-areas.js";
export function inPickupRange(p,o,t){return Math.abs(Math.floor(p.x/t)-Math.floor(o.x))<=1&&Math.abs(Math.floor(p.y/t)-Math.floor(o.y))<=1;}
export function autoPickup(game){const scene=game.scene,p=game.player,t=scene.tileSize;let changed=false;for(const o of scene.objects){if(o.type!=="pickup"||o.campfireAsh||o.collected||!game.world.items[o.item]||(o.monsterLoot&&o.expiresAt<=game.combat.time))continue;if(!areaAccess(scene,p,(o.x+.5)*t,(o.y+.5)*t)||!inPickupRange(p,o,t))continue;const qty=scene.dungeon?dungeonCapacity(game,o.item,o.quantity):Math.min(o.quantity,game.inventory.capacityFor(o.item));if(qty<=0)continue;if(scene.dungeon?collectDungeonLoot(game,o.item,qty):game.inventory.add(o.item,qty,false)){o.quantity-=qty;game.tutorial?.pickedUp?.(o.item,o.id);if(o.arrowRecovery)achievementEvent(game,"recovered",qty);if(o.quantity===0)o.collected=true;changed=true;game.notify("Collected "+game.world.items[o.item].name+" ×"+qty);}}
 if(changed){game.inventory.render();game.audio.playEffect("pickup");}
}
