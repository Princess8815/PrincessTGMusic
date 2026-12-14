import assert from 'node:assert/strict';
import test from 'node:test';
import {makeRuneBoard, stepRuneBall, turnRuneRing, RUNE_RIM} from '../rpg/script/rune-focus-maze.js';

function steer(board,r,a,frames=340){
 const x=r*Math.cos(a),y=r*Math.sin(a),b=board.ball;
 for(let i=0;i<frames&&!board.sunk;i++){
  stepRuneBall(board,(x-b.x)*.09-b.vx*.019,(y-b.y)*.09-b.vy*.019);
 }
}
function tilt(board,x,y,frames=240){
 for(let i=0;i<frames;i++)stepRuneBall(board,x,y);
}

test('there are four cardinal entrances, with an increasing number of independent rings',()=>{
 const all=Array.from({length:4},(_,i)=>makeRuneBoard(i));
 assert.deepEqual(all.map(b=>b.side),['North','East','South','West']);
 assert.deepEqual(all.map(b=>b.rings.length),[3,4,5,6]);
 const b=all[0], old=b.rings.map(r=>r.turn), oldX=b.ball.x,oldY=b.ball.y;
 assert.ok(turnRuneRing(b,0,1));
 assert.deepEqual(b.rings.map(r=>r.turn),[(old[0]+1)%8,...old.slice(1)]);
 tilt(b,0,0);
 assert.deepEqual([b.ball.x,b.ball.y],[oldX,oldY],'rotation never advances a ball at rest');
 turnRuneRing(b,0,-1);
 assert.deepEqual(b.rings.map(r=>r.turn),old);
 assert.deepEqual(makeRuneBoard(0).rings.map(r=>r.turn),old);
});
test('stone walls block even sustained tilt; the rim keeps the ball in the maze',()=>{
 const b=makeRuneBoard(1);
 tilt(b,-1,0);
 assert.ok(b.ball.x>b.rings.at(-1).radius+8);
 tilt(b,1,0);
 assert.ok(b.ball.x<=RUNE_RIM);
 assert.ok(b.ball.x>190);
 assert.equal(b.sunk,false);
});
test('tilt gives a rolling ball momentum that decays on a level board',()=>{
 const b=makeRuneBoard(0);
 tilt(b,1,0,9);
 const x=b.ball.x,v=b.ball.vx;
 assert.ok(x>0&&v>0);
 tilt(b,0,0,12);
 assert.ok(b.ball.x>x);
 assert.ok(b.ball.vx>0&&b.ball.vx<v);
});
test('rotating a ring through the ball is prevented',()=>{
 const b=makeRuneBoard(0),r=b.rings.at(-1);
 const a=r.phase+r.turn*Math.PI/4;
 steer(b,r.radius,a);
 assert.ok(Math.abs(Math.hypot(b.ball.x,b.ball.y)-r.radius)<1);
 assert.equal(turnRuneRing(b,b.rings.length-1,1),false);
});
test('each stage can be rolled through its rotating gates into the center',()=>{
 for(let stage=0;stage<4;stage++){
  const b=makeRuneBoard(stage);
  for(let i=b.rings.length-1;i>=0;i--){
   const r=b.rings[i];
   // Clear the wall, open a nearby notch, align the marble tangentially, and roll across.
   while(r.turn!==0)assert.ok(turnRuneRing(b,i,1));
   const outer=i===b.rings.length-1?187:(r.radius+b.rings[i+1].radius)/2;
   const inner=i===0?22:(r.radius+b.rings[i-1].radius)/2;
   steer(b,outer,r.phase);
   steer(b,inner,r.phase);
   assert.ok(Math.abs(Math.hypot(b.ball.x,b.ball.y)-inner)<2,`round ${stage+1}, ring ${i+1}`);
  }
  steer(b,0,0);
  assert.equal(b.sunk,true);
 }
});
