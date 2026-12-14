export const PRACTICE_YARD={id:"willowfin-practice-yard",name:"Willowfin Practice Yard",startX:28,endX:44,startY:14,endY:22};
export const PRACTICE_BOARD={height:1.04,radius:.54,face:.105};
export const PRACTICE_RINGS=[
 {edge:.20,label:"Bullseye",color:0xf4c550},
 {edge:.40,label:"Red ring",color:0xb54839},
 {edge:.60,label:"Blue ring",color:0x427d9b},
 {edge:.80,label:"Black ring",color:0x292d31},
 {edge:1,label:"White ring",color:0xeadcbb}
];
const lanes={
 melee:[[29.2,17],[30.8,17],[32.4,17]],
 ranged:[[34,15],[35.6,14.6],[37.2,15]],
 magic:[[39.1,16],[40.7,16],[42.3,16]]
};

export function installPracticeYard(w){
 const area=PRACTICE_YARD;
 w.practiceYard=area;
 w.regions.unshift({...area});
 w.combatTerrain??=new Map();
 for(let z=area.startY;z<area.endY;z++)for(let x=area.startX;x<area.endX;x++){
  const k=x+","+z;
  w.combatTerrain.set(k,"G");
  // Keep the original resource snapshots in agreement so reloads and edits
  // cannot grow a tree right through a firing lane.
  for(const resources of [w.trees,w.rocks,w.resourceOriginal?.trees,w.resourceOriginal?.rocks])resources?.delete(k);
  const row=w.tiles[z];if(row?.[x]&&w.tiles[z][x]!=="G")w.tiles[z]=row.slice(0,x)+"G"+row.slice(x+1);
 }
 const move=w.enemySpawns.filter(s=>s.dummy&&/^town-dummy-/.test(s.id));
 move.forEach((s,i)=>{const [x,y]=lanes.melee[i%lanes.melee.length];Object.assign(s,{x,y,trainingStyle:"melee"});});
 for(const style of ["ranged","magic"])for(const [i,[x,y]] of lanes[style].entries())
  w.enemySpawns.push({id:"willowfin-"+style+"-target-"+(i+1),x,y,dummy:true,trainingStyle:style,trainingLane:i+1});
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
 if(x<28||x>44||z<14||z>22)return 0;
 const lane=Math.max(0,...[31,36,41.2].map(cx=>1-Math.hypot((x-cx)/2.45,(z-17.85)/4.22)));
 return Math.min(1,lane*1.7);
}

export function drawPracticeYard(add,height,near){
 // Flush lane markers and low stone dividers: no signs or doorway to block.
 for(const [style,x0,x1,z] of [["melee",28.85,33.35,19.4],["ranged",33.7,38.45,20],["magic",38.9,43.25,20]]){
  const color=style==="ranged"?0xd1aa67:style==="magic"?0x8a89a9:0xa99577;
  for(let x=x0;x<=x1;x+=.43)if(near(x,z))add("box",color,x,height(x,z)+.014,z,.33,.039,.095);
 }
 for(const x of [28.55,33.48,38.65,43.5])for(const z of [15.25,17.55,19.85])
  if(near(x,z))add("rock-2",0x838c7a,x,height(x,z)+.075,z,.30,.19,.27,z*.29);
}
