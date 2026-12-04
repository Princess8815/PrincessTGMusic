// Authored combat grounds and a deterministic, connected hedge maze.
export const KNIGHT_ARENA="knight-arena",HEDGE_MAZE="hedge-maze";
const key=(x,y)=>x+","+y;
export function makeMaze(seed=731){
 const n=25,grid=Array.from({length:n},()=>Array(n).fill("#")),stack=[[1,1]];let r=seed>>>0;const rand=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296;};grid[1][1]=".";
 while(stack.length){const [x,y]=stack.at(-1),options=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>0&&x+dx<n-1&&y+dy>0&&y+dy<n-1&&grid[y+dy][x+dx]==="#");if(!options.length){stack.pop();continue;}const [dx,dy]=options[Math.floor(rand()*options.length)];grid[y+dy/2][x+dx/2]=".";grid[y+dy][x+dx]=".";stack.push([x+dx,y+dy]);}
 // Open several connected fighting clearings without removing the maze.
 const clearings=[{x:3,y:3},{x:11,y:5},{x:21,y:3},{x:5,y:15},{x:15,y:13},{x:21,y:21},{x:11,y:21}];
 for(const p of clearings)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)grid[p.y+dy][p.x+dx]=".";
 grid[24][1]="D";return {tiles:grid.map(r=>r.join("")),clearings};
}
function scene(w,id,name,tiles,spawn,enemySpawns){return {id,name,width:tiles[0].length,height:tiles.length,tileSize:w.tileSize,tiles,spawn,enemySpawns,objects:[],portals:[{x:spawn.x,y:tiles.length-1,target:"outside",label:"Leave "+name}],buildings:[],furniture:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},regions:[{id,name,startX:0,endX:tiles[0].length,startY:0,endY:tiles.length}]};}
export function addCombatGrounds(w){
 // Fixed world coordinates derived from the atlas: the western road beside Willowfin (47,49)
 // and the free mountain pass at (47,50), immediately south of a cliff.
 const first={x:-5,y:34},second={x:-15,y:55};
 w.combatTerrain??=new Map();
 for(let dy=-3;dy<=1;dy++)for(let dx=-3;dx<=3;dx++)w.combatTerrain.set(key(first.x+dx,first.y+dy),dy===1?"P":"G");
 // Short approach to the existing westbound road, outside the settlement.
 for(let x=first.x;x<=-1;x++)w.combatTerrain.set(key(x,first.y+1),"P");
 for(let dx=-1;dx<=1;dx++)for(let dy=0;dy<=1;dy++)w.combatTerrain.set(key(second.x+dx,second.y+dy),"P");
 const arena=Array.from({length:25},(_,y)=>Array.from({length:31},(_,x)=>x===0||x===30||y===0||y===24||((x===10||x===20)&&y<20)?"#":"."));
 arena[24][15]="D";const spawns=[];for(const [i,tier] of ["bronze","iron","steel"].entries())for(let j=0;j<3;j++)spawns.push({id:tier+"-knight-"+j,monster:tier+"_knight",x:5+i*10,y:4+j*5});
 const a=scene(w,KNIGHT_ARENA,"Willowfin Training Academy",arena.map(r=>r.join("")),{x:15,y:22},spawns);a.combatGround=true;
 const maze=makeMaze(),m=scene(w,HEDGE_MAZE,"Mole's Hedge Maze",maze.tiles,{x:1,y:23},[{id:"maze-mole",monster:"maze_mole",boss:true,x:21,y:21}]);m.dungeon=true;m.hedgeMaze=true;m.moleClearings=maze.clearings;
 for(const [s,p] of [[a,first],[m,second]]){w.interiors[s.id]=s;w.portals.push({...p,target:s.id,label:"Enter "+s.name});w.returnPoints[s.id]={x:p.x,y:p.y+1};w.objects.push({id:s.id+"-gate",type:s.hedgeMaze?"mole-cave":"knight-academy",x:p.x,y:p.y,name:s.name});}
 return {arena:a,maze:m};
}
export function resetMoleRun(g,createEnemies){const s=g.world.interiors[HEDGE_MAZE];s.enemies=createEnemies(s,g.world.monsters);g.dungeonLoot=[];g.dungeonRunRewards=[];g.dungeonCleared=false;g.dungeonRun=null;}
export function moleBurrow(g,e,time,canOccupy){
 if(e.monsterId!=="maze_mole"||e.hp<=0)return false;
 const s=g.scene,t=s.tileSize;
 if(e.burrow){if(time<e.burrow.end)return true;const p=e.burrow.target;e.x=e.homeX=(p.x+.5)*t;e.y=e.homeY=(p.y+.5)*t;e.burrow=null;e.alert=false;e.returning=false;e.attackAt=time+e.def.cooldown;e.nextBurrow=time+12000;e.regenCarry=0;g.notify("The mole surfaced elsewhere in the maze!");return true;}
 if(!e.alert)return false;if(!e.nextBurrow)e.nextBurrow=time+12000;
 if(time<e.nextBurrow)return false;
 const options=s.moleClearings.filter(p=>Math.hypot((p.x+.5)*t-e.x,(p.y+.5)*t-e.y)>t*5&&canOccupy(s,(p.x+.5)*t,(p.y+.5)*t,10));
 if(!options.length){e.nextBurrow=time+3000;return false;}
 const target=options[Math.floor(Math.random()*options.length)];e.burrow={start:time,end:time+1400,target};e.attackAnim=null;g.notify("The mole is digging! Follow it through the hedges.");return true;
}
// Exit direction within a room, actual farmhouse bearing outdoors.
export function homeVector(game){const w=game.world,s=game.scene,p=game.player,t=w.tileSize;if(s===w||s.id==="outside"){const h=w.houseReturn;return h?{dx:(h.x+.5)*t-p.x,dy:(h.y+.5)*t-p.y,label:"Home"}:null;}if(s.id==="house")return {dx:0,dy:0,label:"Home"};const portal=s.portals?.find(q=>q.target==="outside")??s.portals?.find(q=>/return|exit|leave|up/i.test(q.label??""))??s.portals?.[0];return portal?{dx:(portal.x+.5)*t-p.x,dy:(portal.y+.5)*t-p.y,label:"Exit toward home"}:null;}
export function rotateMapVector(v,yaw=0){if(!v)return null;const c=Math.cos(yaw),s=Math.sin(yaw);return {...v,dx:v.dx*c+v.dy*s,dy:-v.dx*s+v.dy*c};}
export function homeMapMarker(v,tileSize,scale,radius){if(!v)return null;const distance=Math.hypot(v.dx,v.dy),radiusPx=Math.min(radius,distance/tileSize*scale);return {distance,tiles:distance/tileSize,radius:radiusPx,onMap:distance/tileSize*scale<=radius};}
export function drawHomeArrow(c,v,x,y,r){if(!v)return;const d=Math.hypot(v.dx,v.dy);c.save();c.translate(x,y);if(d>1){const a=Math.atan2(v.dy,v.dx);c.translate(Math.cos(a)*r,Math.sin(a)*r);c.rotate(a);c.fillStyle="#ffdf72";c.strokeStyle="#26362a";c.lineWidth=2;c.beginPath();c.moveTo(10,0);c.lineTo(-7,-6);c.lineTo(-3,0);c.lineTo(-7,6);c.closePath();c.fill();c.stroke();}else{c.fillStyle="#ffdf72";c.font="bold 13px system-ui";c.textAlign="center";c.fillText("HOME",0,-10);}c.restore();}
