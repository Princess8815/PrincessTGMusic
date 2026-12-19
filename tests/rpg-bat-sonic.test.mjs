import test from "node:test";
import assert from "node:assert/strict";
import {BLAST_CHARGE_MS,BLAST_LOCK_MS,BLAST_MAX_HIT,BLAST_RECOVERY_MS,BLAST_TURN_RATE,SONIC_RANGE,clearSonic,sonicBlastHit,tickSonicBat,tickSonicEffects,turnSonicAngle} from "../rpg/script/bat-sonic.js";

function setup(x=160,y=0) {
 const warnings=[],sounds=[],hits=[];
 const e={id:"boss",modelId:"bat_matriarch",boss:true,alert:true,hp:250,x:0,y:0,facingAngle:0,sonicBlastAt:0,def:{maxHit:3,cooldown:2400}};
 const g={scene:{tileSize:48,enemies:[e]},player:{x,y,radius:10},notify:m=>warnings.push(m),audio:{playEffect:m=>sounds.push(m)}};
 const damage=(n,style)=>{hits.push([n,style]);return false;};
 return {e,g,warnings,sounds,hits,damage};
}
const open=()=>true;
function nearly(a,b){assert.ok(Math.abs(a-b)<1e-9,`${a} differs from ${b}`);}

test("Matriarch turns a little faster but commits the blast heading for a last-second dodge",()=>{
 const {e,g,warnings,hits,damage}=setup();
 const begin=1000,end=begin+BLAST_CHARGE_MS,lock=end-BLAST_LOCK_MS;
 assert.equal(tickSonicBat(g,e,begin,0,open,null,damage),true);
 assert.equal(e.sonicCast.lockAt,lock);
 assert.equal(e.sonicCast.length,SONIC_RANGE*48);
 assert.equal(warnings.length,1);
 g.player.y=160;
 tickSonicBat(g,e,begin+100,.1,open,null,damage);
 nearly(e.facingAngle,BLAST_TURN_RATE*.1);
 const prior=e.facingAngle;
 // Only the part of a simulation tick before the commitment may steer.
 tickSonicBat(g,e,lock+30,.08,open,null,damage);
 nearly(e.facingAngle,prior+BLAST_TURN_RATE*.05);
 const locked=e.facingAngle;
 g.player.y=-160;
 tickSonicBat(g,e,end-40,.1,open,null,damage);
 nearly(e.facingAngle,locked);
 tickSonicBat(g,e,end,.04,open,null,damage);
 assert.deepEqual(hits,[]);
 nearly(g.scene.sonicEffects[0].angle,locked);
 assert.equal(e.sonicCast,undefined);
 assert.equal(tickSonicBat(g,e,end+BLAST_RECOVERY_MS-1,.05,open,null,damage),true);
 assert.equal(tickSonicBat(g,e,end+BLAST_RECOVERY_MS,.001,open,null,damage),false);
});

test("the visible lane stops at walls and the damage cap remains unchanged",()=>{
 const wall=(_scene,x)=>x<96;
 const {e,g,hits,damage}=setup(150);
 tickSonicBat(g,e,0,0,wall,null,damage);
 assert.ok(e.sonicCast.length<96);
 const shown=e.sonicCast.length;
 tickSonicBat(g,e,BLAST_CHARGE_MS,0,wall,null,damage,()=>.99999);
 assert.equal(g.scene.sonicEffects[0].length,shown);
 assert.deepEqual(hits,[]);
 const other=setup(75);
 tickSonicBat(other.g,other.e,0,0,wall,null,other.damage);
 tickSonicBat(other.g,other.e,BLAST_CHARGE_MS,0,wall,null,other.damage,()=>.99999);
 assert.deepEqual(other.hits,[[BLAST_MAX_HIT,"magic"]]);
 assert.equal(sonicBlastHit(e,{x:40,y:42,radius:10},0,48),false);
 assert.equal(sonicBlastHit(e,{x:40,y:41,radius:10},0,48),true);
});

test("travelling waves and encounter cleanup still work",()=>{
 const {e,g,hits,damage}=setup(72);
 e.sonicBlastAt=10000;e.sonicWaveAt=0;
 assert.equal(tickSonicBat(g,e,10,0,open,null,damage),false);
 assert.equal(g.scene.sonicEffects[0].kind,"wave");
 tickSonicEffects(g,10,.21,open,damage,()=>.9999);
 assert.deepEqual(hits,[[6,"ranged"]]);
 assert.deepEqual(g.scene.sonicEffects,[]);
 e.sonicRecoverUntil=99;
 clearSonic(g.scene,e);
 assert.equal(e.sonicRecoverUntil,undefined);
 assert.equal(e.sonicBlastAt,undefined);
 assert.ok(turnSonicAngle(Math.PI-.01,-Math.PI+.03,.01)>0);
});
