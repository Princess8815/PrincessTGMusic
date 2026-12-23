import {register as enrichment} from './academy-enrichment.mjs';
import {register as inter} from './academy-inter.mjs';
import {register as trig} from './academy-trig.mjs';
import {register as college} from './academy-college.mjs';
import {register as calc} from './academy-calc.mjs';
// Axolotl Academy: original generated lessons and deterministic math challenges.
export const COURSES=[];
const add=(title,world,icon,units)=>COURSES.push({title,world,icon,units:units.map(([name,skills])=>({name,skills:skills.map(([name,lesson,generate])=>({name,lesson,generate}))}))});
const n=(r,a=2,b=12)=>a+Math.floor(r()*(b-a+1));
const sign=(v)=>v<0?' − '+Math.abs(v):' + '+v;
const term=(a,x='x')=>a===1?x:a===-1?'−'+x:a+x;
const fixed=(v)=>Number(v.toFixed(5));
const q=(prompt,answer,solution,extras={})=>({prompt,answer:fixed(answer),solution,...extras});
const c=(prompt,answer,wrong,solution,extras={})=>({prompt,answer:String(answer),choices:[...new Set([String(answer),...wrong.map(String)])],solution,...extras});
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const frac=(a,b)=>{if(b<0){a=-a;b=-b}const g=gcd(a,b)||1;return b/g===1?String(a/g):a/g+'/'+b/g};
const ex=(r,d)=>n(r,2,Math.min(40,6+d*3));
const triple=(r)=>[[3,4,5],[5,12,13],[8,15,17],[7,24,25]][n(r,0,3)];
const graph=(a,b=0,c=0)=>({type:'graph',a,b,c});
const triangle=(a,b,label='')=>({type:'triangle',a,b,label});
const circle=(angle)=>({type:'circle',angle});
const angles=[0,30,45,60,90,120,135,150,180,210,225,240,270,300,315,330];
const deg=x=>x*Math.PI/180;
const poly=(a,b,c)=>term(a,'x²')+sign(b)+'x'+sign(c);
export const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
export const check=(question,value)=>{
 if(question.choices)return String(value).trim()===question.answer;
 const s=String(value).trim().replace(/−/g,'-').replace(/,/g,'');
 let v;if(/^[-+]?\d+(\.\d+)?\s*\/\s*[-+]?\d+(\.\d+)?$/.test(s)){const [a,b]=s.split('/').map(Number);if(!b)return false;v=a/b}
 else if(/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(s)){v=Number(s)}else return false;
 return Number.isFinite(v)&&Math.abs(v-question.answer)<=Math.max(question.tolerance??0.00006,Math.abs(question.answer)*0.000001);
};
export const missionNames=['Discovery','Crafting','Bridge Repair','Expedition','Sea Trial','Archive','Workshop','Crystal Hunt','Guardian Trial','Mastery'];
export const QUESTIONS=20;export const MISSIONS=10;
export const courseSkills=i=>COURSES[i].units.flatMap(u=>u.skills);
export function makeQuestion(ci,si,mi,qi,attempt=0){
 const skill=courseSkills(ci)[si];const seed=(((ci+1)*73856093)^((si+1)*19349663)^((mi+1)*83492791)^((qi+1)*2654435761)^((attempt+1)*1597334677))>>>0;const random=rng(seed);
 const item=skill.generate(random,mi);
 if(item.choices){for(let i=item.choices.length-1;i>0;i--){let j=n(random,0,i);[item.choices[i],item.choices[j]]=[item.choices[j],item.choices[i]]}}
 return {...item,skill:skill.name,lesson:skill.lesson};
}

const helpers={add,n,sign,term,fixed,q,c,gcd,frac,ex,triple,graph,triangle,circle,angles,deg,poly};
inter(helpers);
trig(helpers);
college(helpers);
calc(helpers);
enrichment({...helpers,COURSES});
