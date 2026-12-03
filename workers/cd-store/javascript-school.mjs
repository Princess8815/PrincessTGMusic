import {LESSONS,PRACTICE_PASS,FINAL_PASS} from "../../script/javascript-curriculum.mjs";
const EXAM_BANK=[
  [
    "A button click should update a heading. Which combination is appropriate?",
    [
      "HTML button, JS event listener, textContent",
      "CSS alone",
      "A file extension",
      "Math.random alone"
    ],
    0
  ],
  [
    "Your page has style.css beside index.html. How do you load it?",
    [
      "<script src='style.css'>",
      "<link rel='stylesheet' href='style.css'>",
      "<style src='style.css'>",
      "<css>"
    ],
    1
  ],
  [
    "What is Number('12') - 2?",
    [
      "'122'",
      "NaN",
      "10",
      "14"
    ],
    2
  ],
  [
    "What is the value of '2' + 3?",
    [
      "5",
      "6",
      "NaN",
      "'23'"
    ],
    3
  ],
  [
    "A number field is empty. What should a calculator do?",
    [
      "Reject it before conversion",
      "Always treat it as 0",
      "Multiply by 10",
      "Evaluate the empty string"
    ],
    0
  ],
  [
    "Which expression checks an input from 0 through 100 inclusive?",
    [
      "n < 0 || n > 100",
      "n >= 0 && n <= 100",
      "n = 100",
      "n > 0 && n < 100"
    ],
    1
  ],
  [
    "What does a function returning Math.pow(3, 4) produce?",
    [
      "12",
      "64",
      "81",
      "7"
    ],
    2
  ],
  [
    "Which selector targets the element id='result'?",
    [
      ".result",
      "result()",
      "@result",
      "#result"
    ],
    3
  ],
  [
    "Why use event.preventDefault() in a handled form submit?",
    [
      "To prevent the normal browser submission/navigation",
      "To stop all JS forever",
      "To delete the form",
      "To convert strings"
    ],
    0
  ],
  [
    "What does Math.sqrt(81) return?",
    [
      "40.5",
      "9",
      "8",
      "NaN"
    ],
    1
  ],
  [
    "What does Math.log10(1000) return?",
    [
      "100",
      "10",
      "3",
      "0"
    ],
    2
  ],
  [
    "What is the result of sin(90°), after conversion?",
    [
      "0",
      "90",
      "-1",
      "1"
    ],
    3
  ],
  [
    "How should a real-number calculator handle ln(0)?",
    [
      "Display Error",
      "Display 0",
      "Display 1",
      "Display 10"
    ],
    0
  ],
  [
    "What should 9 % 4 return?",
    [
      "2",
      "1",
      "5",
      "0"
    ],
    1
  ],
  [
    "Which is the correct result of 0!?",
    [
      "0",
      "Error",
      "1",
      "Infinity"
    ],
    2
  ],
  [
    "How do you test whether a result is usable as a finite number?",
    [
      "result === 'number'",
      "result.length",
      "result != null only",
      "Number.isFinite(result)"
    ],
    3
  ],
  [
    "Which is the better approach for user-selected calculator operations?",
    [
      "Use an explicit switch or operation map",
      "Run arbitrary strings with eval",
      "Use innerHTML as a calculator",
      "Disable validation"
    ],
    0
  ],
  [
    "Which expression converts π radians to degrees?",
    [
      "Math.PI / 180",
      "Math.PI * 180 / Math.PI",
      "180 * Math.PI",
      "Math.PI + 180"
    ],
    1
  ],
  [
    "Which test should catch rounding problems?",
    [
      "Only 2+2",
      "Only 1*1",
      "Compare 0.1+0.2 with 0.3 using tolerance",
      "Never test decimals"
    ],
    2
  ],
  [
    "Which feature improves keyboard accessibility?",
    [
      "Only clickable div elements",
      "Removing all labels",
      "Hidden inputs for everything",
      "Native buttons and associated input labels"
    ],
    3
  ],
  [
    "What happens with an invalid negative factorial input?",
    [
      "It should be rejected",
      "It is always 1",
      "It is always 0",
      "It should loop forever"
    ],
    0
  ],
  [
    "How do you access the second element of [4,8,12]?",
    [
      "values[2]",
      "values[1]",
      "values[0]",
      "values[3]"
    ],
    1
  ],
  [
    "Which method produces a new list of squares?",
    [
      "numbers.push()",
      "numbers.pop()",
      "numbers.map(n => n*n)",
      "numbers.length"
    ],
    2
  ],
  [
    "Which result should be displayed for tan(90°) in the project?",
    [
      "0",
      "90",
      "1",
      "Error"
    ],
    3
  ]
];
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const str=stringValue=>({stringValue});
const pre=d=>d?{updateTime:d.updateTime}:{exists:false};
const random=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export const initialState=()=>({revision:0,scores:LESSONS.map(()=>null),project:false,challenge:null,exam:null,finalScore:null,grade:null,completed:false});
const ready=s=>s.scores.every(v=>typeof v==="number"&&v>=PRACTICE_PASS);
export function publicState(s){return {revision:s.revision,scores:s.scores,project:s.project,challenge:s.challenge?.map(({op,a,b,mode})=>({op,a,b,mode}))||null,exam:s.exam?.map(q=>({question:q.question,options:q.options}))||null,finalScore:s.finalScore,grade:s.grade,completed:s.completed};}
function score(questions,answers){if(!Array.isArray(answers)||answers.length!==questions.length||answers.some(a=>!Number.isInteger(a)||a<0||a>3))fail("Answer every question.");return Math.round(100*questions.filter((q,i)=>q[2]===answers[i]).length/questions.length);}
export function scientificValue({op,a,b,mode}){
 if(a===""||!Number.isFinite(Number(a)))return "Error";
 if(["add","subtract","multiply","divide","mod","pow"].includes(op)&&(b===""||!Number.isFinite(Number(b))))return "Error";
 const x=Number(a),y=Number(b),angle=mode==="deg"?x*Math.PI/180:x;
 let n;
 switch(op){
 case "add":n=x+y;break;case "subtract":n=x-y;break;case "multiply":n=x*y;break;
 case "divide":n=x/y;break;case "mod":n=x%y;break;case "pow":n=x**y;break;
 case "sqrt":n=Math.sqrt(x);break;case "sin":n=Math.sin(angle);break;case "cos":n=Math.cos(angle);break;
 case "tan":if(Math.abs(Math.cos(angle))<1e-10)return "Error";n=Math.tan(angle);break;
 case "ln":n=Math.log(x);break;case "log10":n=Math.log10(x);break;case "exp":n=Math.exp(x);break;
 case "abs":n=Math.abs(x);break;case "reciprocal":n=1/x;break;
 case "factorial":if(!Number.isInteger(x)||x<0||x>170)return "Error";n=1;for(let i=2;i<=x;i++)n*=i;break;
 default:return "Error";
 }
 return Number.isFinite(n)?n:"Error";
}
export function makeChallenge(){
 const n=()=>2+random(12),c=(op,a,b="",mode="deg")=>({op,a:String(a),b:String(b),mode});
 return shuffle([c("add",n(),n()),c("subtract",n(),n()),c("multiply",n(),n()),c("divide",n(),n()),c("mod",n(),n()),c("pow",n(),2+random(3)),c("sqrt",n()**2),c("sqrt",-n()),c("sin",30+random(4)*15),c("cos",0.2+random(5)/10,"","rad"),c("tan",45),c("tan",90),c("ln",n()),c("ln",0),c("log10",1000),c("exp",2),c("abs",-n()),c("factorial",3+random(5)),c("factorial",0),c("factorial",-1),c("reciprocal",n()),c("reciprocal",0),c("divide",n(),0),c("add","",n()),c("multiply",0.1,0.2),c("sin",Math.PI/2,"","rad"),c("cos",60),c("log10",-2),c("mod",n(),0)]);
}
export function matches(expected,answer){if(expected==="Error")return answer==="Error";if(typeof answer!=="string"||!answer.trim()||answer.length>100)return false;const n=Number(answer);return Number.isFinite(n)&&Math.abs(n-expected)<=1e-7*Math.max(1,Math.abs(expected));}
function makeExam(){return shuffle(EXAM_BANK).slice(0,20).map(([question,options,answer])=>{const order=shuffle([0,1,2,3]);return {question,options:order.map(i=>options[i]),answer:order.indexOf(answer)};});}
export function applyAction(old,input){
 const s=JSON.parse(JSON.stringify(old));
 if(input.action==="quiz"){
  const i=input.lesson;if(!Number.isInteger(i)||i<0||i>=LESSONS.length||s.scores.slice(0,i).some(x=>x===null||x<PRACTICE_PASS))fail("Complete the preceding lesson first.");
  const grade=score(LESSONS[i].questions,input.answers);s.scores[i]=Math.max(s.scores[i]??0,grade);s.feedback="Practice score: "+grade+"%. "+(grade>=PRACTICE_PASS?"Passed!":"Review the lesson and retry.");
 }else if(input.action==="project-start"){
  if(!ready(s))fail("Pass all practice quizzes first.");
  if(s.completed||s.project)fail("Your calculator is already passed.");
  s.challenge=makeChallenge();s.feedback="Calculator checks ready. Run your implementation.";
 }else if(input.action==="project-submit"){
  if(!ready(s)||!s.challenge||s.project)fail("Start the calculator check first.");
  if(!Array.isArray(input.results)||input.results.length!==s.challenge.length)fail("Calculator did not return every result.");
  const failed=s.challenge.map((c,i)=>matches(scientificValue(c),input.results[i])?null:c.op+"("+c.a+(c.b!==""?", "+c.b:"")+", "+c.mode+")").filter(Boolean);
  s.project=failed.length===0;s.challenge=null;
  s.feedback=s.project?"Calculator passed all scientific, arithmetic and error checks. Final exam unlocked.":"Calculator needs more work. Failed: "+failed.join("; ")+". Retry after fixing your code.";
 }else if(input.action==="exam-start"){
  if(!ready(s)||!s.project||s.completed)fail("Pass the calculator project before starting the final.");
  s.exam=makeExam();s.feedback="Answer all 20 questions.";
 }else if(input.action==="exam-submit"){
  if(!s.project||!s.exam||s.completed)fail("Start the final exam first.");
  const pct=score(s.exam.map(q=>[q.question,q.options,q.answer]),input.answers);
  s.finalScore=pct;s.grade=pct>=90?"A":pct>=80?"B":pct>=70?"C":pct>=60?"D":"F";s.completed=pct>=FINAL_PASS;s.exam=null;
  s.feedback="Final exam: "+pct+"% ("+s.grade+"). "+(s.completed?"Congratulations, graduate!":"80% required. Review and retry.");
 }else fail("Unknown school action.");
 s.revision++;return s;
}
export async function javascriptSchoolWithStorage({read,commit,root,uid,input}){
 const user="users/"+uid,path=user+"/privateGames/javascript-school-associates",diploma=user+"/diplomas/javascript";
 for(let i=0;i<4;i++){
  const [account,old]=await Promise.all([read(user),read(path)]);
  if(!account?.updateTime||(account.fields?.status?.stringValue||"active")!=="active"||account.fields?.role?.stringValue==="banned")fail("Active verified account required.",403);
  const s=old?JSON.parse(old.fields.payload.stringValue):initialState();
  if(input.action==="state")return publicState(s);
  if(typeof input.requestId!=="string"||!/^[a-z0-9-]{1,64}$/.test(input.requestId)||!Number.isInteger(input.revision))fail("Refresh your course.");
  if(s.lastRequest===input.requestId)return {...publicState(s),feedback:s.feedback};
  if(s.revision!==input.revision)fail("Course changed in another tab. Reload progress.",409);
  const next=applyAction(s,input);next.lastRequest=input.requestId;
  const writes=[{verify:root+"/"+user,currentDocument:pre(account)},{update:{name:root+"/"+path,fields:{payload:str(JSON.stringify(next))}},currentDocument:pre(old)}];
  if(next.completed&&!s.completed){
   const prior=await read(diploma);
   if(!prior){const now={timestampValue:new Date().toISOString()};writes.push({update:{name:root+"/"+diploma,fields:{subject:str("javascript"),source:str("javascript-school"),rank:{integerValue:"1"},grade:str(next.grade),score:{integerValue:String(next.finalScore)},foundAt:now,updatedAt:now}},currentDocument:{exists:false}});}
  }
  if(await commit(writes))return {...publicState(next),feedback:next.feedback};
 }
 fail("School progress save not confirmed. Reload and retry.",409);
}
