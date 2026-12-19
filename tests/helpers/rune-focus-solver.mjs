import {TAU, STOPS, PITCH, SECTORS, EDGES, WALL, BALL, plateAngle, wrap} from '../../rpg/script/rune-focus-board.js';
const CELLS=SECTORS*2,mod=(n)=>wrap(n+Math.PI)-Math.PI;
const key=(a,b)=>a<b?a+':'+b:b+':'+a;
const signed=(n,m)=>((n%m)+m)%m;

function adjacent(board,i,c){
 const lane=Math.floor(c/SECTORS),sector=c%SECTORS;
 return [lane*SECTORS+signed(sector-1,SECTORS),lane*SECTORS+(sector+1)%SECTORS,(1-lane)*SECTORS+sector]
  .filter(n=>board.rings[i].links.has(key(c,n)));
}
// Enumerate reachable cell centers and detents without ever moving a wall through
// the ball. Crossings need enough geometric overlap, not just matching symbols.
export function planRuneBoard(board,{topological=false,anyPreset=false}={}){
 const enc=(i,c,t)=>((((t[0]*STOPS[1]+t[1])*STOPS[2]+t[2])*3+i)*CELLS+c);
 const unpack=n=>{
  const c=n%CELLS,i=Math.floor(n/CELLS)%3,u=Math.floor(n/CELLS/3);
  return [i,c,[Math.floor(u/STOPS[2]/STOPS[1]),Math.floor(u/STOPS[2])%STOPS[1],u%STOPS[2]]];
 };
 const start=enc(0,0,topological?[0,0,0]:board.rings.map(r=>r.turn)),Q=[start];
 if(anyPreset){
  Q.length=0;
  for(let a=0;a<STOPS[0];a++)for(let b=0;b<STOPS[1];b++)for(let c=0;c<STOPS[2];c++)Q.push(enc(0,0,[a,b,c]));
 }
 const prior=new Map(Q.map(n=>[n,null]));
 const pathTo=(end,last)=>{
  const out=[last];let s=end;
  while(prior.get(s)){const [p,a]=prior.get(s);out.push(a);s=p;}
  return out.reverse();
 };
 for(let scan=0;scan<Q.length;scan++){
  const at=Q[scan], [i,c,t]=unpack(at),lane=Math.floor(c/SECTORS),sector=c%SECTORS;
  const push=(j,n,ts,a)=>{
   const dst=enc(j,n,ts);
   if(!prior.has(dst)){prior.set(dst,[at,a]);Q.push(dst);}
  };
  for(const next of adjacent(board,i,c))push(i,next,t,{kind:'step',i,c,next});
  if(!topological&&!anyPreset)for(let j=0;j<3;j++)if(j!==i)for(const direction of [-1,1]){
   const turns=t.slice();turns[j]=signed(turns[j]+direction,STOPS[j]);
   push(i,c,turns,{kind:'turn',j,direction});
  }
  if(i===2&&lane===1&&board.rings[i].inward.some(p=>p.sector===sector))return pathTo(at,{kind:'sink',i,c});
  const next=i+(lane?1:-1);
  if(next<0||next>2)continue;
  const r=EDGES[lane?i+1:i];
  const p=board.rings[i][lane?'inward':'outward'].find(p=>p.sector===sector);
  if(!p)continue;
  const a=board.base+t[i]*TAU/STOPS[i]+sector*PITCH;
  for(const q of board.rings[next][lane?'outward':'inward'])if(q.key===p.key){
   const b=board.base+t[next]*TAU/STOPS[next]+q.sector*PITCH, d=mod(b-a);
   if(!topological&&Math.abs(d)>.98*PITCH-2*(BALL+WALL/2+1)/r)continue;
   push(next,(1-lane)*SECTORS+q.sector,t,{kind:'cross',i,c,next,sector:q.sector,angle:a+d/2});
  }
 }
 throw Error('No reachable Rune Focus route');
}
export function commandPoints(board,action){
 const {c,i}=action,a=plateAngle(board,i)+(c%SECTORS)*PITCH,r=board.rings[i],lane=Math.floor(c/SECTORS);
 const center=(ring,l)=>l?(ring.inner+ring.mid)/2:(ring.mid+ring.outer)/2;
 const radius=center(r,lane);
 if(action.kind==='sink')return [[10,a]];
 if(action.kind==='cross')return [[radius,action.angle],[center(board.rings[action.next],1-lane),action.angle],[center(board.rings[action.next],1-lane),plateAngle(board,action.next)+action.sector*PITCH]];
 const angle=plateAngle(board,i)+(action.next%SECTORS)*PITCH;
 return c%SECTORS===action.next%SECTORS?[[center(r,1-lane),a]]:
 [1/3,2/3,1].map(f=>[radius,a+mod(angle-a)*f]);
}
