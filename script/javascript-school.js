import {auth,usingLocalFirebaseEmulators} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {LESSONS,PRACTICE_PASS,FINAL_PASS,OPERATIONS} from "./javascript-curriculum.mjs";
import {createPreview} from "./javascript-playground.mjs";
const $=id=>document.getElementById(id);
const endpoint="https://princesstg-cd-store-live.transgirl1991.workers.dev/games/javascript-school";
const fresh=()=>({revision:0,scores:LESSONS.map(()=>null),project:false,challenge:null,exam:null,finalScore:null,grade:null,completed:false});
const controls=["js-html","js-css","js-code"];
let state=fresh(),current=0,busy=true,remote=false,ready=false,generation=0,stopPreview=null,scope=null,logCount=0,testing=false;
const allPassed=()=>state.scores.every(s=>s!==null&&s>=PRACTICE_PASS);
const accessible=i=>state.scores.slice(0,i).every(s=>s!==null&&s>=PRACTICE_PASS);
const text=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n;};
const feedback=value=>{$("js-feedback").textContent=value;};
const source=()=>({html:$(controls[0]).value,css:$(controls[1]).value,js:$(controls[2]).value});
const setSource=s=>{controls.forEach((id,i)=>$(id).value=s[["html","css","js"][i]]||"");saveDraft();};
const storageKey=()=>scope?"ptg-js-draft-v1:"+scope:null;
function saveDraft(){try{if(storageKey())localStorage.setItem(storageKey(),JSON.stringify(source()));}catch{}}
function loadDraft(){try{const raw=localStorage.getItem(storageKey());if(raw){setSource(JSON.parse(raw));return;}}catch{}setSource({html:"",css:"",js:""});}
function stop(){stopPreview?.();stopPreview=null;$("js-preview").replaceChildren();}
function consoleLine(line){if(logCount++>=150)return;const node=$("js-console");node.textContent+=(node.textContent?"\n":"")+line;}
function run(cases=null,onProject=()=>{}){
 stop();logCount=0;$("js-console").textContent="";
 const s=source();if(Object.values(s).some(v=>v.length>120000)){onProject("Keep each editor below 120,000 characters.");consoleLine("Editor content is too large.");return;}
 stopPreview=createPreview($("js-preview"),s,{cases,onConsole:consoleLine,onProject});
}
function button(label,action,disabled=false){const b=text("button",label);b.type="button";b.disabled=disabled;b.onclick=action;return b;}
function showQuestions(questions,onSubmit,label){
 const form=document.createElement("form");
 questions.forEach((q,i)=>{
  const set=document.createElement("fieldset");set.append(text("legend",(i+1)+". "+q.question));
  q.options.forEach((choice,j)=>{const l=document.createElement("label"),input=document.createElement("input");input.type="radio";input.name="q"+i;input.value=j;input.required=true;l.append(input,document.createTextNode(choice));set.append(l);});
  form.append(set);
 });
 const submit=text("button",label);submit.type="submit";submit.disabled=busy||!ready;form.append(submit);
 form.onsubmit=e=>{e.preventDefault();if(busy||!ready)return;const data=new FormData(form);onSubmit(questions.map((_,i)=>Number(data.get("q"+i))));};
 $("js-assessment").append(form);
}
function render(){
 const passed=state.scores.filter(s=>s!==null&&s>=PRACTICE_PASS).length;
 $("js-progress").value=passed+Number(state.project)+Number(state.completed);
 $("js-progress-text").textContent=passed+" / "+LESSONS.length+" lessons passed · Calculator "+(state.project?"passed":"not yet passed")+" · Final "+(state.completed?"passed":"not yet passed");
 $("js-lessons").replaceChildren(...LESSONS.map((l,i)=>{
  const score=state.scores[i],b=button((i+1)+". "+l.title+(score===null?"":" · "+score+"%"),()=>{current=i;feedback("");render();},busy||!ready||!accessible(i));
  if(current===i)b.setAttribute("aria-current","true");return b;
 }));
 $("js-project").disabled=busy||!ready||!allPassed();$("js-exam").disabled=busy||!ready||!remote||!state.project;
 $("js-project").setAttribute("aria-current",String(current==="project"));$("js-exam").setAttribute("aria-current",String(current==="exam"));
 $("js-graduation").hidden=!state.completed;$("js-grade").textContent=state.completed?"Associate’s in JavaScript · Final grade "+state.grade+" ("+state.finalScore+"%). Your in-site diploma has been awarded.":"";
 $("js-assessment").replaceChildren();$("js-example").hidden=true;$("js-load-example").hidden=true;$("js-downloads").hidden=current!==0;
 $("js-test-project").hidden=current!=="project"||state.project;$("js-test-project").disabled=busy||!ready||!remote||!allPassed();
 $("js-run").disabled=busy;$("js-stop").disabled=busy&&!testing;$("js-clear").disabled=busy;
 for(const id of controls)$(id).disabled=busy;
 if(typeof current==="number"){
  const l=LESSONS[current];$("js-title").textContent=l.title;$("js-teach").textContent=l.teaching;
  $("js-example").hidden=false;$("js-example").textContent="HTML\n"+l.example.html+"\n\nCSS\n"+l.example.css+"\n\nJavaScript\n"+l.example.js;
  $("js-practice").textContent="Hands-on practice: "+l.practice+"\nPass the practice quiz with at least "+PRACTICE_PASS+"%.";
  $("js-load-example").hidden=false;$("js-load-example").disabled=busy;
  showQuestions(l.questions.map(([question,options])=>({question,options})),answers=>submitQuiz(current,answers),"Submit practice quiz");
  if(state.scores[current]>=PRACTICE_PASS)$("js-assessment").append(button("Next lesson",()=>{current=current<LESSONS.length-1?current+1:"project";feedback("");render();},busy||!ready));
 }else if(current==="project"){
  $("js-title").textContent="Final project: build a scientific calculator";
  $("js-teach").textContent="Create your own HTML, CSS and JavaScript calculator in the playground. No completed solution is supplied. It must have two labeled numeric inputs, operation buttons, a degree/radian selector and a readable result display. Build and style it yourself. Use functions and explicit operations, not eval. Support addition, subtraction, multiplication, division, remainder, powers, square root, sine, cosine, tangent, natural logarithm, base-10 logarithm, exponential, absolute value, factorial and reciprocal. Reject invalid inputs, domain errors and non-finite results with exactly Error. Factorial is defined for whole numbers 0–170. For trig, the first input is the angle in the selected unit. A and B are used by binary operations; unary operations use only A.";
  $("js-practice").textContent="Required HTML interface for automated testing:\n• Inputs: id=\"a\" and id=\"b\".\n• Select: id=\"mode\", options with values deg and rad.\n• Result: id=\"result\" (output, input or text element).\n• One enabled native button per operation, with data-op equal to: "+OPERATIONS.join(", ")+".\n• Each click must update the result from the current inputs. Return numbers with at least 8 significant digits or exactly Error. Include accessible labels and your own CSS.\nExamples: 8 + 2 = 10; sqrt(49) = 7; sin(30°) = 0.5; ln(0) = Error; 5! = 120. The test uses randomized and boundary cases. All checks must pass before the final exam unlocks.";
  $("js-assessment").append(text("p",state.project?"Your calculator project is passed. Take the final exam.":remote?"Use Test and submit calculator below when your code is ready.":"Sign in to save lesson progress and submit the final project."));
  if(state.project)$("js-assessment").append(button("Continue to final exam",()=>{current="exam";feedback("");render();},busy));
 }else{
  $("js-title").textContent="Associate’s final exam";$("js-teach").textContent="20 questions covering HTML, CSS, JavaScript, functions, events, scientific operations, validation and testing. A score of "+FINAL_PASS+"% or higher is required. Your letter grade is recorded on your diploma.";
  $("js-practice").textContent=state.completed?"Graduated.":state.finalScore!==null?"Last attempt: "+state.finalScore+"% ("+state.grade+").":"Complete the exam after passing your calculator.";
  if(state.completed)$("js-assessment").append(text("p","Your diploma is available in Collections."));
  else if(state.exam)showQuestions(state.exam,answers=>mutate("exam-submit",{answers}),"Submit final exam");
  else $("js-assessment").append(button("Start final exam",()=>mutate("exam-start"),busy||!ready||!state.project||!remote));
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
  if(!Array.isArray(data.scores)||data.scores.length!==LESSONS.length||!Number.isInteger(data.revision))throw Error("The JavaScript School service is not available yet.");
  return data;
 }finally{clearTimeout(timer);}
}
async function refresh(){
 const epoch=++generation;busy=true;testing=false;ready=false;state=fresh();current=0;stop();feedback("");render();
 $("js-retry").hidden=true;$("js-local").hidden=true;
 try{
  if(remote){const saved=await api("state");if(epoch!==generation)return;state=saved;current=state.completed?"exam":state.project?"exam":state.scores.findIndex(s=>s===null||s<PRACTICE_PASS);if(current===-1)current="project";$("js-status").textContent="Your grades and diploma are saved to your account.";}
  else $("js-status").textContent="Guest practice: try lessons and the playground freely. Sign in and verify your account to earn a saved diploma.";
  ready=true;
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
function showPracticeReview(lesson,answers){
 if(current!==lesson)return;
 const mistakes=LESSONS[lesson].questions.filter((q,i)=>q[2]!==answers[i]);
 const review=document.createElement("section");review.append(text("h3",mistakes.length?"Review your answers":"All answers correct!"));
 for(const q of mistakes)review.append(text("p",q[0]+" Correct answer: "+q[1][q[2]]));
 $("js-assessment").append(review);
}
function submitQuiz(lesson,answers){
 if(remote)return mutate("quiz",{lesson,answers}).then(next=>{if(next)showPracticeReview(lesson,answers);});
 const qs=LESSONS[lesson].questions,pct=Math.round(100*qs.filter((q,i)=>q[2]===answers[i]).length/qs.length);
 state.scores[lesson]=Math.max(state.scores[lesson]??0,pct);feedback("Practice score: "+pct+"%. "+(pct>=PRACTICE_PASS?"Passed!":"Review and retry."));render();showPracticeReview(lesson,answers);
}
$("js-project").onclick=()=>{current="project";feedback("");render();};
$("js-exam").onclick=()=>{current="exam";feedback("");render();};
$("js-load-example").onclick=()=>{if(typeof current!=="number")return;if(Object.values(source()).some(Boolean)&&!confirm("Replace the current editor contents with this lesson example?"))return;setSource(LESSONS[current].example);run();};
$("js-run").onclick=()=>run();
$("js-stop").onclick=()=>{stop();consoleLine("Preview stopped.");if(testing){testing=false;busy=false;feedback("Calculator check cancelled. Retry when ready.");render();}};
$("js-clear").onclick=()=>{if(confirm("Clear all three editors?")){stop();setSource({html:"",css:"",js:""});}};
$("js-retry").onclick=()=>{remote=!!auth.currentUser?.emailVerified&&!usingLocalFirebaseEmulators;void refresh();};
$("js-local").onclick=()=>{remote=false;void refresh();};
controls.forEach(id=>$(id).addEventListener("input",saveDraft));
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
 loadDraft();void refresh();
});
render();
