import {PLAN_SIZE,hallCells,normalizeTownPlan} from "./axolotl-civilisation-planner.mjs";
import {drawTownBuildingArt} from "./axolotl-civilisation-building-sprites.mjs?v=building-art-1";
// Original projection and artwork; game plot ids never change.
export const TOWN_WIDTH=960, TOWN_HEIGHT=600;
export const PLANNER_FRONT_WALL=8.01;
const ns="http://www.w3.org/2000/svg";
// Fixed projection traced from the empty town reference: back junction, highlighted
// left-hand lot, and Town Hall footing. All drawing and buttons share these axes.
export const EMPTY_TOWN_TRACE=Object.freeze({
  origin:Object.freeze([154,30]), horizontal:21.515, vertical:10,
  viewport:Object.freeze({left:-6,top:4,width:320,height:200}),
});
const point=(u,v,z=0)=>{
  const {origin,horizontal,vertical,viewport}=EMPTY_TOWN_TRACE;
  return [(origin[0]+(u-v)*horizontal-viewport.left)*TOWN_WIDTH/viewport.width,
    (origin[1]+(u+v)*vertical-viewport.top)*TOWN_HEIGHT/viewport.height-z];
};
const fmt=(x)=>x.toFixed(1);
function svgNode(doc,tag,attrs={}){
  const el=doc.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
function surface(doc,g,coords,fill,stroke="none",w=1){
  const el=svgNode(doc,"polygon",{points:coords.map(([u,v,z])=>point(u,v,z).map(fmt).join(",")).join(" "),fill,stroke,"stroke-width":w,"stroke-linejoin":"round"});
  g.append(el);return el;
}
function tile(doc,g,u,v,w,d,z,color,stroke="none"){
  return surface(doc,g,[[u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z]],color,stroke);
}
function solid(doc,g,u,v,w,d,h,colors,z=0){
  surface(doc,g,[[u+w,v,z],[u+w,v+d,z],[u+w,v+d,z+h],[u+w,v,z+h]],colors[1]);
  surface(doc,g,[[u,v+d,z],[u+w,v+d,z],[u+w,v+d,z+h],[u,v+d,z+h]],colors[2]);
  tile(doc,g,u,v,w,d,z+h,colors[0]);
}
const stone=["#c1b49a","#7f7b6b","#9a9582"], pillar=["#ccbf9f","#777262","#a39c83"];
export const COURTYARD_LINES=Object.freeze([1.42,2.31,3.20,4.72,5.61,6.50]);
export const LOT_WIDTH=.74;
// Town Hall stands separately on the vertical centerline in the rear plaza.
const hallU=1.16,hallV=1.16;
export const HALL_PLAZA=Object.freeze({width:LOT_WIDTH,depth:LOT_WIDTH});
const [hallX,hallY]=point(hallU,hallV);
export const TOWN_HALL_SITE=Object.freeze({x:hallU,y:hallV,px:hallX,py:hallY});
// Closed-over absolute cells in the reference. Array order is the existing save-slot
// order; do not regenerate or sort it by geography. The coordinates never depend on
// viewport width, building level, construction or how full a city is.
export const TOWN_WALL_RESERVES=Object.freeze([[0,0],[0,2],[4,0],[5,0]].map(Object.freeze));
export const TOWN_SITE_CELLS=Object.freeze([
  [2,1],[2,0],[3,2],[3,0],[0,1],[1,1],[0,5],[5,5],
  [4,1],[5,1],[1,0],[1,2],[2,2],[3,1],[4,2],[5,2],
  [0,3],[1,3],[2,3],[3,3],[4,3],[5,3],[0,4],[1,4],
  [2,4],[3,4],[4,4],[5,4],[1,5],[2,5],[3,5],[4,5],
].map(Object.freeze));
export const TOWN_SITES=Object.freeze(TOWN_SITE_CELLS.map(([col,row])=>{
  const x=COURTYARD_LINES[col],y=COURTYARD_LINES[row];
  const [px,py]=point(x,y);
  return Object.freeze({x,y,px,py,col,row});
}));
export function directionalTownSite(index,key){
  const a=TOWN_SITES[index];
  if(!a)return -1;
  const [dx,dy]={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[key]??[0,0];
  if(!dx&&!dy)return -1;
  let target=-1,best=Infinity;
  TOWN_SITES.forEach((b,i)=>{
    const x=b.px-a.px,y=b.py-a.py,front=x*dx+y*dy;
    if(front<1)return;
    const side=Math.abs(y*dx-x*dy);
    const rank=front+side*1.6;
    if(rank<best){target=i;best=rank;}
  });
  return target;
}
function tower(doc,g,u,v){
  solid(doc,g,u,v,.56,.56,43,pillar);
  solid(doc,g,u-.035,v-.035,.63,.63,5,stone,43);
  for(const [x,y] of [[0,0],[.43,0],[0,.43],[.43,.43]])
    solid(doc,g,u+x-.02,v+y-.02,.15,.15,7,pillar,48);
  surface(doc,g,[[u+.27,v+.561,15],[u+.32,v+.561,15],[u+.32,v+.561,34],[u+.27,v+.561,34]],"#515044");
}
function wall(doc,g,u,v,w,d){
  solid(doc,g,u,v,w,d,29,stone);
  const along=w>d,n=Math.floor(Math.max(w,d)/.22);
  for(let i=0;i<n;i++)solid(doc,g,u+(along?i*.22:0),v+(along?0:i*.22),
    along?.11:w,along?d:.11,5,pillar,29);
  for(let i=1;i<4;i++){
    const z=i*6;
    const a=along?point(u,v+d+.003,z):point(u+w+.003,v,z);
    const b=along?point(u+w,v+d+.003,z):point(u+w+.003,v+d,z);
    g.append(svgNode(doc,"line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#4b4835",opacity:.32,"stroke-width":.85}));
  }
}
const fenceWood=["#b89765","#6d573e","#8e734d"];
function fence(doc,g,u,v,w,d){
  const along=w>d,length=Math.max(w,d),thickness=.035,railWidth=.052;
  const a=u+(along?0:(w-thickness)/2),b=v+(along?(d-thickness)/2:0);
  // A transparent wider stroke keeps a thin fence as easy to select as a wall.
  const start=point(a,b,6),end=point(a+(along?length:0),b+(along?0:length),6);
  g.append(svgNode(doc,"line",{x1:start[0],y1:start[1],x2:end[0],y2:end[1],stroke:"transparent","stroke-width":15,"pointer-events":"stroke"}));
  for(const h of [3,7])solid(doc,g,a,b,along?length:thickness,along?thickness:length,1.2,fenceWood,h);
  const sections=Math.max(1,Math.ceil(length/.57));
  for(let i=0;i<=sections;i++){
    const offset=i*length/sections,px=a+(along?offset:0)-.008,py=b+(along?0:offset)-.008;
    solid(doc,g,px,py,railWidth,railWidth,10,fenceWood);
  }
}
function tree(doc,g,u,v,seed){
  const [x,y]=point(u,v);
  g.append(svgNode(doc,"ellipse",{cx:x+3,cy:y+2,rx:10,ry:3.4,fill:"#2f4329",opacity:.35}));
  g.append(svgNode(doc,"path",{d:"M"+(x-2)+" "+y+"L"+(x+1)+" "+(y-20)+"L"+(x+3)+" "+y+"Z",fill:"#634b35"}));
  const colors=["#63774a","#7c8e55","#526a43"];
  g.append(svgNode(doc,"path",{d:"M"+x+" "+(y-29)+"q7 6 8 17q-5 5 -16 0q0 -11 8 -17Z",fill:colors[seed%3]}));
}
export function makeTownScene(doc,rawPlan,wallLevel=0){
  const plan=rawPlan?normalizeTownPlan(rawPlan):null;
  const edge=plan?PLANNER_FRONT_WALL:7.67;
  const frontShift=edge-7.67;
  const svg=svgNode(doc,"svg",{viewBox:"0 0 "+TOWN_WIDTH+" "+TOWN_HEIGHT,class:"civ-town-diorama","aria-hidden":"true"});
  const layer=()=>{const g=svgNode(doc,"g");svg.append(g);return g;};
  const ground=layer();
  ground.append(svgNode(doc,"rect",{x:0,y:0,width:TOWN_WIDTH,height:TOWN_HEIGHT,fill:"#83945b"}));
  for(let i=0;i<46;i++){
    const x=(i*79+14)%960,y=(i*113+11)%600;
    ground.append(svgNode(doc,"ellipse",{cx:x,cy:y,rx:19+i%6*5,ry:6+i%7,fill:i%2?"#708452":"#a3ab72",opacity:.27}));
  }
  tile(doc,ground,-.45,-.45,8.9+frontShift,8.9+frontShift,-.5,"#657a49");
  tile(doc,ground,.20,.20,7.6+frontShift,7.6+frontShift,0,"#b5a984","#837c5b");
  const pavements=["#bcaf8d","#c4b795","#aa9d7b","#c9ba99","#b5a684"];
  const pavementCount=plan?35:34;
  for(let y=0;y<pavementCount;y++)for(let x=0;x<pavementCount;x++){
    const px=.24+x*.222,py=.24+y*.222;
    tile(doc,ground,px,py,.215,.215,0,pavements[(x*19+y*13+x*y)%5]);
  }
  // A north-south avenue from the gate and a crossing distinguish four building blocks.
  const avenue=3.60,avenueWidth=.72;
  for(const [x,y,w,d] of plan?[]:[[avenue,.38,avenueWidth,7.29],[.38,avenue,7.29,avenueWidth]]){
    tile(doc,ground,x,y,w,d,0,"#c9bb98");
    for(let n=0;n<Math.floor(w/.18);n++)for(let j=0;j<Math.floor(d/.18);j++){
      tile(doc,ground,x+n*.18,y+j*.18,.175,.175,.03,["#c5b694","#cfbf9b","#d0c2a0","#bdaf8c"][(n*5+j*3+n*j)%4]);
    }
  }
  const hallPlan=plan?plannerHallPosition(plan.hall):null;
  const reserved=plan?new Set(hallCells(plan.hall)):new Set();
  const roads=plan?new Set(plan.roads):new Set();
  if(hallPlan)tile(doc,ground,hallPlan.x-1.47,hallPlan.y-.97,2.94,1.94,.1,"#c9b895","#a89976");
  if(!plan)tile(doc,ground,hallU-.48,hallV-.48,.96,.96,.1,"#cfbd98","#ab9a7b");
  for(const [index,s] of (plan?PLANNER_SITES:TOWN_SITES).entries()){
    if(reserved.has(index))continue;
    if(roads.has(index)){
      tile(doc,ground,s.x-.50,s.y-.50,1,1,.1,"#958674","#857562");
      for(let row=0;row<5;row++)for(let col=0;col<5;col++){
        const fit=["#baac95","#aa9b85","#b1a089","#9f927f"];
        tile(doc,ground,s.x-.47+col*.19,s.y-.47+row*.19,.18,.18,.2,fit[(row*5+col*3)%4]);
      }
      continue;
    }
    tile(doc,ground,s.x-LOT_WIDTH/2,s.y-LOT_WIDTH/2,LOT_WIDTH,LOT_WIDTH,.2,"#9ba56e");
    tile(doc,ground,s.x-.34,s.y-.34,.68,.68,.35,"#a3ab73");
    for(const [dx,dy] of [[-.32,-.3],[.28,-.27],[-.29,.21],[.31,.25]])
      tile(doc,ground,s.x+dx,s.y+dy,.035,.05,.45,"#8f946c");
  }
  const built=wallLevel>0, edgeArt=built?wall:fence;
  const perimeter=()=>svgNode(doc,"g",{class:"civ-perimeter-wall-art","data-perimeter":built?"walls":"fence"});
  const back=layer(), backWalls=perimeter();back.append(backWalls);
  edgeArt(doc,backWalls,.14,.14,7.65+frontShift,.22);edgeArt(doc,backWalls,.14,.14,.22,7.65+frontShift);
  if(built){tower(doc,backWalls,7.48+frontShift,.05);tower(doc,backWalls,.05,7.48+frontShift);}
  for(const [i,[u,v]] of [[.66,2.15],[.66,4.2],[.66,6.5],[2.15,.67],[4.05,.67],[6.15,.67],[.65,1.43],[1.64,.69],[7.23,4.8],[5.76,7.25]].entries())tree(doc,back,u,v,i);
  const front=layer(), frontWalls=perimeter();front.append(frontWalls);
  edgeArt(doc,frontWalls,edge,.37,.20,7.36+frontShift);
  edgeArt(doc,frontWalls,.37,edge,2.66,.20);edgeArt(doc,frontWalls,4.85,edge,2.86+frontShift,.20);
  if(built){
    tower(doc,frontWalls,7.44+frontShift,7.44+frontShift);
    tower(doc,frontWalls,2.79,7.48+frontShift);tower(doc,frontWalls,4.71,7.48+frontShift);
  }
  for(const [i,[u,v]] of [[-.88,2.8],[-.68,4.4],[1.52,-.65],[3.7,-.86],[5.88,-.55],[8.52,6.24],[5.77,8.56],[-.45,6.7]].entries())tree(doc,front,u,v,i);
  return svg;
}
export const BUILDING_ART_BOX=Object.freeze({width:104,height:88,base:62});
export function makeTownBuilding(doc,id){
  const [x,y]=point(0,0),{width,height,base}=BUILDING_ART_BOX;
  const svg=svgNode(doc,"svg",{viewBox:[x-width/2,y-base,width,height].join(" "),"aria-hidden":"true","data-building-art":id});
  drawTownBuildingArt(id,{
    box:(...args)=>solid(doc,svg,...args),
    tile:(...args)=>tile(doc,svg,...args),
    poly:(...args)=>surface(doc,svg,...args),
    line:(start,end,color,w=1)=>{
      const [x1,y1]=point(...start),[x2,y2]=point(...end);
      svg.append(svgNode(doc,"line",{x1,y1,x2,y2,stroke:color,"stroke-width":w,"stroke-linecap":"round"}));
    },
    ellipse:(u,v,z,rx,ry,fill)=>{
      const [cx,cy]=point(u,v,z);
      svg.append(svgNode(doc,"ellipse",{cx,cy,rx,ry,fill}));
    }
  });
  return svg;
}

// An actual half-timbered hall, drawn with the same projection as its courtyard.
export const HALL_ART_BOX=Object.freeze({left:hallX-86,top:hallY-113,width:172,height:154});
export function makeTownHall(doc,level,building=false,site=null){
  const {left,top,width,height}=site?{left:site.px-PLANNER_HALL_BOX.width/2,top:site.py-PLANNER_HALL_BOX.base,
    width:PLANNER_HALL_BOX.width,height:PLANNER_HALL_BOX.height}:HALL_ART_BOX;
  const g=svgNode(doc,"svg",{viewBox:[left,top,width,height].join(" "),class:"civ-town-hall-building","aria-hidden":"true"});
  const w=site?1.38:.70,d=site?1.14:.68,u=(site?.x??hallU)-w/2,v=(site?.y??hallV)-d/2;
  const z=(site?47:34)+Math.min(8,Math.max(0,level-1))*1.05;
  const timber="#513424", plaster=["#cfbb95","#927b5f","#d6c39a"];
  tile(doc,g,u+.08,v+.08,w+.04,d+.04,.7,"#594b344e");
  solid(doc,g,u,v,w,d,z+6,plaster);
  // Crossbeams and windows follow each visible wall rather than floating above it.
  surface(doc,g,[[u,v+d+.003,19],[u+w,v+d+.003,19],[u+w,v+d+.003,23],[u,v+d+.003,23]],timber);
  surface(doc,g,[[u+w+.003,v,19],[u+w+.003,v+d,19],[u+w+.003,v+d,23],[u+w+.003,v,23]],timber);
  for(const x of [u+w*.04,u+w*.31,u+w*.62,u+w*.93]){
    surface(doc,g,[[x,v+d+.004,6],[x+.043,v+d+.004,6],[x+.043,v+d+.004,z+6],[x,v+d+.004,z+6]],timber);
  }
  for(const x of [u+w*.14,u+w*.73]){
    surface(doc,g,[[x,v+d+.006,26],[x+.12,v+d+.006,26],[x+.15,v+d+.006,z+1],[x,v+d+.006,z+1]],"#584f42");
    surface(doc,g,[[x+.06,v+d+.008,27],[x+.10,v+d+.008,27],[x+.10,v+d+.008,z],[x+.06,v+d+.008,z]],"#c5a673");
  }
  surface(doc,g,[[u+w*.38,v+d+.006,1],[u+w*.63,v+d+.006,1],[u+w*.63,v+d+.006,27],[u+w*.38,v+d+.006,27]],"#433325");
  for(const y of [v+d*.09,v+d*.46,v+d*.83]){
    surface(doc,g,[[u+w+.004,y,26],[u+w+.004,y+.055,26],[u+w+.004,y+.055,z+5],[u+w+.004,y,z+5]],timber);
  }
  const eave=z+8,ridge=eave+(site?55:47);
  surface(doc,g,[[u-.10,v+d+.08,eave],[u+w+.09,v+d+.08,eave],[u+w+.09,v+d/2,ridge],[u-.10,v+d/2,ridge]],"#31332e","#201e1a",1.25);
  surface(doc,g,[[u-.10,v-.08,eave],[u+w+.09,v-.08,eave],[u+w+.09,v+d/2,ridge],[u-.10,v+d/2,ridge]],"#232722","#1c201d",1.1);
  surface(doc,g,[[u+w+.084,v-.07,eave],[u+w+.084,v+d+.07,eave],[u+w+.084,v+d/2,ridge]],"#8d7961","#473d33",1.05);
  for(let i=1;i<=4;i++){
    const t=i/5, y=v+d+.08+(v+d/2-v-d-.08)*t, h=eave+(ridge-eave)*t;
    const a=point(u-.095,y,h+.18),b=point(u+w+.083,y,h+.18);
    g.append(svgNode(doc,"line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#c0ba93",opacity:.23,"stroke-width":1.2}));
  }
  const fx=u+w*.52, fv=v+d+.045, flank=.17, gableTop=eave+28;
  // The steep front gable crosses the main ridge and frames the entry.
  surface(doc,g,[[fx-flank,fv,eave-8],[fx+flank,fv,eave-8],[fx,fv,gableTop]],"#d0bc91","#4b3221",1.3);
  surface(doc,g,[[fx-.20,fv+.04,eave-7],[fx,fv+.04,gableTop+3],[fx,fv-.23,gableTop+8],[fx-.20,fv-.17,eave+9]],"#343631","#24251f",1);
  surface(doc,g,[[fx,fv+.04,gableTop+3],[fx+.20,fv+.04,eave-7],[fx+.20,fv-.17,eave+9],[fx,fv-.23,gableTop+8]],"#232722","#21201a",1);
  surface(doc,g,[[fx-.028,fv+.004,eave-7],[fx+.027,fv+.004,eave-7],[fx+.027,fv+.004,gableTop-4],[fx-.028,fv+.004,gableTop-4]],timber);
  solid(doc,g,u+.18,v+.27,.105,.13,13,["#a07558","#725649","#997259"],ridge-8);
  const porchX=u+.10, porchV=v+d-.004, porchW=w-.18;
  solid(doc,g,porchX,porchV,porchW,.13,4,["#ab8060","#74543c","#886247"]);
  for(const x of [porchX,porchX+porchW-.043])solid(doc,g,x,porchV+.10,.045,.05,22,["#8e5f40","#4c3022","#754b32"],4);
  for(const [step,h] of [[0,3],[1,2],[2,1]])
    solid(doc,g,fx-.10,porchV+.10+step*.045,.20,.045,h,["#b69a74","#7e674f","#a38967"]);
  if(building){
    // The brown lattice in the reference is the temporary construction rig.
    const ox=u-.065,oy=v+d+.17,span=w+.13;
    const frame=["#9c7049","#623d28","#8a5b3c"];
    for(const x of [ox,ox+span*.32,ox+span*.67,ox+span])solid(doc,g,x,oy,.045,.045,eave+8,frame);
    for(const y of [v+.11,v+.38])solid(doc,g,ox+span,y,.046,.045,eave+8,frame);
    for(const h of [11,27,eave-4]){
      solid(doc,g,ox,oy,span+.045,.047,3.2,frame,h);
      solid(doc,g,ox+span,v+.11,.049,oy-v-.08,3.2,frame,h);
    }
    for(const [x,rev] of [[ox,false],[ox+span*.67,true]]){
      const to=x+span*.30,lo=rev?32:12,hi=rev?12:32;
      const a=point(x,oy+.046,lo),b=point(to,oy+.046,hi);
      g.append(svgNode(doc,"line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#815538","stroke-width":3.4}));
    }
  }
  return g;
}

// The original walls and courtyard art, with a player-controlled 7 by 7 lot layer.
export const PLANNER_HALL_BOX=Object.freeze({width:310,height:203,base:153});
export const PLANNER_SITES=Object.freeze(Array.from({length:PLAN_SIZE**2},(_,index)=>{
  const col=index%PLAN_SIZE,row=Math.floor(index/PLAN_SIZE),x=1+col,y=1+row;
  const [px,py]=point(x,y);
  return Object.freeze({col,row,x,y,px,py});
}));
function plannerHallPosition(anchor){
  const cells=hallCells(anchor);
  if(!cells.length)return null;
  const first=PLANNER_SITES[cells[0]],last=PLANNER_SITES[cells.at(-1)];
  return {x:(first.x+last.x)/2,y:(first.y+last.y)/2,px:(first.px+last.px)/2,py:(first.py+last.py)/2};
}
export const makePlannerScene=(doc,raw,wallLevel=0)=>makeTownScene(doc,normalizeTownPlan(raw),wallLevel);
export function makePlannerHall(doc,anchor,level=1,pending=false){
  const site=plannerHallPosition(anchor);
  return site?makeTownHall(doc,level,pending,site):null;
}
