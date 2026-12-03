import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {LESSONS,OPERATIONS} from "../../../script/javascript-curriculum.mjs";
import {previewDocument} from "../../../script/javascript-playground.mjs";
import {initialState,applyAction,makeChallenge,scientificValue,matches,publicState,javascriptSchoolWithStorage} from "../javascript-school.mjs";
globalThis.crypto??=webcrypto;
const passLessons=()=>LESSONS.reduce((s,l,i)=>applyAction(s,{action:"quiz",lesson:i,answers:l.questions.map(q=>q[2])}),initialState());
test("lessons gate progression and project",()=>{
 assert.throws(()=>applyAction(initialState(),{action:"quiz",lesson:1,answers:[0,0,0,0]}),/preceding/);
 const wrong=LESSONS[0].questions.map(q=>(q[2]+1)%4);
 const state=applyAction(initialState(),{action:"quiz",lesson:0,answers:wrong});
 assert.equal(state.scores[0],0);assert.throws(()=>applyAction(state,{action:"project-start"}),/practice/);
 assert.ok(passLessons().scores.every(x=>x===100));
});
test("calculator checks every operation and invalid domains",()=>{
 const cases=makeChallenge();assert.deepEqual(new Set(cases.map(c=>c.op)),new Set(OPERATIONS));
 for(const c of cases)assert.ok(matches(scientificValue(c),String(scientificValue(c))));
 assert.equal(scientificValue({op:"tan",a:"90",b:"",mode:"deg"}),"Error");
 assert.equal(scientificValue({op:"factorial",a:"0",b:"",mode:"deg"}),1);
 assert.equal(scientificValue({op:"divide",a:"1",b:"0",mode:"deg"}),"Error");
 assert.equal(matches(0,""),false);assert.equal(matches("Error","NaN"),false);
});
test("project and final exam gates; no answer key in public state",()=>{
 let s=passLessons();assert.throws(()=>applyAction(s,{action:"exam-start"}),/calculator/);
 s=applyAction(s,{action:"project-start"});s=applyAction(s,{action:"project-submit",results:s.challenge.map(()=> "wrong")});assert.equal(s.project,false);
 s=applyAction(s,{action:"project-start"});s=applyAction(s,{action:"project-submit",results:s.challenge.map(c=>String(scientificValue(c)))});assert.equal(s.project,true);
 s=applyAction(s,{action:"exam-start"});assert.equal(s.exam.length,20);assert.ok(publicState(s).exam.every(q=>!("answer" in q)));
 s=applyAction(s,{action:"exam-submit",answers:s.exam.map(q=>(q.answer+1)%4)});assert.equal(s.completed,false);
 s=applyAction(s,{action:"exam-start"});s=applyAction(s,{action:"exam-submit",answers:s.exam.map(q=>q.answer)});assert.equal(s.grade,"A");assert.equal(s.completed,true);
});
test("graduation writes progress and diploma together",async()=>{
 let s=passLessons();s=applyAction(s,{action:"project-start"});s=applyAction(s,{action:"project-submit",results:s.challenge.map(c=>String(scientificValue(c)))});s=applyAction(s,{action:"exam-start"});
 const root="projects/test/databases/(default)/documents",user="users/student",path=user+"/privateGames/javascript-school-associates";
 let writes;
 const result=await javascriptSchoolWithStorage({root,uid:"student",read:async p=>p===user?{updateTime:"one",fields:{}}:p===path?{updateTime:"two",fields:{payload:{stringValue:JSON.stringify(s)}}}:null,commit:async w=>{writes=w;return true;},input:{action:"exam-submit",revision:s.revision,requestId:"test-request",answers:s.exam.map(q=>q.answer)}});
 assert.equal(result.completed,true);assert.equal(writes.length,3);assert.equal(writes[2].update.name,root+"/"+user+"/diplomas/javascript");assert.equal(writes[2].update.fields.grade.stringValue,"A");
});
test("preview CSP precedes student source and escapes closing script tags",()=>{
 const doc=previewDocument({html:"<h1>Hi</h1>",css:"body{}",js:"console.log('</script>')"},"nonce");
 assert.match(doc,/connect-src 'none'/);assert.match(doc,/form-action 'none'/);assert.match(doc,/default-src 'none'/);
 assert.equal((doc.match(/<\/script>/g)||[]).length,1);assert.ok(doc.indexOf("Content-Security-Policy")<doc.indexOf("<script>"));
});
