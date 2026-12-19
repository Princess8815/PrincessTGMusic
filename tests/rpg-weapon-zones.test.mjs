import test from "node:test";
import assert from "node:assert/strict";
import {weaponZone,nearbyMonster,syncWeaponZone,safeZoneRects,paintSafeZones,SAFE_ZONE_STROKE} from "../rpg/script/weapon-zones.js";
import {areaInfo} from "../rpg/script/world-atlas.js";
import {areaTileBounds} from "../rpg/script/tile-coordinates.js";

const t=32,center=(r)=>({x:(r.x+.5)*t,y:(r.y+.5)*t});
const area=(x,y)=>areaTileBounds(areaInfo(x,y));
const outdoors={id:"outside",tileSize:t,farmLand:["50,51"],cloverFarm:{x:10,y:10,width:10,height:9}};
const cave={id:"slime-dungeon",tileSize:t,dungeon:true,tiles:[],enemies:[]};

test("towns, owned farms, and Clover Farm use the same boundaries as the map",()=>{
 const strongholds=[area(49,49),area(49,46),area(49,47),area(49,50),area(49,51),area(50,51),outdoors.cloverFarm];
 for(const r of strongholds){
  assert.equal(weaponZone(outdoors,center(r))?.kind,"safe");
  assert.ok(safeZoneRects(outdoors).some(v=>v.x===r.x&&v.y===r.y&&v.width===r.width&&v.height===r.height));
 }
 assert.equal(weaponZone(outdoors,center(area(50,49))),null,"Slime Meadow is not part of Willowfin");
 assert.equal(weaponZone(outdoors,center(area(51,51))),null,"unowned farm expansion is not safe");
 assert.equal(weaponZone(outdoors,center({x:20,y:10})),null,"Clover Farm stops at the fence");
 assert.equal(weaponZone(outdoors,center(area(49,51))).key,weaponZone(outdoors,center(area(50,51))).key);
 assert.equal(weaponZone(outdoors,center(area(49,46))).key,weaponZone(outdoors,center(area(49,47))).key);
 assert.equal(weaponZone({id:"bank"},{}).kind,"safe");
 assert.equal(weaponZone({id:"arcade",arcade:true},{},true).kind,"range");
 assert.equal(weaponZone({...cave,id:"bank"},{}).kind,"dungeon");
});

test("safe-zone entry sheathes once and leaves manual draw available inside the zone",()=>{
 const events=[],p={...center(area(49,49)),weaponSheathed:false};
 const g={scene:outdoors,player:p,canOccupy:()=>true,sheatheWeapon:(text)=>{events.push(text);p.weaponSheathed=true;}};
 syncWeaponZone(g);assert.equal(events.length,1);assert.equal(p.weaponSheathed,true);
 p.weaponSheathed=false;syncWeaponZone(g);assert.equal(events.length,1);
 Object.assign(p,center(area(50,49)));syncWeaponZone(g);
 Object.assign(p,center(area(49,49)));syncWeaponZone(g);
 assert.equal(events.length,2);assert.equal(p.weaponSheathed,true);
});

test("dungeon approach draws the weapon once; walls, dead creatures, distance and sprint matter",()=>{
 const p={x:128,y:128,weaponSheathed:true},events=[],monster={x:224,y:128,hp:5,def:{aggressive:true}};
 const g={scene:{...cave,enemies:[monster]},player:p,canOccupy:()=>false,unsheatheWeapon:(a,why)=>{events.push(why);p.weaponSheathed=false;}};
 assert.equal(nearbyMonster(g.scene,p,g.canOccupy),false);
 syncWeaponZone(g);assert.equal(events.length,0);
 g.canOccupy=()=>true;p.sprinting=true;syncWeaponZone(g);assert.equal(events.length,0);
 p.sprinting=false;syncWeaponZone(g);assert.deepEqual(events,["Monster nearby"]);
 p.weaponSheathed=true;syncWeaponZone(g);assert.equal(events.length,1);
 monster.hp=0;syncWeaponZone(g);assert.equal(g.weaponZoneState.threat,false);
 monster.hp=5;monster.x=p.x+6*t;syncWeaponZone(g);assert.equal(events.length,1);
 monster.x=p.x+2*t;syncWeaponZone(g);assert.equal(events.length,2);
});

test("safe-zone map overlay paints the authored bounds, but not a dungeon",()=>{
 const r=area(49,51),calls=[],c={save(){},restore(){},fillRect(){},strokeRect(...args){calls.push(args);}};
 paintSafeZones(c,outdoors,r,(x,y)=>[x-r.x,y-r.y]);
 assert.equal(c.strokeStyle,SAFE_ZONE_STROKE);assert.deepEqual(calls,[[0,0,r.width,r.height]]);
 calls.length=0;paintSafeZones(c,cave,r,(x,y)=>[x,y]);assert.deepEqual(calls,[]);
});

test("a nearby neutral slime suspends town sheathing; walls and livestock do not",()=>{
 const events=[],p={...center(area(50,49)),weaponSheathed:true};
 const e={x:p.x+1.5*t,y:p.y,hp:5,def:{aggressive:false,appearance:"slime"}};
 const g={scene:{...outdoors,enemies:[e]},player:p,canOccupy:()=>true,sheatheWeapon:()=>{events.push("sheathe");p.weaponSheathed=true;},unsheatheWeapon:(a,why)=>{events.push(why);p.weaponSheathed=false;}};
 syncWeaponZone(g);assert.deepEqual(events,["Monster nearby"]);
 Object.assign(p,center(area(49,49)),{weaponSheathed:true});
 Object.assign(e,{x:p.x+1.5*t,y:p.y});
 syncWeaponZone(g);assert.deepEqual(events,["Monster nearby","Monster nearby"]);assert.equal(p.weaponSheathed,false);
 g.canOccupy=()=>false;syncWeaponZone(g);assert.equal(events.at(-1),"sheathe");assert.equal(p.weaponSheathed,true);
 g.canOccupy=()=>true;Object.assign(e,{x:p.x+t,y:p.y});e.def.appearance="cow";
 syncWeaponZone(g);assert.equal(g.weaponZoneState.threat,false);
 g.scene={id:"arcade",arcade:true,tileSize:t,enemies:[{...e,def:{}}]};syncWeaponZone(g);
 assert.equal(g.weaponZoneState.threat,false);assert.equal(p.weaponSheathed,true);
});
