import {AIR_ALTAR_FOOTPATH} from "./theme-park-world.js";
import {libraryCase} from "./willowfin-library-books.js";
import {roomScene} from "./dev-rooms.js";

export const LIBRARY="willowfin-library", LIBRARIAN="willowfin-librarian";
export const LIBRARY_ENTRY={x:36,y:32};
export const RUNE_RUINS_NAME="Broken Gale Ruins";
// A separate hillside beyond the ridge, not the grass between village cottages.
const GALE_X=-18,GALE_Z=-42;
export const RUNE_RUINS_BOUNDS={startX:21+GALE_X,endX:28+GALE_X,startY:17+GALE_Z,endY:22+GALE_Z};
// Roofless chambers share a southern courtyard. Wall measurements are in
// tiles, and also drive collision; rubble and broken paving are walkable.
const galeWalls=[
 [22.29,18.09,.64,.35,4],[23.19,18.09,1.16,.35,5],[24.31,18.09,1.08,.35,3],
 [25.39,18.09,1.01,.38,4],[26.42,18.09,1.02,.38,6],[27.37,18.09,.84,.38,5],
 [22,18.70,.36,1.01,4],[22,19.59,.36,.75,2],[22,20.50,.36,1.01,3],
 [27.78,18.75,.36,1.11,5],[27.78,19.77,.36,.89,3],[27.78,20.65,.36,.78,4],
 [24.83,18.72,.36,.88,3],[24.83,19.50,.40,.56,2],
 [22.57,19.71,.85,.32,2],[24.22,19.71,.70,.36,4],
 [25.40,19.71,.75,.32,4],[27.23,19.71,.82,.36,3],
 [22.59,21.00,.96,.32,2],[23.50,21.00,.82,.32,2],[26.71,21.00,1.01,.32,2],[27.47,21.00,.46,.35,2],
 [24.05,21.00,.36,.44,4],[25.97,21.00,.38,.47,3]
].map(([x,y,w,d,courses])=>({x:x+GALE_X,y:y+GALE_Z,w,d,courses}));
export const RUNE_RELICS=[
 {id:"vey-wind-tablet",relicForm:"tablet",name:"Wind-carved tablet",text:"Read the tablet",x:23+GALE_X,y:18+GALE_Z},
 {id:"vey-portal-focus",relicForm:"focus",name:"Old teleport focus",text:"Examine the stone focus",x:26+GALE_X,y:18+GALE_Z}
];

export function installMissingRuneWorld(w){
 w.runeRuinWalls=galeWalls;w.runeRuinBounds=RUNE_RUINS_BOUNDS;
 if(w.regions)w.regions.unshift({id:"broken-gale-ruins",name:RUNE_RUINS_NAME,...RUNE_RUINS_BOUNDS});
 for(const relic of RUNE_RELICS){
  const existing=w.objects.find(o=>o.id===relic.id);
  if(existing)Object.assign(existing,relic,{ruinSite:true});
  else w.objects.push({...relic,type:"rune-relic",ruinSite:true});
 }
 const width=17,height=13,spawn={x:8,y:10},exit={x:8,y:12},back={x:36,y:33};
 const shelves=(x,y)=>libraryCase(x,y)||(y===5&&x>=7&&x<=9);
 const tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x===0||y===0||x===width-1||y===height-1?"w":".").join(""));
 const s=roomScene(w,{id:LIBRARY,name:"Willowfin Library",width,height,tiles,spawn,exit,enemies:[],props:[],stairs:[]},LIBRARY,"outside",back,false);
 s.devRoom=false;s.portals[0].label="Leave Willowfin Library";
 s.roomTerrain.set("8,12",".");
 s.tiles=s.tiles.map((r,y)=>[...r].map((c,x)=>x===exit.x&&y===exit.y?"D":shelves(x,y)?"J":c).join(""));
 // Room terrain drives rendering; floor furniture must also be solid in gameplay.
 s.objects.push({id:LIBRARIAN,type:"npc",name:"Librarian Elowen",role:"Willowfin librarian",x:8,y:6,skin:"#e5c98b",gills:"#a36c6a"});
 s.libraryShelves=shelves;
 const building={id:LIBRARY,type:"library archives",label:"Willowfin Library",x:34,y:29,width:5,height:3};
 w.buildings.push(building);
 for(let y=building.y;y<building.y+building.height;y++)for(let x=building.x;x<building.x+building.width;x++){
  w.tiles[y]=w.tiles[y].slice(0,x)+"F"+w.tiles[y].slice(x+1);
  for(const resources of [w.trees,w.rocks,w.resourceOriginal?.trees,w.resourceOriginal?.rocks])resources?.delete(x+","+y);
 }
 w.portals.push({...LIBRARY_ENTRY,assetId:LIBRARY,target:LIBRARY,label:"Enter Willowfin Library"});
 w.interiors[LIBRARY]=s;
 w.returnPoints[LIBRARY]=back;
}

