import {collectDungeonLoot,dungeonCapacity} from "./fisher-quest.js";
import {areaAccess} from "./expansion-areas.js";
export function autoPickup(game){const scene=game.scene,p=game.player,t=scene.tileSize;let changed=false;for(const o of scene.objects){if(o.type!=="pickup"||o.collected||!game.world.items[o.item]||(o.monsterLoot&&o.expiresAt<=game.combat.time))continue;if(!areaAccess(scene,p,(o.x+.5)*t,(o.y+.5)*t)||Math.hypot((o.x+.5)*t-p.x,(o.y+.5)*t-p.y)>35)continue;const qty=scene.dungeon?dungeonCapacity(game,o.item,o.quantity):Math.min(o.quantity,game.inventory.capacityFor(o.item));if(qty<=0)continue;if(scene.dungeon?collectDungeonLoot(game,o.item,qty):game.inventory.add(o.item,qty,false)){o.quantity-=qty;if(o.quantity===0)o.collected=true;changed=true;game.notify("Collected "+game.world.items[o.item].name+" ×"+qty);}}
 if(changed){game.inventory.render();game.audio.playEffect("pickup");}
}
