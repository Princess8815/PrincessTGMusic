import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {LESSONS,PAGE_COUNT,LESSON_PASS,FINAL_PASS,FINAL_QUESTION_COUNT,OPERATIONS,freshCourse,accessible,pageAccessible,lessonReady,allPassed,gradeFor,practiceAction} from "./javascript-course-pages.mjs";
import {createPreview} from "./javascript-playground.mjs";
const $=id=>document.getElementById(id);
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/javascript-school";
const fresh=freshCourse;
const controls=["js-html","js-css","js-code"];
let state=fresh(),current=0,pageIndex=0,busy=true,remote=false,ready=false,generation=0,stopPreview=null,scope=null,logCount=0,testing=false,practiceResults=null;
const page=()=>typeof current==="number"?LESSONS[current].pages[pageIndex]:null;
const isLessonExam=()=>typeof current==="number"&&pageIndex===LESSONS[current].pages.length;
const codeReady=()=>!page()?.checks.length||practiceResults?.length===page().checks.length&&practiceResults.every(Boolean);
const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
const feedback=value=>{$("js-feedback").textContent=value;$("js-playground-feedback").textContent=value;};
const source=()=>({html:$(controls[0]).value,css:$(controls[1]).value,js:$(controls[2]).value});
const setSource=s=>{controls.forEach((id,i)=>$(id).value=s[["html","css","js"][i]]||"");saveDraft();};
const storageKey=()=>scope?"ptg-js-draft-v2:"+scope+":"+current+":"+pageIndex:null;
function saveDraft(){try{if(storageKey())localStorage.setItem(storageKey(),JSON.stringify(source()));}catch{}}
function loadDraft(){try{const raw=localStorage.getItem(storageKey());if(raw){setSource(JSON.parse(raw));return;}}catch{}setSource({html:"",css:"",js:""});}
function stop(){stopPreview?.();stopPreview=null;$("js-preview").replaceChildren();}
function consoleLine(line){if(logCount++>=150)return;const node=$("js-console");node.textContent+=(node.textContent?"\n":"")+line;}
function run(cases=null,onProject=()=>{},checks=null,onPractice=()=>{}){
 stop();logCount=0;$("js-console").textContent="";
 const s=source();if(Object.values(s).some(v=>v.length>120000)){(checks?onPractice:onProject)("Keep each editor below 120,000 characters.");consoleLine("Editor content is too large.");return;}
 stopPreview=createPreview($("js-preview"),s,{cases,checks,onConsole:consoleLine,onProject,onPractice});
}
function button(label,action,disabled=false){const b=text("button",label);b.type="button";b.disabled=disabled;b.onclick=action;return b;}
function showQuestions(questions,onSubmit,label,locked=false){
 const form=document.createElement("form");
 questions.forEach((q,i)=>{
  const set=document.createElement("fieldset");set.append(text("legend",(i+1)+". "+q.question));
  q.options.forEach((choice,j)=>{const l=document.createElement("label"),input=document.createElement("input");input.type="radio";input.name="q"+i;input.value=j;input.required=true;l.append(input,document.createTextNode(choice));set.append(l);});
  form.append(set);
 });
 const submit=text("button",label);submit.type="submit";submit.disabled=busy||!ready||locked;form.append(submit);
 form.onsubmit=e=>{e.preventDefault();if(busy||!ready||locked)return;const data=new FormData(form);onSubmit(questions.map((_,i)=>Number(data.get("q"+i))));};
 $("js-assessment").append(form);
}
function go(lesson,index=0){
 saveDraft();stop();current=lesson;pageIndex=index;practiceResults=null;feedback("");$("js-console").textContent="";loadDraft();render();
}
function initialPage(i){
 const missing=state.pages[i].findIndex(v=>!v);
 return missing<0?LESSONS[i].pages.length:missing;
}
function loadCode(example){
 if(!example)return;
 if(Object.values(source()).some(Boolean)&&!confirm("Replace this page's editor contents?"))return;
 practiceResults=null;setSource(example);render();run();$("js-playground-card").scrollIntoView({block:"start",behavior:"smooth"});
}
function render(){
 const passed=state.scores.filter(s=>s!==null&&s>=LESSON_PASS).length,completedPages=state.pages.flat().filter(Boolean).length;
 $("js-progress").max=PAGE_COUNT+LESSONS.length+2;
 $("js-progress").value=completedPages+passed+Number(state.project)+Number(state.completed);
 $("js-progress-text").textContent=completedPages+" / "+PAGE_COUNT+" pages complete · "+passed+" / "+LESSONS.length+" lesson exams passed · Calculator "+(state.project?"passed":"not yet passed")+" · Graduation "+(state.completed?"passed":"not yet passed");
 $("js-lessons").replaceChildren(...LESSONS.map((l,i)=>{
  const score=state.scores[i],done=state.pages[i].filter(Boolean).length,b=button((i+1)+". "+l.title+" · "+done+"/"+l.pages.length+" pages"+(score===null?"":" · "+gradeFor(score)+" ("+score+"%)"),()=>go(i,initialPage(i)),busy||!ready||!accessible(state,i));
  if(current===i)b.setAttribute("aria-current","true");return b;
 }));
 $("js-project").disabled=busy||!ready||!allPassed(state);$("js-exam").disabled=busy||!ready||!remote||!state.project;
 $("js-project").setAttribute("aria-current",String(current==="project"));$("js-exam").setAttribute("aria-current",String(current==="exam"));
 $("js-graduation").hidden=!state.completed;$("js-grade").textContent=state.completed?"Associate’s in JavaScript · Graduation grade "+state.grade+" ("+state.finalScore+"%). Your in-site diploma has been awarded.":"";
 $("js-assessment").replaceChildren();$("js-page-controls").replaceChildren();$("js-page-count").textContent="";
 $("js-example").hidden=true;$("js-load-example").hidden=true;$("js-downloads").hidden=!(current===0&&pageIndex===0);
 $("js-check-practice").hidden=!page()?.checks.length;$("js-check-practice").disabled=busy||!ready;
 $("js-test-project").hidden=current!=="project"||state.project;$("js-test-project").disabled=busy||!ready||!remote||!allPassed(state);
 $("js-playground-card").hidden=isLessonExam()||current==="exam";
 $("js-playground-task").textContent=page()?.task||(current==="project"?"Build and test your scientific calculator here.":"");
 $("js-back-to-questions").hidden=!page();
 $("js-run").disabled=busy;$("js-stop").disabled=busy&&!testing;$("js-clear").disabled=busy;
 for(const id of controls)$(id).disabled=busy;
 if(typeof current==="number"){
  const lesson=LESSONS[current],p=page(),n=lesson.pages.length,nav=$("js-page-controls");
  $("js-page-count").textContent="Lesson "+(current+1)+" of "+LESSONS.length+" · "+(p?"Page "+(pageIndex+1)+" of "+n:"Lesson exam");
  nav.append(button("Previous page",()=>go(current,pageIndex-1),busy||pageIndex===0));
  const menu=document.createElement("select");menu.setAttribute("aria-label","Choose a lesson page");
  lesson.pages.forEach((item,j)=>{const o=text("option",(j+1)+". "+item.title+(state.pages[current][j]?" ✓":""));o.value=j;o.disabled=!pageAccessible(state,current,j);menu.append(o);});
  const examOption=text("option","Lesson exam · 20 questions");examOption.value=n;examOption.disabled=!lessonReady(state,current);menu.append(examOption);menu.value=pageIndex;menu.disabled=busy||!ready;menu.onchange=()=>go(current,Number(menu.value));nav.append(menu);
  if(p){
   $("js-title").textContent=p.title;$("js-teach").textContent=p.teach;
   const exampleText=["html","css","js"].filter(k=>p.example[k]).map(k=>k.toUpperCase()+"\n"+p.example[k]).join("\n\n");
   $("js-example").hidden=!exampleText;$("js-example").textContent=exampleText;
   $("js-load-example").hidden=!exampleText;$("js-load-example").disabled=busy;
   if(p.starter)nav.append(button("Load exercise starter",()=>loadCode(p.starter),busy));
   nav.append(button(pageIndex===n-1?"Go to lesson exam":"Next page",()=>go(current,pageIndex+1),busy||!ready||!state.pages[current][pageIndex]));
   $("js-practice").textContent="Your practice task:\n"+p.task+(p.checks.length?"\nUse the playground, then select Check practice code. All code checks must pass before submitting the questions.":"\nNo code check is required for this setup page.")+"\nAnswer every practice question correctly to complete this page.";
   if(p.checks.length)$("js-assessment").append(text("p",codeReady()?"Code checks passed. Answer the practice questions.":state.pages[current][pageIndex]?"Page already completed. You may practice again.":"Code check pending. Complete the exercise in the playground below."));
   if(state.pages[current][pageIndex])$("js-assessment").append(text("p","Page completed ✓. You can continue or review."));
   if(!state.completed)showQuestions(p.questions.map(([question,options])=>({question,options})),answers=>submitPage(answers),"Submit practice questions",!codeReady());
  }else{
   $("js-title").textContent="Lesson "+(current+1)+" exam";
   $("js-teach").textContent="20 questions about this lesson. Score at least "+LESSON_PASS+"% to earn a passing letter grade and unlock the next lesson. A failed attempt can be retried. You may return to the teaching pages to review.";
   const score=state.scores[current],last=state.lessonAttempts[current];
   $("js-practice").textContent=score!==null?"Passed: "+gradeFor(score)+" ("+score+"%).":last!==null?"Last attempt: "+gradeFor(last)+" ("+last+"%).":"Complete every page before taking the exam.";
   if(score!==null)$("js-assessment").append(button(current===LESSONS.length-1?"Continue to scientific calculator":"Unlock / begin next lesson",()=>go(current===LESSONS.length-1?"project":current+1,0),busy));
   else if(state.lessonExam?.lesson===current){
    showQuestions(state.lessonExam.questions,answers=>perform("lesson-exam-submit",{lesson:current,answers}),"Submit 20-question lesson exam");
   }else $("js-assessment").append(button("Start 20-question lesson exam",()=>perform("lesson-exam-start",{lesson:current}),busy||!ready||!lessonReady(state,current)));
  }
 }else if(current==="project"){
  $("js-title").textContent="Final project: build a scientific calculator";
  $("js-teach").textContent="Create your own HTML, CSS and JavaScript calculator in the playground. No completed solution is supplied. It must have two labeled numeric inputs, operation buttons, a degree/radian selector and a readable result display. Build and style it yourself. Use functions and explicit operations, not eval. Support addition, subtraction, multiplication, division, remainder, powers, square root, sine, cosine, tangent, natural logarithm, base-10 logarithm, exponential, absolute value, factorial and reciprocal. Reject invalid inputs, domain errors and non-finite results with exactly Error. Factorial is defined for whole numbers 0–170. For trig, the first input is the angle in the selected unit. A and B are used by binary operations; unary operations use only A.";
  $("js-practice").textContent="Required HTML interface for automated testing:\n• Inputs: id=\"a\" and id=\"b\".\n• Select: id=\"mode\", options with values deg and rad.\n• Result: id=\"result\" (output, input or text element).\n• One enabled native button per operation, with data-op equal to: "+OPERATIONS.join(", ")+".\n• Each click must update the result from the current inputs. Return numbers with at least 8 significant digits or exactly Error. Include accessible labels and your own CSS.\nExamples: 8 + 2 = 10; sqrt(49) = 7; sin(30°) = 0.5; ln(0) = Error; 5! = 120. The test uses randomized and boundary cases. All checks must pass before the final exam unlocks.";
  $("js-assessment").append(text("p",state.project?"Your calculator project is passed. Take the final exam.":remote?"Use Test and submit calculator below when your code is ready.":"Sign in to save lesson progress and submit the final project."));
  if(state.project)$("js-assessment").append(button("Continue to graduation exam",()=>go("exam"),busy));
 }else{
  $("js-title").textContent="Associate’s graduation exam";$("js-teach").textContent=FINAL_QUESTION_COUNT+" questions covering all ten lessons, including HTML, CSS, JavaScript, functions, events, scientific operations, validation and testing. A score of "+FINAL_PASS+"% or higher is required. Your letter grade is recorded on your diploma.";
  $("js-practice").textContent=state.completed?"Graduated.":state.finalScore!==null?"Last attempt: "+state.finalScore+"% ("+state.grade+").":"Complete the exam after passing your calculator.";
  if(state.completed)$("js-assessment").append(text("p","Your diploma is available in Collections."));
  else if(state.exam)showQuestions(state.exam,answers=>mutate("exam-submit",{answers}),"Submit 50-question graduation exam");
  else $("js-assessment").append(button("Start 50-question graduation exam",()=>mutate("exam-start"),busy||!ready||!state.project||!remote));
 }
}
async function api(action,extra={}){
 const u=auth.currentUser;if(!u)throw Error("Sign in to save school progress.");
 const token=await u.getIdToken();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{
  const r=await fetch(endpoint,{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:token,action,...extra})});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Saved school progress is unavailable.");
  if(auth.currentUser?.uid!==u.uid)throw Error("Account changed.");
  if(data.version!==2||!Array.isArray(data.pages)||!Array.isArray(data.scores)||data.scores.length!==LESSONS.length||!Number.isInteger(data.revision))throw Error("The JavaScript School service is not available yet.");
  return data;
 }finally{clearTimeout(timer);}
}
async function refresh(){
 const epoch=++generation;busy=true;testing=false;ready=false;state=fresh();current=0;pageIndex=0;practiceResults=null;stop();feedback("");render();
 $("js-retry").hidden=true;$("js-local").hidden=true;
 try{
  if(remote){const saved=await api("state");if(epoch!==generation)return;state=saved;current=state.completed||state.project?"exam":state.scores.findIndex(s=>s===null||s<LESSON_PASS);if(current===-1)current="project";pageIndex=typeof current==="number"?initialPage(current):0;$("js-status").textContent="Your grades and diploma are saved to your account.";}
  else $("js-status").textContent="Guest practice: try lessons and the playground freely. Sign in and verify your account to earn a saved diploma.";
  loadDraft();ready=true;
 }catch(error){if(epoch!==generation)return;$("js-status").textContent=error.message;$("js-retry").hidden=false;$("js-local").hidden=false;}
 finally{if(epoch===generation){busy=false;render();}}
}
async function mutate(action,extra={}){
 if(busy||!remote||!ready)return null;
 const epoch=generation;busy=true;feedback("");render();
 try{
  const next=await api(action,{revision:state.revision,requestId:crypto.randomUUID(),...extra});
  if(epoch!==generation)return null;state=next;feedback(next.feedback||"Saved.");return next;
 }catch(error){if(epoch===generation){feedback(error.message);$("js-retry").hidden=false;}return null;}
 finally{if(epoch===generation){busy=false;render();}}
}
async function perform(action,extra={}){
 if(remote)return mutate(action,extra);
 if(busy||!ready)return null;
 try{state=practiceAction(state,{action,...extra});feedback(state.feedback);render();return state;}
 catch(error){feedback(error.message);return null;}
}
async function submitPage(answers){
 const p=page(),i=current,j=pageIndex;if(!p||!codeReady())return;
 const checks=p.checks.length?[...practiceResults]:[];
 const result=await perform("page-complete",{lesson:i,page:j,answers,checks});
 if(!result||i!==current||j!==pageIndex)return;
 const mistakes=p.questions.filter((q,k)=>q[2]!==answers[k]);
 const review=document.createElement("section");review.append(text("h3",mistakes.length?"Review your answers":"All answers correct!"));
 for(const q of mistakes)review.append(text("p",q[0]+" Correct answer: "+q[1][q[2]]));
 $("js-assessment").append(review);
}
$("js-project").onclick=()=>go("project");
$("js-exam").onclick=()=>go("exam");
$("js-load-example").onclick=()=>loadCode(page()?.example);
$("js-back-to-questions").onclick=()=>$("js-assessment").scrollIntoView({block:"start",behavior:"smooth"});
$("js-check-practice").onclick=()=>{
 const p=page();if(!p?.checks.length||busy)return;
 const draft=source();
 if(p.example.js.trim()&&!draft.js.trim()){feedback("Write JavaScript for this exercise before checking your code.");return;}
 if(p.example.css.trim()&&!draft.css.trim()){feedback("Write CSS for this exercise before checking your code.");return;}
 if(p.example.html.trim()&&!draft.html.trim()){feedback("Write HTML for this exercise before checking your code.");return;}
 const epoch=generation,i=current,j=pageIndex;testing=true;busy=true;practiceResults=null;feedback("Checking your practice code in the isolated preview…");render();
 run(null,()=>{},p.checks,(error,results)=>{
  if(epoch!==generation||i!==current||j!==pageIndex||!testing)return;
  testing=false;busy=false;practiceResults=error?null:results;render();
  if(error){feedback(error);return;}
  const failed=p.checks.map((c,k)=>results[k]?null:(c.selector||"Console")+" · "+c.kind+(c.property?" "+c.property:"")+" expected "+String(c.value)).filter(Boolean);
  feedback(failed.length?"Check "+(results.length-failed.length)+"/"+results.length+" passed. Fix: "+failed.join("; "):"All "+results.length+" code checks passed. Submit the practice questions.");
 });
};
$("js-run").onclick=()=>run();
$("js-stop").onclick=()=>{stop();consoleLine("Preview stopped.");if(testing){testing=false;busy=false;practiceResults=null;feedback("Code check cancelled. Retry when ready.");render();}};
$("js-clear").onclick=()=>{if(confirm("Clear all three editors?")){stop();practiceResults=null;setSource({html:"",css:"",js:""});render();}};
$("js-retry").onclick=()=>{remote=!!auth.currentUser?.emailVerified&&!usingLocalFirebaseEmulators;void refresh();};
$("js-local").onclick=()=>{remote=false;void refresh();};
controls.forEach(id=>$(id).addEventListener("input",()=>{saveDraft();if(practiceResults){practiceResults=null;const submit=$("js-assessment").querySelector("button[type=submit]");if(submit&&page()?.checks.length)submit.disabled=true;feedback("Code changed. Run Check practice code again.");}}));
$("js-test-project").onclick=async()=>{
 const s=source();if(!s.html.trim()||!s.css.trim()||!s.js.trim()){feedback("Write your own HTML, CSS and JavaScript first.");return;}
 const epoch=generation,next=await mutate("project-start");if(!next?.challenge||epoch!==generation)return;
 busy=true;testing=true;feedback("Testing the calculator in the isolated preview…");render();
 run(next.challenge,async(error,results)=>{
  if(epoch!==generation||!testing)return;
  testing=false;busy=false;render();
  if(error){feedback(error);return;}
  await mutate("project-submit",{results});
 });
};
onAuthStateChanged(auth,user=>{
 scope=user?.uid||"guest";remote=!!user?.emailVerified&&!usingLocalFirebaseEmulators;
 void refresh();
});
render();
