import {GROVE_MINE_MOUTH} from "./grove-mine-entrance.js";
// Dedicated outdoor mining sites, using the same world coordinates as trees.
export const MINE_SITES=[
 {name:"Westmarch Quarry",x:15,y:49,ores:["stone","tin","copper"]},
 {name:"Northwind Ironworks",x:49,y:29,ores:["iron","coal","zinc"]},
 {name:"Fernreach Silver Mine",x:20,y:35,ores:["silver","gold","nickel"]},
 {name:"Southwatch Deep Mine",x:49,y:70,ores:["platinum","titanium","mithril"]},
 {name:"Frostway Crystal Mine",x:70,y:70,ores:["adamantite","runite","axolotlite"]}
];
export function mineLayout(site,center,walkable){
 // Choose a compact excavation beside the lodestone, never on the travel route.
 for(const [dx,dy] of [[7,0],[-7,0],[0,7],[0,-7],[7,7],[-7,-7],[7,-7],[-7,7]]){
  const x=center.x+dx,y=center.y+dy;
  const cells=[];for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)cells.push({x:x+i,y:y+j,i,j});
  if(cells.every(p=>walkable(p.x,p.y)))return {site,x,y,cells};
 }
 return null;
}
export function mineCell(layout,x,y){
 const i=x-layout.x,j=y-layout.y;if(Math.abs(i)>3||Math.abs(j)>3)return null;
 if(Math.abs(i)===3&&Math.abs(j)===3)return {kind:"wall"};
 if((Math.abs(i)===3&&j!==0)||(Math.abs(j)===3&&i!==0))return {kind:"wall"};
 if(Math.abs(i)===2&&Math.abs(j)===2||Math.abs(i)===2&&j===0||i===0&&Math.abs(j)===2)
  return {kind:"ore",id:layout.site.ores[((i+3)*7+j+3)%layout.site.ores.length]};
 return {kind:i===0||j===0?"rail":"floor"};
}

export function undergroundMine(w,site,x,y,original=null){
 const root="ore-mine-"+(site.id?String(site.id).toLowerCase().replace(/[^a-z0-9-]/g,"-"):site.name.toLowerCase().replace(/[^a-z]+/g,"-")),groups=site.floors??[site.ores];
 const ids=groups.map((_,i)=>root+"-"+(i+1));
 for(let i=0;i<groups.length;i++){
  const width=24,height=24,grid=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x===0||y===0||x===23||y===23?"#":":"));
  for(let y=2;y<22;y++)grid[y][11]="=";
  for(const y of [6,12,18])for(let x=1;x<23;x++)grid[y][x]="=";
  if(original&&i===0){for(let y=1;y<23;y++)for(let x=1;x<23;x++){const v=original[y][x];if(w.rockByTile[v])grid[y][x]=v;}}
  else for(let n=0;n<groups[i].length;n++)for(let k=0;k<6;k++){const xx=3+n*6+(k%2)*2,yy=3+Math.floor(k/2)*6;grid[yy][xx]=w.rockTypes[groups[i][n]]?.tile??":";}
  const id=ids[i],d={id,name:site.name+" · Floor "+(i+1),mine:true,paidRequired:site.paidRequired===true,elevation:-i-1,width,height,tileSize:w.tileSize,tiles:grid.map(r=>r.join("")),items:w.items,spawn:{x:11,y:21},objects:[],portals:[{x:11,y:22,target:i?ids[i-1]:"outside",label:i?"Stairs up":"Exit mine",arrival:i?{x:11,y:2}:null}],regions:[{id:"mines",name:site.name,startX:0,endX:24,startY:0,endY:24}],trees:new Map(),treeByTile:{},buildings:[],furniture:[],enemySpawns:[],enemies:[]};
  if(i+1<ids.length)d.portals.push({x:11,y:1,target:ids[i+1],label:"Stairs down",arrival:{x:11,y:21}});
  for(const [xx,yy,style] of [[9,5,0],[13,11,0],[9,17,0],[5,10,1],[18,16,2]])d.objects.push({id:id+"-decor-"+xx+"-"+yy,type:"mine-decor",x:xx,y:yy,style});
  w.interiors[id]=d;w.returnPoints[id]={x,y:y+1};
 }
 w.portals.push({x,y,target:ids[0],label:"Enter "+site.name+(site.paidRequired?" (Members only)":""),paidRequired:site.paidRequired===true});
 w.objects.push({id:root+"-entrance",type:"mine-entrance",name:site.name,x,y});
 return {site,x,y,ids};
}

export const GROVE_MINE=Object.freeze({name:"Gilded Grove Mine",paidRequired:true,ores:["tin","copper","silver","gold","titanium","axolotlite"],floors:[["tin","copper","silver"],["gold","titanium","axolotlite"]]});
// Clear only the approach and ladder footprint. Do not alter heights, paths or water.
export function groveMineClearance(x,y){return y>=0&&y<=2&&x>=72&&x<=92;}
export function installGroveMine(w){
 const {x,y,returnX,returnY}=GROVE_MINE_MOUTH;
 const m=undergroundMine(w,GROVE_MINE,x,y);
 for(const id of m.ids)w.returnPoints[id]={x:returnX,y:returnY};
 for(let y=0;y<=2;y++)for(let x=72;x<=92;x++){
  const k=x+","+y,t=w.tiles[y]?.[x];
  if(!w.treeByTile?.[t]&&!w.rockByTile?.[t])continue;
  w.tiles[y]=w.tiles[y].slice(0,x)+"G"+w.tiles[y].slice(x+1);
  w.trees?.delete(k);w.rocks?.delete(k);w.resourceOriginal?.trees?.delete(k);w.resourceOriginal?.rocks?.delete(k);
  const row=w.resourceOriginal?.tiles?.[y];if(row)w.resourceOriginal.tiles[y]=row.slice(0,x)+"G"+row.slice(x+1);
 }
 return m;
}
