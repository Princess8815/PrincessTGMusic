import {areaInfo,access,neighborhood,CHUNK,legacyArea,LODESTONES} from "./world-atlas.js";
// An expedition is a terrain-only preview of new areas. Only its current 3x3
// neighborhood is materialized. Existing Willowfin resources and saves stay intact.
const TILES={w:"W",f:"G",d:"@",g:"G",s:"~",b:"%",m:"^",r:"@",p:"P",h:"B",i:"G",c:"G"};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
// Sample an interpolated atlas field in global tile coordinates. Shared edges
// use the same samples regardless of which window generated them.
export function field(gx,gy){
 const u=gx/CHUNK-.5,v=gy/CHUNK-.5,x=Math.floor(u),y=Math.floor(v),fx=u-x,fy=v-y;
 const weights={};for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const a=areaInfo(x+i,y+j),k=a?.terrain??"w",w=(i?fx:1-fx)*(j?fy:1-fy);weights[k]=(weights[k]??0)+w;
 }
 const wave=.075*Math.sin(gx*.29+Math.sin(gy*.17))+.055*Math.cos(gy*.31+gx*.11);
 if((weights.w??0)+wave>.49)return "W";
 if((weights.m??0)-wave>.57)return "^";
 const land=Object.entries(weights).filter(([k])=>!["w","m"].includes(k)).sort((a,b)=>b[1]-a[1])[0]?.[0]??"g";
 if((weights.w??0)>.23)return "@";
 return TILES[land]??"G";
}
export function buildChunk(a,player){
 const reason=access(a,player),mid=CHUNK/2;
 const rows=Array.from({length:CHUNK},(_,y)=>Array.from({length:CHUNK},(_,x)=>field(a.x*CHUNK+x+.5,a.y*CHUNK+y+.5)));
 if(reason&&reason!=="Impassable terrain"){
  // Locked territory cannot be crossed even where the coastline is walkable.
  for(let y=0;y<CHUNK;y++)for(let x=0;x<CHUNK;x++)if(!["W","^"].includes(rows[y][x]))rows[y][x]="^";
  return rows.map(r=>r.join(""));
 }
 if(reason)return rows.map(r=>r.map(t=>["W","^"].includes(t)?t:a.terrain==="w"?"W":"^").join(""));
 for(let y=2;y<CHUNK-2;y++)for(let x=2;x<CHUNK-2;x++){
  const n=(x*71+y*37+a.x*19+a.y*53)%97;
  if(a.terrain==="f"&&rows[y][x]==="G"&&n<16)rows[y][x]="L";
 }
 for(const [dx,dy] of dirs){
  const next=areaInfo(a.x+dx,a.y+dy),lock=access(next,player);
  for(let i=0;i<CHUNK;i++){
   const x=dx===-1?0:dx===1?CHUNK-1:i,y=dy===-1?0:dy===1?CHUNK-1:i;
   if(next&&next.memberOnly!==a.memberOnly)rows[y][x]=i===mid||i===mid-1?lock?"!":"?":"|";
   else if(lock&&!["W","^"].includes(rows[y][x]))rows[y][x]="^";
  }
  if(!lock||next?.memberOnly){
   for(let i=1;i<=mid;i++)for(const offset of [-1,0]){
    const x=dx===-1?i:dx===1?CHUNK-1-i:mid+offset,y=dy===-1?i:dy===1?CHUNK-1-i:mid+offset;
    rows[y][x]=rows[y][x]==="W"?"B":"P";
   }
   if(!lock&&next.memberOnly===a.memberOnly)for(const offset of [-1,0]){
    const x=dx===-1?0:dx===1?CHUNK-1:mid+offset,y=dy===-1?0:dy===1?CHUNK-1:mid+offset;
    rows[y][x]=rows[y][x]==="W"?"B":"P";
   }
  }
 }
 for(let y=mid-2;y<=mid+2;y++)for(let x=mid-2;x<=mid+2;x++)rows[y][x]="P";
 return rows.map(r=>r.join(""));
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
  this.scene={visualTile:(tx,ty)=>rows[ty]?.[tx]??field((x-1)*CHUNK+tx+.5,(y-1)*CHUNK+ty+.5),id:"expedition",name:current.name,width:CHUNK*3,height:CHUNK*3,tileSize:this.world.tileSize,tiles:rows,objects:LODESTONES.filter(l=>!l.home&&areas.some(a=>a.x===l.x&&a.y===l.y&&!access(a,player))).map(l=>({id:"lodestone-"+l.id,type:"lodestone",name:l.name,lodestone:l.id,x:(l.x-x+1)*CHUNK+CHUNK/2,y:(l.y-y+1)*CHUNK+CHUNK/2-2})),enemies:[],buildings:[],furniture:[],portals:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},regions:areas.map(a=>({...a,startX:(a.x-x+1)*CHUNK,endX:(a.x-x+2)*CHUNK,startY:(a.y-y+1)*CHUNK,endY:(a.y-y+2)*CHUNK})),items:this.world.items,spawn:{x:CHUNK+CHUNK/2,y:CHUNK+CHUNK/2}};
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
  game.player.mapId="expedition";game.player.x=(CHUNK*1.5+.5)*this.world.tileSize;game.player.y=(CHUNK*1.5+.5)*this.world.tileSize;if(edge){const t=this.world.tileSize;game.player.x=(edge.dx===1?CHUNK+.5:edge.dx===-1?2*CHUNK-.5:CHUNK*1.5+.5)*t;game.player.y=(edge.dy===1?CHUNK+.5:edge.dy===-1?2*CHUNK-.5:CHUNK*1.5+.5)*t;}game.clearKeys();game.notify("Exploring "+this.scene.name);return true;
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
  if(reason){this.exit(game);game.notify(reason);return;}
  if(areaInfo(x,y).home){const col=x-48,row=y-48;const xs=[0,24,60,84],ys=[0,22,46,68];this.exit(game);p.x=((dx>0?xs[col]+.5:dx<0?xs[col+1]-.5:(xs[col]+xs[col+1])/2+.5))*t;p.y=((dy>0?ys[row]+.5:dy<0?ys[row+1]-.5:(ys[row]+ys[row+1])/2+.5))*t;return;}
  p.x-=dx*CHUNK*t;p.y-=dy*CHUNK*t;
  this.world.interiors.expedition=this.load(x,y,p);
 }
}
