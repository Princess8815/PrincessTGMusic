import {woodlandSpecies,treeNoise} from "./woodland.js";
import {areaInfo,access,neighborhood,CHUNK,legacyArea,LODESTONES} from "./world-atlas.js";
// An expedition is a terrain-only preview of new areas. Only its current 3x3
// neighborhood is materialized. Existing Willowfin resources and saves stay intact.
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
 if((weights.m??0)-wave>.64)return "^";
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
  if(next.memberOnly!==a.memberOnly&&edge<1)return Math.abs(along-mid)<1.1?access(a,player)||access(next,player)?"!":"?":"|";
  if([a,next].some(z=>{const reason=access(z,player);return reason&&reason!=="Impassable terrain";}))continue;
  const trail=road||next.terrain==="p"||next.terrain==="h"||next.home||LODESTONES.some(l=>l.x===next.x&&l.y===next.y);
  const sway=Math.sin(edge/CHUNK*Math.PI*2)*1.7;
  const dist=pathDistance(lx+(dy?sway:0),ly+(dx?sway:0),mid,mid,mid+dx*mid,mid+dy*mid);
  if(dist<1.2&&(trail||tile==="W"||tile==="^"))tile=tile==="W"?"B":"P";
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
 return world.tiles[y]?.[x]??sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y),player);
}
// Global coordinates use original Willowfin pixels as the origin. Every outdoor
// tile is addressable without replacing the scene, moving the player, or rebasing
// objects. Only the active cache uses chunk-local indices.
export function areaAtGlobal(x,y){
 return areaInfo(Math.floor(toAtlasAxis(x,HOME_X)/CHUNK),Math.floor(toAtlasAxis(y,HOME_Y)/CHUNK));
}
export function globalTile(world,x,y,player){
 const home=world.tiles[y]?.[x];if(home!==undefined)return home;
 return sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(y+.5,HOME_Y),player);
}
export function globalLodestone(l){
 return l.home?{x:l.localX,y:l.localY}:{x:Math.floor(fromAtlasAxis((l.x+.5)*CHUNK,HOME_X)),y:Math.floor(fromAtlasAxis((l.y+.5)*CHUNK-2,HOME_Y))};
}
export class ExpeditionWindow{
 constructor(world){this.world=world;this.chunks=new Map();this.center=null;this.signature="";this.activeObjects=[];this.resourceCache=new Map();}
 attach(player){
  const w=this.world;this.player=player;w.continuousOutdoor=true;
  w.streamRockDamage??=new Map();w.streamRockAt=(x,y)=>this.rockAt(x,y);w.streamTreeDamage??=new Map();w.streamTreeAt=(x,y)=>this.treeAt(x,y);w.streamTreeTile=(x,y)=>this.treeTile(x,y);w.visualTile=(x,y)=>this.tile(x,y);
  w.accessTile=(x,y,p=player)=>{const a=areaAtGlobal(x+.5,y+.5);if(!a)return false;const reason=access(a,p);return !reason||reason==="Impassable terrain";};
  // Original objects remain saved in their existing coordinate space. Generated
  // lodestones are maintained only for the active neighboring areas.
  this.updateWindow(player);
 }
 baseTile(x,y){
  const w=this.world,home=w.tiles[y]?.[x];if(home!==undefined)return home;
  const gx=toAtlasAxis(x+.5,HOME_X),gy=toAtlasAxis(y+.5,HOME_Y),ax=Math.floor(gx/CHUNK),ay=Math.floor(gy/CHUNK);
  const chunk=this.chunks.get(ax+","+ay),tx=Math.floor(gx-ax*CHUNK),ty=Math.floor(gy-ay*CHUNK);
  return chunk?.[ty]?.[tx]??sampleTile(gx,gy,this.player);
 }
 treeTile(x,y){
  const w=this.world;if(w.tiles[y]?.[x]!==undefined)return null;
  const a=areaAtGlobal(x+.5,y+.5);if(!a)return null;
  const t=this.baseTile(x,y);if(!["G","L","%"].includes(t))return null;
  if(LODESTONES.some(l=>l.x===a.x&&l.y===a.y&&Math.hypot(x-globalLodestone(l).x,y-globalLodestone(l).y)<4))return null;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>["P","B","|","?","!"].includes(this.baseTile(x+dx,y+dy))))return null;
  const water=[[2,0],[-2,0],[0,2],[0,-2],[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>this.baseTile(x+dx,y+dy)==="W");
  const id=woodlandSpecies(x,y,t,water,Math.hypot(a.x-49,a.y-49),a.terrain==="f");
  return id?this.world.treeTypes[id]?.tile??null:null;
 }
 rockTile(x,y){
  const w=this.world;if(w.tiles[y]?.[x]!==undefined)return null;
  const a=areaAtGlobal(x+.5,y+.5),t=this.baseTile(x,y);if(!a||a.home||!["G","L","@","~"].includes(t))return null;
  if(this.treeTile(x,y))return null;
  if(LODESTONES.some(l=>l.x===a.x&&l.y===a.y&&Math.hypot(x-globalLodestone(l).x,y-globalLodestone(l).y)<4))return null;
  const adjacent=dirs.map(([dx,dy])=>this.baseTile(x+dx,y+dy));if(adjacent.some(v=>["P","B","|","?","!"].includes(v)))return null;
  if(!adjacent.some(v=>["G","L","@","~","%"].includes(v)))return null;
  const rocky=["m","r"].includes(a.terrain)||adjacent.includes("^");
  const density=rocky?.12:a.terrain==="f"?.012:.025;
  if(treeNoise(x,y,31)>density)return null;
  const distance=Math.hypot(a.x-49,a.y-49),v=treeNoise(x,y,32);
  const ids=distance<5?["stone","tin","copper","iron","coal"]:distance<15?["stone","tin","copper","iron","coal","zinc","silver","gold"]:distance<28?["iron","coal","zinc","silver","gold","nickel","platinum","titanium"]:["silver","gold","nickel","platinum","titanium","mithril","adamantite","runite","axolotlite"];
  const id=ids[Math.floor(v*ids.length)];return w.rockTypes[id]?.tile??null;
 }
 rockAt(x,y){const tile=this.rockTile(x,y),def=this.world.rockByTile[tile],key=x+","+y;if(!def||this.world.streamRockDamage.get(key)===0)return null;return {x,y,type:def.id,name:def.name,remaining:Math.min(def.hardness,this.world.streamRockDamage.get(key)??def.hardness),maxHardness:def.hardness,xp:def.miningXp,requiredLevel:def.requiredLevel,paidRequired:def.paidRequired,dropItem:def.dropItem,streamed:true};}
 tile(x,y){const home=this.world.tiles[y]?.[x];if(home!==undefined)return home;const key=x+","+y;let v=this.resourceCache.get(key);if(!v){const t=this.baseTile(x,y),tree=this.treeTile(x,y),rock=tree?null:this.rockTile(x,y);v={t,tree,rock};if(this.resourceCache.size>=60000)this.resourceCache.clear();this.resourceCache.set(key,v);}if(v.tree&&this.world.streamTreeDamage.get(key)!==0)return v.tree;return v.rock&&this.world.streamRockDamage.get(key)!==0?v.rock:v.t;}
 treeAt(x,y){const tile=this.treeTile(x,y),def=this.world.treeByTile[tile],key=x+","+y;if(!def||this.world.streamTreeDamage.get(key)===0)return null;return {x,y,type:def.id,name:def.name,remaining:Math.min(def.hardness,this.world.streamTreeDamage.get(key)??def.hardness),maxHardness:def.hardness,dropItem:def.dropItem,xp:def.woodcuttingXp,requiredLevel:def.requiredLevel??1,paidRequired:def.paidRequired===true,streamed:true};}
 updateWindow(p){
  const t=this.world.tileSize,a=areaAtGlobal(p.x/t,p.y/t);if(!a)return;
  const sig=String(p.paidMembership)+":"+String(p.completedQuests?.includes("fishermens_lost_rod"));
  if(this.center?.x===a.x&&this.center?.y===a.y&&sig===this.signature)return;
  if(sig!==this.signature){this.chunks.clear();this.resourceCache.clear();}
  this.signature=sig;this.center={x:a.x,y:a.y};
  const areas=neighborhood(a.x,a.y),wanted=new Set(areas.map(a=>a.x+","+a.y));
  for(const k of this.chunks.keys())if(!wanted.has(k))this.chunks.delete(k);
  for(const a of areas){const k=a.x+","+a.y;if(!this.chunks.has(k))this.chunks.set(k,buildChunk(a,p));}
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
  const p=game.player,s=game.scene,source=s.objects.find(o=>o.type==="lodestone"&&p.lodestones?.includes(o.lodestone)&&Math.hypot(p.x-(o.x+.5)*s.tileSize,p.y-(o.y+.5)*s.tileSize)<s.tileSize*1.4);
  if(!source||!p.lodestones?.includes(l.id)||access(areaInfo(l.x,l.y),p)||game.combat.hostile())return false;
  const pos=globalLodestone(l),t=s.tileSize;p.x=(pos.x+.5)*t;p.y=(pos.y+1.5)*t;p.moving=false;
  this.updateWindow(p);return true;
 }
}
