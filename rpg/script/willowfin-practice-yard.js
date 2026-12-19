// Translate the handcrafted layout as a unit so weapon distances and collision
// stay unchanged. This clearing lies north of the authored Willowfin fields.
export const PRACTICE_ORIGIN=Object.freeze({x:27,z:-15});
const dx=PRACTICE_ORIGIN.x-28,dz=PRACTICE_ORIGIN.z-8;
const atX=x=>x+dx,atZ=z=>z+dz;
const bounds=(startX,endX,startY,endY)=>({startX:atX(startX),endX:atX(endX),startY:atZ(startY),endY:atZ(endY)});
export const PRACTICE_ENTRANCE=Object.freeze({x:atX(34.5),z:atZ(21.5)});
export const PRACTICE_TRAIL=Object.freeze([[33.5,23.5],[33.5,16.5],[34.5,12.5],[33.5,8.5],[33.5,2.5],[33.5,-1.5]]);
export const PRACTICE_YARD={id:"willowfin-practice-yard",name:"Willowfin Practice Yard",...bounds(28,44,14,22)};
export const PRACTICE_BOARD={height:1.04,radius:.54,face:.105};
export const PRACTICE_RINGS=[
 {edge:.20,label:"Bullseye",color:0xf4c550},
 {edge:.40,label:"Red ring",color:0xb54839},
 {edge:.60,label:"Blue ring",color:0x427d9b},
 {edge:.80,label:"Black ring",color:0x292d31},
 {edge:1,label:"White ring",color:0xeadcbb}
];
export const FIRING_LINE=atZ(20.5)+PRACTICE_BOARD.face;
const rangeNorth={...PRACTICE_YARD,...bounds(33,39,8,14)};
const grounds=[PRACTICE_YARD,rangeNorth];
const layoutLanes={
 melee:[[29.2,17],[30.8,17],[32.4,17]],
 ranged:[[34,16],[35.6,13],[37.2,10]],
 magic:[[39.1,16],[40.7,16],[42.3,16]]
};
const lanes=Object.fromEntries(Object.entries(layoutLanes).map(([style,targets])=>[style,targets.map(([x,z])=>[atX(x),atZ(z)])]));
const backstops=lanes.ranged.map(([x,z])=>({x:x+.5,z:z-.36,w:1.37,d:.54}));
const fenceLines=[
 [33.24,8.43,33.24,19.7],[38.76,8.43,38.76,19.7],[33.24,8.43,38.76,8.43],
 [28.40,14.5,33.04,14.5],[28.40,14.5,28.40,19.42],[28.40,19.42,29.46,19.42],
 [39.06,14.5,43.36,14.5],[43.36,14.5,43.36,19.28],[43.18,19.28,43.36,19.28]
].map(([a,b,c,d])=>[atX(a),atZ(b),atX(c),atZ(d)]);
const shelterPosts=[[33.47,20.10],[38.55,20.10],[33.47,21.74],[38.55,21.74]].map(([x,z])=>[atX(x),atZ(z)]);
const obstacleBoxes=[...backstops,...fenceLines.map(([a,b,c,d])=>({x:(a+c)/2,z:(b+d)/2,w:Math.abs(c-a)+.13,d:Math.abs(d-b)+.13})),...shelterPosts.map(([x,z])=>({x,z,w:.17,d:.17}))];

