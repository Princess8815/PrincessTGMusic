// Geometry choices have their own seeded hashes and never consume puzzle RNG.
const shapes=["bulb","hourglass","offset galleries","split galleries","jagged cavern","meandering tunnels"];
export const DEEP_MINE_THEMES=[
 {id:"slate",name:"Slate galleries",base:0x59554e,light:0x8e8071,accent:0x91b4c9},
 {id:"copper",name:"Copper seams",base:0x6b4b3b,light:0x9e6b4b,accent:0xde905b},
 {id:"moss",name:"Moss caverns",base:0x3e584d,light:0x6e8567,accent:0x86ce9c},
 {id:"crystal",name:"Crystal vaults",base:0x434a69,light:0x737ba0,accent:0xa6d7f3},
 {id:"blackstone",name:"Blackstone rifts",base:0x443951,light:0x6f596d,accent:0xd4a0e9},
 {id:"frost",name:"Frost grottos",base:0x3b5868,light:0x7997ab,accent:0x9ddcf0}
];
const key=(x,y)=>x+","+y;
const hash=(seed,floor)=>{
 let n=(seed^Math.imul(floor,0x9e3779b1))>>>0;
 n=Math.imul(n^(n>>>16),0x21f0aaad);
 n=Math.imul(n^(n>>>15),0x735a2d97);
 return (n^(n>>>15))>>>0;
};
function courseFor(floor,n,width,height){
 if(floor%3!==0)return null;
 const variant=(floor/3+(n&3))%3;
 // A one-tile gap fits the normal jump; large areas remain entirely optional.
 const x=width-10-(n>>>5)%2,y=height-8+(n>>>7)%2;
 const kind=["lava steps","water islet","void switchback"][variant];
 const path=variant===0?[[1,0],[3,0]]:variant===1?[[1,0]]:[[1,0],[1,2],[3,2]];
 const end=path.at(-1),platforms=path.map(([dx,dy])=>({x:x+dx,y:y+dy}));
 const stops=new Set(platforms.map(p=>key(p.x,p.y))),hazards=[];
 const widthInTiles=variant===1?3:5,top=-1,bottom=variant===2?3:1;
 for(let dy=top;dy<=bottom;dy++)for(let dx=0;dx<widthInTiles;dx++){
  if(!stops.has(key(x+dx,y+dy)))hazards.push({x:x+dx,y:y+dy});
 }
 return {kind,hazard:["lava","water","void"][variant],platforms,hazards,chest:{x:x+end[0],y:y+end[1]},launch:{x:x-1,y}};
}
function riverFor(floor,n,height){
 if(floor%7!==2&&floor%11!==6)return null;
 const startY=19+n%3,length=Math.min(8+n%5,height-startY-5);
 const startX=3+(n>>>9)%2,endY=startY+length-1;
 const cells=[];let previousX=startX;
 for(let y=startY;y<=endY;y++){
  const step=y-startY,x=startX+Math.round(Math.sin(step*.45)*1.25);
  cells.push({x,y});
  // One shared horizontal edge during every bend prevents diagonal leaks.
  if(y>startY&&previousX!==x)cells.push({x:previousX,y});
  previousX=x;
 }
 return {cells,fall:floor%3!==0?{x:startX+.5,y:startY+.19,width:.68,height:2.68}:null};
}
export function deepMineLayout(floor,seed,width,height){
 const n=hash(seed,floor),shape=(floor+(n>>>13)%6)%shapes.length;
 const theme=DEEP_MINE_THEMES[(Math.floor((floor-1)/9)+(n>>>25)%3)%DEEP_MINE_THEMES.length];
 const course=courseFor(floor,n,width,height),river=riverFor(floor,n,height);
 return {shape:shapes[shape],shapeIndex:shape,theme,course,river};
}
const inset=(
 [p=>Math.round(5*Math.abs(p-.5)*2),
  p=>Math.round(5*Math.sin(Math.PI*p)**4),
  (p,side)=>Math.round(4*(side?p:1-p)),
  (p,side)=>Math.round(4*Math.max(0,Math.sin(3*Math.PI*p+(side?1.2:0)))),
  (p,side)=>Math.round(2.5+2*Math.sin(16*p+(side?.9:0))),
  (p,side)=>Math.round(4*Math.max(0,Math.cos(2*Math.PI*p+(side?Math.PI:0))))]);
export function outlineDeepMine(grid,layout){
 const width=grid[0].length,height=grid.length,y0=19,y1=height-5;
 const keep=new Set();
 for(const p of [...(layout.course?.hazards??[]),...(layout.course?.platforms??[]),...(layout.river?.cells??[])]){
  // Leave a continuous dry bypass along the whole feature.
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)keep.add(key(p.x+dx,p.y+dy));
 }
 for(let y=y0;y<y1;y++)for(let side=0;side<2;side++){
  const depth=inset[layout.shapeIndex]((y-y0)/Math.max(1,y1-y0-1),side);
  for(let d=1;d<=depth;d++){
   const x=side?width-1-d:d;if(keep.has(key(x,y)))break;
   grid[y][x]="#";
  }
 }
}
export function shapeDeepArena(grid,arena){
 const {x0,x1,y0,y1,shape,inset:trim}=arena;
 for(let y=y0;y<y1;y++){
  const n=Math.min(y-y0,y1-1-y),mid=Math.abs(y-(y0+y1-1)/2);
  const cut=shape===0?Math.max(0,2-n):shape===1?Math.max(0,3-n):shape===2?Math.round(mid*.42):n<4?2:0;
  for(let dx=0;dx<cut;dx++)grid[y][x0+dx]=grid[y][x1-1-dx]="#";
 }
 // Side piers never reach the entrance/stair route or the central dodge area.
 if(shape===0||shape===3)for(const y of [y0+5+trim,y1-5-trim]){
  grid[y][x0+2]="#";grid[y][x1-3]="#";
 }
}
// One curtain is owned by exactly one terrain chunk. Water runs down a
// rounded two-layer sheet and into the existing water surface at its foot.
export function deepWaterfallGeometry(fall,field,x0,z0,x1,z1){
 const data={positions:[],colors:[],uv:[],flow:[],indices:[]};
 if(!fall||fall.x<x0||fall.x>=x1+1||fall.y<z0||fall.y>=z1+1)return data;
 const pool=field.sample(fall.x,fall.y+.35);
 if(!Number.isFinite(pool?.height))return data;
 const depth=pool.height-.035,rows=10,cols=10;
 for(let layer=0;layer<2;layer++){
  const start=data.positions.length/3;
  for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
   const t=row/rows,u=col/cols,drift=(u-.5)*fall.width*(.80+.45*t)*(layer?.74:1);
   const y=depth+fall.height*(1-t),z=fall.y+.38*t*t+.025*Math.cos(u*Math.PI*4)+layer*.035;
   data.positions.push(fall.x+drift,y,z);
   data.colors.push(layer?.41:.22,layer?.74:.54,layer?.81:.63);
   data.uv.push(fall.x+drift,fall.y+(1-t)*fall.height);
   data.flow.push(0,-1,1.55+.7*t,Math.min(1,Math.min(u,1-u)*9));
  }
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
   const a=start+row*(cols+1)+col,b=a+cols+1;data.indices.push(a,b,a+1,b,b+1,a+1);
  }
 }
 return data;
}
