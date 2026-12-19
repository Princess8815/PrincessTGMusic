import {isDeepFloor,leaveDeepMine} from "./deep-mine.js";
import {roomDungeonRoot} from "./dev-rooms.js";
import {cancelDungeonRun} from "./dungeon-timing.js";
import {moveThroughPortal} from "./house.js";
export function devRoomExit(scene,world){if(world&&scene?.roomDungeonRoot)scene=roomDungeonRoot(world,scene);const p=scene?.devRoom&&scene.portals?.find(p=>p.devRoomExit);return p?{target:p.target,arrival:p.arrival}:null;}
export function abyssalExit(world){const p=world.interiors?.["mining-dungeon"]?.portals?.[0];if(p?.arrival&&world.interiors?.[p.target]?.customMineFloor)return {target:p.target,arrival:p.arrival};return {target:"outside",arrival:world.spawn??world.houseReturn};}
// Abandon only the unsecured run. Never call defeat, wake or wallet code here.
export function abandonDungeon(game){
 if(!game.scene?.dungeon)return false;
 if(isDeepFloor(game.scene))return leaveDeepMine(game,false);
 game.dungeonLoot=[];game.dungeonRunRewards=[];game.dungeonCleared=false;
 cancelDungeonRun(game);
 game.combat.clearEncounter();game.workQueue.cancel("");game.clearKeys();
 const destination=moveThroughPortal(game.world,game.player,devRoomExit(game.scene,game.world)??(game.scene.id==="mining-dungeon"?abyssalExit(game.world):{target:game.scene.id==="rat-cellar"?"townhall":"outside"}));
 game.player.attackAnim=null;game.location.textContent=destination.name;
 return true;
}
// A saved character never resumes an incomplete dungeon. The temporary bag,
// timer and enemy state are intentionally excluded from persistent saves.
export function dungeonSavePosition(world,player){
 if(/^deep-mine-floor-\d+$/.test(player.mapId)&&world.deepMineReturn){const p=world.deepMineReturn,t=world.tileSize;return {x:(p.x+.5)*t,y:(p.y+.5)*t,mapId:"outside",facing:"down"};}
 const custom=world.interiors?.[player.mapId],door=custom?.dungeon&&devRoomExit(custom,world);if(door){const t=world.tileSize;return {x:(door.arrival.x+.5)*t,y:(door.arrival.y+.5)*t,mapId:door.target,facing:"down"};}
 if(player.mapId==="mining-dungeon"){const t=world.tileSize,p=abyssalExit(world);return {x:(p.arrival.x+.5)*t,y:(p.arrival.y+.5)*t,mapId:p.target,facing:"down"};}
 if(player.mapId==="rat-cellar"){const t=world.tileSize;return {x:8.5*t,y:3.5*t,mapId:"townhall",facing:"down"};}
 // Old saves from the retired cavern return to the same mentor as the Loom.
 if(player.mapId==="essence-mine"){
  const exit=world.returnPoints?.["essence-trial-hub"]??world.houseReturn??world.spawn;
  return {x:(exit.x+.5)*world.tileSize,y:(exit.y+.5)*world.tileSize,mapId:"outside",facing:"down"};
 }
 if(player.mapId!=="slime-dungeon"&&!world.interiors?.[player.mapId]?.dungeon)return null;
 const exit=world.returnPoints?.[player.mapId]??world.houseReturn;
 return {x:(exit.x+.5)*world.tileSize,y:(exit.y+.5)*world.tileSize,mapId:"outside",facing:"down"};
}
