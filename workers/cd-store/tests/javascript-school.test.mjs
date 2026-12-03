import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {LESSONS,OPERATIONS,PAGE_COUNT,LESSON_QUESTION_COUNT,FINAL_QUESTION_COUNT} from "../../../script/javascript-course-pages.mjs";
import {previewDocument} from "../../../script/javascript-playground.mjs";
import {initialState,applyAction,makeChallenge,scientificValue,matches,publicState,javascriptSchoolWithStorage} from "../javascript-school.mjs";
globalThis.crypto??=webcrypto;
const completePage=(s,i,j,extra={})=>applyAction(s,{action:"page-complete",lesson:i,page:j,answers:LESSONS[i].pages[j].questions.map(q=>q[2]),checks:LESSONS[i].pages[j].checks.map(()=>true),...extra});
function finishPages(s,i){for(let j=0;j<LESSONS[i].pages.length;j++)s=completePage(s,i,j);return s;}
function passLessons(){
 let s=initialState();
 for(let i=0;i<LESSONS.length;i++){
  s=finishPages(s,i);
  s=applyAction(s,{action:"lesson-exam-start",lesson:i});
  assert.equal(s.lessonExam.questions.length,LESSON_QUESTION_COUNT);
  assert.ok(publicState(s).lessonExam.questions.every(q=>!("answer" in q)));
  s=applyAction(s,{action:"lesson-exam-submit",lesson:i,answers:s.lessonExam.questions.map(q=>q.answer)});
 }
 return s;
}
test("ten lessons have paginated teaching, questions and code exercises",()=>{
 assert.equal(LESSONS.length,10);assert.equal(LESSONS[0].pages.length,20);assert.equal(PAGE_COUNT,67);
 for(const lesson of LESSONS){
  assert.ok(lesson.pages.length>=5);
  for(const page of lesson.pages){assert.ok(page.teach&&page.task&&page.questions.length>=2);assert.ok(page.questions.every(q=>q[1].length===4));}
  assert.ok(lesson.pages.some(p=>p.checks.length>0));
 }
});
test("pages, code checks, lesson exams and project enforce sequential gates",()=>{
 let s=initialState();
 assert.throws(()=>completePage(s,1,0),/preceding/);
 assert.throws(()=>completePage(s,0,1),/preceding/);
 assert.throws(()=>applyAction(s,{action:"lesson-exam-start",lesson:0}),/every page/);
 s=completePage(s,0,0,{answers:LESSONS[0].pages[0].questions.map(q=>(q[2]+1)%4)});
 assert.equal(s.pages[0][0],false);
 s=completePage(s,0,0);s=completePage(s,0,1);
 s=completePage(s,0,2,{checks:[false]});
 assert.equal(s.pages[0][2],false);
 s=finishPages(s,0);
 assert.throws(()=>completePage(s,1,0),/preceding/);
 s=applyAction(s,{action:"lesson-exam-start",lesson:0});
 s=applyAction(s,{action:"lesson-exam-submit",lesson:0,answers:s.lessonExam.questions.map(q=>(q.answer+1)%4)});
 assert.equal(s.scores[0],null);assert.equal(s.lessonAttempts[0],0);
 assert.throws(()=>completePage(s,1,0),/preceding/);
 s=applyAction(s,{action:"lesson-exam-start",lesson:0});
 s=applyAction(s,{action:"lesson-exam-submit",lesson:0,answers:s.lessonExam.questions.map((q,i)=>i<16?q.answer:(q.answer+1)%4)});
 assert.equal(s.scores[0],80);assert.equal(completePage(s,1,0).pages[1][0],true);
 assert.throws(()=>applyAction(s,{action:"project-start"}),/ten lesson exams/);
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
 s=applyAction(s,{action:"exam-start"});assert.equal(s.exam.length,FINAL_QUESTION_COUNT);assert.equal(FINAL_QUESTION_COUNT,50);assert.ok(publicState(s).exam.every(q=>!("answer" in q)));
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

test("practice check payload preserves isolated CSP and click test instructions",()=>{
 const doc=previewDocument({html:"<button id='go'>Go</button>",css:"",js:""}, "nonce",null,[{selector:"#out",kind:"text",value:"Clicked",click:"#go"}]);
 assert.match(doc,/connect-src 'none'/);assert.match(doc,/practice-error/);assert.match(doc,/"click":"#go"/);
});
