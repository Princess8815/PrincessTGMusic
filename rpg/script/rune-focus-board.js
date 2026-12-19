export const TAU=2*Math.PI, SECTORS=12, PITCH=TAU/SECTORS;
export const WALL=9, BALL=4.5, DT=1/120;
export const EDGES=[201,146,100,45];
export const STOPS=[25,15,5];
export const SIDES=['North','East','South','West'];
const entrance=[-Math.PI/2,0,Math.PI/2,Math.PI];
const portHalf=PITCH*.49;
const CLEAR=BALL+WALL/2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const wrap=(n,m=TAU)=>((n%m)+m)%m;
export const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const cell=s=>Number(s.slice(1))+(s[0]==='i'?SECTORS:0);
const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;

// Each plate has two walking lanes. Recipes carve adjacent cells out of the stone;
// everything else is a real wall, including the side branches that lead nowhere.
// Ports retain their key as the plate rotates. The seams only open for a pair.
const switchbackOuter=[
 'o0 i0 i1 o1 o2 i2 i3 o3',
 'i4 o4 o5 i5 i6 o6 o7 i7',
 'i8 o8 o9 i9 i10 o10 o11 i11',
];
const centerBridge={
 paths:['o3 i3 i4 i5 o5 o4','i3 i2 i1','o8 o9 i9 i10 o10 o11 o0 i0','o8 o7 i7 i6','i9 i8','o6'],
 outward:[3,4,6,8],inward:[0],
};
const doubleMiddle={
 paths:['o0 i0 i1 i2 o2 o1','o2 o3 i3','o5 o4 i4 i5 i6','o5 o6 o7 i7','i10 o10 o9 i9 i8','i10 i11 o11','o9 o8'],
 outward:[0,1,5],inward:[6,10,8],
};
const westMiddle={
 paths:['o0 i0 i1 i2 i3 o3 o2 o1','o4 o5 i5 i4','i5 i6 o6 o7 i7','i10 i11 o11 o10 o9 o8 i8','o9 i9'],
 outward:[0,1,5],inward:[6,10,8],
};
const eastOuter={
 paths:['o0 o1 i1 i2 o2 o3 i3','i1 i0','o0 o11 o10 i10 i11',
  'i4 i5 o5 o6 i6 i7 o7 o8 i8','i4 o4','i8 i9 o9'],
 inward:[[3,0],4,8,9],
};
const eastCenter={
 paths:['o0 i0 i1 i2 i3 o3 o2 o1','o3 o4 i4','o5 i5 i6 o6 o7 o8 i8 i9 o9 o10 i10 i11 o11','i8 i7'],
 outward:[0,1,[6,2]],inward:[11],
};
const switchesMiddle=[
 'o0 i0 i1 o1',
 'o2 i2 i3 o3',
 'o4 o5 i5 i4','i5 i6 o6',
 'i7 o7 o8 i8',
 'i9 o9 o10 i10 i11','o10 o11',
];
const switchesCenter=[
 'o0 i0 i1 o1',
 'o2 i2 i3 o3',
 'o4 i4 i5 o5 o6 i6 i7 o7 o8 i8 i9 o9 o10 i10 i11 o11',
];
// Ordered pairs assign a symbol to a gate separately from its bearing.
const specs=[
 [
  {paths:switchbackOuter,inward:[[3,0],[4,1],[7,2]]},
  doubleMiddle,centerBridge,
 ],
 [eastOuter,westMiddle,eastCenter],
 [
  {paths:switchbackOuter,inward:[[3,0],[4,1],[7,2]]},
  {paths:switchesMiddle,outward:[[0,0],[1,1],[6,2]],inward:[[5,0],[8,1],[7,2],[10,3],[9,4]]},
  {paths:switchesCenter,outward:[[0,0],[1,1],[2,2],[3,3],[6,4]],inward:[11]},
 ],
 [
  {paths:switchbackOuter,inward:[[3,0],[7,1],[4,2],[8,3],[11,4]]},
  {paths:switchesMiddle,outward:[[0,0],[1,1],[2,2],[3,3],[4,4]],inward:[[6,0],[8,1],[7,2],[9,3],[10,4]]},
  {paths:switchesCenter,outward:[[1,0],[0,1],[3,2],[2,3],[4,4]],inward:[11]},
 ],
];
const initial=[[0,5,4],[0,3,4],[0,5,4],[0,12,2]];
const flipped=[[false,true,false],[true,true,false],[false,true,false],[true,true,false]];
function plate(recipe,index,flipped,turn){
 const sign=flipped?-1:1;
 const translate=n=>Math.floor(n/SECTORS)*SECTORS+wrap(sign*(n%SECTORS),SECTORS);
 const links=new Set();
 for(const line of recipe.paths){
  const nodes=line.split(' ').map(name=>translate(cell(name)));
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i-1],b=nodes[i],d=wrap(a-b,SECTORS);
   if(!(Math.floor(a/SECTORS)===Math.floor(b/SECTORS)?d===1||d===SECTORS-1:!d))throw Error('nonadjacent Rune Focus passage: '+line);
   links.add(edgeKey(a,b));
  }
 }
 const occupied=new Set([...links].flatMap(pair=>pair.split(':').map(Number)));
 const ports=a=>(a??[]).map(s=>{
  const [sector,key]=Array.isArray(s)?s:[s,s%3];
  return {sector:wrap(sector*sign,SECTORS),key};
 });
 for(const p of ports(recipe.outward))occupied.add(p.sector);
 for(const p of ports(recipe.inward))occupied.add(p.sector+SECTORS);
 return {links,occupied,outward:ports(recipe.outward),inward:ports(recipe.inward),turn,stops:STOPS[index],
  outer:EDGES[index],inner:EDGES[index+1],mid:(EDGES[index]+EDGES[index+1])/2};
}
export const plateAngle=(board,i)=>board.base+board.rings[i].turn*TAU/board.rings[i].stops;
export function cellPoint(board,i,lane,sector){
 const r=board.rings[i], radius=lane?(r.mid+r.inner)/2:(r.outer+r.mid)/2;
 return polar(radius,plateAngle(board,i)+sector*PITCH);
}
export function makeRuneBoard(stage){
 const base=entrance[stage], rings=specs[stage].map((r,i)=>plate(r,i,flipped[stage][i],initial[stage][i]));
 const board={stage,side:SIDES[stage],base,rings,ball:{x:0,y:0,vx:0,vy:0},sunk:false};
 [board.ball.x,board.ball.y]=cellPoint(board,0,0,0);
 rebuild(board);return board;
}
export function portWindows(board,i,side,override){
 const a=override??plateAngle(board,i);
 return board.rings[i][side].map(({sector,key})=>({center:wrap(a+sector*PITCH),key,sector}));
}
function intervals(center){
 const lo=center-portHalf,hi=center+portHalf;
 return lo<0?[[0,hi],[lo+TAU,TAU]]:hi>TAU?[[lo,TAU],[0,hi-TAU]]:[[lo,hi]];
}
export function seamWindows(board,i,override=-1,angle=0){
 const center=j=>j===override?angle:undefined;
 const a=portWindows(board,i,'inward',center(i)), inner=i===2;
 if(inner)return a.flatMap(p=>intervals(p.center));
 const b=portWindows(board,i+1,'outward',center(i+1)), result=[];
 for(const p of a)for(const q of b)if(p.key===q.key){
  for(const x of intervals(p.center))for(const y of intervals(q.center)){
   const s=Math.max(x[0],y[0]),e=Math.min(x[1],y[1]);if(e>s+1e-8)result.push([s,e]);
  }
 }
 // A sliver is still a closed shutter, not an opening the marble looks
 // like it ought to fit through. Count visibility and collision the same way.
 const radius=board.rings[i].inner, min=2*Math.asin((CLEAR+.8)/radius);
 const windows=result.sort((a,b)=>a[0]-b[0]).reduce((out,[s,e])=>{
  if(out.length&&s<out.at(-1)[1]+1e-7)out.at(-1)[1]=Math.max(out.at(-1)[1],e);
  else out.push([s,e]);
  return out;
 },[]);
 const wraps=windows.length>1&&windows[0][0]===0&&windows.at(-1)[1]===TAU;
 return windows.filter(([s,e],j)=>
  (wraps&&(j===0||j===windows.length-1)?windows[0][1]+TAU-windows.at(-1)[0]:e-s)>=min);
}
// Geometry is shared by the display and collision model. Angle intervals are split
// at 0 only for bookkeeping. Contiguous wall chunks are joined around that seam.
function closedArcs(windows){
 const blocked=[];let cursor=0;
 for(const [s,e] of windows.slice().sort((a,b)=>a[0]-b[0])){
  if(s>cursor+1e-7)blocked.push([cursor,s]);
  cursor=Math.max(cursor,e);
 }
 if(cursor<TAU-1e-7)blocked.push([cursor,TAU]);
 if(blocked.length>1&&blocked[0][0]===0&&blocked.at(-1)[1]===TAU){
  const [s]=blocked.pop();blocked[0][0]=s-TAU;
 }
 return blocked;
}
const arc=(r,a,b)=>({r,a,b});
export function plateWalls(board,i,override){
 const ring=board.rings[i], start=override??plateAngle(board,i), shapes=[];
 for(let j=0;j<SECTORS;j++){
  const a=start+(j+.5)*PITCH,next=(j+1)%SECTORS;
  for(let lane=0;lane<2;lane++){
   const offset=lane*SECTORS;
   if(!ring.links.has(edgeKey(offset+j,offset+next))){
    const low=lane?ring.inner:ring.mid,high=lane?ring.mid:ring.outer;
    shapes.push({line:[...polar(low,a),...polar(high,a)]});
   }
  }
  if(!ring.links.has(edgeKey(j,j+SECTORS)))shapes.push(arc(ring.mid,a-PITCH,a));
 }
 return shapes;
}
export function seamWalls(board,i,override,angle){
 return closedArcs(seamWindows(board,i,override,angle)).map(([a,b])=>arc(board.rings[i].inner,a,b));
}
export function mazeShapes(board){
 return board.rings.map((_,i)=>({plate:plateWalls(board,i),seam:seamWalls(board,i)}));
}
function subdivide(shape){
 if(shape.line)return [shape.line];
 const {r,a,b}=shape,n=Math.ceil((b-a)*r/5);
 return Array.from({length:n},(_,j)=>[...polar(r,a+(b-a)*j/n),...polar(r,a+(b-a)*(j+1)/n)]);
}
function segments(shapes){
 return shapes.flatMap(subdivide);
}
function rebuild(board){
 board.walls=segments(mazeShapes(board).flatMap(({plate,seam})=>[...plate,...seam]));
 board.ringGrooves=board.rings.map((_,i)=>segments(grooveCuts(board,i)));
 board.grooves=[...board.ringGrooves.flat(),...board.rings.flatMap((_,i)=>segments(grooveBridges(board,i)))];
}
function nearest(x,y,[ax,ay,bx,by]){
 const dx=bx-ax,dy=by-ay;
 const denom=dx*dx+dy*dy;
 const t=denom>1e-10?clamp(((x-ax)*dx+(y-ay)*dy)/denom,0,1):0;
 return [x-ax-t*dx,y-ay-t*dy];
}
function obstructed(x,y,walls){
 return walls.some(s=>{const [dx,dy]=nearest(x,y,s);return dx*dx+dy*dy<(CLEAR+.15)**2;});
}
function locate(board,x,y){
 const r=Math.hypot(x,y),i=board.rings.findIndex(band=>r>=band.inner);
 if(i<0)return {i,c:0};
 const ring=board.rings[i],sector=Math.floor(wrap(Math.atan2(y,x)-plateAngle(board,i)+PITCH/2)/PITCH);
 return {i,c:sector+(r<ring.mid?SECTORS:0)};
}
function chamber(ring,first){
 const cells=new Set([first]),queue=[first];
 for(let at=0;at<queue.length;at++){
  const c=queue[at],sector=c%SECTORS,lane=c-sector;
  for(const n of [lane+wrap(sector-1,SECTORS),lane+wrap(sector+1,SECTORS),(c+SECTORS)%(2*SECTORS)]){
   if(!cells.has(n)&&ring.links.has(edgeKey(c,n))){cells.add(n);queue.push(n);}
  }
 }
 return cells;
}
export const GROOVE=17;
const CENTER_CLEAR=GROOVE/2-BALL-.15;
const shortAngle=(a)=>wrap(a+Math.PI)-Math.PI;
const centerline=(r,a,s,b)=>({line:[...polar(r,a),...polar(s,b)]});
function curve(r,a,b){
 const end=a+shortAngle(b-a);
 return {r,a:Math.min(a,end),b:Math.max(a,end)};
}
function laneRadius(ring,lane){return lane?(ring.inner+ring.mid)/2:(ring.outer+ring.mid)/2;}
// A ring's groove is a connected network of swept channels cut into a solid
// plate. Cell walls are still the stops; open cell interiors are no longer
// all playable surface. Rendering and marble motion share these centerlines.
export function grooveCuts(board,i){
 const ring=board.rings[i],base=plateAngle(board,i),out=[];
 for(const e of ring.links){
  const [u,v]=e.split(':').map(Number),lu=Number(u>=SECTORS),lv=Number(v>=SECTORS);
  const a=base+(u%SECTORS)*PITCH,b=base+(v%SECTORS)*PITCH;
  const r=laneRadius(ring,lu),s=laneRadius(ring,lv);
  out.push(lu===lv?curve(r,a,b):centerline(r,a,s,b));
 }
 for(const side of ['outward','inward'])for(const p of portWindows(board,i,side)){
  const inward=side==='inward';
  out.push(centerline(laneRadius(ring,inward),p.center,inward?ring.inner:ring.outer,p.center));
 }
 return out;
}
export function grooveBridges(board,i){
 const r=board.rings[i],from=laneRadius(r,1),out=[];
 for(const p of portWindows(board,i,'inward')){
  if(i===2){out.push(centerline(from,p.center,18,p.center));continue;}
  const to=laneRadius(board.rings[i+1],0);
  for(const q of portWindows(board,i+1,'outward')){
   if(p.key!==q.key)continue;
   const diff=shortAngle(q.center-p.center);
   if(2*portHalf-Math.abs(diff)<2*Math.asin((CLEAR+.8)/r.inner))continue;
   const a=p.center+diff/2;
   if(Math.abs(diff)>1e-7)out.push(curve(from,p.center,a),curve(to,a,q.center));
   out.push(centerline(from,a,to,a));
  }
 }
 return out;
}
function nearestGroove(x,y,grooves){
 let hit=null,d2=Infinity;
 for(const seg of grooves){
  const [dx,dy]=nearest(x,y,seg),d=dx*dx+dy*dy;
  if(d<d2){d2=d;hit={dx,dy,d2};}
 }
 return hit;
}
function seat(board,home){
 const b=board.ball,{i,c}=home,margin=CLEAR+1;
 if(i<0){
  const scale=Math.min(1,(EDGES.at(-1)-margin)/Math.max(1,Math.hypot(b.x,b.y)));
  b.x*=scale;b.y*=scale;return;
 }
 const ring=board.rings[i],cells=chamber(ring,c);
 const oldAngle=Math.atan2(b.y,b.x),oldR=Math.hypot(b.x,b.y);
 if(oldR>=ring.inner+margin&&oldR<=ring.outer-margin&&!obstructed(b.x,b.y,board.walls)&&
  nearestGroove(b.x,b.y,board.ringGrooves[i])?.d2<=CENTER_CLEAR**2)return;
 let best=null,dist=Infinity;
 for(const cell of cells){
  const lane=cell>=SECTORS, a=plateAngle(board,i)+(cell%SECTORS)*PITCH;
  const lo=lane?ring.inner:ring.mid,hi=lane?ring.mid:ring.outer;
  const pass=ring.links.has(edgeKey(cell,(cell+SECTORS)%(2*SECTORS)));
  const low=lo+(!lane&&pass?0:margin),high=hi-(lane&&pass?0:margin);
  for(const r of [clamp(oldR,low,high),(low+high)/2,low,high]){
   const maxAngle=Math.max(0,PITCH/2-Math.asin(margin/r)),desired=wrap(oldAngle-a+Math.PI)-Math.PI;
   for(const offset of [clamp(desired,-maxAngle,maxAngle),0,-maxAngle,maxAngle]){
    const [x,y]=polar(r,a+offset),d=(b.x-x)**2+(b.y-y)**2;
    if(d>=dist||obstructed(x,y,board.walls)||nearestGroove(x,y,board.ringGrooves[i])?.d2>CENTER_CLEAR**2)continue;
    best=[x,y];dist=d;
   }
  }
 }
 [b.x,b.y]=best??cellPoint(board,i,c>=SECTORS,c%SECTORS);
}
export function turnRuneRing(board,i,direction){
 const ring=board.rings[i];if(!ring||board.sunk)return false;
 const b=board.ball,start={x:b.x,y:b.y}, home=locate(board,b.x,b.y),r=Math.hypot(b.x,b.y);
 const carries=home.i===i,sign=direction<0?-1:1,delta=sign*TAU/ring.stops;
 const touches=(home.i===i-1&&home.i>=0&&r<ring.outer+CLEAR+1)||
  (home.i===i+1&&r>ring.inner-CLEAR-1)||(i===2&&home.i<0);
 // Clear the seam on the side the marble is already on before rotating.
 // Once seated, the marble and occupied plate move as a rigid assembly.
 if(carries||touches)seat(board,home);
 const seated={x:b.x,y:b.y};
 if(carries){
  const co=Math.cos(delta),si=Math.sin(delta);
  b.x=seated.x*co-seated.y*si;b.y=seated.x*si+seated.y*co;
 }
 b.vx=b.vy=0;
 board.motion={start,seated,carries,delta};
 ring.turn=wrap(ring.turn+sign,ring.stops);
 rebuild(board);return true;
}
function collide(b,s){
 const [ax,ay,bx,by]=s;
 if(b.x<Math.min(ax,bx)-CLEAR||b.x>Math.max(ax,bx)+CLEAR||b.y<Math.min(ay,by)-CLEAR||b.y>Math.max(ay,by)+CLEAR)return;
 const [x,y]=nearest(b.x,b.y,s),d2=x*x+y*y;
 if(d2>=CLEAR*CLEAR)return;
 const d=Math.sqrt(d2),l=Math.hypot(bx-ax,by-ay),nx=d>1e-7?x/d:-(by-ay)/l,ny=d>1e-7?y/d:(bx-ax)/l;
 b.x+=nx*(CLEAR-d);b.y+=ny*(CLEAR-d);
 const speed=b.vx*nx+b.vy*ny;
 if(speed<0){b.vx-=1.06*speed*nx;b.vy-=1.06*speed*ny;}
}
export function stepRuneBall(board,tx,ty){
 if(board.sunk)return;
 const b=board.ball,scale=Math.max(1,Math.hypot(tx,ty));
 if(!tx&&!ty){b.vx=b.vy=0;return;}
 b.vx=(b.vx+590*tx/scale*DT)*.973;
 b.vy=(b.vy+590*ty/scale*DT)*.973;
 const speed=Math.hypot(b.vx,b.vy);
 if(speed>124){b.vx*=124/speed;b.vy*=124/speed;}
 b.x+=b.vx*DT;b.y+=b.vy*DT;
 for(let pass=0;pass<3;pass++){
  for(const s of board.walls)collide(b,s);
  const radius=Math.hypot(b.x,b.y),max=EDGES[0]-BALL-WALL/2;
  if(radius>max){
   const nx=b.x/radius,ny=b.y/radius,v=b.vx*nx+b.vy*ny;
   b.x=nx*max;b.y=ny*max;
   if(v>0){b.vx-=v*nx;b.vy-=v*ny;}
  }
 }
 const r=Math.hypot(b.x,b.y);
 if(r>EDGES.at(-1)-CLEAR-1){
  const nearest=nearestGroove(b.x,b.y,board.grooves);
  if(nearest&&nearest.d2>CENTER_CLEAR**2){
   const length=Math.sqrt(nearest.d2),nx=nearest.dx/length,ny=nearest.dy/length;
   b.x-=nx*(length-CENTER_CLEAR);b.y-=ny*(length-CENTER_CLEAR);
   const out=b.vx*nx+b.vy*ny;
   if(out>0){b.vx-=out*nx;b.vy-=out*ny;}
  }
 }
 if(Math.hypot(b.x,b.y)<12){board.sunk=true;b.vx=b.vy=0;}
}
