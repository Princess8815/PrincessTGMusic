import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import {areaAtGlobal,ExpeditionWindow} from "../rpg/script/expedition.js";
import {areaAccess,ejectFromPaidArea} from "../rpg/script/expansion-areas.js";
import {slopeAt,walkHeight} from "../rpg/script/landscape-3d.js";
import {CITY} from "../rpg/script/northern-city.js";
import {REGIONAL_CITIES,REGIONAL_ROUTES,regionalCityPath,regionalRouteCenters} from "../rpg/script/regional-cities.js";
import {WALK_GRADE} from "../rpg/script/slope-physics.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {canOccupy,regionAt,loadWorld} from "../rpg/script/world.js";

test("eight spaced scenic cities have walkable roads, with three in the existing membership district",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));
 console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),t=w.tileSize;
  const player={mapId:"outside",x:(CITY.x+.5)*t,y:(CITY.y+.5)*t,radius:11,paidMembership:false};
  prepareWorldAssets(w);
  const stream=new ExpeditionWindow(w);stream.attach(player,{deferLadders:true});
  const height=(x,y)=>walkHeight(w,x,y);
  assert.equal(w.regionalCities.length,8);
  const all=[CITY,...w.regionalCities];
  assert.equal(REGIONAL_CITIES.filter(c=>c.memberOnly).length,3);
  assert.equal(REGIONAL_CITIES.filter(c=>!c.memberOnly).length,5);
  for(const [i,c] of REGIONAL_CITIES.entries()){
   assert.equal(regionAt(w,(c.y+.5)*t,(c.x+.5)*t),c.name);
   const buildings=w.buildings.filter(b=>b.id?.startsWith(c.id+"-facade-"));
   assert.equal(buildings.length,9);
   const px=(c.x+.5)*t,py=(c.y+.5)*t;
   assert.equal(areaAccess(w,player,px,py,11),!c.memberOnly);
   assert.equal(canOccupy(w,px,py,11),!c.memberOnly);
   for(const dx of [-c.rx-1,0,c.rx+1])for(const dy of [-c.ry-1,0,c.ry+1]){
    assert.equal(areaAtGlobal(c.x+dx+.5,c.y+dy+.5).memberOnly,!!c.memberOnly,"all approaches match the atlas district");
   }
   if(c.memberOnly){
    const lapsed={...player,x:px,y:py};
    assert.ok(ejectFromPaidArea(w,lapsed));
    assert.ok(areaAccess(w,lapsed,lapsed.x,lapsed.y,11),"lapsed member safely returns to public land");
   }
   for(const b of buildings)assert.equal(canOccupy(w,(b.x+.5)*t,(b.y+.5)*t,11),false,"facades are solid");
   assert.equal(w.objects.filter(o=>Math.abs(o.x-c.x)<=c.rx&&Math.abs(o.y-c.y)<=c.ry&&!o.streamedLodestone).length,0);
   assert.equal(w.portals.filter(o=>Math.abs(o.x-c.x)<=c.rx&&Math.abs(o.y-c.y)<=c.ry).length,0);
   for(const q of all.slice(0,i+1))assert.ok(Math.hypot(q.x-c.x,q.y-c.y)>=100,c.name+" is well separated");
  }
  assert.ok(REGIONAL_CITIES.some(c=>Math.hypot(c.x-CITY.x,c.y-CITY.y)>480));
  const connected=new Set(["silverfin"]);
  for(const route of REGIONAL_ROUTES){
   player.paidMembership=route.memberOnly;
   let paidTiles=0;
   assert.ok(connected.has(route.from));
   connected.add(route.to);
   const path=regionalRouteCenters(route);
   assert.ok(path.length>=100);
   for(let i=1;i<path.length;i++){
    const [sx,sy]=path[i-1],[x,y]=path[i];
    assert.ok(Math.hypot(x-sx,y-sy)<=Math.SQRT2,"continuous tile path");
    const area=areaAtGlobal(x+.5,y+.5);
    assert.ok(area&&!area.quest,"no quest gate");
    if(area.memberOnly)paidTiles++;
    if(!route.memberOnly)assert.ok(!area.memberOnly&&!area.reserved,"public routes never cross gated territory");
    const style=regionalCityPath(w,x,y);
    assert.ok(style?.id,"every new road section is visible");
    for(const q of [.2,.4,.6,.8,1]){
     const px=sx+.5+(x-sx)*q,py=sy+.5+(y-sy)*q;
     const at=route.to+" "+px+","+py;
     assert.ok(canOccupy(w,px*t,py*t,player.radius),at+" is passable");
     assert.ok(slopeAt(height,px,py).grade<WALK_GRADE,at+" is within the walking grade");
     assert.ok(!(w.waterModel.sample(px,py)?.edge>=0),at+" stays dry");
    }
   }
   if(route.memberOnly)assert.ok(paidTiles>0);
  }
  assert.deepEqual(new Set(REGIONAL_CITIES.map(c=>c.id)),new Set([...connected].slice(1)));
 }finally{
  globalThis.fetch=fetch;
  console.warn=warn;
 }
});