// Paint the footpath into the terrain, not over it. Round the old route's
// corners while keeping the original approach to the ridge and courtyard.
const trail=[[21.5,-3.5],[21.5,-8.5],[20.5,-10.5],[20.5,-17.5],[19.5,-18.5],[17.5,-18.5],[13.5,-18.5],[9.5,-18.5],[7.5,-18.5],[7.15,-20.82]];
const roundTrail=points=>[points[0],...points.slice(1).flatMap(([x,z],i)=>{
 const [a,b]=points[i];return [[.76*a+.24*x,.76*b+.24*z],[.24*a+.76*x,.24*b+.76*z]];
}),points.at(-1)];
const trailSegments=[trail,AIR_ALTAR_FOOTPATH].flatMap(points=>{
 const roundedTrail=roundTrail(roundTrail(points));
 return roundedTrail.slice(1).map(([x,z],i)=>{
 const [a,b]=roundedTrail[i],dx=x-a,dz=z-b;
 return {a,b,dx,dz,inv:1/(dx*dx+dz*dz),left:Math.min(a,x)-.9,right:Math.max(a,x)+.9,top:Math.min(b,z)-.9,bottom:Math.max(b,z)+.9};
 });
});

export function runeTrailWear(x0,z0,x1,z1){
 const here=trailSegments.filter(s=>s.right>=x0&&s.left<=x1&&s.bottom>=z0&&s.top<=z1);
 if(!here.length)return null;
 return (x,z)=>{
  let distance=Infinity;
  for(const s of here){
   if(x<s.left||x>s.right||z<s.top||z>s.bottom)continue;
   const u=Math.max(0,Math.min(1,((x-s.a)*s.dx+(z-s.b)*s.dz)*s.inv));
   distance=Math.min(distance,(x-s.a-u*s.dx)**2+(z-s.b-u*s.dz)**2);
  }
  if(distance===Infinity)return 0;
  const edge=.59+.085*Math.sin(x*3.7+z*2.1)+.044*Math.sin(x*11.3-z*8.7);
  const blend=Math.max(0,Math.min(1,(edge-Math.sqrt(distance))/.34));
  const ends=Math.min(1,Math.hypot(x-21.5,z+3.5)/1.1);
  return blend*blend*(3-2*blend)*(.84+.12*Math.sin(x*2.1+z*1.7))*ends;
 };
}

export function drawRuneRuin(add,o,height){
 // Render the shared architecture once, from the tablet anchor.
 if(o.relicForm!=="tablet")return;
 const stone=[0x77796a,0x838577,0x939283,0x696e65,0x888377];
 const course=.235, seed=(n)=>(Math.sin(n*41.137+9.532)*891.271)%1;
 for(const [i,{x,y:z,w,d,courses}] of galeWalls.entries()){
  const ground=height(x,z),horizontal=w>=d,span=horizontal?w:d,across=horizontal?d:w;
  for(let layer=0;layer<courses;layer++){
   const pieces=span>.82?3:span>.54?2:1;
   const joints=[-span/2];
   for(let j=1;j<pieces;j++)joints.push(-span/2+span*j/pieces+(layer%2?.072:-.073)+seed(i*7+j)*.028);
   joints.push(span/2);
   for(let j=0;j<pieces;j++){
    if(layer===courses-1&&pieces>1&&(i+j)%4===0)continue;
    const offset=(joints[j]+joints[j+1])/2, width=joints[j+1]-joints[j]-.018;
    const h=course+(layer===courses-1?seed(i*15+j)*.11:0);
    const xx=x+(horizontal?offset:0),zz=z+(horizontal?0:offset);
    const tint=stone[(i+layer*2+j*3)%stone.length];
    add("box",tint,xx,ground+layer*course+h/2-.025,zz,horizontal?width:across,h,horizontal?across:width);
    if(layer===0&&(i+j)%3===0)add("box",0x5f7353,xx,ground+.046,zz,horizontal?width*.69:across+.018,.068,horizontal?across+.018:width*.69);
   }
  }
 }
 // Surviving stone floor in both halls, then a broken paved courtyard.
 for(let z=18.36+GALE_Z;z<21+GALE_Z;z+=.39)for(let x=22.29+GALE_X;x<27.70+GALE_X;x+=.43){
  const i=Math.round((x-GALE_X)*43+(z-GALE_Z)*117);
  if((z>19.75+GALE_Z&&(i%7<3))||i%19===0)continue;
  const dx=seed(i)*.046,dz=seed(i+2)*.042,xx=x+dx,zz=z+dz;
  add("box",i%9===0?0x75806c:stone[i%stone.length],xx,height(xx,zz)+.008,zz,.395+dx,.024,.345+dz,seed(i+4)*.09);
 }
 // Broken lintel, a fallen column, and scattered fragments at the wall feet.
 for(const [localX,localZ,a,len] of [[22.54,20.54,.49,.69],[27.32,20.48,-.52,.82],[25.47,18.47,.84,.52]]){
  const x=localX+GALE_X,z=localZ+GALE_Z;
  add("box",0x818476,x,height(x,z)+.095,z,len,.17,.25,a,0,.08);
  add("box",0x626c5e,x+Math.cos(a)*len*.34,height(x,z)+.12,z-Math.sin(a)*len*.34,.22,.21,.27,a,.12);
 }
 for(let i=0;i<58;i++){
  const wall=galeWalls[(i*13)%galeWalls.length],horizontal=wall.w>=wall.d;
  const dx=seed(i+211)*(horizontal?wall.w*.53:.37),dz=seed(i+387)*(horizontal?.42:wall.d*.60);
  const x=wall.x+dx,z=wall.y+dz,scale=.085+Math.abs(seed(i*56+3))*.14;
  add(i%3===0?"rock-3":"rock-2",stone[i%stone.length],x,height(x,z)+scale*.29,z,scale*1.43,scale*.67,scale,i*2.41,i*.105);
 }
}

