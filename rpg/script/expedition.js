import {areaInfo,access,neighborhood,CHUNK,legacyArea} from "./world-atlas.js";
// An expedition is a terrain-only preview of new areas. Only its current 3x3
// neighborhood is materialized. Existing Willowfin resources and saves stay intact.
const TILES={w:"W",f:"G",d:"@",g:"G",s:"~",b:"%",m:"^",r:"@",p:"P",h:"B",i:"G",c:"G"};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
export function buildChunk(a,player){
 const reason=access(a,player),base=TILES[a?.terrain]??"W";
 const rows=Array.from({length:CHUNK},()=>Array(CHUNK).fill(base));
 if(reason){const tile=reason==="Impassable terrain"?base:reason==="Paid membership required"?"|":"^";for(const row of rows)row.fill(tile);return rows.map(r=>r.join(""));}
 const mid=CHUNK/2;
 // Terrain features, not perimeter trees. Roads join neighboring open areas.
 for(let y=2;y<CHUNK-2;y++)for(let x=2;x<CHUNK-2;x++){
  const n=(x*71+y*37+a.x*19+a.y*53)%97;
  if(a.terrain==="f"&&n<9)rows[y][x]="L";
  if(a.terrain==="b"&&n<13)rows[y][x]="W";
  if(a.terrain==="r"&&n<9)rows[y][x]="^";
 }
 for(const [dx,dy] of dirs){
  const next=areaInfo(a.x+dx,a.y+dy),lock=access(next,player);
  for(let i=0;i<CHUNK;i++){
   const x=dx===-1?0:dx===1?CHUNK-1:i,y=dy===-1?0:dy===1?CHUNK-1:i;
   if(next?.memberOnly!==a.memberOnly&&(next?.memberOnly||a.memberOnly)){
    rows[y][x]=i===mid||i===mid-1?lock?"!":"P":"|";
   }else if(lock){rows[y][x]=next?.terrain==="w"?"W":"^";}
  }
  if(!lock||next?.memberOnly){
   for(let i=0;i<=mid;i++){
    const x=dx===-1?i:dx===1?CHUNK-1-i:mid,y=dy===-1?i:dy===1?CHUNK-1-i:mid;
    if(i>0||!lock)rows[y][x]="P";
   }
  }
 }
 rows[mid][mid]="P";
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
  this.scene={id:"expedition",name:current.name,width:CHUNK*3,height:CHUNK*3,tileSize:this.world.tileSize,tiles:rows,objects:[],enemies:[],buildings:[],furniture:[],portals:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},regions:areas.map(a=>({...a,startX:(a.x-x+1)*CHUNK,endX:(a.x-x+2)*CHUNK,startY:(a.y-y+1)*CHUNK,endY:(a.y-y+2)*CHUNK})),items:this.world.items,spawn:{x:CHUNK+CHUNK/2,y:CHUNK+CHUNK/2}};
  return this.scene;
 }
 enter(game,x,y){
  const reason=access(areaInfo(x,y),game.player);if(reason){game.notify(reason);return false;}
  const home=legacyArea(this.world,game.player);if(Math.abs(home.x-x)+Math.abs(home.y-y)!==1||areaInfo(x,y)?.home){game.notify("Choose a directly neighboring expansion area.");return false;}
  if(game.player.mapId!=="outside"||game.combat.hostile()){game.notify("Travel from outside, away from combat.");return false;}
  this.anchor={x:game.player.x,y:game.player.y,facing:game.player.facing};
  this.world.interiors.expedition=this.load(x,y,game.player);
  game.player.mapId="expedition";game.player.x=(CHUNK*1.5+.5)*this.world.tileSize;game.player.y=(CHUNK*1.5+.5)*this.world.tileSize;game.clearKeys();game.notify("Exploring "+this.scene.name);return true;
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
  if(areaInfo(x,y).home){this.exit(game);return;}
  p.x-=dx*CHUNK*t;p.y-=dy*CHUNK*t;
  this.world.interiors.expedition=this.load(x,y,p);
 }
}
