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
  if(access(a,player)||access(next,player))continue;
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
export class ExpeditionWindow{
 constructor(world){this.world=world;this.chunks=new Map();this.center=null;this.scene=null;this.signature="";}
 load(x,y,player){
  const signature=String(player.paidMembership)+":"+String(player.completedQuests?.includes("fishermens_lost_rod"));
  const areas=neighborhood(x,y),wanted=new Set(areas.map(a=>a.x+","+a.y));
  if(signature!==this.signature)this.chunks.clear();
  this.signature=signature;
  for(const k of this.chunks.keys())if(!wanted.has(k))this.chunks.delete(k);
  for(const a of areas){const k=a.x+","+a.y;if(!this.chunks.has(k))this.chunks.set(k,buildChunk(a,player));}
  const rows=Array(CHUNK*3).fill("");
  // Stitch the active chunks in a local coordinate window.
  for(let row=0;row<CHUNK*3;row++){rows[row]="";for(let col=0;col<3;col++)rows[row]+=this.chunks.get((x+col-1)+","+(y+Math.floor(row/CHUNK)-1))?.[row%CHUNK]??"W".repeat(CHUNK);}
  const current=areaInfo(x,y);
  this.center={x,y};
  this.scene={visualTile:(tx,ty)=>{const gx=(x-1)*CHUNK+tx+.5,gy=(y-1)*CHUNK+ty+.5;const hx=Math.floor(fromAtlasAxis(gx,HOME_X)),hy=Math.floor(fromAtlasAxis(gy,HOME_Y));return this.world.tiles[hy]?.[hx]??rows[ty]?.[tx]??sampleTile(gx,gy,player);},accessTile:(tx,ty)=>!access(biome(x-1+Math.floor(tx/CHUNK),y-1+Math.floor(ty/CHUNK)),player),id:"expedition",name:current.name,width:CHUNK*3,height:CHUNK*3,tileSize:this.world.tileSize,tiles:rows,objects:LODESTONES.filter(l=>!l.home&&areas.some(a=>a.x===l.x&&a.y===l.y&&!access(a,player))).map(l=>({id:"lodestone-"+l.id,type:"lodestone",name:l.name,lodestone:l.id,x:(l.x-x+1)*CHUNK+CHUNK/2,y:(l.y-y+1)*CHUNK+CHUNK/2-2})),enemies:[],buildings:[],furniture:[],portals:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},regions:areas.map(a=>({...a,startX:(a.x-x+1)*CHUNK,endX:(a.x-x+2)*CHUNK,startY:(a.y-y+1)*CHUNK,endY:(a.y-y+2)*CHUNK})),items:this.world.items,spawn:{x:CHUNK+CHUNK/2,y:CHUNK+CHUNK/2}};
  return this.scene;
 }
 walkOut(game){
  const p=game.player,w=this.world,t=w.tileSize,tx=Math.floor(p.x/t),ty=Math.floor(p.y/t);
  const a=legacyArea(w,p);let dx=0,dy=0;
  if(tx===0&&p.facing==="left")dx=-1;else if(tx===w.width-1&&p.facing==="right")dx=1;else if(ty===0&&p.facing==="up")dy=-1;else if(ty===w.height-1&&p.facing==="down")dy=1;else return false;
  const target=areaInfo(a.x+dx,a.y+dy);if(!target||access(target,p)||game.combat.hostile())return false;
  return this.enter(game,target.x,target.y,{dx,dy});
 }
 enter(game,x,y,edge=null){
  const reason=access(areaInfo(x,y),game.player);if(reason){game.notify(reason);return false;}
  const home=legacyArea(this.world,game.player);if(Math.abs(home.x-x)+Math.abs(home.y-y)!==1||areaInfo(x,y)?.home){game.notify("Choose a directly neighboring expansion area.");return false;}
  if(game.player.mapId!=="outside"||game.combat.hostile()){game.notify("Travel from outside, away from combat.");return false;}
  this.anchor={x:game.player.x,y:game.player.y,facing:game.player.facing};
  this.world.interiors.expedition=this.load(x,y,game.player);
  game.player.mapId="expedition";game.player.x=(CHUNK*1.5+.5)*this.world.tileSize;game.player.y=(CHUNK*1.5+.5)*this.world.tileSize;if(edge){const t=this.world.tileSize,gx=toAtlasAxis(this.anchor.x/t,HOME_X),gy=toAtlasAxis(this.anchor.y/t,HOME_Y);game.player.x=(edge.dx===1?CHUNK+.01:edge.dx===-1?2*CHUNK-.01:gx-(x-1)*CHUNK)*t;game.player.y=(edge.dy===1?CHUNK+.01:edge.dy===-1?2*CHUNK-.01:gy-(y-1)*CHUNK)*t;}else game.clearKeys();game.notify("Exploring "+this.scene.name);return true;
 }
 teleport(game,l){
  const p=game.player,s=game.scene,source=s.objects.find(o=>o.type==="lodestone"&&p.lodestones?.includes(o.lodestone)&&Math.hypot(p.x-(o.x+.5)*s.tileSize,p.y-(o.y+.5)*s.tileSize)<s.tileSize*1.4);
  if(!source||!p.lodestones?.includes(l.id)||access(areaInfo(l.x,l.y),p))return false;
  if(l.home){if(this.anchor)this.exit(game);game.player.mapId="outside";game.player.x=(l.localX+.5)*this.world.tileSize;game.player.y=(l.localY+1.5)*this.world.tileSize;return;}
  if(!this.anchor)this.anchor={x:game.player.x,y:game.player.y,facing:game.player.facing};
  this.world.interiors.expedition=this.load(l.x,l.y,game.player);
  game.player.mapId="expedition";game.player.x=(CHUNK*1.5+.5)*this.world.tileSize;game.player.y=(CHUNK*1.5-.5)*this.world.tileSize;
 }
 exit(game){
  if(!this.anchor)return;
  Object.assign(game.player,this.anchor,{mapId:"outside",moving:false});
  delete this.world.interiors.expedition;this.chunks.clear();this.center=null;this.scene=null;this.anchor=null;game.clearKeys();
 }
 update(game){
  if(game.player.mapId!=="expedition"){if(this.anchor){delete this.world.interiors.expedition;this.chunks.clear();this.center=null;this.scene=null;this.anchor=null;}return;}
  const p=game.player,t=this.world.tileSize,c=this.center;
  if(!c)return;
  if(access(areaInfo(c.x,c.y),p)){this.exit(game);game.notify("Area access changed. Returned to Willowfin.");return;}
  const dx=Math.floor(p.x/t/CHUNK)-1,dy=Math.floor(p.y/t/CHUNK)-1;
  const sig=String(p.paidMembership)+":"+String(p.completedQuests?.includes("fishermens_lost_rod"));
  if(!dx&&!dy&&sig===this.signature)return;
  const x=c.x+dx,y=c.y+dy,reason=access(areaInfo(x,y),p);
  if(reason){p.x=Math.max(CHUNK*t+p.radius,Math.min(2*CHUNK*t-p.radius,p.x));p.y=Math.max(CHUNK*t+p.radius,Math.min(2*CHUNK*t-p.radius,p.y));return;}
  if(areaInfo(x,y).home){const gx=(c.x-1)*CHUNK+p.x/t,gy=(c.y-1)*CHUNK+p.y/t;this.exit(game);p.x=fromAtlasAxis(gx,HOME_X)*t;p.y=fromAtlasAxis(gy,HOME_Y)*t;return;}
  p.x-=dx*CHUNK*t;p.y-=dy*CHUNK*t;
  this.world.interiors.expedition=this.load(x,y,p);
 }
}
