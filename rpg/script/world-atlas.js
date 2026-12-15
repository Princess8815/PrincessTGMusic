import data from "./world-atlas-data.js";
import {estateArea} from "./farm-land.js";
export const SIZE=96,CHUNK=24;
export const ATLAS_COLORS={w:"#528ba8",f:"#426f45",d:"#e8c993",g:"#8bb678",s:"#dceaf0",b:"#718953",m:"#777f87",r:"#89958d",p:"#dbbe88",c:"#8bb678",h:"#ae8c59",i:"#ad7977"};
const names={w:"Ocean",f:"Forest",d:"Coast",g:"Grassland",s:"Frostlands",b:"Swampland",m:"Mountains",r:"Rocklands",p:"Road",c:"Willowfin",h:"Bridge",i:"Settlement"};
const overrides=new Map(data.overrides.split(" ").map(s=>{const [k,v]=s.split(":");return [parseInt(k,36),v];}));
const special=new Set(data.special);
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y)=>x+","+y;
// Flood exterior from the map edges; every remaining enclosed cell is Special too.
export function enclosedSpecial(w,h,outline,seed=null){
 const outside=new Set(),queue=[];
 const add=(x,y)=>{const k=key(x,y);if(x<0||y<0||x>=w||y>=h||outline.has(k)||outside.has(k))return;outside.add(k);queue.push([x,y]);};
 if(seed)add(...seed);else{
  for(let x=0;x<w;x++){add(x,0);add(x,h-1);}
  for(let y=0;y<h;y++){add(0,y);add(w-1,y);}
 }
 for(let i=0;i<queue.length;i++)for(const [dx,dy] of dirs)add(queue[i][0]+dx,queue[i][1]+dy);
 const result=new Set(outline);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!outside.has(key(x,y)))result.add(key(x,y));
 return result;
}
// The uploaded outline runs from the north edge to the east edge. Treat the world edge as its closure; Willowfin is on the free side.
export const memberRegions=enclosedSpecial(32,32,special,[16,16]);
export function regionInfo(x,y){
 const terrain=data.rows[y]?.[x];if(!terrain)return null;
 return {x,y,terrain,name:terrain==="c"?"Willowfin":names[terrain]+" "+x+","+y,memberOnly:memberRegions.has(key(x,y))};
}
const areaOutline=new Set();
for(const k of memberRegions){const [x,y]=k.split(",").map(Number);for(let j=0;j<3;j++)for(let i=0;i<3;i++)areaOutline.add(key(x*3+i,y*3+j));}
for(const [k,v] of Object.entries(data.areaSpecial)){const n=parseInt(k,36),x=n%32,y=Math.floor(n/32);for(const j of v){const i=Number(j);areaOutline.add(key(x*3+i%3,y*3+Math.floor(i/3)));}}
export const memberAreas=enclosedSpecial(SIZE,SIZE,areaOutline);
// The ridge immediately north of Gilded Grove belongs to the paid territory.
for(const y of [45,46,47,48])memberAreas.add(key(50,y));
export const RAIL_CITY_NAMES=Object.freeze({"25,48":"Westwood","16,9":"Saltglass Bay"});
const willowNames=["Fernwood","Willowfin Farm","Gilded Grove","Willowfin Mines","Willowfin Village","Slime Meadow","Southwest water","South Willowfin","Moonmere Lake"];
// Six launch destinations, spread along the free northern, western, eastern and southern routes.
export const LODESTONES=[
 {id:"willowfin",name:"Willowfin",x:49,y:49,localX:35,localY:35,home:true},
 {id:"northwind",name:"Northwind Trail",x:49,y:29},
 {id:"fernreach",name:"Fernreach Woods",x:20,y:35},
 {id:"westmarch",name:"Westmarch Road",x:15,y:49},
 {id:"frostway",name:"Frostway",x:70,y:70},
 {id:"southwatch",name:"Southwatch",x:49,y:70},
 {id:"northstar",name:"Northstar",x:48,y:8},
 {id:"ivory-crown",name:"Ivory Crown",x:60,y:15},
 {id:"emerald-haven",name:"Emerald Haven",x:75,y:25},
 {id:"sunshore",name:"Sunshore",x:80,y:48},
 {id:"southern-woods",name:"Southern Woods",x:40,y:80},
 {id:"western-cape",name:"Western Cape",x:12,y:35},
 {id:"pinecrest",name:"Pinecrest",x:30,y:15},
 {id:"amber-coast",name:"Amber Coast",x:85,y:55},
 {id:"silverfin",name:"Silverfin City",x:49,y:46,localX:42,localY:-36},
 {id:"gilded-grove",name:"Gilded Grove",x:50,y:48,localX:72,localY:11},
 {id:"westbridge",name:"Westbridge Road",x:35,y:49},
 {id:"northcross",name:"Northcross",x:49,y:40},
 {id:"southcross",name:"Southcross",x:49,y:60},
 {id:"greenreach",name:"Greenreach",x:62,y:60}
];
// Broad launch provinces, not narrow single-area corridors. Natural barriers
// and inherited membership territory still apply.
function launchLand(x,y){
 return (x>=14&&x<=52&&y>=28&&y<=51)||(x>=35&&x<=72&&y>=48&&y<=72);
}
// Region-local area coordinates are zero-based and independent of global area IDs.
export function areaCoordinates(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=SIZE||y>=SIZE)return null;
 const rx=Math.floor(x/3),ry=Math.floor(y/3),subX=x%3,subZ=y%3;
 return {rx,ry,subX,subZ,subY:subZ,subIndex:subZ*3+subX,coordinateId:rx+","+ry+":"+subX+","+subZ};
}
export function areaCoordinateLabel(a){
 const c=a&&areaCoordinates(a.x,a.y);
 return c?"X: "+a.x+" · Z: "+a.y+" · Region: "+c.rx+","+c.ry+" · Sub: "+c.subX+","+c.subZ:"Unknown area";
}
export function areaInfo(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=SIZE||y>=SIZE)return null;
 const rx=Math.floor(x/3),ry=Math.floor(y/3),region=regionInfo(rx,ry),i=y%3*3+x%3,delta=overrides.get(ry*32+rx)||"";
 let terrain=region.terrain;for(let j=0;j<delta.length;j+=2)if(Number(delta[j])===i)terrain=delta[j+1];
 const home=rx===16&&ry===16;
 if(home)terrain=["f","g","f","r","g","g","w","i","g"][i];
 const city=x===49&&[46,47].includes(y);if(city)terrain="i";
 const estate=estateArea(x,y);if(estate)terrain="g";
 const memberOnly=!estate&&(memberAreas.has(key(x,y))||(home&&i===2));
 const distance=Math.max(Math.abs(x-49),Math.abs(y-49));
 const railCity=RAIL_CITY_NAMES[key(x,y)],boardwalkArea=x>=9&&x<=12&&y>=23&&y<=27;
 const launch=estate||!!railCity||boardwalkArea||launchLand(x,y);
 const quest= !home&&!launch&&distance===3 ? "fishermens_lost_rod":null;
 return {x,y,...areaCoordinates(x,y),terrain,home,name:estate?(x===49&&y===51?"Willowfin Farm":"Farm Expansion "+x+","+y):city?"Silverfin City":home?(i===1?"North Willowfin Fields":willowNames[i]):railCity??names[terrain]+" "+x+","+y,memberOnly,quest,reserved:!home&&!launch&&distance>3};
}
export function access(a,player){
 if(!a)return "World boundary";
 if(a.memberOnly&&!player?.paidMembership)return "Paid membership required";
 if(a.reserved)return "Future expansion";
 if(a.terrain==="w"||a.terrain==="m")return "Impassable terrain";
 if(a.quest&&!player?.completedQuests?.includes(a.quest))return "Complete Fishermen's Lost Rod";
 return "";
}
export function neighborhood(x,y){const result=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=areaInfo(x+i,y+j);if(a)result.push(a);}return result;}
export function legacyArea(world,player){
 const p=player.mapId!=="outside"?world.returnPoints?.[player.mapId]:null,x=p?.x??player.x/world.tileSize,y=p?.y??player.y/world.tileSize;
 return {x:48+(x<24?0:x<60?1:2),y:48+(y<22?0:y<46?1:2)};
}
export function areaColors(a){return ATLAS_COLORS[a?.terrain]??"#263d48";}
