import test from 'node:test';
import assert from 'node:assert/strict';
import {COURSES,courseSkills,check,makeQuestion,MISSIONS,QUESTIONS} from '../script/academy-content.mjs';
import {blank,restore,resources,workshop,start,posed,answer,advance,collect,skillRecord,unitStart,unitReady,bossKey,finalReady,mastery,MAX_FOCUS} from '../script/academy-model.mjs';
test('all curricula and generated question templates are finite and scored correctly',()=>{
 assert.deepEqual(COURSES.map(x=>x.title),['Intermediate Algebra','Trigonometry','College Algebra','Calculus']);
 let count=0;for(let ci=0;ci<COURSES.length;ci++){const skills=courseSkills(ci);assert.ok(skills.length>=32);for(let si=0;si<skills.length;si++)for(let mi=0;mi<MISSIONS;mi++)for(let qi=0;qi<QUESTIONS;qi++){const q=makeQuestion(ci,si,mi,qi,20);assert.ok(q.prompt&&q.lesson&&q.solution);assert.ok(check(q,q.answer));if(q.choices){assert.ok(q.choices.includes(q.answer));assert.ok(q.choices.length>=2)}else assert.ok(Number.isFinite(q.answer));count++}}
 assert.equal(count,34400);
});
test('complete every course, region mission chain, guardians, and final',()=>{
 let solved=0;
 for(let ci=0;ci<4;ci++){let s=blank(1000),skills=courseSkills(ci);for(let ui=0;ui<COURSES[ci].units.length;ui++){
 for(let k=0;k<COURSES[ci].units[ui].skills.length;k++){let si=unitStart(ci,ui)+k;for(let mi=0;mi<MISSIONS;mi++){assert.ok(start(s,'skill',ci,si,mi,ui,2000));for(let qi=0;qi<QUESTIONS;qi++){const item=posed(s);assert.ok(answer(s,item.answer,false,3000).ok);advance(s);solved++}assert.equal(skillRecord(s,ci,si).clears,mi+1)}}
 assert.ok(unitReady(s,ci,ui));assert.ok(start(s,'boss',ci,unitStart(ci,ui),8,ui,4000));for(let qi=0;qi<24;qi++){assert.ok(answer(s,posed(s).answer,false,5000).ok);advance(s);solved++}assert.ok(s.bosses[bossKey(ci,ui)]);
 }assert.ok(finalReady(s,ci));assert.ok(start(s,'final',ci,0,0,0,6000));for(let qi=0;qi<40;qi++){assert.ok(answer(s,posed(s).answer,false,7000).ok);advance(s);solved++}
 assert.ok(s.bosses[bossKey(ci,COURSES[ci].units.length)]);assert.equal(mastery(restore(JSON.parse(JSON.stringify(s)),8000),ci),skills.length*MISSIONS);
 }assert.equal(solved,35592);
});
test('incorrect attempts, hints, locked missions, and save/resume',()=>{
 let s=blank(1000);assert.equal(start(s,'skill',0,4,0),false);assert.equal(start(s,'boss',0,0,8,0),false);assert.ok(start(s,'skill',0,0,0,0,1001));const item=posed(s);
 assert.ok(answer(s,String(item.answer+1),false,1001).retry);assert.ok(restore(JSON.parse(JSON.stringify(s)),1002).run.attempted);assert.equal(answer(s,item.answer,false,1003).independent,false);
 advance(s);let copy=restore(JSON.parse(JSON.stringify(s)),1004);assert.equal(copy.run.index,1);assert.deepEqual(posed(copy),posed(s));copy.run.hint=2;assert.equal(answer(copy,posed(copy).answer,false,1004).independent,false);
 assert.equal(check({answer:.5},'1/2'),true);assert.equal(check({answer:0},''),false);assert.equal(check({answer:5},'2/0'),false);
});
test('resource management, offline recovery, caps, and spend safely',()=>{
 let s=blank(1000);s.focus=0;resources(s,301000);assert.equal(s.focus,5);assert.equal(s.food,11);assert.equal(s.materials,9);assert.equal(workshop(s,0),false);s.coins=100;assert.ok(workshop(s,0));assert.equal(s.buildings[0],1);assert.equal(s.coins,70);
 const food=s.food;resources(s,601000);assert.equal(s.food,food+2);resources(s,50000000);assert.equal(s.focus,MAX_FOCUS);assert.ok(s.food<1000);assert.equal(restore(JSON.parse(JSON.stringify(s)),50000000).buildings[0],1);
});
test('review problem stays stable after recording answer',()=>{
 const s=blank(1000);s.records['0:0']={clears:1,seen:2,correct:1,attempts:1};s.records['0:1']={clears:1,seen:2,correct:1,attempts:1};s.mistakes['0:0']=1;s.mistakes['0:1']=1;assert.ok(start(s,'review',0,0,0,0,1000));const item=posed(s);answer(s,item.answer,false,1000);assert.deepEqual(posed(s),item);
});

test('expedition reward is optional, saved, and collected once',()=>{let s=blank(1000);start(s,'skill',0,0,0,0,1000);for(let i=0;i<4;i++){answer(s,posed(s).answer,false,1000);advance(s)}answer(s,posed(s).answer,false,1000);assert.ok(s.run.reward);s=restore(JSON.parse(JSON.stringify(s)),1000);const before=s.coins;assert.ok(collect(s,'coins'));assert.equal(s.coins,before+6);assert.equal(collect(s,'coins'),false);advance(s);assert.equal(s.run.reward,false)});
