import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SPRING,headwaterContour,installWillowfinHeadwaters,willowfinHeadwaterWater,drawWillowfinSpring} from "../rpg/script/willowfin-headwaters.js";
import {willowfinCrossingWater} from "../rpg/script/willowfin-crossing.js";
import {createWaterField,waterMeshData} from "../rpg/script/water-system-3d.js";
import {bridgeTileModel,headwaterBridgeApproach} from "../rpg/script/bridge-3d.js";
import {groundHeight,walkHeight,baseGroundHeight,slopeAt} from "../rpg/script/landscape-3d.js";
import {createMoonmereReservoir} from "../rpg/script/moonmere-reservoir.js";
const read=name=>JSON.parse(readFileSync(new URL("../rpg/json/maps/"+name+".json",import.meta.url),"utf8"));
function fixture(){
 const farm=read("farm"),village=read("willowfin"),south=read("south-willowfin");
 const w={id:"outside",tiles:[...farm.tiles,...village.tiles,...south.tiles].map(r=>"G".repeat(24)+r+"G".repeat(24)),buildings:[{x:46,y:24,width:6,height:3}],objects:village.objects.map(o=>({...o,x:o.x+24,y:o.y+22})),portals:[{x:48.5,y:27}],enemySpawns:village.dummies.map(o=>({...o,x:o.x+24,y:o.y+22}))};
 for(let z=24;z<27;z++)w.tiles[z]=w.tiles[z].slice(0,46)+"FFFFFF"+w.tiles[z].slice(52);
 return w;
}
function field(w){
 const tile=(x,z)=>w.tiles[z]?.[x]??"G",center=(x,z)=>9.3+.012*x+.035*z;
 w.visualTile=tile;w.streamGroundTile=tile;w.elevationAt=(x,z)=>center(x,z)/.44;
 const cross=willowfinCrossingWater(center),head=willowfinHeadwaterWater(center);
 const native=createWaterField({tile,centerHeight:center,crossing:(x,z,s)=>head(x,z,cross(x,z,s))});
 w.reservoir=createMoonmereReservoir(w,tile,center,native);
 w.waterModel=createWaterField({tile:(x,z)=>w.reservoir?.tile(x,z)??tile(x,z),centerHeight:center,baseOrdinary:native.ordinary,reservoir:w.reservoir?.sample});
 return native;
}
test("spring and meandering river are connected and original roads become walkable bridges",()=>{
 const w=fixture(),before=[...w.tiles];assert.ok(installWillowfinHeadwaters(w));
 for(let z=24;z<27;z++)assert.equal(w.tiles[z].slice(46,52),before[z].slice(46,52));
 for(let z=0;z<w.tiles.length;z++)for(let x=0;x<w.tiles[z].length;x++)if(before[z][x]==="P")assert.ok(["P","B"].includes(w.tiles[z][x]));
 for(const z of [11,20,33,34])assert.ok(w.tiles[z].slice(43,52).includes("BBB"));
 const start=[Math.floor(SPRING.x),Math.floor(SPRING.z)],q=[start],seen=new Set([start.join(",")]);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,k=x+","+z;if(!seen.has(k)&&["W","B"].includes(w.tiles[z]?.[x])){seen.add(k);q.push([x,z]);}}
 assert.ok(seen.has("44,34"));assert.ok(seen.size>70);
 const blocked=fixture();blocked.objects.push({x:48,y:11,type:"npc"});const original=blocked.tiles.join("\n");assert.equal(installWillowfinHeadwaters(blocked),false);assert.equal(blocked.tiles.join("\n"),original);
});
test("the shared mesh and terrain carry downhill water from the spring to the bridge",()=>{
 const w=fixture();assert.ok(installWillowfinHeadwaters(w));field(w);
 let last=Infinity;
 for(let z=SPRING.z;z<=36;z+=.25){
  let x=43;for(let a=43;a<=52;a+=.125)if(headwaterContour(a,z)>headwaterContour(x,z))x=a;
  const s=w.waterModel.sample(x,z);assert.ok(s?.edge>0);assert.ok(s.height<=last+1e-6);last=s.height;assert.ok(groundHeight(w,x,z)<s.height-.04);
 }
 for(const [x,z] of [[48.5,11.5],[47.5,20.5],[44.5,33.5]])assert.ok(walkHeight(w,x,z)-w.waterModel.sample(x,z).height>.65);
 assert.equal(groundHeight(w,46.25,25.5),baseGroundHeight(w,46.25,25.5));
 const mesh=waterMeshData(43,8,52,36,w.waterModel,(x,z)=>groundHeight(w,x,z),4,{layer:"ordinary"});
 assert.ok(mesh.indices.length>300);assert.ok(mesh.positions.every(Number.isFinite));
});
test("spring stones are grounded and no higher water step returns immediately after the bridge",()=>{
 const w=fixture();assert.ok(installWillowfinHeadwaters(w));const native=field(w);
 let prev=Infinity;
 for(let z=34;z<=41;z+=.25){const s=native.sample(44.5,z);if(s?.edge>0){assert.ok(s.height<=prev+.10,"uphill step at "+z);prev=s.height;}}
 const rows=[];drawWillowfinSpring((...a)=>rows.push(a),(x,z)=>groundHeight(w,x,z));
 assert.equal(rows.length,9);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
});

test("both northern bridges overlap the intact road and keep the original river channel open",()=>{
 const w=fixture();assert.ok(installWillowfinHeadwaters(w));field(w);
 const raw=(x,z)=>baseGroundHeight(w,x,z),ground=(x,z)=>groundHeight(w,x,z),walk=(x,z)=>walkHeight(w,x,z);
 for(const z of [11,20]){
  const xs=Array.from({length:12},(_,i)=>42+i).filter(x=>w.visualTile(x,z)==="B");
  const first=xs[0],last=xs.at(-1)+1,v=z+.5,rows=[];
  for(const x of xs)bridgeTileModel((...a)=>rows.push(a),w,x,z,raw,ground);
  const planks=rows.filter(a=>a[0]==="box"&&[0xb78b52,0xc59b64].includes(a[1]));
  for(let x=first-1.49;x<last+1.49;x+=.025){
   assert.ok(planks.some(a=>Math.abs(a[2]-x)<=a[5]/2),"missing decking at "+x+","+z);
   assert.ok(slopeAt(walk,x,v).grade<.55);
   assert.ok(walk(x,v)>=ground(x,v)-.01);
  }
  for(const [edge,side] of [[first,-1],[last,1]]){
   let end=edge+side*1.5;
   while(Math.abs(end-edge)<7&&headwaterBridgeApproach(w,end+side*.025,v,ground,raw)!==null)end+=side*.025;
   assert.ok(Math.abs(end-edge)<=7.001);
   assert.ok(Math.abs(walk(end,v)-ground(end,v))<.05,"ramp must meet bank at "+end+","+v);
   assert.equal(w.visualTile(Math.floor(end),z),"P");
   for(let d=.025;d<Math.abs(end-edge)-.025;d+=.05){const x=edge+side*d;assert.ok(slopeAt(walk,x,v).grade<.55,"unsafe ramp at "+x+","+v);}
  }
  for(const x of [first-.15,last+.15])assert.ok(headwaterBridgeApproach(w,x,v,ground,raw)!==null);
  const s=w.waterModel.sample((first+last)/2,v);
  assert.ok(ground((first+last)/2,v)<s.height-.04);
  assert.ok(walk((first+last)/2,v)>s.height+.65);
 }
});
