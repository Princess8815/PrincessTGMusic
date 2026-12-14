import assert from 'node:assert/strict';
import test from 'node:test';
import {TAU, STOPS, EDGES, grooveCuts, cellPoint, makeRuneBoard, plateAngle, polar, stepRuneBall, turnRuneRing} from '../rpg/script/rune-focus-board.js';
import {commandPoints, planRuneBoard} from './helpers/rune-focus-solver.mjs';

function steer(board,r,a,frames=440){
 const [x,y]=polar(r,a),b=board.ball;
 for(let i=0;i<frames&&!board.sunk;i++){
  const dx=x-b.x,dy=y-b.y;
  if(Math.hypot(dx,dy)<.8&&Math.hypot(b.vx,b.vy)<9)return;
  stepRuneBall(board,dx*.14-b.vx*.018,dy*.14-b.vy*.018);
 }
 if(!board.sunk)assert.ok(Math.hypot(x-b.x,y-b.y)<1.4,`missed point r ${r} angle ${a}, got ${b.x},${b.y}`);
}

test('four cardinal entrances and exactly 25, 15, 5 unique detents, without moving the ball',()=>{
 const all=Array.from({length:4},(_,i)=>makeRuneBoard(i));
 assert.deepEqual(all.map(b=>b.side),['North','East','South','West']);
 for(const b of all)assert.deepEqual(b.rings.map(r=>r.stops),[25,15,5]);
 for(let j=0;j<3;j++){
  const b=makeRuneBoard(0), poses=new Set(), r=b.rings[j];
  const [x,y]=cellPoint(b,(j+1)%3,0,0);
  Object.assign(b.ball,{x,y,vx:55,vy:-10});
  for(let i=0;i<STOPS[j];i++){
   poses.add(r.turn);
   assert.ok(turnRuneRing(b,j,1));
   assert.deepEqual(b.ball,{x,y,vx:0,vy:0});
  }
  assert.equal(poses.size,STOPS[j]);
  assert.equal(r.turn,makeRuneBoard(0).rings[j].turn);
 }
});
test('each solid ring goes through a full revolution with its ball seated in the groove',()=>{
 for(let i=0;i<3;i++){
  const b=makeRuneBoard(0),r=b.rings[i],c=[0,0,8][i];
  const [x,y]=cellPoint(b,i,0,c),radius=Math.hypot(x,y);
  Object.assign(b.ball,{x,y});
  assert.ok(grooveCuts(b,i).length>=r.occupied.size);
  for(let t=0;t<r.stops;t++){
   assert.ok(turnRuneRing(b,i,1));
   const [wantX,wantY]=cellPoint(b,i,0,c);
   assert.ok(Math.hypot(b.ball.x-wantX,b.ball.y-wantY)<1e-7);
   assert.ok(Math.abs(Math.hypot(b.ball.x,b.ball.y)-radius)<1e-7);
  }
  assert.ok(Math.hypot(b.ball.x-x,b.ball.y-y)<1e-7);
 }
});
test('the ball pulls back to its own side before an adjacent shutter closes',()=>{
 const b=makeRuneBoard(0),a=plateAngle(b,0),r=b.rings[0];
 const [x,y]=polar(r.inner+1,a);
 Object.assign(b.ball,{x,y});
 assert.ok(turnRuneRing(b,1,1));
 assert.equal(b.motion.carries,false);
 assert.deepEqual(b.motion.start,{x,y});
 assert.ok(Math.hypot(b.ball.x,b.ball.y)>=r.inner+9);
 const seated={x:b.ball.x,y:b.ball.y};
 assert.ok(turnRuneRing(b,1,1));
 assert.deepEqual([b.ball.x,b.ball.y],[seated.x,seated.y]);
});
test('a turn carries the ball in the same corridor, even near a divider',()=>{
 const b=makeRuneBoard(0),a=plateAngle(b,0),r=b.rings[0];
 const [x,y]=polar((r.outer+r.mid)/2,a+2.5*TAU/12-.14);
 Object.assign(b.ball,{x,y});
 assert.ok(turnRuneRing(b,0,-1));
 const {seated,delta,carries}=b.motion;
 assert.equal(carries,true);
 const h=Math.atan2(seated.y,seated.x)+delta;
 const [wantX,wantY]=polar(Math.hypot(seated.x,seated.y),h);
 assert.ok(Math.hypot(b.ball.x-wantX,b.ball.y-wantY)<1e-7);
 assert.ok(Math.atan2(b.ball.y,b.ball.x)<plateAngle(b,0)+2.5*TAU/12);
});
test('gravity rolls independently of turning, walls block bad routes and the rim contains the ball',()=>{
 const b=makeRuneBoard(0);
 const startY=b.ball.y;
 for(let k=0;k<8;k++)stepRuneBall(b,0,1);
 assert.ok(b.ball.y>startY&&b.ball.vy>0);
 for(let k=0;k<400;k++)stepRuneBall(b,0,1);
 assert.ok(Math.hypot(b.ball.x,b.ball.y)>b.rings[0].inner+8,'the closed north seam stops the marble');
 for(let k=0;k<600;k++)stepRuneBall(b,0,-1);
 assert.ok(Math.hypot(b.ball.x,b.ball.y)<EDGES[0]);
 assert.ok(Math.hypot(b.ball.x,b.ball.y)>190);
 assert.equal(b.sunk,false);
});
for(let stage=0;stage<4;stage++)test(`ball ${stage+1}: genuine branches, a forced outward crossing and a playable physical route`,()=>{
 const b=makeRuneBoard(stage);
 const topology=planRuneBoard(b,{topological:true});
 const outward=topology.filter(a=>a.kind==='cross'&&a.next<a.i).length;
 assert.equal(outward,[2,2,3,4][stage]);
 const endpoints=b.rings.flatMap(r=>{
  const degree=Array(24).fill(0);
  for(const e of r.links)for(const c of e.split(':'))degree[+c]++;
  return degree.filter((d,c)=>d===1&&!(c<12?r.outward:r.inward).some(p=>p.sector===c%12));
 });
 assert.ok(endpoints.length>=3,'the layout contains actual non-gate dead ends');
 const switchbacks=topology.filter(a=>a.kind==='step'&&Math.floor(a.c/12)!==Math.floor(a.next/12)).length;
 assert.ok(switchbacks>=[10,10,12,20][stage],'fixed walls force lane changes');
 assert.throws(()=>planRuneBoard(b,{anyPreset:true}),/No reachable Rune Focus route/,'no fixed alignment solves this maze');
 const plan=planRuneBoard(b);
 assert.ok(plan.filter(a=>a.kind==='turn').length>=12);
 assert.ok(plan.slice(plan.findIndex(a=>a.kind==='cross')+1).filter(a=>a.kind==='turn').length>=5);
 for(const a of plan){
  try{
   if(a.kind==='turn')assert.ok(turnRuneRing(b,a.j,a.direction),'ball stayed parked');
   else for(const [r,theta] of commandPoints(b,a))steer(b,r,theta);
  }catch(e){e.message+=' during '+JSON.stringify(a);throw e;}
 }
 assert.equal(b.sunk,true);
});
