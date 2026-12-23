import {COURSES,courseSkills,makeQuestion,check,QUESTIONS,MISSIONS,rng} from './academy-content.mjs';
export const SAVE_KEY='ptg.axolotl-academy.v1';
export const MAX_FOCUS=30;
export const blank=(now=Date.now())=>({version:1,coins:0,food:10,materials:8,focus:MAX_FOCUS,focusAt:now,harvestAt:now,upgrade:0,buildings:[0,0,0],study:COURSES.map(()=>0),records:{},bosses:{},mistakes:{},run:null,settings:{large:false,reduce:false},intro:false});
const clamp=(v,l,h)=>Math.min(h,Math.max(l,Number.isFinite(Number(v))?Math.floor(Number(v)):l));
export const skillKey=(ci,si)=>ci+':'+si;
export const bossKey=(ci,ui)=>ci+':'+ui;
export const skillRecord=(s,ci,si)=>s.records[skillKey(ci,si)]||{clears:0,attempts:0,correct:0,seen:0};
export const unitStart=(ci,ui)=>COURSES[ci].units.slice(0,ui).reduce((a,u)=>a+u.skills.length,0);
export const unitOf=(ci,si)=>COURSES[ci].units.findIndex((u,i)=>si>=unitStart(ci,i)&&si<unitStart(ci,i)+u.skills.length);
export const unitUnlocked=(s,ci,ui)=>ui===0||!!s.bosses[bossKey(ci,ui-1)];
export const unitReady=(s,ci,ui)=>COURSES[ci].units[ui].skills.every((_,i)=>skillRecord(s,ci,unitStart(ci,ui)+i).clears>=MISSIONS);
export const finalReady=(s,ci)=>COURSES[ci].units.every((_,ui)=>s.bosses[bossKey(ci,ui)]);
export const mastery=(s,ci)=>courseSkills(ci).reduce((a,_,i)=>a+skillRecord(s,ci,i).clears,0);
export const countBosses=s=>Object.keys(s.bosses).filter(k=>s.bosses[k]).length;
export const maxRunQuestions=run=>run.kind==='final'?40:run.kind==='boss'?24:run.kind==='review'?12:QUESTIONS;
export function resources(s,now=Date.now()){
 const time=Math.max(0,now-s.focusAt);
 const earned=Math.floor(time/60000);
 if(earned){s.focus=Math.min(MAX_FOCUS,s.focus+earned);s.focusAt=now-(time%60000)}
 const elapsed=Math.min(8*3600000,Math.max(0,now-s.harvestAt));
 const ticks=Math.floor(elapsed/300000);
 if(ticks){s.food=Math.min(9999,s.food+ticks*(1+s.buildings[0]));s.materials=Math.min(9999,s.materials+ticks*(1+s.buildings[1]+Math.floor(countBosses(s)/4)));s.harvestAt=now-(elapsed%300000)}
 return s;
}
export function restore(raw,now=Date.now()){
 const s=blank(now);if(!raw||raw.version!==1)return s;
 for(const k of ['coins','food','materials','upgrade','focus','focusAt','harvestAt'])s[k]=clamp(raw[k],0,k==='focus'?MAX_FOCUS:k==='upgrade'?12:k.endsWith('At')?now:99999999);
 if(!s.focusAt)s.focusAt=now;if(!s.harvestAt)s.harvestAt=now;
 s.buildings=[0,1,2].map(i=>clamp(raw.buildings?.[i],0,4));s.upgrade=s.buildings.reduce((a,b)=>a+b,0);s.intro=!!raw.intro;s.settings={large:!!raw.settings?.large,reduce:!!raw.settings?.reduce};
 s.study=COURSES.map((_,ci)=>clamp(raw.study?.[ci],0,1e10));
 for(let ci=0;ci<COURSES.length;ci++){
  for(let si=0;si<courseSkills(ci).length;si++){
   let key=skillKey(ci,si),a=raw.records?.[key];if(a){s.records[key]={clears:clamp(a.clears,0,MISSIONS),attempts:clamp(a.attempts,0,100000),correct:clamp(a.correct,0,1e8),seen:clamp(a.seen,0,1e8)};s.records[key].correct=Math.min(s.records[key].correct,s.records[key].seen)}
   if(raw.mistakes?.[key])s.mistakes[key]=clamp(raw.mistakes[key],0,10000)
  }
  for(let ui=0;ui<=COURSES[ci].units.length;ui++)if(raw.bosses?.[bossKey(ci,ui)])s.bosses[bossKey(ci,ui)]=true;
 }
 const a=raw.run;
 if(a&&['skill','boss','final','review'].includes(a.kind)&&Number.isInteger(a.ci)&&COURSES[a.ci]){
  const ci=a.ci,si=clamp(a.si,0,courseSkills(ci).length-1),ui=clamp(a.ui,0,COURSES[ci].units.length-1),mi=clamp(a.mi,0,MISSIONS-1);
  const run={kind:a.kind,ci,si,ui,mi,attempt:clamp(a.attempt,0,1e8),index:0,results:[],answered:null,reward:!!a.reward,attempted:!!a.attempted,hint:clamp(a.hint,0,2),started:clamp(a.started,0,now),reviewSkills:Array.isArray(a.reviewSkills)?a.reviewSkills.filter(i=>Number.isInteger(i)&&i>=0&&i<courseSkills(ci).length).slice(0,courseSkills(ci).length):[]};
  run.index=clamp(a.index,0,maxRunQuestions(run)-1);
  run.results=Array.isArray(a.results)?a.results.slice(0,run.index).map(v=>v===true):[];
  if(run.results.length===run.index){if(a.answered&&typeof a.answered.ok==='boolean')run.answered={ok:a.answered.ok,independent:!!a.answered.independent,skipped:!!a.answered.skipped};s.run=run}
 }
 return resources(s,now);
}
export const buildingCost=(s,i)=>({coins:30+40*s.buildings[i],food:(i===0?4:8)+3*s.buildings[i],materials:(i===1?4:8)+3*s.buildings[i]});
export function workshop(s,i=0){
 if(![0,1,2].includes(i)||s.buildings[i]>=4)return false;
 const cost=buildingCost(s,i);
 if(s.coins<cost.coins||s.food<cost.food||s.materials<cost.materials)return false;
 s.coins-=cost.coins;s.food-=cost.food;s.materials-=cost.materials;s.buildings[i]++;s.upgrade++;return true;
}
export function start(s,kind,ci,si=0,mi=0,ui=0,now=Date.now()){
 if(!COURSES[ci]||!courseSkills(ci)[si])return false;
 if(kind==='skill'&&(!unitUnlocked(s,ci,unitOf(ci,si))||mi>skillRecord(s,ci,si).clears||mi<0||mi>=MISSIONS))return false;
 if(kind==='boss'&&(!COURSES[ci].units[ui]||!unitReady(s,ci,ui)||!unitUnlocked(s,ci,ui)))return false;
 if(kind==='final'&&!finalReady(s,ci))return false;
 if(!['skill','boss','final','review'].includes(kind))return false;
 const a=skillRecord(s,ci,si);
 const reviewSkills=kind==='review'?courseSkills(ci).map((_,i)=>i).filter(i=>skillRecord(s,ci,i).seen>0).sort((a,b)=>(s.mistakes[skillKey(ci,b)]||0)-(s.mistakes[skillKey(ci,a)]||0)):[];s.run={kind,ci,si,mi,ui,reviewSkills,attempt:(now%100000000+a.attempts)>>>0,index:0,results:[],answered:null,reward:false,attempted:false,hint:0,started:now};
 return true;
}
export function posed(s){
 const r=s.run;let si=r.si,mi=r.mi,qi=r.index;
 if(r.kind==='boss'){const unit=COURSES[r.ci].units[r.ui];si=unitStart(r.ci,r.ui)+(qi%unit.skills.length);mi=8+qi%2}
 if(r.kind==='final'){si=(qi*13)%courseSkills(r.ci).length;mi=9}
 if(r.kind==='review'){const ranked=r.reviewSkills||[];if(ranked.length)si=ranked[qi%ranked.length];mi=5}
 // Later regular missions interleave previously cleared skills from the same unit,
 // while most tasks continue to target the selected skill.
 if(r.kind==='skill'&&r.mi>=5&&qi%5===4){let first=unitStart(r.ci,unitOf(r.ci,si));if(si>first){let previous=first+(qi%Math.max(1,si-first));if(skillRecord(s,r.ci,previous).clears>0)si=previous}}
 let item=makeQuestion(r.ci,si,mi,qi,r.attempt);
 // Recall-to-audit: learners verify a proposed result, then correct it mentally.
 // Audit tasks still require reasoning; exact answer is disclosed only in feedback.
 if(r.kind==='skill'&&r.mi===6&&qi%3===1&&!item.choices){const correct=qi%2===0;const proposal=correct?item.answer:Number((item.answer+(item.answer===0?1:Math.max(1,Math.abs(item.answer)*.2))).toFixed(5));
 item={...item,prompt:item.prompt+' A scout proposes '+proposal+'. Is that correct?',answer:correct?'Correct':'Incorrect',choices:['Correct','Incorrect'],solution:item.solution+' The correct result is '+item.answer+'.'};}
 return {...item,si};
}
export function answer(s,value,skip=false,now=Date.now()){
 const r=s.run;if(!r||r.answered)return null;
 resources(s,now);const item=posed(s),ok=!skip&&check(item,value),independent=ok&&!r.attempted&&r.hint<2;
 if(!ok&&!skip&&!r.attempted){r.attempted=true;return {retry:true,ok:false,item}}
 const key=skillKey(r.ci,item.si),rec=skillRecord(s,r.ci,item.si);s.records[key]=rec;rec.seen++;if(independent)rec.correct++;
 if(!independent)s.mistakes[key]=(s.mistakes[key]||0)+1;else if(s.mistakes[key])s.mistakes[key]--;
 if(s.focus>0){s.focus--;s.focusAt=now;if(ok){s.coins+=(independent?3:1)+s.buildings[2];if(r.index%3===0)s.materials++;}}
 r.reward=independent&&s.focus>0&&(r.index+1)%5===0;r.answered={ok,independent,skipped:skip};return {retry:false,ok,independent,item};
}
export function collect(s,kind){if(!s.run?.reward||!['food','materials','coins'].includes(kind))return false;s[kind]+=({food:4,materials:3,coins:6})[kind];s.run.reward=false;return true;}
export function advance(s){
 const r=s.run;if(!r||!r.answered)return null;
 r.results.push(r.answered.independent);
 const total=maxRunQuestions(r);
 if(r.results.length<total){r.index++;r.answered=null;r.reward=false;r.attempted=false;r.hint=0;return {done:false}}
 const correct=r.results.filter(Boolean).length,needed=Math.ceil(total*(r.kind==='skill'&&r.mi<3?.7:.8)),passed=correct>=needed;
 if(r.kind==='skill'){const key=skillKey(r.ci,r.si),record=skillRecord(s,r.ci,r.si);record.attempts++;if(passed&&record.clears===r.mi){record.clears++;s.coins+=20+r.mi*3;s.food+=2;s.materials+=3}s.records[key]=record;}
 if((r.kind==='boss'||r.kind==='final')&&passed){const key=bossKey(r.ci,r.kind==='final'?COURSES[r.ci].units.length:r.ui);if(!s.bosses[key]){s.bosses[key]=true;s.coins+=r.kind==='final'?500:120;s.materials+=30;s.food+=20}}
 const result={done:true,kind:r.kind,ci:r.ci,si:r.si,ui:r.ui,mi:r.mi,correct,total,needed,passed};s.run=null;return result;
}
