import {BAT_CAVE_MOUTH,BAT_CAVE_RETURN,BAT_CAVE_JUNCTION} from "./mountain-terrain.js";

export const BAT_CAVE="mountain-bat-cave";
const NAME="Mountain Bat Cave";
const WALK=[
 "#######################",
 "##########..###########",
 "#######........########",
 "#####...........#######",
 "####........#.....#####",
 "###....##...##......###",
 "###....#.....#......###",
 "##.....#............###",
 "##..........##......###",
 "###...##....###....####",
 "#####.......#......####",
 "######...........######",
 "#########.......#######",
 "##########....#########",
 "###########...#########",
 "############..#########",
 "############D##########"
];
const SPAWN={x:12,y:14},EXIT={x:12,y:16};
const BATS=[[6,7],[6,4],[11,5],[16,6],[18,8],[11,10]];
const FLAGSTONES=[[12,15],[12,13],[11,11]];
const FORMATIONS=[[8,10,1],[7,8,1],[4,4,2],[9,2,2],[15,4,2],[19,6,1],[16,10,1],[13,9,2]];
const key=(x,y)=>x+","+y;

export function addMountainBatCave(w){
 if(w.interiors[BAT_CAVE])return w.interiors[BAT_CAVE];
 const scene={id:BAT_CAVE,name:NAME,batCave:true,width:WALK[0].length,height:WALK.length,tileSize:w.tileSize,spawn:{...SPAWN},
  tiles:WALK.map(row=>row.replaceAll(".",":")),portals:[{...EXIT,target:"outside",label:"Leave Mountain Bat Cave",caveExit:{dx:0,dz:1}}],
  enemySpawns:BATS.map(([x,y],i)=>({id:"ridge-bat-"+i,monster:"ridge_bat",x,y})),objects:[],buildings:[],furniture:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},
  regions:[{id:BAT_CAVE,name:NAME,startX:0,startY:0,endX:WALK[0].length,endY:WALK.length}]
 };
 w.interiors[BAT_CAVE]=scene;
 w.portals.push({...BAT_CAVE_MOUTH,target:BAT_CAVE,label:"Enter Mountain Bat Cave",batCaveMouth:true});
 w.returnPoints[BAT_CAVE]={...BAT_CAVE_RETURN};
 w.objects.push({id:"bat-cave-trail-sign",type:"sign",x:BAT_CAVE_JUNCTION.x-1,y:BAT_CAVE_JUNCTION.y-1,text:"Bat Cave ↑"});
 return scene;
}

// A terrain-following fallback decal only. Player-authored path records still
// win tile-by-tile, and the spur can borrow their surface at the junction.
export function batTrailPath(w,x,z){
 if(w.id!=="outside"||!w.interiors?.[BAT_CAVE]||x!==BAT_CAVE_MOUTH.x||z<BAT_CAVE_MOUTH.y||z>BAT_CAVE_JUNCTION.y)return null;
 for(const [dx,dz] of [[0,0],[-1,0],[1,0],[0,1],[-2,0],[2,0]]){
  const p=w.assetPaths?.get(key(BAT_CAVE_JUNCTION.x+dx,BAT_CAVE_JUNCTION.y+dz));
  if(p&&!String(p.id).startsWith("rail-"))return {...p,rotation:((p.rotation??0)+1)%4};
 }
 return {id:"dirt",rotation:0};
}

export function drawBatCaveDetails(add,height,near){
 for(const [x,z,size] of FORMATIONS){
  if(!near(x+.5,z+.5))continue;
  const gx=x+.55,gz=z+.42,y=height(gx,gz),tall=.4+size*.34;
  add("rock",0x5c514a,gx,y+tall*.43,gz,.34,tall,.31,x*.6);
  add("rock",0x74665b,gx+.21,y+tall*.23,gz+.16,.24,tall*.50,.31,z*.3);
  if(size===2)add("rock",0x67594e,gx-.17,y+tall*.32,gz-.17,.21,tall*.65,.21,x*.3);
 }
 for(const [x,z] of FLAGSTONES)if(near(x+.5,z+.5))add("rock",0x9e9077,x+.5,height(x+.5,z+.5)+.025,z+.5,.72,.09,.52,x);
 for(const [x,z] of [[11.28,14.25],[13.84,12.4],[8.25,10.5],[15.72,7.14]]){
  if(!near(x,z))continue;
  const y=height(x,z);
  add("rock",0x655140,x,y+.13,z,.39,.27,.34,x);
  add("box",0x5c422f,x,y+.27,z,.20,.11,.16);
  add("glow-ball",0xffb55c,x,y+.42,z,.13,.22,.13);
  add("glow-ball",0x664022,x,y+.035,z,1.14,.06,1.14);
 }
}

// Low hovering animation matches the world-ground melee target rather than
// implying players need a bow to hit the bat.
export function buildRidgeBat(T,g,piece,color){
 const body=new T.Group();g.add(body);
 piece(body,"ball",color,0,.48,0,.31,.36,.39);
 piece(body,"ball",color,0,.59,.15,.33,.26,.26);
 for(const s of [-1,1]){
  piece(body,"cone",color,s*.115,.78,.14,.105,.22,.12,0,s*-.32);
  piece(body,"ball",0x8e6967,s*.119,.762,.196,.058,.115,.05,0,s*-.32);
  piece(body,"ball",0xeac581,s*.077,.628,.27,.042,.045,.02);
 }
 piece(body,"ball",0x362e34,0,.56,.263,.10,.065,.064);
 const wings=[-1,1].map(s=>{
  const pivot=new T.Group();pivot.position.set(s*.115,.52,.065);body.add(pivot);
  const wing=piece(pivot,"deep-wing",0x664954,s*.27,0,-.043,.67,.85,.55,Math.PI*s,0,"leather");
  wing.rotation.y=0;wing.scale.x*=s;
  return pivot;
 });
 return {body,wings};
}
export function animateRidgeBat(rig,time,phase,active){
 const wave=time*(active?19:13)+phase;
 rig.body.position.y=.13+.065*Math.sin(wave*.52);
 rig.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?-1:1)*(.13+.89*Math.sin(wave));});
}
