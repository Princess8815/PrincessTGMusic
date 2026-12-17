// The cellar is a fixed, authored maze. Floor/wall geometry, collision, and
// the route tests all use this same tile plan. Object centers are tile-relative.
export const CELLAR_COLORS=Object.freeze({
 crimson:{paint:0x943e49,mark:0xf17d83,icon:"◆"},
 amber:{paint:0x9d722e,mark:0xffcb68,icon:"▲"},
 azure:{paint:0x396876,mark:0x79d8ef,icon:"■"},
 jade:{paint:0x456d51,mark:0x97e6a2,icon:"●"},
});
export const CELLAR_ARENA=Object.freeze({x0:12,y0:1,x1:23,y1:8});
export const CELLAR_SPAWN=Object.freeze({x:17,y:41});
export const CELLAR_EXIT=Object.freeze({x:17,y:42});
export const CELLAR_RESPAWN_MS=45000;

export function cellarPlan(){
 const grid=Array.from({length:44},()=>Array(35).fill("#"));
 const area=(x,y,w=1,h=1)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j][i]=".";};
 const corridor=(...points)=>{for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[c,d]=points[i];if(a!==c&&b!==d)throw new Error("Cellar corridors must be orthogonal");area(Math.min(a,c),Math.min(b,d),Math.abs(a-c)+1,Math.abs(b-d)+1);}};
 // Landing: the discarded barrels to the east lead nowhere. The west side
 // wraps behind two masonry piers to the crimson key.
 area(15,39,5,4);area(2,37,4,4);area(23,37,3,3);
 corridor([15,40],[11,40],[11,33],[7,33],[7,38],[5,38]);
 corridor([11,36],[9,36]);corridor([11,40],[11,42]);corridor([7,34],[3,34],[3,32],[5,32]);
 corridor([19,40],[23,40],[23,39]);corridor([25,37],[25,34],[31,34],[31,36]);corridor([25,34],[25,32]);
 corridor([17,39],[17,36],[19,36],[19,32],[17,32],[17,30]);
 area(27,39,5,3);corridor([19,40],[28,40]); // Crimson door opens the wrong storeroom.
 // Two crossing routes through the old stock wing. The amber key on the west
 // unlocks the east strongroom and the azure key it contains.
 area(14,27,7,3);corridor([17,30],[17,28]);
 area(2,23,4,3);corridor([14,28],[8,28],[8,22],[4,22],[4,23]);
 corridor([8,25],[11,25],[11,23]);corridor([8,27],[4,27]);
 area(11,20,4,3);corridor([11,23],[11,22]); // Pipe-locked storage cul-de-sac.
 area(26,25,6,4);corridor([20,28],[23,28],[23,26],[26,26]);
 corridor([23,28],[23,30],[29,30]);corridor([30,25],[30,21],[32,21],[32,23]);
 corridor([17,27],[17,23],[20,23],[20,19]);corridor([17,25],[20,25]);
 // Upper wing is deliberately asymmetrical. The east cross-passage holds
 // jade; the west corridor bends back behind the entrance into the vault.
 area(17,16,7,3);corridor([20,19],[20,18]);
 corridor([23,17],[28,17],[28,14],[24,14],[24,11],[30,11]);
 area(29,10,4,4);corridor([28,15],[32,15],[32,17]);
 corridor([17,17],[11,17],[11,13],[8,13],[8,10],[17,10],[17,8]);
 corridor([11,16],[5,16],[5,13]);area(2,10,5,4); // Second pipe-lock detour.
 corridor([11,17],[11,18],[8,18],[8,17]);
 corridor([10,10],[10,12]);corridor([14,10],[18,10],[18,12],[20,12]);
 // Boss room, behind a standalone final mechanical pipe lock.
 area(12,1,11,7);
 // Doorway and key emblems repeat their colors so the puzzle does not rely
 // only on distinguishing colors. Optional doors never contain required keys.
 const doors=[
  ["red-storeroom",26,40,"crimson","x"],["red-passage",17,30,"crimson","z"],
  ["old-cistern",11,23,null,"z",3],["amber-strongroom",25,26,"amber","x"],
  ["blue-passage",20,19,"azure","z"],["old-wine-room",5,14,null,"z",3],
  ["jade-vault",17,9,"jade","z"],["king-pipe-lock",17,8,null,"z",5],
 ].map(([id,x,y,key,axis,puzzleSize])=>({id,type:"rat-door",x,y,key,axis,puzzle:Boolean(puzzleSize),puzzleSize}));
 for(const door of doors)grid[door.y][door.x]="#";
 const keys=[["crimson",3,39],["amber",3,24],["azure",29,27],["jade",31,11]]
  .map(([key,x,y])=>({id:key+"-cellar-key",type:"rat-key",key,x,y}));
 const debris=[[18,39],[15,42],[3,37],[25,38],[30,39],[2,25],[12,20],[28,25],[31,28],[6,10],[6,12],[29,12],[12,2],[22,2],[22,6]]
  .map(([x,y],i)=>({id:"cellar-debris-"+i,type:"cellar-debris",style:i%3,x,y}));
 const lamps=[[16,39],[11,38],[7,33],[4,38],[24,38],[19,34],[15,27],[8,24],[4,24],[12,21],[22,28],[28,25],[17,24],[21,18],[28,16],[30,11],[11,14],[6,11],[14,10],[13,6],[21,6],[13,2],[21,2]]
  .map(([x,y],i)=>({id:"cellar-light-"+i,type:"cellar-sconce",x,y}));
 const clues=[
  ["pantry-tracks",16,40,"Fresh paw prints lead west. The crates to the east are thick with dust."],
  ["stock-slip",16,28,"A stock slip reads: Spare keys stay with the stock. Match the stamp on the lock."],
  ["jade-paint",21,17,"A fleck of green paint marks the east passage. The rat tracks come back this way."],
 ].map(([id,x,y,text])=>({id,type:"cellar-clue",x,y,text}));
 const enemySpawns=[[12,40],[4,40],[24,39],[18,28],[5,23],[28,28],[22,17],[31,13],[12,10]]
  .map(([x,y],i)=>({id:"cellar-rat-"+i,monster:"cellar_rat",respawnMs:CELLAR_RESPAWN_MS+(i%3)*7000,x,y}));
 enemySpawns.unshift({id:"cellar-rat-landing",monster:"cellar_rat",respawnMs:CELLAR_RESPAWN_MS,settings:{aggroRange:72},x:17,y:38});
 enemySpawns.push({id:"rat-king",monster:"rat_king",boss:true,x:17,y:3});
 return {tiles:grid.map(row=>row.join("")),objects:[...doors,...keys,...debris,...lamps,...clues],enemySpawns};
}

// Only pick a key visible from this corridor, or use a door from one of its
// faces. Proximity alone used to allow keys behind a wall to be collected.
export function nearCellarLock(scene,player){
 const px=player.x/scene.tileSize,py=player.y/scene.tileSize;
 let found=null,best=1.18;
 for(const o of scene.objects){
  if(o.collected||!["rat-key","rat-door","cellar-clue"].includes(o.type))continue;
  const dx=o.x+.5-px,dy=o.y+.5-py,d=Math.hypot(dx,dy);
  if(d>=best||(o.type==="rat-door"&&Math.abs(o.axis==="x"?dy:dx)>.51))continue;
  let visible=true;
  for(let i=0;i<8;i++){
   const x=Math.floor(px+dx*i/8),y=Math.floor(py+dy*i/8);
   if(x===o.x&&y===o.y)continue;
   if(scene.tiles[y]?.[x]!=="."){visible=false;break;}
  }
  if(visible){found=o;best=d;}
 }
 return found;
}
