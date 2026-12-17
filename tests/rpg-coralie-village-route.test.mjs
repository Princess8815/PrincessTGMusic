
import test from "node:test";
import assert from "node:assert/strict";
import {WILLOWFIN_CORALIE_STAGES,coralieRiverSpots,coralieVillageRoute,insideWillowfinVillage} from "../rpg/script/coralie-village-route.js";
const rect=(id,startY,endY)=>({id,startX:0,endX:9,startY,endY});
const world={id:"outside",tileSize:32,regions:[rect("village",0,5),rect("south",5,9),rect("farm",9,13)],objects:[{id:"old-fin",x:5,y:2}],visualTile:x=>x>=7?"W":"G"};
const allowed=(_,x,y)=>x/32<7&&(y/32<7||y/32>=8||x/32>4&&x/32<5);
test("the Old Fin handoff routes Coralie from the farm to a real riverbank",()=>{
 assert.equal(WILLOWFIN_CORALIE_STAGES.has("bronzeReward"),false);
 assert.equal(WILLOWFIN_CORALIE_STAGES.has("oldFin"),true);
 assert.equal(WILLOWFIN_CORALIE_STAGES.has("arcadeCheckpoint"),true);
 const npc={x:1,y:11,collected:false},spots=coralieRiverSpots(world,npc,allowed).filter(o=>o.waterfront);
 const route=coralieVillageRoute(world,npc,spots,allowed);
 assert.ok(route.length>8);
 assert.ok(route.some(p=>p.x===4&&p.y===7),"uses the only gap in the South Willowfin barrier");
 assert.ok(insideWillowfinVillage(world,route.at(-1).x,route.at(-1).y));
 assert.ok(spots.some(p=>p.x===route.at(-1).x&&p.y===route.at(-1).y&&p.facing==="right"));
 assert.equal(npc.collected,false);
});
test("reunion routing stays inside the village boundary",()=>{
 const npc={x:3,y:3,collected:false};
 assert.deepEqual(coralieVillageRoute(world,npc,[{x:3,y:5}],allowed,true),[]);
 assert.equal(coralieVillageRoute(world,npc,[{x:3,y:1}],allowed,true).length,2);
});