function trailWear(x,z){
 if(x<32||x>36||z<-2||z>24.3)return 0;
 let nearest=Infinity;
 for(let i=1;i<PRACTICE_TRAIL.length;i++){
  const [a,b]=PRACTICE_TRAIL[i-1],[c,d]=PRACTICE_TRAIL[i],ux=c-a,uz=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*ux+(z-b)*uz)/(ux*ux+uz*uz)));
  nearest=Math.min(nearest,Math.hypot(x-a-ux*t,z-b-uz*t));
 }
 return Math.max(0,Math.min(.74,(1-nearest)*1.33));
}
export function installPracticeYard(w){
 w.practiceYard=PRACTICE_YARD;
 w.regions.unshift(...grounds.map(area=>({...area})));
 w.combatTerrain??=new Map();
 const clear=(x,z)=>{
  const k=x+","+z;w.combatTerrain.set(k,"G");
  for(const resources of [w.trees,w.rocks,w.resourceOriginal?.trees,w.resourceOriginal?.rocks])resources?.delete(k);
  const row=w.tiles[z];if(row?.[x]&&row[x]!=="G")w.tiles[z]=row.slice(0,x)+"G"+row.slice(x+1);
 };
 for(const area of grounds)for(let z=area.startY;z<area.endY;z++)for(let x=area.startX;x<area.endX;x++)clear(x,z);
 for(let z=-2;z<23;z++)for(let x=32;x<36;x++)if(trailWear(x+.5,z+.5)>.05)clear(x,z);
 const move=w.enemySpawns.filter(s=>s.dummy&&/^town-dummy-/.test(s.id));
 move.forEach((s,i)=>{const [x,y]=lanes.melee[i%lanes.melee.length];Object.assign(s,{x,y,trainingStyle:"melee"});});
 for(const style of ["ranged","magic"])for(const [i,[x,y]] of lanes[style].entries()){
  const trainingDistance=style==="ranged"?Math.round(FIRING_LINE-y-.5-PRACTICE_BOARD.face):null;
  w.enemySpawns.push({id:"willowfin-"+style+"-target-"+(i+1),x,y,dummy:true,trainingStyle:style,trainingLane:i+1,trainingDistance});
 }
}

export function practiceBlocked(w,x,z,r=0,fromX=NaN,fromZ=NaN){
 if(!w.practiceYard||x<atX(28)-r||x>atX(44)+r||z<atZ(8)-r||z>atZ(22)+r)return false;
 return obstacleBoxes.some(b=>{
  const depth=(a,c)=>Math.min(b.w/2+r-Math.abs(a-b.x),b.d/2+r-Math.abs(c-b.z));
  const overlap=depth(x,z);
  if(overlap<=0)return false;
  const original=depth(fromX,fromZ);
  // A returning save that spawned inside a new rail can still walk out.
  return !(original>0&&overlap<original);
 });
}

export function practiceAllows(e,style){return !e?.trainingStyle||e.trainingStyle===style;}

// The face is a disk, not the monster's usual cylindrical collision volume.
// Return the first surface crossed, with signed offsets in world tiles.
export function practiceArrowImpact(enemy,t,ground,from,to){
 if(enemy.trainingStyle!=="ranged")return null;
 const z=enemy.y+PRACTICE_BOARD.face*t;
 if(from.z<z||to.z>=z)return null;
 const u=(from.z-z)/(from.z-to.z);
 const x=from.x+(to.x-from.x)*u,h=from.h+(to.h-from.h)*u;
 const dx=(x-enemy.x)/t,dy=h-ground-PRACTICE_BOARD.height;
 const r=Math.hypot(dx,dy)/PRACTICE_BOARD.radius;
 const ring=PRACTICE_RINGS.find(q=>r<=q.edge+1e-9);
 if(!ring)return null;
 const direction=r<=.20?"":Math.abs(dx)<.045?(dy>0?"high":"low"):Math.abs(dy)<.045?(dx>0?"right":"left"):(dy>0?"upper ":"lower ")+(dx>0?"right":"left");
 return {x,z,h,dx,dy,u,ring:ring.label,direction};
}

export function practiceGroundWear(x,z){
 const path=trailWear(x,z);x-=dx;z-=dz;
 if(x<28||x>44||z<8||z>22)return path;
 const melee=1-Math.hypot((x-30.8)/2.5,(z-17.45)/3.1);
 const magic=1-Math.hypot((x-41.2)/2.46,(z-17.6)/3.25);
 const range=Math.max(0,Math.min(1,(x-33.35)*2,(38.7-x)*2,(z-8.75)*1.7,(21.2-z)*1.7));
 return Math.max(path,melee*.95,magic*.84,range*.88);
}

