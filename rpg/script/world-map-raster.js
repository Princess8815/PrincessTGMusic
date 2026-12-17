import {fromAtlasAxis,HOME_X,HOME_Y} from "./expedition.js";
import {CHUNK,SIZE} from "./world-atlas.js";

export const MAP_TERRAIN_CACHE_LIMIT=384;
const COARSE=6,FRAME_MS=3,MAX_SAMPLES=224;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const worldX=a=>Math.round(fromAtlasAxis(a*CHUNK,HOME_X));
const worldY=a=>Math.round(fromAtlasAxis(a*CHUNK,HOME_Y));

export function terrainRasterCells(left,top,right,bottom){
 const cells=[];
 for(let y=clamp(Math.floor(top),0,SIZE);y<clamp(Math.ceil(bottom),0,SIZE);y++){
  for(let x=clamp(Math.floor(left),0,SIZE);x<clamp(Math.ceil(right),0,SIZE);x++){
   const x0=worldX(x),y0=worldY(y);
   cells.push({key:y*SIZE+x,x,y,x0,y0,w:worldX(x+1)-x0,h:worldY(y+1)-y0});
  }
 }
 return cells;
}

// One raster per atlas cell. The projection is linear inside each cell, even
// where Willowfin's authored areas have different widths and heights.
export class WorldMapRaster{
 constructor(read,create=()=>document.createElement("canvas"),now=()=>performance.now()){
  this.read=read;this.create=create;this.now=now;this.cache=new Map();this.jobs=[];
 }
 sync(world,player){
  const state=[world,world.tiles,world.visualTile,world.terrainRevision,world.assetRevision,world.mapResourceRevision,
   world.pathRevision,world.farmTerrain?.size,world.combatTerrain?.size,player?.paidMembership,player?.devEditing];
  if(this.state?.every((v,i)=>v===state[i]))return;
  this.state=state;this.world=world;this.cache.clear();this.jobs=[];
 }
 paint(ctx,view,xToPixel,yToPixel,s){
  const {left,top,right,bottom}=view;
  if(s<60){this.jobs=[];return;}
  const step=s<90?2:1,centerX=(left+right)/2,centerY=(top+bottom)/2;
  const cells=terrainRasterCells(left,top,right,bottom),jobs=[];
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const bounds of cells){
   let cell=this.cache.get(bounds.key);
   if(cell){this.cache.delete(bounds.key);this.cache.set(bounds.key,cell);}
   else{cell={...bounds,levels:new Map()};this.cache.set(bounds.key,cell);}
   const best=[1,2,COARSE].map(level=>cell.levels.get(level)).find(r=>r?.done);
   if(best){
    // Rounded shared edges prevent seams during fractional pan and zoom.
    const x=Math.round(xToPixel(cell.x)),y=Math.round(yToPixel(cell.y));
    const w=Math.round(xToPixel(cell.x+1))-x,h=Math.round(yToPixel(cell.y+1))-y;
    ctx.drawImage(best.canvas,x,y,w,h);
    if(best.step===1&&Math.min(w/cell.w,h/cell.h)>=16){
     const xStep=w/cell.w,yStep=h/cell.h;ctx.beginPath();
     for(let i=0;i<cell.w;i++){ctx.moveTo(x+i*xStep,y);ctx.lineTo(x+i*xStep,y+h);}
     for(let i=0;i<cell.h;i++){ctx.moveTo(x,y+i*yStep);ctx.lineTo(x+w,y+i*yStep);}
     ctx.lineWidth=1;ctx.strokeStyle="#233b352e";ctx.stroke();
    }
   }
   if(!best||best.step>step){
    const distance=(cell.x+.5-centerX)**2+(cell.y+.5-centerY)**2;
    jobs.push({cell,step:best?step:COARSE,priority:(best?10000:0)+distance});
   }
  }
  ctx.restore();
  while(this.cache.size>MAP_TERRAIN_CACHE_LIMIT)this.cache.delete(this.cache.keys().next().value);
  this.jobs=jobs.sort((a,b)=>a.priority-b.priority);
 }
 work(){
  const deadline=this.now()+FRAME_MS;
  let remaining=MAX_SAMPLES,changed=false;
  while(this.jobs.length&&remaining>0&&this.now()<deadline){
   const {cell,step}=this.jobs[0];
   let r=cell.levels.get(step);
   if(!r){
    const canvas=this.create();canvas.width=cell.w;canvas.height=cell.h;
    r={canvas,ctx:canvas.getContext("2d"),step,i:0,j:0,done:false};cell.levels.set(step,r);
   }
   // Work can resume part-way through even a single expensive row.
   while(r.j<cell.h&&remaining>0&&this.now()<deadline){
    r.ctx.fillStyle=this.read(this.world,cell.x0+r.i,cell.y0+r.j);
    r.ctx.fillRect(r.i,r.j,step,step);
    r.i+=step;if(r.i>=cell.w){r.i=0;r.j+=step;}remaining--;
   }
   if(r.j>=cell.h){r.done=true;changed=true;this.jobs.shift();}
  }
  return changed;
 }
}
