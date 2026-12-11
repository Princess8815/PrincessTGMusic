// Pacolotl: connected mazes, buffered tile steering, three lives and independent fish movement.
export const PAC_MAPS=["Coral Gardens","Sunken Ruins","Kelp Forest","Pearl Caves","Ocean Labyrinth","Bubble Reef"];
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],same=(a,b)=>a[0]===b[0]&&a[1]===b[1],key=(x,y)=>y*21+x;
export function makePacMap(level=0){
 let seed=(0x91a7+level*7919)>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const grid=Array.from({length:13},()=>Array(21).fill(true)),stack=[[1,1]];grid[1][1]=false;
 while(stack.length){const [x,y]=stack.at(-1),options=dirs.map(([dx,dy])=>[x+2*dx,y+2*dy]).filter(([a,b])=>a>=1&&a<=19&&b>=1&&b<=11&&grid[b][a]);
 if(!options.length){stack.pop();continue;}const [a,b]=options[Math.floor(random()*options.length)];grid[(y+b)/2][(x+a)/2]=false;grid[b][a]=false;stack.push([a,b]);}
 // Open additional passages to make loops and alternate routes for escapes.
 for(let y=1;y<12;y++)for(let x=1;x<20;x++)if(grid[y][x]&&((x%2===0&&y%2===1)||(y%2===0&&x%2===1))&&random()<.48)grid[y][x]=false;
 return grid;
}
export function pacWall(s,x,y){return s.maze?.[y]?.[x]!==false;}
const spawns=[[19,11],[19,1],[1,11]];
function resetActors(s){s.cell=[1,1];s.prevCell=s.cell.slice();s.dir=[0,0];s.want=[0,0];s.step=0;s.fishStep=0;s.power=0;s.fish=spawns.map(([x,y],i)=>({x,y,px:x,py:y,dx:-1,dy:0,kind:i,hidden:0}));}
export function pacLevel(s,level=0){s.pacLevel=level;s.maze=makePacMap(level);resetActors(s);s.dots=[];for(let y=1;y<12;y++)for(let x=1;x<20;x++)if(!pacWall(s,x,y)&&!(x===1&&y===1))s.dots.push({x,y,big:(x===19&&(y===1||y===11))||(x===1&&y===11)||(x===9&&y===5)});s.pause=1;s.invincible=2.5;s.pacMessage=level?"NEXT MAZE":"READY";}
export function initPac(s){s.lives=3;pacLevel(s,0);}
export function steerPac(s,x,y){if(!s||s.lives<=0||(!x&&!y))return;s.want=Math.abs(x)>Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)];}
export function pacStick(s,x,y){if(!s)return;const magnitude=Math.max(Math.abs(x),Math.abs(y));if(magnitude<.30){s.stickDir=null;return;}if(magnitude<.58)return;const axis=Math.abs(x)>Math.abs(y)?0:1;if(s.stickDir!=null&&axis!==s.stickDir&&Math.abs(axis===0?x:y)<Math.abs(axis===0?y:x)+.18)return;s.stickDir=axis;steerPac(s,axis===0?x:0,axis===1?y:0);}
function distances(s){const d=new Map([[key(...s.cell),0]]),q=[s.cell];for(let i=0;i<q.length;i++){const [x,y]=q[i],n=d.get(key(x,y))+1;for(const [dx,dy] of dirs){const a=x+dx,b=y+dy,k=key(a,b);if(!pacWall(s,a,b)&&!d.has(k)){d.set(k,n);q.push([a,b]);}}}return d;}
function contact(s){for(const f of s.fish){if(f.hidden>0||f.x!==s.cell[0]||f.y!==s.cell[1])continue;if(s.power>0){s.score+=200;f.hidden=3;[f.x,f.y]=spawns[f.kind];f.px=f.x;f.py=f.y;}else if(s.invincible<=0){s.lives=Math.max(0,s.lives-1);if(!s.lives){s.pacMessage="GAME OVER";return true;}resetActors(s);s.pause=1.1;s.invincible=3;s.pacMessage="LIFE LOST";return false;}}return false;}
export function tickPac(s,dt,random=Math.random){
 if(s.lives<=0)return true;
 if(s.pause>0){s.pause=Math.max(0,s.pause-dt);return false;}s.pacMessage="";s.invincible=Math.max(0,s.invincible-dt);s.power=Math.max(0,s.power-dt);for(const f of s.fish)f.hidden=Math.max(0,f.hidden-dt);
 const playerInterval=.22,fishInterval=Math.max(.255,.36-s.pacLevel*.009);s.step+=dt;s.fishStep+=dt;
 if(s.step>=playerInterval){s.step-=playerInterval;const [x,y]=s.cell;const can=([dx,dy])=>!pacWall(s,x+dx,y+dy);if(can(s.want)&&(s.want[0]||s.want[1]))s.dir=s.want.slice();s.prevCell=s.cell.slice();if(can(s.dir))s.cell=[x+s.dir[0],y+s.dir[1]];const coin=s.dots.find(v=>v.x===s.cell[0]&&v.y===s.cell[1]);if(coin){s.dots.splice(s.dots.indexOf(coin),1);s.score+=coin.big?50:10;if(coin.big)s.power=7;}if(contact(s))return true;if(s.pause>0)return false;}
 if(s.fishStep>=fishInterval){s.fishStep-=fishInterval;const d=distances(s);for(const f of s.fish){if(f.hidden>0)continue;const opts=dirs.map(([dx,dy])=>({x:f.x+dx,y:f.y+dy,dx,dy})).filter(v=>!pacWall(s,v.x,v.y));opts.sort((a,b)=>((d.get(key(a.x,a.y))??999)-(d.get(key(b.x,b.y))??999))*(s.power?-1:1));const next=opts.length?(random()<.20?opts[Math.floor(random()*opts.length)]:opts[0]):null;f.px=f.x;f.py=f.y;if(next)Object.assign(f,next);}if(contact(s))return true;if(s.pause>0)return false;}
 if(!s.dots.length){s.score+=100;pacLevel(s,s.pacLevel+1);}return false;
}
export function drawPac(c,s,finished=false){
 const x0=40,y0=28,a=32,colors=["#245f8a","#69568e","#237963","#8b6044","#36569c","#406c83"],wall=colors[(s.pacLevel??0)%colors.length];
 c.fillStyle="#102439";c.fillRect(0,0,720,440);
 for(let y=0;y<13;y++)for(let x=0;x<21;x++)if(pacWall(s,x,y)){c.fillStyle=wall;c.fillRect(24+x*a,12+y*a,a-2,a-2);}
 const circ=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 for(const q of s.dots)circ(x0+q.x*a,y0+q.y*a,q.big?8:3,q.big?"#ffe98e":"#ffce69");
 for(const f of s.fish){if(f.hidden>0)continue;const t=Math.min(1,(s.fishStep??.36)/Math.max(.255,.36-(s.pacLevel??0)*.009)),x=x0+((f.px??f.x)+(f.x-(f.px??f.x))*t)*a,y=y0+((f.py??f.y)+(f.y-(f.py??f.y))*t)*a;
 c.save();c.translate(x,y);c.rotate(Math.atan2(f.dy??0,f.dx??1));const col=s.power>0?"#79cfff":["#ed715e","#e3b44b","#b88ce5"][f.kind??0];c.fillStyle=col;c.beginPath();c.moveTo(-9,0);c.lineTo(-19,-10);c.lineTo(-17,10);c.closePath();c.fill();c.beginPath();c.ellipse(1,0,14,9,0,0,Math.PI*2);c.fill();c.fillStyle=s.power?"#b9edff":"#f7c3a0";c.beginPath();c.moveTo(-4,-7);c.lineTo(0,-15);c.lineTo(7,-6);c.closePath();c.fill();circ(8,-2,3,"#fff");circ(9,-2,1.5,"#16263c");c.strokeStyle="#26364a";c.lineWidth=1.5;c.beginPath();c.arc(1,0,5,-1.0,1.0);c.stroke();c.restore();}
 const t=Math.min(1,(s.step??.22)/.22),p=s.prevCell??s.cell,x=x0+(p[0]+(s.cell[0]-p[0])*t)*a,y=y0+(p[1]+(s.cell[1]-p[1])*t)*a;
 if(!(s.invincible>0&&!s.pause&&Math.floor(s.invincible*8)%2)){c.save();c.translate(x,y);c.fillStyle="#ec75a8";for(const side of [-1,1])for(let i=-1;i<=1;i++){c.beginPath();c.ellipse(side*13,i*6,7,3,side*i*.35,0,Math.PI*2);c.fill();}c.fillStyle="#ffb2cf";c.beginPath();c.ellipse(0,0,12,10,0,0,Math.PI*2);c.fill();circ(-4,-2,2,"#243043");circ(4,-2,2,"#243043");c.restore();}
 if(finished||s.pause>0){c.fillStyle="#102033e8";c.fillRect(125,182,470,70);c.fillStyle="#ffe9ac";c.font="bold 31px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(finished?"GAME OVER":s.pacMessage||"READY",360,217);}
}
