import {FOUNDATION_PAGES} from "./javascript-foundation-pages.mjs";
import {HTML_CSS_PAGES} from "./javascript-html-css-pages.mjs";
import {LANGUAGE_PAGES} from "./javascript-language-pages.mjs";
import {APPLICATION_PAGES} from "./javascript-application-pages.mjs";
import {LESSONS as LEGACY_LESSONS,OPERATIONS} from "./javascript-curriculum.mjs";
export {OPERATIONS};
export const PRACTICE_PASS=100;
export const LESSON_PASS=80;
export const FINAL_PASS=80;
export const LESSON_QUESTION_COUNT=20;
export const FINAL_QUESTION_COUNT=50;
const pages=[FOUNDATION_PAGES,...HTML_CSS_PAGES,...LANGUAGE_PAGES,...APPLICATION_PAGES];
export const LESSONS=LEGACY_LESSONS.map((lesson,i)=>({
 title:i===0?"Website foundations: HTML, CSS and JavaScript":lesson.title,
 pages:pages[i].map((page,j)=>({...page,questions:page.questions.map(([question,options,answer],k)=>{
  const shift=(i*13+j*7+k*3+1)%4,order=[0,1,2,3].map(n=>(n+shift)%4);
  return [question,order.map(n=>options[n]),order.indexOf(answer)];
 })})),
 questions:lesson.questions
}));
export const PAGE_COUNT=LESSONS.reduce((sum,l)=>sum+l.pages.length,0);
export const freshCourse=()=>({version:2,revision:0,pages:LESSONS.map(l=>l.pages.map(()=>false)),scores:LESSONS.map(()=>null),lessonAttempts:LESSONS.map(()=>null),lessonExam:null,project:false,challenge:null,exam:null,finalScore:null,grade:null,completed:false});
export const gradeFor=pct=>pct>=90?"A":pct>=80?"B":pct>=70?"C":pct>=60?"D":"F";
export const accessible=(s,i)=>Number.isInteger(i)&&i>=0&&i<LESSONS.length&&s.scores.slice(0,i).every(n=>typeof n==="number"&&n>=LESSON_PASS);
export const allPassed=s=>s.scores.every(n=>typeof n==="number"&&n>=LESSON_PASS);
export const pageAccessible=(s,i,j)=>accessible(s,i)&&Number.isInteger(j)&&j>=0&&j<LESSONS[i].pages.length&&s.pages[i].slice(0,j).every(Boolean);
export const lessonReady=(s,i)=>accessible(s,i)&&s.pages[i].every(Boolean);
export const lessonBank=i=>[...LESSONS[i].pages.flatMap(p=>p.questions),...LESSONS[i].questions];
export const uniqueQuestions=questions=>[...new Map(questions.map(q=>[q[0],q])).values()];
export function shuffled(items,random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function makeQuestions(bank,count,random){return shuffled(uniqueQuestions(bank),random).slice(0,count).map(([question,options,answer])=>{const order=shuffled([0,1,2,3],random);return {question,options:order.map(i=>options[i]),answer:order.indexOf(answer)};});}
export function scoreQuestions(questions,answers){if(!Array.isArray(answers)||answers.length!==questions.length||answers.some(a=>!Number.isInteger(a)||a<0||a>3))throw Error("Answer every question.");return Math.round(100*questions.filter((q,i)=>q[2]===answers[i]).length/questions.length);}
export function practiceAction(s,input,{bank=lessonBank,random=n=>Math.floor(Math.random()*n)}={}){
 const next=JSON.parse(JSON.stringify(s)),i=input.lesson,j=input.page;
 if(input.action==="page-complete"){
  if(!pageAccessible(next,i,j))throw Error("Complete the preceding page first.");
  const page=LESSONS[i].pages[j],pct=scoreQuestions(page.questions,input.answers);
  if(!Array.isArray(input.checks)||input.checks.length!==page.checks.length||input.checks.some(v=>typeof v!=="boolean"))throw Error("Complete the coding exercise first.");
  const codePassed=input.checks.every(Boolean);
  if(pct===PRACTICE_PASS&&codePassed)next.pages[i][j]=true;
  next.feedback=codePassed?(pct===100?"Page complete!":"Practice score: "+pct+"%. Review the questions and retry."):"Fix the coding exercise and try again.";
 }else if(input.action==="lesson-exam-start"){
  if(!lessonReady(next,i))throw Error("Complete every page in the lesson first.");
  if(next.scores[i]>=LESSON_PASS)throw Error("This lesson exam is already passed.");
  next.lessonExam={lesson:i,questions:makeQuestions(bank(i),LESSON_QUESTION_COUNT,random)};
  next.feedback="Answer all "+LESSON_QUESTION_COUNT+" questions.";
 }else if(input.action==="lesson-exam-submit"){
  if(!lessonReady(next,i)||next.lessonExam?.lesson!==i||next.scores[i]>=LESSON_PASS)throw Error("Start this lesson exam first.");
  const pct=scoreQuestions(next.lessonExam.questions.map(q=>[q.question,q.options,q.answer]),input.answers);
  next.lessonAttempts[i]=pct;
  if(pct>=LESSON_PASS)next.scores[i]=pct;
  next.lessonExam=null;
  next.feedback="Lesson exam: "+pct+"% ("+gradeFor(pct)+"). "+(pct>=LESSON_PASS?"Passed! Next lesson unlocked.":"80% required. Review and retry.");
 }else throw Error("Unknown practice action.");
 next.revision++;return next;
}
export function migrateCourse(s){
 if(s?.version===2)return s;
 const next=freshCourse();next.revision=s?.revision||0;
 // A previously awarded diploma remains valid; earlier four-question quizzes do not count as the new exams.
 if(s?.completed){next.pages=LESSONS.map(l=>l.pages.map(()=>true));next.scores=s.scores.map(n=>Math.max(LESSON_PASS,n||0));next.lessonAttempts=[...next.scores];next.project=true;next.completed=true;next.finalScore=s.finalScore;next.grade=s.grade;}
 return next;
}
export function publicCourse(s){return {...s,lessonExam:s.lessonExam?{lesson:s.lessonExam.lesson,questions:s.lessonExam.questions.map(({question,options})=>({question,options}))}:null,exam:s.exam?.map(({question,options})=>({question,options}))||null,lastRequest:undefined};}
