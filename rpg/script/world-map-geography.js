
import {areaInfo,SIZE,CHUNK} from "./world-atlas.js";
import {fromAtlasAxis,toAtlasAxis,HOME_X,HOME_Y} from "./expedition.js";

export const ATLAS_OCEAN="#254758";
export const MAP_STATES=[
 {id:"northstar",name:"Northstar",x:49,y:14,label:[47,11],color:"#c5daff"},
 {id:"fernreach",name:"Fernreach",x:22,y:43,label:[15,40],color:"#c9efaa"},
 {id:"willowfin",name:"Willowfin",x:49,y:43,label:[42,40],color:"#f9d786"},
 {id:"sunshore",name:"Sunshore",x:76,y:37,label:[79,39],color:"#ffc3a2"},
 {id:"southwatch",name:"Southwatch",x:42,y:74,label:[42,82],color:"#ace9ca"},
 {id:"frostway",name:"Frostway",x:68,y:72,label:[66,79],color:"#e2d2ff"}
];
const settlementNames={
 "49,22":"Northwind Crossing","28,28":"Fernreach Crossing","70,28":"Ivorygate",
 "22,49":"Westmarch","70,49":"Sunshore Gate","28,70":"Briarbridge",
 "49,70":"Southwatch","70,70":"Frostway"
};
const at=(x,y)=>x>=0&&y>=0&&x<SIZE&&y<SIZE?y*SIZE+x:-1;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const atlas=Array.from({length:SIZE*SIZE},(_,i)=>areaInfo(i%SIZE,Math.floor(i/SIZE)));
export const mapArea=(x,y)=>atlas[at(x,y)];

// Flood only ocean connected to the perimeter. Keep inland lakes/river colors.
const ocean=new Uint8Array(atlas.length),queue=[];
function flood(x,y){
 const i=at(x,y);
 if(i<0||ocean[i]||atlas[i].terrain!=="w")return;
 ocean[i]=1;queue.push(i);
}
for(let n=0;n<SIZE;n++){flood(n,0);flood(n,SIZE-1);flood(0,n);flood(SIZE-1,n);}
for(let j=0;j<queue.length;j++){
 const i=queue[j],x=i%SIZE,y=Math.floor(i/SIZE);
 for(const [dx,dy] of dirs)flood(x+dx,y+dy);
}
export const isOpenOcean=(x,y)=>at(x,y)<0||ocean[at(x,y)]===1;

function territory(x,y){
 // Slight bends keep borders from looking like straight survey lines.
 const u=x+2.4*Math.sin(y*.21)+1.3*Math.sin(x*.32+y*.13);
 const v=y+2.0*Math.sin(x*.19+y*.06);
 let best=MAP_STATES[0],dist=Infinity;
 for(const state of MAP_STATES){
  const d=(state.x-u)**2+(state.y-v)**2;
  if(d<dist){dist=d;best=state;}
 }
 return best;
}
const states=atlas.map(a=>a.terrain==="w"||a.terrain==="h"?null:territory(a.x+.5,a.y+.5));
export const stateAt=(x,y)=>states[at(Math.floor(x),Math.floor(y))]??null;

// Precompute edge masks so panning and zooming only draw visible segments.
const coastEdges=new Uint8Array(atlas.length),stateEdges=new Uint8Array(atlas.length);
for(const a of atlas){
 const {x,y,terrain}=a,i=at(x,y),state=states[i];if(terrain==="w")continue;
 dirs.forEach(([dx,dy],d)=>{
  if(isOpenOcean(x+dx,y+dy))coastEdges[i]|=1<<d;
  const other=states[at(x+dx,y+dy)];
  if(state&&other&&state!==other&&(d===0||d===1))stateEdges[i]|=1<<d;
 });
}

export function paintAtlasEdges(ctx,box,X,Y,s,showStates){
 const {left,top,right,bottom}=box;
 const bounds=[Math.max(0,Math.floor(left)-1),Math.max(0,Math.floor(top)-1),Math.min(SIZE,Math.ceil(right)+1),Math.min(SIZE,Math.ceil(bottom)+1)];
 const draw=(mask)=>{
  ctx.beginPath();
  for(let y=bounds[1];y<bounds[3];y++)for(let x=bounds[0];x<bounds[2];x++){
   const edge=mask[y*SIZE+x];if(!edge)continue;
   const xs=[X(x),X(x+1),X(x+1),X(x)],ys=[Y(y),Y(y),Y(y+1),Y(y+1)];
   for(let d=0;d<4;d++)if(edge&(1<<d)){const end=(d+1)%4;ctx.moveTo(xs[d],ys[d]);ctx.lineTo(xs[end],ys[end]);}
  }
 };
 ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
 // The detailed raster already draws the real, tile-level shoreline.
 if(s<60){draw(coastEdges);ctx.lineWidth=s<15?1.4:2;ctx.strokeStyle="#90bcc7";ctx.stroke();}
 if(showStates){
  draw(stateEdges);ctx.strokeStyle="#152e35b8";ctx.lineWidth=3;ctx.stroke();
  ctx.setLineDash([4,3]);ctx.strokeStyle="#fff2bee8";ctx.lineWidth=1.25;ctx.stroke();
 }
 ctx.restore();
}

const from=(n,edges)=>fromAtlasAxis(n*CHUNK,edges);
const to=(n,edges)=>toAtlasAxis(n,edges)/CHUNK;
const atlasTowns=Object.entries(settlementNames).map(([key,name])=>{
 const [x,y]=key.split(",").map(Number);
 return {id:key,name,x:from(x+.5,HOME_X),y:from(y+.5,HOME_Y)};
});
export function mapTowns(w){
 const village=w.portals?.find(p=>p.target==="townhall"),city=w.city;
 return [
  {id:"willowfin-village",name:"Willowfin Village",x:(village?.x??39)+.5,y:(village?.y??32)+.5},
  {id:"silverfin-city",name:"Silverfin City",x:(city?.x??42)+.5,y:(city?.y??-36)+.5},
  ...atlasTowns
 ].map(town=>{
  const x=to(town.x,HOME_X),y=to(town.y,HOME_Y),area=mapArea(Math.floor(x),Math.floor(y));
  return {...town,atlasX:x,atlasY:y,state:stateAt(x,y),area};
 }).filter(t=>t.area).sort((a,b)=>a.name.localeCompare(b.name));
}
