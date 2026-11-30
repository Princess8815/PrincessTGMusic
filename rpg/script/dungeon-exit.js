import {cancelDungeonRun} from "./dungeon-timing.js";
import {moveThroughPortal} from "./house.js";
// Abandon only the unsecured run. Never call defeat, wake or wallet code here.
export function abandonDungeon(game){
 if(!game.scene?.dungeon)return false;
 game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
 cancelDungeonRun(game);
 game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();
 const destination=moveThroughPortal(game.world,game.player,{target:game.scene.id==="rat-cellar"?"townhall":game.scene.id==="mining-dungeon"?"ore-mine-willowfin-mines-1":"outside",...(game.scene.id==="mining-dungeon"?{arrival:{x:11,y:3}}:{})});
 game.player.attackAnim=null;game.location.textContent=destination.name;
 return true;
}
// A saved character never resumes an incomplete dungeon. The temporary bag,
// timer and enemy state are intentionally excluded from persistent saves.
export function dungeonSavePosition(world,player){
 if(player.mapId==="mining-dungeon"){const t=world.tileSize;return {x:11.5*t,y:3.5*t,mapId:"ore-mine-willowfin-mines-1",facing:"down"};}
 if(player.mapId==="rat-cellar"){const t=world.tileSize;return {x:8.5*t,y:3.5*t,mapId:"townhall",facing:"down"};}
 if(player.mapId!=="slime-dungeon"&&!world.interiors?.[player.mapId]?.dungeon)return null;
 const exit=world.returnPoints?.[player.mapId]??world.houseReturn;
 return {x:(exit.x+.5)*world.tileSize,y:(exit.y+.5)*world.tileSize,mapId:"outside",facing:"down"};
}
