import {saltglassBayTile,saltglassBayElevation} from "./saltglass-bay.js";
import {boardwalkElevation,boardwalkRangeWeight,boardwalkRangeElevation} from "./theme-park-world.js?v=rail-pass-1-boardwalk-access-1-normal-grade-1";
import {canCharacterFastTravel} from "./character-modes.js";
import {assetGroundTile,assetBuildingAt,assetResourceTile} from "./world-assets.js";
import {planEscapeLadders} from "./escape-ladders.js";
import {willowfinHeadwaterWater} from "./willowfin-headwaters.js";
import {willowfinCrossingWater} from "./willowfin-crossing.js";
import {createWaterField} from "./water-system-3d.js";
import {createMoonmereReservoir,moonmereNativeWater} from "./moonmere-reservoir.js";
import {visualElevation,groundHeight} from "./landscape-3d.js?v=boardwalk-access-1-boardwalk-guards-1-normal-grade-1";
import {treePlacementAllowed,pruneUnsafeTrees} from "./tree-placement.js";
import {mountainHeight,flatEstateHeight,waterfallTile,waterSurfaceRaw,riverContains,riverBedRaw,summitRoadHeight,riverProfile} from "./mountain-terrain.js";
import {heightField,boundaryTerrain,outdoorElevation} from "./elevation.js";
import {estateArea,farmKey} from "./farm-land.js";
import {cityTile} from "./northern-city.js";
import {regionalCityGrade} from "./regional-cities.js";
import {initializeRocks} from "./rock-system.js";
import {editedGrassTile,editedWaterTile,installTerrainWater} from "./terrain-brush.js";
import {surfaceMineAt} from "./custom-mines.js";
import {woodlandSpecies,treeNoise} from "./woodland.js";
import {areaInfo,access,neighborhood,CHUNK,legacyArea,LODESTONES} from "./world-atlas.js?v=grove-visibility-1";
// Outdoor tiles are sampled on demand. Nearby lodestones have a separate
// lightweight neighborhood; loading a lodestone never generates terrain.
const TILES={w:"W",f:"G",d:"@",g:"G",s:"~",b:"%",m:"^",r:"@",p:"G",h:"G",i:"G",c:"G"};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
// Sample an interpolated atlas field in global tile coordinates. Shared edges
// use the same samples regardless of which window generated them.
// One deterministic terrain sampler for both loaded and visible-only terrain.
const smooth=t=>t*t*(3-2*t);
const biomeCache=new Map();
function biome(x,y){const k=x+","+y;if(!biomeCache.has(k))biomeCache.set(k,areaInfo(x,y));return biomeCache.get(k);}
export function field(gx,gy){
 const u=gx/CHUNK-.5,v=gy/CHUNK-.5,x=Math.floor(u),y=Math.floor(v),fx=smooth(u-x),fy=smooth(v-y);
 const weights={};for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const k=biome(x+i,y+j)?.terrain??"w",w=(i?fx:1-fx)*(j?fy:1-fy);weights[k]=(weights[k]??0)+w;
 }
 const wave=.12*Math.sin(gx*.19+Math.sin(gy*.13))+.08*Math.cos(gy*.21+gx*.11);
 if((weights.w??0)+wave>.51)return "W";
 if((weights.m??0)-wave>.72)return "^";
 if((weights.w??0)+wave>.26)return "@";
 if((weights.s??0)+wave>.55)return "~";
 if((weights.b??0)+wave>.60)return Math.sin(gx*.23)*Math.cos(gy*.27)>.73?"W":"%";
 if((weights.d??0)+wave>.75)return "@";
 if((weights.f??0)+wave>.4&&Math.sin(gx*.71+gy*.43)*Math.cos(gy*.81-gx*.33)>.47)return "L";
 return "G";
}
function pathDistance(px,py,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(px-ax-t*dx,py-ay-t*dy);
}
export function sampleTile(gx,gy,player){
 const x=Math.floor(gx/CHUNK),y=Math.floor(gy/CHUNK),a=biome(x,y);
 if(!a)return "W";
 let tile=field(gx,gy);
 const lx=gx-x*CHUNK,ly=gy-y*CHUNK,mid=CHUNK/2;
 const road=a.terrain==="p"||a.terrain==="h"||a.home||LODESTONES.some(l=>l.x===x&&l.y===y);
 for(const [dx,dy] of dirs){
  const next=biome(x+dx,y+dy);if(!next)continue;
  const edge=dx<0?lx:dx>0?CHUNK-lx:dy<0?ly:CHUNK-ly,along=dx?ly:lx;
  if([a,next].some(z=>{const reason=access(z,player);return reason&&reason!=="Impassable terrain";}))continue;
  const trail=road||next.terrain==="p"||next.terrain==="h"||next.home||LODESTONES.some(l=>l.x===next.x&&l.y===next.y);
  const sway=Math.sin(edge/CHUNK*Math.PI*2)*1.7;
  const dist=pathDistance(lx+(dy?sway:0),ly+(dx?sway:0),mid,mid,mid+dx*mid,mid+dy*mid);
  if(dist<1.2&&(trail||tile==="W"||tile==="^"))tile=tile==="W"||tile==="B"?"B":"P";
 }
 if(LODESTONES.some(l=>l.x===x&&l.y===y)&&Math.hypot(lx-mid,ly-mid)<3)tile="G";
 return tile;
}
export function buildChunk(a,player){
 return Array.from({length:CHUNK},(_,y)=>Array.from({length:CHUNK},(_,x)=>sampleTile(a.x*CHUNK+x+.5,a.y*CHUNK+y+.5,player)).join(""));
}
// Stable coordinates: the legacy village retains its original tile dimensions.
export const HOME_X=[0,24,60,84],HOME_Y=[0,22,46,68],BASE=48*CHUNK;
// Use one tile scale everywhere, even though the original nine areas vary in size.
export function toAtlasAxis(v,edges){
 if(v<0)return BASE+v;
 if(v>=edges[3])return BASE+3*CHUNK+v-edges[3];
 const i=edges.findIndex((e,j)=>j<3&&v>=e&&v<edges[j+1]);
 return BASE+i*CHUNK+(v-edges[i])*CHUNK/(edges[i+1]-edges[i]);
}
export function fromAtlasAxis(v,edges){
 const q=v-BASE;if(q<0)return q;if(q>=3*CHUNK)return edges[3]+q-3*CHUNK;
 const i=Math.floor(q/CHUNK);return edges[i]+(q-i*CHUNK)*(edges[i+1]-edges[i])/CHUNK;
}
export function legacyVisual(world,x,y,player){
 const tile=world.tiles[y]?.[x]??sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y),player);return tile==="P"&&!world.farmTerrain?.has(farmKey(x,y))?"G":tile;
}
// Global coordinates use original Willowfin pixels as the origin. Every outdoor
// tile is addressable without replacing the scene, moving the player, or rebasing
// objects. Only the active cache uses chunk-local indices.
export function areaAtGlobal(x,y){
 return areaInfo(Math.floor(toAtlasAxis(x,HOME_X)/CHUNK),Math.floor(toAtlasAxis(y,HOME_Y)/CHUNK));
}
// Raw terrain, before membership overlays. Water and mountains remain intact.
export function boundaryGround(world,x,y){
 const city=cityTile(x,y);if(city&&!["|","!","?"].includes(city))return city;
 const authored=world.tiles[y]?.[x];
 if(authored!==undefined&&!["|","!","?"].includes(authored))return authored;
 return sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y),{paidMembership:true,completedQuests:["fishermens_lost_rod"]});
}
 // Legacy Grove bounds retained for perimeter cleanup compatibility.
 export function openGroveBoundary(x,y){return x>=HOME_X[2]&&x<HOME_X[3]&&y>=HOME_Y[0]&&y<HOME_Y[1];}
 export function clearGroveBorderTrees(w){
  if(w.id!=="outside"||!w.trees)return;
  const region=w.regions?.find(r=>r.id==="gilded-grove");
  if(!region)return;
  const {startX,endX,startY,endY}=region;
  const clear=(x,y)=>{
   const key=x+","+y,row=w.tiles[y],tree=w.trees.get(key);
   if(!tree||tree.type==="stick"||!w.treeByTile?.[row?.[x]])return;
   w.tiles[y]=row.slice(0,x)+"G"+row.slice(x+1);w.trees.delete(key);
   w.resourceOriginal?.trees?.delete(key);
   const original=w.resourceOriginal?.tiles?.[y];
   if(original&&w.treeByTile?.[original[x]])w.resourceOriginal.tiles[y]=original.slice(0,x)+"G"+original.slice(x+1);
  };
  // The old map also seeded a dense perimeter of protected trees. Do not
  // replace the removed membership wall with another collision barrier.
  for(let y=startY;y<endY;y++){clear(startX,y);clear(endX-1,y);}
  for(let x=startX+1;x<endX-1;x++){clear(x,startY);clear(x,endY-1);}
 }