export function drawPracticeYard(add,height,near,mode="first"){
 const oak=0x6f4930,wood=0x92704b,endgrain=0xa8845c,slate=0x3c5058,brass=0xcfb478;
 const box=(c,x,y,z,w,h,d)=>add("box",c,x,y,z,w,h,d);
 // Fences follow the ground in small sections, rather than floating over hills.
 for(const [a,b,c,d] of fenceLines){
  const length=Math.hypot(c-a,d-b),n=Math.ceil(length/1.15),dx=(c-a)/n,dz=(d-b)/n;
  for(let i=0;i<=n;i++){
   const x=a+i*dx,z=b+i*dz;
   if(near(x,z))box(oak,x,height(x,z)+.38,z,.14,.76,.14);
   if(i===n)continue;
   const xx=x+dx*.5,zz=z+dz*.5,h=height(xx,zz);
   if(near(xx,zz))for(const y of [.28,.55])box(wood,xx,h+y,zz,Math.abs(dx)+.07,.105,Math.abs(dz)+.07);
  }
 }
 // Heavy straw blocks catch overshoots; the two ties and caps sell the stack.
 for(const {x,z,w,d} of backstops){
  if(!near(x,z))continue;
  const h=height(x,z);
  box(oak,x,h+.065,z,w+.12,.13,d+.14);
  for(let row=0;row<2;row++){
   const y=h+.33+row*.44;
   box(row?0xb99244:0xa6823f,x+(row?-.045:0),y,z,w-(row?.08:0),.43,d);
   for(const s of [-1,1])box(0x7e623e,x+s*.30,y,z+.008,.036,.44,d+.023);
   for(let j=0;j<5;j++)box([0xcaa95d,0x958044][j%2],x,y-.16+j*.072,z+d*.51,w-.12,.014,.016);
  }
 }
 // Firing stripe and three separate bays under a simple weather shelter.
 for(let i=0;i<13;i++){
  const x=atX(33.55+i*.398),z=FIRING_LINE;
  if(near(x,z))box(i%4===0?0x867f66:0xb2a382,x,height(x,z)+.012,z,.389,.034,.14);
 }
 for(const [i,[x]] of lanes.ranged.entries()){
  const cx=x+.5,z=FIRING_LINE+.42,y=height(cx,z);
  if(!near(cx,z))continue;
  for(let j=0;j<5;j++){
   const xx=cx+(j-2)*.21;
   box(j%2?wood:endgrain,xx,height(xx,z)+.014,z,.20,.036,.69);
  }
  for(let j=0;j<=i;j++)box(brass,cx+(j-i*.5)*.13,y+.037,z-.20,.068,.011,.068);
 }
 if(near(atX(36.01),atZ(20.91))){
  const h=height(atX(36.01),atZ(20.91));
  for(const [x,z] of shelterPosts){const y=height(x,z);box(0x77796d,x,y+.085,z,.31,.17,.30);box(oak,x,(y+h+2.6)/2,z,.16,h+2.6-y,.16);}
  for(const z of [20.10,21.74])box(oak,atX(36.01),h+2.52,atZ(z),5.35,.20,.19);
  for(const x of [33.53,34.76,36.01,37.26,38.50])box(wood,atX(x),h+2.62,atZ(20.91),.14,.11,1.87);
  if(mode!=="top"){
   box(slate,atX(36.01),h+2.72,atZ(20.91),5.70,.13,2.12);
   for(const z of [19.86,20.51,21.22,21.96])box(0x506068,atX(36.01),h+2.79,atZ(z),5.73,.07,.09);
   for(const x of [33.19,38.83])box(endgrain,atX(x),h+2.67,atZ(20.91),.10,.14,2.15);
  }
 }
 // Stone-set magic practice pads, with open space between them and the gate.
 for(const [x,z] of lanes.magic){
  const xx=x+.5,zz=z+.5;
  if(!near(xx,zz))continue;
  const y=height(xx,zz);
  add("cylinder",0x716d70,xx,y+.013,zz,1.16,.044,1.16);
  for(const [dx,dz] of [[-.43,.31],[.43,.31],[-.43,-.31],[.43,-.31]])
   add("rock-2",0xa295a5,xx+dx,height(xx+dx,zz+dz)+.042,zz+dz,.22,.095,.18);
 }
}
