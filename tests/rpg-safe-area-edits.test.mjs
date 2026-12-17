
import test from "node:test";
import assert from "node:assert/strict";
import {safeAreaSelection,applySafeAreaEdit} from "../rpg/script/safe-area-edits.js";
import {weaponZone,safeZoneRects,syncWeaponZone} from "../rpg/script/weapon-zones.js";
import {globalTileFromAddress} from "../rpg/script/tile-coordinates.js";

const w=()=>({id:"outside",tileSize:32});
const edit=(rect,action="place")=>({uid:"checked",kind:"safe-area",action,...rect});
const at=(world,x,y)=>weaponZone(world,{x:(x+.5)*world.tileSize,y:(y+.5)*world.tileSize});

test("two corners, including negative coordinates or reverse order, select inclusive tiles",()=>{
 assert.deepEqual(safeAreaSelection({x:-2.5,y:3.5},{x:-4.5,y:1.5}),{x:-5,y:1,width:3,height:3});
 assert.equal(safeAreaSelection({x:0,y:0},{x:128,y:0}),null);
 assert.equal(safeAreaSelection({x:10000,y:0}),null);
});

test("replayed custom safe areas show on maps and use actual auto-sheathing gameplay",()=>{
 const world=w(),{x,z:y}=globalTileFromAddress(50,49,7,7),r={x,y,width:3,height:3};
 assert.equal(at(world,x,y),null);
 assert.equal(applySafeAreaEdit(world,edit(r)),true);
 assert.equal(at(world,x,y)?.kind,"safe");
 assert.equal(at(world,x+3,y),null);
 const game={scene:world,player:{x:(x+.5)*32,y:(y+.5)*32},sheatheWeapon(){this.player.weaponSheathed=true;}};
 syncWeaponZone(game);
 assert.equal(game.player.weaponSheathed,true);
 assert.ok(safeZoneRects(world).some(p=>p.name==="Custom safe area"&&p.x===x&&p.width===3));
 const remove=edit({x:x+1,y:y+1,width:1,height:1},"remove");
 assert.equal(applySafeAreaEdit(world,remove),true);
 assert.equal(at(world,x+1,y+1),null);
 assert.equal(at(world,x,y)?.kind,"safe");
 assert.equal(world.customSafeAreas.reduce((n,r)=>n+r.width*r.height,0),8);
 assert.equal(safeZoneRects(world).filter(r=>r.name==="Custom safe area").length,4);
});

test("removal cannot erase built-in safety or affect an indoor map",()=>{
 const world=w(),{x,z:y}=globalTileFromAddress(49,49,7,7),r={x,y,width:1,height:1};
 assert.equal(applySafeAreaEdit(world,edit(r)),true);
 assert.equal(applySafeAreaEdit(world,edit(r,"remove")),true);
 assert.equal(at(world,x,y)?.kind,"safe");
 assert.equal(world.customSafeAreas.length,0);
 assert.equal(applySafeAreaEdit({id:"slime-dungeon"},edit(r)),false);
 assert.equal(applySafeAreaEdit(world,{...edit(r),width:10000}),false);
});