export function drawWillowfinLibrary(add,w,mode="first"){
 const box=(c,x,y,z,a,b,d)=>add("box",c,x,y,z,a,b,d);
 const oak=0x62423d,trim=0xb38258,brass=0xcba86a;
 for(let z=1;z<w.height-1;z++)for(let x=1;x<w.width-1;x++){
  const xx=x+.5,zz=z+.5;
  if(x>=7&&x<=9&&z>=6&&z<=10){
   box(x===8?0x53577e:0x777aa0,xx,.036,zz,.998,.017,.998);
   if(x!==8)box(brass,xx+(x===7?-.37:.37),.047,zz,.035,.006,.97);
  }
  if(!w.libraryShelves(x,z))continue;
  if(z===5&&x>=7&&x<=9){
   box(oak,xx,.42,zz,1,.83,.61);box(trim,xx,.87,zz,1.02,.085,.73);
   if(x!==8)for(let j=0;j<3;j++)box([0x7177a0,0xe0c394,0x944f58][j],xx-.19+j*.1,.927+j*.013,zz+.12,.31,.032,.21);
   continue;
  }
  const quarter=z===1?0:x<8?1:-1,yaw=quarter*Math.PI/2;
  const shelf=(c,dx,y,dz,a,b,d)=>add("box",c,xx+(quarter?quarter*dz:dx),y,zz+(quarter?-quarter*dx:dz),a,b,d,yaw);
  shelf(oak,0,.99,-.16,.96,1.96,.09);
  shelf(trim,0,2.01,0,.99,.11,.50);
  shelf(oak,0,.095,0,.99,.14,.48);
  for(const dx of [-.45,.45])shelf(trim,dx,1.06,0,.085,2.04,.49);
  for(let j=0;j<4;j++){
   const base=.23+j*.46;
   shelf(trim,0,base,0,.97,.067,.50);
   for(let i=0;i<8;i++){
    if((i*11+x*3+z*7+j)%13<2)continue;
    const a=.19+((i*17+x*9+j*3)%8)*.026,dx=-.37+i*.101;
    const c=[0x926266,0x476a68,0x5d5b84,0xc19c59,0x7b514c][(i*7+x+j*2+z)%5];
    shelf(c,dx,base+.038+a*.5,.065,.081,a,.24);
    if((i+x+j)%3===0)shelf(0xdeb97b,dx,base+.071+a*.62,.189,.056,.015,.008);
   }
  }
 }
 // Painted-blue window glass and sill boxes recessed against the wall face.
 // No decorative opening changes wall collision or the exit.
 if(mode!=="top")for(const side of [-1,1])for(const z of [3.1,7.5,10.3]){
  const x=side<0?1.035:w.width-1.035,front=x+side*-.05;
  box(oak,x,1.69,z,.10,1.30,1.27);
  box(0x91b3af,front,1.69,z, .035,1.10,1.05);
  box(trim,front+side*-.025,1.69,z,.036,1.10,.056);
  box(trim,front+side*-.025,1.69,z,.036,.055,1.06);
  box(trim,front+side*-.105,1.05,z,.24,.075,1.39);
 }
 if(mode!=="top")for(const x of [3.5,8.5,13.5]){
  add("cylinder",brass,x,2.21,8.5,.44,.07,.44);
  add("glow-ball",0xffdba0,x,2.12,8.5,.17,.17,.17);
 }
}
