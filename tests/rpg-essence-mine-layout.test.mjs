import test from "node:test";
import assert from "node:assert/strict";
import {LOOM_SOURCE,ESSENCE_CHESTS,essenceRockAt,essenceBonusAt,essenceChestsAt} from "../rpg/script/essence-mine-layout.js";
import {hubSupported,HUB_PLATFORMS,drawTrialWorld} from "../rpg/script/essence-trial-world.js";
import {updateEssenceArt} from "../rpg/script/essence-mine-3d.js";

test("mining stays on the same floating rocks, with timed bonuses and one member rod cache",()=>{
 assert.ok(hubSupported(LOOM_SOURCE.x,LOOM_SOURCE.z));
 assert.deepEqual(ESSENCE_CHESTS.filter(c=>c.rodChance>0).map(c=>c.rodChance),[5000]);
 assert.deepEqual(essenceBonusAt(null),[]);assert.deepEqual(essenceChestsAt(null),[]);
 assert.deepEqual(essenceRockAt(null),{...LOOM_SOURCE,bob:0,mineable:true});
 const found=new Set(),chests=new Set();
 for(let ms=0;ms<60000;ms+=125){
  const rock=essenceRockAt(ms);
  if(rock.mineable)assert.ok(hubSupported(rock.x,rock.z));
  for(const n of essenceBonusAt(ms)){
   found.add(n.id);assert.ok(hubSupported(n.x,n.z));
   assert.ok(n.expiresIn<=3630);
  }
  for(const c of essenceChestsAt(ms)){
   chests.add(c.id);assert.ok(hubSupported(c.x,c.z));
  }
 }
 assert.ok(found.size>=30);
 assert.equal(chests.size,ESSENCE_CHESTS.length);
 assert.ok(!essenceRockAt(0).mineable,"the first move starts without a second hit window");
});
test("every platform uses a rock mesh, and only current targets draw",()=>{
 const parts=[];
 drawTrialWorld((...args)=>parts.push(args),{essenceTrialHub:true});
 const tops=parts.filter(p=>p[0].startsWith("loom-rock-cap-")&&hubSupported(p[2],p[4]));
 assert.equal(tops.length,HUB_PLATFORMS.length);
 assert.ok(parts.filter(p=>p[0].startsWith("loom-rock-cap-")&&!hubSupported(p[2],p[4])).length>=40);
 assert.ok(parts.every(p=>p.slice(2).filter(v=>v!==undefined).every(Number.isFinite)));
 assert.ok(new Set(tops.map(p=>p[0])).size>=4);
 assert.ok(new Set(tops.map(p=>p.slice(5,8).join(","))).size>=8);
 const calls=[],view={entity(key){calls.push(key);return {userData:{}}},piece(){return {rotation:{x:0}}}};
 updateEssenceArt(view,{},()=>{});assert.deepEqual(calls,[]);
 updateEssenceArt(view,{essenceRock:essenceRockAt(null)},()=>{});assert.deepEqual(calls,["essence:rock"]);
 updateEssenceArt(view,{essenceChests:[ESSENCE_CHESTS[1]],essenceOpenedChests:["blue"]},()=>{});
 assert.deepEqual(calls,["essence:rock","essence:blue:open"]);
});

test("essence nodes never share an island or the moving rock’s landing",async()=>{
 const {loomRockSupported}=await import("../rpg/script/loom-rock-art.js");
 const landingAt=(x,z)=>HUB_PLATFORMS.findIndex(([left,top,right,bottom],i)=>loomRockSupported(i,x-left,z-top,right-left+1,bottom-top+1));
 for(let time=0;time<60000;time+=37){
  const rock=essenceRockAt(time);
  const occupied=new Set(rock.mineable?[landingAt(rock.x,rock.z)]:[landingAt(rock.x,rock.z),landingAt(...rock.flight.a),landingAt(...rock.flight.b)]);
  for(const node of essenceBonusAt(time)){
   const landing=landingAt(node.x,node.z);
   assert.ok(landing>=0&&!occupied.has(landing));
   occupied.add(landing);
  }
 }
});

test("lower landings look like distant stone and their treasures only draw when reached",async()=>{
 const {LOOM_LOW_ROUTES,LOOM_LOW_ENDS,LOOM_LOW_CACHES,visibleLoomEnd}=await import("../rpg/script/loom-low-routes.js");
 const {hubSurfaceAt}=await import("../rpg/script/essence-trial-world.js");
 assert.ok(LOOM_LOW_ROUTES.every(r=>r[0][4]<-1.4));
 const calls=[],view={entity(key){calls.push(key);return {userData:{}}},piece(){return {rotation:{x:0}}}};
 const scene={tileSize:48,parkourSurfaceAt:hubSurfaceAt,essenceChests:LOOM_LOW_CACHES};
 const p={x:17.5*48,y:17.5*48};
 assert.equal(visibleLoomEnd(scene,p),null);
 updateEssenceArt(view,scene,()=>{},p);
 assert.deepEqual(calls,[]);
 const end=LOOM_LOW_ENDS[0];p.x=end.x*48;p.y=end.z*48;
 updateEssenceArt(view,scene,()=>{},p);
 assert.deepEqual(calls,["essence:fairy-0","essence:low-0:closed"]);
 p.jumpActive=true;calls.length=0;
 updateEssenceArt(view,scene,()=>{},p);
 assert.deepEqual(calls,[]);
});
