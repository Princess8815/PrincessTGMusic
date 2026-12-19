import {blocksViewAboveGround} from "../rpg/script/world.js";
import {exteriorDoor} from "../rpg/script/building-access-3d.js";
import {buildingStyle} from "../rpg/script/building-style-3d.js";
import {buildingFrame} from "../rpg/script/asset-rotation.js";
import {ThreeWorld} from "../rpg/script/world-view-3d.js";
import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {enclosedBuilding,interiorShell,CEILING_HEIGHT} from "../rpg/script/interior-shell-3d.js";
const room=(id="forge",extra={})=>({id,width:5,height:5,tiles:["#####","#...#","#...#","#...#","##D##"],portals:[{x:2,y:4,target:"outside"}],...extra});
const model=(w,mode="first",kind="forge",ground=()=>0)=>{const rows=[];interiorShell((...a)=>rows.push(a),w,kind,mode,ground);return rows;};
test("ordinary building ceilings enclose both player cameras and leave overhead cutaways open",()=>{
 for(const id of ["forge","blacksmith","shop","bank","ikea","sawmill","townhall","house","clover-barn","clover-coop","clover-farmhouse","estate-room"]){
  const w=room(id);
  assert.ok(enclosedBuilding(w),id);
  for(const mode of ["first","third"]){
   const detail=id+" / "+mode,rows=model(w,mode);
   const ceiling=rows.find(r=>r[0]==="ceiling-box"&&r[5]>=w.width&&r[7]>=w.height);
   assert.ok(ceiling,detail);
   assert.ok(Math.abs(ceiling[3]-ceiling[6]/2-CEILING_HEIGHT)<1e-9,detail);
   assert.ok(rows.some(r=>r[0]==="box"&&r[3]-r[6]/2>=1.39&&r[3]+r[6]/2>=CEILING_HEIGHT),detail);
   assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)),detail);
  }
  assert.ok(!model(w,"top").some(r=>r[0]==="ceiling-box"),id);
 }
 const w=room("house",{width:11,tiles:["###########","#.........#","#.........#","#.........#","##D########"]});
 for(const mode of ["first","third"])assert.ok(model(w,mode).some(r=>r[0]==="ceiling-box"&&r[5]>=11),mode);
});
test("exit door panels are behind the interaction point on each boundary side",()=>{
 for(const [x,z,dx,dz] of [[2,0,0,-1],[4,2,1,0],[2,4,0,1],[0,2,-1,0]]){
  const tiles=["#####","#...#","#...#","#...#","#####"];tiles[z]=tiles[z].slice(0,x)+"D"+tiles[z].slice(x+1);
  const w=room("forge",{tiles,portals:[{x,y:z,target:"outside"}]});
  const before=JSON.stringify(w),rows=model(w),door=rows.find(r=>r[0]==="box"&&r[1]===0x40362d);
  assert.ok(door);assert.ok(Math.abs(door[2]-(x+.5+dx*.43))<1e-9);assert.ok(Math.abs(door[4]-(z+.5+dz*.43))<1e-9);assert.equal(JSON.stringify(w),before);
 }
});
test("estate doorways stay open and outdoor, dungeon and balcony scenes remain uncovered",()=>{
 const w=room("estate-workshop",{portals:[{x:2,y:4,target:"house",estatePortal:true}]});
 assert.ok(model(w).some(r=>r[0]==="ceiling-box"));assert.ok(!model(w).some(r=>r[1]===0x40362d));
 for(const w of [room("outside"),room("expedition"),room("mine",{mine:true}),room("dungeon",{dungeon:true}),room("estate-balcony",{balconyView:{}}),room("hedge",{hedgeMaze:true})])assert.deepEqual(model(w),[]);
});

test("the first-person held-item sweep only blocks solid walls above mountain ground",()=>{
 const mountain={id:"outside",elevationAt:()=>15.5};
 assert.equal(blocksViewAboveGround(mountain,"^"),false);
 for(const solid of ["#","|","!"])assert.equal(blocksViewAboveGround(mountain,solid),true);
 for(const clear of ["W","G","D"])assert.equal(blocksViewAboveGround(mountain,clear),false);
 assert.equal(blocksViewAboveGround({id:"cave",elevationAt:()=>15.5},"^"),true);
});

test("the real Willowfin bank portals render the same door on both sides",()=>{
 const data=name=>JSON.parse(readFileSync(new URL("../rpg/json/maps/"+name+".json",import.meta.url),"utf8"));
 const indoor=data("bank"),outside=data("south-willowfin");
 const building=outside.buildings.find(b=>b.id==="bank"),frame=buildingFrame(building),entry=exteriorDoor(outside,building);
 assert.equal(entry?.target,indoor.id);
 assert.equal(entry.x+.5,frame.cx);
 let insideDoor,outsideDoor;
 const base=3;
 interiorShell(()=>{},indoor,"bank","first",()=>base,()=>false,(portal,door)=>{assert.equal(portal.target,"outside");insideDoor=door;});
 const style=buildingStyle(building);
 ThreeWorld.prototype.building.call({addHingedDoor(portal,door){assert.equal(portal,entry);outsideDoor=door;}},frame.cx,base,frame.cz,building.width,building.height,style[0],style[1],true,1,style,()=>{},entry,frame);
 for(const key of ["width","h","color","metal","y"])assert.equal(insideDoor[key],outsideDoor[key],key);
 assert.ok(Math.abs(insideDoor.yaw-outsideDoor.yaw)<1e-9);
 assert.ok(Math.abs(insideDoor.x+insideDoor.width/2-(indoor.portals[0].x+.5))<1e-9);
 assert.ok(Math.abs(outsideDoor.x+outsideDoor.width/2-frame.cx)<1e-9);
});
