import test from "node:test";
import assert from "node:assert/strict";
import {ARCADE_FACADE,architectureDetails} from "../rpg/script/building-style-3d.js";
import {buildingFrame} from "../rpg/script/asset-rotation.js";
import {facadeSignPose} from "../rpg/script/shop-signs-3d.js";
import {prepareWorldAssets,applyAssetEdit} from "../rpg/script/world-assets.js";
import {exteriorDoor} from "../rpg/script/building-access-3d.js";
import {travelDoorFrame,doorPoint,portalNear,planDoorPassage,walkedTravelDoor} from "../rpg/script/house.js";
import {canOccupy} from "../rpg/script/world.js";

test("arcade marquee and backing clear the door and fit below the roof",()=>{
 const b={type:"archery-range",label:"Starlight Village Arcade",x:8,y:9,width:8,height:6};
 const p=facadeSignPose(b),a=ARCADE_FACADE,rows=[];
 architectureDetails((...r)=>rows.push(r),b,12,0,12,8,6);
 const fascia=rows.find(r=>r[1]===0x172238&&r[2]===p.x&&r[3]===p.y);
 assert.ok(fascia,"has a physical backing behind the sign");
 assert.ok(p.y-(p.height+.08)/2>a.doorHeader+.12);
 assert.ok(p.y+(p.height+.08)/2<a.wallHeight-.1);
 assert.ok(p.width<fascia[5]&&p.height<fascia[6]);
 assert.ok(p.z>fascia[4]+fascia[7]/2);
 assert.equal(p.x,12);
 assert.equal(facadeSignPose({...b,type:"bank",label:"Bank"}).y,1.55);
});
test("arcade doorway remains reachable, opens and links to the lobby in all four rotations",()=>{
 for(let rotation=0;rotation<4;rotation++){
  const w={id:"outside",tileSize:48,tiles:Array.from({length:28},()=>"G".repeat(28)), buildings:[],portals:[],objects:[],enemySpawns:[],items:{},interiors:{},mineSites:[],returnPoints:{},trees:new Map(),rocks:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",elevationAt:()=>0};
  prepareWorldAssets(w);
  assert.ok(applyAssetEdit(w,{uid:"entrance",kind:"building",action:"place",id:"archery-range",x:10,y:10,rotation}));
  const building=w.buildings.find(b=>b.assetId==="building:entrance"),portal=exteriorDoor(w,building),frame=travelDoorFrame(w,portal);
  const near=doorPoint(frame,0,.61),far=doorPoint(frame,0,.82),t=w.tileSize,p={x:near.x*t,y:near.z*t,radius:11};
  const f=buildingFrame(building),pSign=facadeSignPose(f.local),[x,z]=f.toWorld(pSign.x,pSign.z);
  assert.ok(Math.abs((x-frame.x)*frame.iz-(z-frame.z)*frame.ix)<1e-9);
  assert.equal(portalNear(w,p),portal);
  assert.equal(walkedTravelDoor(w,p,far.x*t,far.z*t,w),null);
  portal.open=true;assert.equal(walkedTravelDoor(w,p,far.x*t,far.z*t,w),portal);
  const route=planDoorPassage(w,w,portal,p,canOccupy);
  assert.ok(route&&!route.blocked);assert.equal(route.dest.arcade,true);
 }
});
