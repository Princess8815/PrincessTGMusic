import {roomScene} from "./dev-rooms.js";

export const LIBRARY="willowfin-library", LIBRARIAN="willowfin-librarian";
export const LIBRARY_ENTRY={x:36,y:32};
export const RUNE_RELICS=[
 {id:"vey-wind-tablet",relicForm:"tablet",name:"Broken wind-carved tablet",text:"Examine the broken tablet",x:24,y:23},
 {id:"vey-portal-focus",relicForm:"focus",name:"Old teleport focus",text:"Examine the stone focus",x:39,y:24}
];

export function installMissingRuneWorld(w){
 for(const relic of RUNE_RELICS){
  const existing=w.objects.find(o=>o.id===relic.id);
  if(existing)Object.assign(existing,relic,{ruinSite:true});
  else w.objects.push({...relic,type:"rune-relic",ruinSite:true});
 }
 const width=17,height=13,spawn={x:8,y:10},exit={x:8,y:12},back={x:36,y:33};
 const shelves=(x,y)=>([2,5,11,14].includes(x)&&y>=3&&y<=7)||(y===1&&x>=3&&x<=13)||(y===5&&x>=7&&x<=9);
 const tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x===0||y===0||x===width-1||y===height-1?"l":".").join(""));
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

export function drawRuneRuin(add,o,height){
 const x=o.x+.5,z=o.y+.5,focus=o.relicForm==="focus";
 const blocks=focus?[[-.62,-.64,.53], [.65,-.47,.3], [.74,.29,.73], [-.82,.39,.29],[-.36,-.96,.18]]:[[-.72,-.54,.37],[.54,-.52,.66],[.74,.62,.25],[-.8,.5,.21]];
 for(const [i,[dx,dz,h]] of blocks.entries()){
  const y=height(x+dx,z+dz);
  add("rock-2",i%2?0x69736c:0x808278,x+dx,y+h*.41,z+dz,.34,h,.32,i*.73,i*.08);
  add("rock-3",0x64665a,x+dx+.21,y+.06,z+dz+.08,.21,.11,.20,i*1.7);
 }
 const y=height(x,z);
 add("cylinder",focus?0x5f646b:0x777569,x,y+.013,z,.76,.025,.76);
 if(!focus){
  // A fragment has snapped off the tablet and lies where it fell.
  add("rock-2",0x687983,x+.29,y+.08,z+.21,.21,.15,.15,.7,.4);
 }
}

export function drawWillowfinLibrary(add,w){
 const box=(c,x,y,z,a,b,d)=>add("box",c,x,y,z,a,b,d);
 const oak=0x62423d,trim=0xb38258,brass=0xcba86a;
 for(let z=1;z<w.height-1;z++)for(let x=1;x<w.width-1;x++){
  const xx=x+.5,zz=z+.5;
  if(x>=7&&x<=9&&z>=6&&z<=10){
   box(x===8?0x53577e:0x777aa0,xx,.018,zz,.997,.034,.997);
   if(x!==8)box(brass,xx+(x===7?-.37:.37),.037,zz,.035,.008,.97);
  }
  if(!w.libraryShelves(x,z))continue;
  if(z===5&&x>=7&&x<=9){
   box(oak,xx,.42,zz,1,.83,.61);box(trim,xx,.87,zz,1.02,.085,.73);
   if(x!==8)for(let j=0;j<3;j++)box([0x7177a0,0xe0c394,0x944f58][j],xx-.19+j*.1,.927+j*.013,zz+.12,.31,.032,.21);
   continue;
  }
  box(oak,xx,.96,zz-.09,.96,1.91,.20);
  for(const dx of [-.45,.45])box(trim,xx+dx,.98,zz,.07,1.96,.43);
  for(let j=0;j<4;j++){
   const base=.20+j*.49;
   box(trim,xx,base,zz,.97,.065,.46);
   for(let i=0;i<8;i++){
    if((i*11+x*3+z*7+j)%13<2)continue;
    const a=.19+((i*17+x*9+j*3)%8)*.026;
    const c=[0x926266,0x476a68,0x5d5b84,0xc19c59,0x7b514c][(i*7+x+j*2+z)%5];
    box(c,xx-.37+i*.101,base+.038+a*.5,zz+.04,.077,a,.20);
   }
  }
 }
 for(const x of [3.5,8.5,13.5]){
  add("cylinder",brass,x,2.21,8.5,.44,.07,.44);
  add("glow-ball",0xffdba0,x,2.12,8.5,.17,.17,.17);
 }
}