// Membership is enforced by area access, never by generated stone barriers.
// Retain the public function for callers; reservoir dam tiles are independent.
export function membershipFence(x,y,player,world){return null;}
export function elevationAtGlobal(x,y){const gx=toAtlasAxis(x+.5,HOME_X),gy=toAtlasAxis(y+.5,HOME_Y),u=gx/CHUNK-.5,v=gy/CHUNK-.5,ax=Math.floor(u),ay=Math.floor(v),fx=smooth(u-ax),fy=smooth(v-ay);let mountain=0,water=0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const terrain=biome(ax+i,ay+j)?.terrain,q=(i?fx:1-fx)*(j?fy:1-fy);if(terrain==="m")mountain+=q;if(terrain==="w")water+=q;}return outdoorElevation(x+.5,y+.5,heightField(gx,gy,mountain),water);}
export function globalTile(world,x,y,player){
 const fence=membershipFence(x,y,player,world);if(fence)return fence;
 const city=cityTile(x,y);if(city)return city==="P"?"G":city;
 const home=world.tiles[y]?.[x];if(home!==undefined)return home==="P"&&!world.farmTerrain?.has(farmKey(x,y))?"G":home;
 const gx=toAtlasAxis(x+.5,HOME_X),gy=toAtlasAxis(y+.5,HOME_Y),tile=sampleTile(gx,gy,player);return tile==="P"?field(gx,gy):tile;
}
export function globalLodestone(l){
 return Number.isFinite(l.localX)&&Number.isFinite(l.localY)?{x:l.localX,y:l.localY}:{x:Math.floor(fromAtlasAxis((l.x+.5)*CHUNK,HOME_X)),y:Math.floor(fromAtlasAxis((l.y+.5)*CHUNK-2,HOME_Y))};
}
export class ExpeditionWindow{
 constructor(world){this.world=world;this.center=null;this.signature="";this.resourceCache=new Map();this.mineLayouts=[];this.fenceCache=new Map();}
 attach(player,{deferLadders=false}={}){
  const w=this.world;this.player=player;w.assetPlayer=player;w.continuousOutdoor=true;
  w.streamRockDamage??=new Map();w.streamRockAt=(x,y)=>this.rockAt(x,y);w.streamRockTile=(x,y)=>this.rockTile(x,y);w.streamPhysicalGroundTile=(x,y)=>editedWaterTile(w,x,y,this.baseTile(x,y));w.streamGroundTile=(x,y)=>{const tile=w.streamPhysicalGroundTile(x,y);return tile==="P"&&w.outdoorBoardwalk?.paths.has(farmKey(x,y))?tile:editedGrassTile(w,x,y,tile);};w.bridgeNativeTile=(x,y)=>this.nativeBaseTile(x,y);w.streamTreeDamage??=new Map();w.streamTreeAt=(x,y)=>this.treeAt(x,y);w.streamTreeTile=(x,y)=>this.treeTile(x,y);w.visualTile=(x,y)=>this.tile(x,y);
  const heights=new Map(),estate={x0:fromAtlasAxis(47*CHUNK,HOME_X),x1:fromAtlasAxis(52*CHUNK,HOME_X)-1,z0:fromAtlasAxis(51*CHUNK,HOME_Y),z1:fromAtlasAxis(59*CHUNK,HOME_Y)-1};
  w.waterfallAt=waterfallTile;w.riverContains=riverContains;w.waterSurfaceRaw=waterSurfaceRaw;w.riverBedRaw=riverBedRaw;
  // One height field for the ground and every road. Only the authored summit
  // and farm are special. Do not grade each building or road independently.
  w.elevationAt=(x,y)=>{
   const k=x+","+y;if(heights.has(k))return heights.get(k);
   let h=mountainHeight(x,y,elevationAtGlobal(x,y));
   const d=Math.max(estate.x0-x,x-estate.x1,estate.z0-y,y-estate.z1,0);
   const t=Math.min(1,d/22);h=4+(h-4)*smooth(t);
   h=saltglassBayElevation(x,y,boardwalkElevation(w,x,y,regionalCityGrade(w,x,y,h)));
   if(w.outdoorBoardwalk)h=boardwalkRangeElevation(x,y,h);
   if(heights.size>=60000)heights.clear();heights.set(k,h);return h;
  };
  w.areaAt=(x,y)=>areaAtGlobal(x+.5,y+.5);const nativeTile=(x,y)=>this.baseTile(x,y,true),waterHeight=(x,y)=>visualElevation(w.elevationAt(x,y),true),openWater=(x,y)=>w.areaAt(x,y)?.terrain==="w";const bridgeWater=willowfinCrossingWater(waterHeight),headwater=w.willowfinHeadwaters?willowfinHeadwaterWater(waterHeight):null;const nativeWater=createWaterField({tile:nativeTile,centerHeight:waterHeight,river:riverProfile,authored:waterfallTile,crossing:(x,z,s)=>{const q=bridgeWater(x,z,s);return moonmereNativeWater(x,z,headwater?headwater(x,z,q):q);},openWater});w.reservoir=createMoonmereReservoir(w,nativeTile,waterHeight,nativeWater);w.waterModel=createWaterField({tile:(x,y)=>this.baseTile(x,y),centerHeight:waterHeight,river:riverProfile,authored:waterfallTile,reservoir:w.reservoir?.sample,baseOrdinary:nativeWater.ordinary,openWater});
  installTerrainWater(w);
  clearGroveBorderTrees(w);
  pruneUnsafeTrees(w,(x,z)=>groundHeight(w,x,z));
  // Plan escape routes once after the published terrain edits have loaded.
  // The game startup refreshes them before the first gameplay frame.
  if(!deferLadders)this.refreshEscapeLadders(true);
  w.fenceGround=(x,y)=>boundaryGround(w,x,y);
  w.accessTile=(x,y,p=player)=>{if(w.outdoorBoardwalk?.blocked.has(farmKey(x,y))&&!p.devEditing)return false;const a=areaAtGlobal(x+.5,y+.5);if(!a)return false;if(p.devEditing)return true;if(a.memberOnly&&!p.paidMembership)return false;const reason=access(a,p);return !reason||reason==="Impassable terrain"||reason==="Future expansion";};
  // Original objects remain saved in their existing coordinate space. Generated
  // lodestones are maintained only for the active neighboring areas.
  this.mineLayouts=[];
  w.assetGeneration={objects:w.objects.map(o=>({...o})),portals:w.portals.map(p=>({...p})),mines:[]};
  this.updateWindow(player);
 }
 refreshEscapeLadders(force=false){const w=this.world,revision=w.terrainRevision??0;if(!force&&this.ladderRevision===revision)return false;this.ladderRevision=revision;w.escapeLadders=planEscapeLadders(w,(x,z)=>groundHeight(w,x,z),[[42.5,40.5],[26.5,47.5],[43.5,50.5],[66.5,50.5],[86.5,1.5],[-7.5,51.5]]);w.assetRevision=(w.assetRevision??0)+1;return true;}
 fenceAt(x,y){const key=x+","+y;let v=this.fenceCache.get(key);if(v===undefined){v=membershipFence(x,y,{paidMembership:true},this.world)??false;if(this.fenceCache.size>=60000)this.fenceCache.clear();this.fenceCache.set(key,v);}return v==="?"&&!this.player.paidMembership?"!":v||null;}
 baseTile(x,y,ignoreReservoir=false){const tile=this.nativeBaseTile(x,y,ignoreReservoir);if(tile!=="P"||this.world.farmTerrain?.has(farmKey(x,y))||this.world.outdoorBoardwalk?.paths.has(farmKey(x,y)))return tile;return this.world.tiles[y]?.[x]!==undefined||cityTile(x,y)||this.world.combatTerrain?.has(farmKey(x,y))?"G":field(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y));}
 nativeBaseTile(x,y,ignoreReservoir=false){
  const reservoir=!ignoreReservoir&&this.world.reservoir?.tile(x,y);if(reservoir)return reservoir;
  const combat=this.world.combatTerrain?.get(farmKey(x,y));if(combat)return combat;
  const special=this.world.farmTerrain?.get(farmKey(x,y));if(special)return special;
  const fence=this.fenceAt(x,y);if(fence)return fence;
  const w=this.world,city=cityTile(x,y);if(city)return assetGroundTile(w,x,y,city);
  const home=w.tiles[y]?.[x];if(home!==undefined)return assetGroundTile(w,x,y,home);
  // Stable global tile center, identical whether the atlas chunk is loaded or not.
  const tile=saltglassBayTile(x,y)??sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y),this.player);
  return w.outdoorBoardwalk&&"GL%@~^".includes(tile)&&boardwalkRangeWeight(x,y)>.54?"^":tile;
 }
 mineAt(x,y){const w=this.world;return !!surfaceMineAt(w,x,y)||(w.assetGeneration?.mines??w.mineSites??[]).some(m=>Math.abs(m.x-x)<=1&&Math.abs(m.y-y)<=1)||(w.mineSites??[]).some(m=>Math.abs(m.x-x)<=1&&Math.abs(m.y-y)<=1); }
 relocateRailTrees(){
  const w=this.world,route=w.terminalOne;
  if(!route?.treeClearance||route.relocatedTrees)return;
  const moved=new Map(),sources=new Map(),candidates=[],offsets=[];
  for(let y=-18;y<=18;y++)for(let x=-18;x<=18;x++)if(x*x+y*y<=18**2&&x*x+y*y>0)offsets.push({x,y,d:x*x+y*y});
  offsets.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);
  const ground=(x,y)=>groundHeight(w,x,y),blocked=new Set(),eligible=new Map();
  for(const o of [...w.objects,...w.portals,...(w.enemySpawns??[])])for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++)blocked.add(farmKey(Math.floor(o.x)+x,Math.floor(o.y)+y));
  for(const k of route.treeClearance){
   const [x,y]=k.split(",").map(Number),native=w.trees?.get(k);
   const tile=native?w.treeTypes[native.type]?.tile:assetResourceTile(w,x,y,"tree")??this.treeTile(x,y,true);
   if(w.treeByTile?.[tile])candidates.push({k,x,y,tile,native});
  }
  for(const {k,x,y,tile,native} of candidates){
   const area=w.areaAt(x,y);
   for(const d of offsets){
    const a=x+d.x,b=y+d.y,key=farmKey(a,b);
    if(moved.has(key))continue;
    let ok=eligible.get(key);
    if(ok===undefined){
     const at=w.areaAt(a,b);
     ok=!!at&&!estateArea(at.x,at.y)&&!route.treeClearance.has(key)&&!route.cleared.has(key)&&!w.railway?.has(key)&&!blocked.has(key)&&
       !w.assetPaths?.has(key)&&!w.sharedLandscape?.has(key)&&!w.assetResources?.has(key)&&
       !w.farmTerrain?.has(key)&&!w.combatTerrain?.has(key)&&!cityTile(a,b)&&!this.mineAt(a,b)&&
       ["G","L","%"].includes(w.streamGroundTile(a,b))&&
       !this.treeTile(a,b,true)&&!this.rockTile(a,b)&&treePlacementAllowed(w,a,b,ground);
     eligible.set(key,ok);
    }
    if(!ok||w.areaAt(a,b)?.memberOnly!==area?.memberOnly)continue;
    moved.set(key,{tile,x:a,y:b,protected:native?.protected===true});sources.set(k,{x:a,y:b});break;
   }
   if(native){
    for(const rows of [w.tiles,w.resourceOriginal?.tiles]){
     const row=rows?.[y];if(w.treeByTile?.[row?.[x]])rows[y]=row.slice(0,x)+"G"+row.slice(x+1);
    }
    w.trees.delete(k);w.resourceOriginal?.trees?.delete(k);
   }
  }
  route.relocatedTrees=moved;route.relocatedTreeSources=sources;route.railTreeCount=candidates.length;
  this.resourceCache.clear();w.mapResourceRevision=(w.mapResourceRevision??0)+1;
 }
 treeTile(x,y,beforeRailRelocation=false){const key=farmKey(x,y),route=this.world.terminalOne;
  if(route?.cleared.has(key)||!beforeRailRelocation&&route?.treeClearance?.has(key))return null;
  if(this.world.streamGroundTile?.(x,y)==="W")return null;
  const moved=route?.relocatedTrees?.get(key);if(moved&&!this.world.assetResources?.has(key)&&!assetBuildingAt(this.world,x,y))return moved.tile;const override=assetResourceTile(this.world,x,y,"tree");if(override!==undefined)return override;if(assetBuildingAt(this.world,x,y))return null;if(this.world.combatTerrain?.has(farmKey(x,y)))return null;if(this.world.farmTerrain?.has(farmKey(x,y))||cityTile(x,y)||this.mineAt(x,y))return null;
  const w=this.world;if(w.tiles[y]?.[x]!==undefined)return null;
  const a=areaAtGlobal(x+.5,y+.5);if(!a)return null;
  const t=this.nativeBaseTile(x,y);if(!["G","L","%"].includes(t))return null;
  if(LODESTONES.some(l=>l.x===a.x&&l.y===a.y&&Math.hypot(x-globalLodestone(l).x,y-globalLodestone(l).y)<4))return null;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>["P","B","|","?","!"].includes(this.nativeBaseTile(x+dx,y+dy))))return null;
  const water=[[2,0],[-2,0],[0,2],[0,-2],[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>this.baseTile(x+dx,y+dy)==="W");
  const id=woodlandSpecies(x,y,t,water,Math.hypot(a.x-49,a.y-49),a.terrain==="f");
  return id&&treePlacementAllowed(w,x,y,(a,b)=>groundHeight(w,a,b))?this.world.treeTypes[id]?.tile??null:null;
 }
 rockTile(x,y){if(this.world.terminalOne?.cleared.has(farmKey(x,y)))return null;if(this.world.streamGroundTile?.(x,y)==="W")return null;const override=assetResourceTile(this.world,x,y,"rock");if(override!==undefined)return override;if(assetBuildingAt(this.world,x,y))return null;
  if(this.world.combatTerrain?.has(farmKey(x,y)))return null;
  const w=this.world,a=areaAtGlobal(x+.5,y+.5);
  if(!a||estateArea(a.x,a.y)||w.farmTerrain?.has(farmKey(x,y))||cityTile(x,y)||this.mineAt(x,y))return null;
  const ground=this.nativeBaseTile(x,y);if(!["G","L","%","@","~"].includes(ground))return null;
  if(w.trees?.has(farmKey(x,y))||this.treeTile(x,y))return null;
  if(LODESTONES.some(l=>l.x===a.x&&l.y===a.y&&Math.hypot(x-globalLodestone(l).x,y-globalLodestone(l).y)<4))return null;
  if(w.tiles[y]?.[x]!==undefined){
   if((w.assetTerrainBuildings??w.buildings).some(b=>x>=b.x-1&&x<b.x+b.width+1&&y>=b.y-1&&y<b.y+b.height+1)||(w.assetGeneration?.objects??w.objects).some(o=>!o.monsterLoot&&!o.streamedLodestone&&!o.collected&&!o.id?.startsWith("rock-drop-")&&!o.id?.startsWith("tree-drop-")&&o.type!=="npc"&&o.type!=="fire"&&Math.abs(o.x-x)<=1&&Math.abs(o.y-y)<=1)||(w.assetGeneration?.portals??w.portals).some(p=>Math.hypot(p.x-x,p.y-y)<2))return null;
  }
  if(dirs.some(([dx,dy])=>["P","B","|","?","!"].includes(this.nativeBaseTile(x+dx,y+dy))))return null;
  // Stable coordinate hash: never reroll when a chunk unloads.
  let h=Math.imul(x,374761393)^Math.imul(y,668265263)^0x52bc29;h=Math.imul(h^(h>>>13),1274126177);h=(h^(h>>>16))>>>0;
  return h/4294967296<.018&&treePlacementAllowed(w,x,y,(a,b)=>groundHeight(w,a,b))?w.rockTypes.stone.tile:null;
 }
 rockAt(x,y){const tile=this.tile(x,y),def=this.world.rockByTile[tile],key=x+","+y;if(!def||this.world.streamRockDamage.get(key)===0)return null;return {x,y,type:def.id,name:def.name,remaining:Math.min(def.hardness,this.world.streamRockDamage.get(key)??def.hardness),maxHardness:def.hardness,xp:def.miningXp,requiredLevel:def.requiredLevel,paidRequired:def.paidRequired,dropItem:def.dropItem,streamed:true};}
 tile(x,y){const w=this.world,k=farmKey(x,y),dev=this.player?.devEditing===true;if(assetBuildingAt(w,x,y))return "F";const native=this.baseTile(x,y),edited=editedWaterTile(w,x,y,native);if(edited==="W"||edited!==native)return edited;if(native==="P"&&w.outdoorBoardwalk?.paths.has(k))return native;if(w.terminalOne?.treeClearance?.has(k)&&(w.treeByTile?.[native]||w.assetResources?.get(k)?.kind==="tree"))return editedGrassTile(w,x,y,w.treeByTile?.[native]?"G":native);if(w.terminalOne?.cleared.has(k)&&(w.treeByTile?.[native]||w.rockByTile?.[native]))return "G";const moved=w.terminalOne?.relocatedTrees?.get(k);if(moved&&!w.assetResources?.has(k))return dev||w.streamTreeDamage.get(k)!==0?moved.tile:editedGrassTile(w,x,y,native);if(w.assetResources?.has(k)){const tree=assetResourceTile(w,x,y,"tree"),rock=assetResourceTile(w,x,y,"rock");if(tree&&(dev||w.streamTreeDamage.get(k)!==0))return tree;if(rock&&(dev||w.streamRockDamage.get(k)!==0))return rock;return editedGrassTile(w,x,y,this.baseTile(x,y));}const reservoir=this.world.reservoir?.tile(x,y);if(reservoir)return reservoir;const combat=this.world.combatTerrain?.get(farmKey(x,y));if(combat)return combat==="P"?"G":combat;const special=this.world.farmTerrain?.get(farmKey(x,y));if(special)return special;const fence=this.fenceAt(x,y);if(fence)return fence;const original=w.resourceOriginal?.tiles?.[y]?.[x];if(dev&&(w.treeByTile?.[original]||w.rockByTile?.[original]))return original;const home0=this.world.tiles[y]?.[x],home=this.world.assetGround?.has(k)&&["F","H"].includes(home0)?"G":home0;if(home!==undefined&&(!["G","L","%","@","~"].includes(home)))return editedGrassTile(w,x,y,["|","!","?","P"].includes(home)?"G":home);const key=x+","+y;let v=this.resourceCache.get(key);if(!v){const base=this.baseTile(x,y),t=this.world.rockByTile[base]?"G":base,tree=this.treeTile(x,y),rock=this.rockTile(x,y);v={t,tree,rock};if(this.resourceCache.size>=60000)this.resourceCache.clear();this.resourceCache.set(key,v);}if(v.tree&&(dev||this.world.streamTreeDamage.get(key)!==0))return v.tree;return v.rock&&(dev||this.world.streamRockDamage.get(key)!==0)?v.rock:editedGrassTile(w,x,y,v.t);}
 treeAt(x,y){const tile=this.treeTile(x,y),def=this.world.treeByTile[tile],key=x+","+y;if(!def||this.world.streamTreeDamage.get(key)===0)return null;return {x,y,type:def.id,name:def.name,remaining:Math.min(def.hardness,this.world.streamTreeDamage.get(key)??def.hardness),maxHardness:def.hardness,dropItem:def.dropItem,xp:def.woodcuttingXp,requiredLevel:def.requiredLevel??1,paidRequired:def.paidRequired===true,protected:this.world.terminalOne?.relocatedTrees?.get(key)?.protected===true,streamed:true};}
 updateWindow(p){
  const t=this.world.tileSize,a=areaAtGlobal(p.x/t,p.y/t);if(!a)return;
  const sig=String(p.paidMembership)+":"+String(p.completedQuests?.includes("fishermens_lost_rod"));
  if(this.center?.x===a.x&&this.center?.y===a.y&&sig===this.signature)return;
  if(sig!==this.signature)this.resourceCache.clear();
  this.signature=sig;this.center={x:a.x,y:a.y};
  const wanted=new Set(neighborhood(a.x,a.y).map(a=>a.x+","+a.y));
  // Do not prebuild 24×24 tile arrays for these nine areas: baseTile and
  // rendering use the same continuous sampler on demand instead.
  // Do not overwrite the array itself: resource and pickup code shares it.
  const w=this.world;
  w.objects=w.objects.filter(o=>!o.streamedLodestone);
  for(const l of LODESTONES)if(!l.home&&wanted.has(l.x+","+l.y)&&!access(areaInfo(l.x,l.y),p)){
   w.objects.push({id:"lodestone-"+l.id,type:"lodestone",name:l.name,lodestone:l.id,...globalLodestone(l),streamedLodestone:true});
  }
 }
 update(game){if(game.player.mapId==="outside")this.updateWindow(game.player);}
 walkOut(){return false;} // No scene changes during outdoor movement.
 enter(){return false;} // Exploration is by walking, never via the map.
 exit(){return false;}
 teleport(game,l){
  if(!canCharacterFastTravel(game))return false;
  const p=game.player,s=game.scene,source=s.objects.find(o=>o.type==="lodestone"&&p.lodestones?.includes(o.lodestone)&&Math.hypot(p.x-(o.x+.5)*s.tileSize,p.y-(o.y+.5)*s.tileSize)<s.tileSize*1.4);
  if(!source||!p.lodestones?.includes(l.id)||access(areaInfo(l.x,l.y),p)||game.combat.hostile())return false;
  const pos=globalLodestone(l),t=s.tileSize;if(!this.world.accessTile(pos.x,pos.y+1,p))return false;p.x=(pos.x+.5)*t;p.y=(pos.y+1.5)*t;p.moving=false;
  this.updateWindow(p);return true;
 }
}
