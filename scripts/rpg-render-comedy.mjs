import fs from "node:fs";
import path from "node:path";
import {spawnSync} from "node:child_process";

const RATE=24000, RUN=1800, dir=path.resolve(process.argv[2]||process.env.TEMP||".");
const out=path.resolve("rpg/assets/comedy");
const specs=[
 ["permit","The Puddle Permit"],
 ["keyboard","Please Press Any Gill"],
 ["hotel","The Five-Star Hotel"],
];
const names={"Princess":"Marina","Sarah - Mature, Reassuring, Confident":"Aqualily","Roger - Laid-Back, Casual, Resonant":"Old Fin"};
const cmd=(exe,args)=>{const r=spawnSync(exe,args,{windowsHide:true,encoding:"utf8"});if(r.status!==0)throw Error(exe+": "+(r.error?.message??r.stderr));return r.stdout.trim();};
const quoteSafe=code=>code.replace(/[\u2028\u2029]/g,c=>"\\u"+c.codePointAt(0).toString(16));
const readJson=p=>JSON.parse(fs.readFileSync(p,"utf8").replace(/^\uFEFF/,""));
const pulse=(t,l=0,d=.2)=>t<l?0:Math.exp(-(t-l)/d);
const tone=(t,f)=>Math.sin(2*Math.PI*f*t);
function fx(key,seed){
 const duration=/rain|crowd|applause/.test(key)?1.55:/train|wind|pour/.test(key)?1.25:/step|cart|printer|ring/.test(key)?1.08:.72;
 const n=Math.floor(duration*RATE),bytes=Buffer.alloc(n*2);
 let brown=0,last=0;
 for(let i=0;i<n;i++){
  const t=i/RATE;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;brown=.92*brown+.08*noise;
  const scratch=noise-last;last=noise;
  let value=0;
  if(/knock|clank/.test(key)){
   const strike=(from)=>pulse(t,from,.041)*(.44*tone(t-from,/clank/.test(key)?506:147)+.10*noise);
   value=strike(.02)+.72*strike(.16)+.58*strike(.30);
  }else if(/step|cart/.test(key)){
   const fast=/running/.test(key),stride=fast?.17:.26;
   for(let k=0;k<(fast?5:4);k++){const at=.02+k*stride;value+=pulse(t,at,.065)*(.21*tone(t-at,85+11*(k%2))+.58*brown);}
  }else if(/splash|plop|squelch|pour/.test(key)){
   value=pulse(t,.015,/pour/.test(key)?.38:.16)*(.35*noise+.64*brown+.20*tone(t,87+50*t));
   value+=pulse(t,.14,.055)*.31*tone(t,520-310*t);
  }else if(/clock|chime|bell|beep|ring|whistle/.test(key)){
   const f=/whistle/.test(key)?354:/clock|bell/.test(key)?623:890;
   for(let i=0;i<(/whistle/.test(key)?2:3);i++){const from=i*(/whistle/.test(key)?.31:.15); value+=pulse(t,from,.15)*(.23*tone(t-from,f+i*16)+.10*tone(t-from,f*1.48));}
  }else if(/wind|rain|crowd/.test(key)){
   value=Math.sin(Math.PI*t/duration)*(.50*brown+.15*noise)*(1+.23*tone(t,4));
  }else if(/applause|printer/.test(key)){
   value=(.23*noise+.9*brown)*(.25+.75*Math.abs(tone(t,/printer/.test(key)?11:8)))*Math.sin(Math.PI*t/duration);
  }else{
   value=(.35*scratch+.32*brown)*Math.abs(tone(t,14))*Math.exp(-t/.285);
  }
  const fade=Math.min(1,t/.012,(duration-t)/.045);
  bytes.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value*fade*.37))*32767),i*2);
 }
 return bytes;
}
function captionPieces(text){
 const words=text.replace(/\[[^\]]+\]/g,"").trim().split(/\s+/).filter(Boolean),groups=[];
 let line=[];
 for(const word of words){line.push(word);if(line.length>=13||line.length>=6&&/[.!?]$/.test(word)){groups.push(line);line=[];}}
 if(line.length)groups.push(line);return groups;
}
function oneEpisode(number,finish=false){
 const [set,shortTitle]=specs[number-1],base="gills-"+number;
 const wav=path.join(dir,"gills-render-"+number+".wav");
 let marks=readJson(path.join(dir,"gills-timing-"+number+".json"));
 let effects=readJson(path.join(dir,"gills-effects-"+number+".json"));
 if(marks.length<35||!marks.every(v=>Number.isFinite(v.start)&&Number.isFinite(v.end)&&v.end>v.start&&Object.hasOwn(names,v.name)))throw Error("Invalid studio timing for episode "+number);
 const rawName=path.join(dir,base+"-dry.pcm"),editName=path.join(dir,base+"-mix.pcm");
 cmd("ffmpeg",["-hide_banner","-loglevel","error","-y","-i",wav,"-ac","1","-ar",String(RATE),"-f","s16le",rawName]);
 let raw=fs.readFileSync(rawName);let authored=fs.readFileSync(path.join(dir,"gills-episode-"+number+".txt"),"utf8").replace(/^\uFEFF/,"").trim();
 const extra=path.join(dir,"gills-addon-render-"+number+".wav");
 if(fs.existsSync(extra)){
  const extraMark=readJson(path.join(dir,"gills-addon-timing-"+number+".json")),extraEffects=readJson(path.join(dir,"gills-addon-effects-"+number+".json"));
  if(extraMark.length<10||!extraMark.every(v=>Number.isFinite(v.start)&&Number.isFinite(v.end)&&v.end>v.start&&Object.hasOwn(names,v.name)))throw Error("Invalid final act timing");
  const extension=path.join(dir,base+"-act2.pcm");
  cmd("ffmpeg",["-hide_banner","-loglevel","error","-y","-i",extra,"-ac","1","-ar",String(RATE),"-f","s16le",extension]);
  const sting=fx("bell",number*5),offset=(raw.length+sting.length)/(2*RATE),oldTurns=marks.length;
  raw=Buffer.concat([raw,sting,fs.readFileSync(extension)]);
  marks=marks.concat(extraMark.map(m=>({...m,start:m.start+offset,end:m.end+offset})));
  effects=effects.concat(extraEffects.map(c=>c.after<0?{...c,at:offset}:{...c,after:c.after+oldTurns}));
  authored+="\n\n"+fs.readFileSync(path.join(dir,"gills-addon-"+number+".txt"),"utf8").replace(/^\uFEFF/,"").trim();
 }
 const rawSec=raw.length/(2*RATE);
 const opening=fx("clock-chime",number*11),closing=fx("bell",number),inserts=[];
 for(const [i,cue] of effects.entries()){
  const at=cue.at??(cue.after<0?0:marks[cue.after]?.end);if(!Number.isFinite(at)||at>rawSec)throw Error("A sound cue has no matching voiced line");
  inserts.push({at:Math.round(at*RATE),sound:fx(cue.effect,14034+number*73+i),effect:cue.effect});
 }
 const spans=[opening];let cursor=0;
 for(const cue of inserts.sort((a,b)=>a.at-b.at)){spans.push(raw.subarray(cursor*2,cue.at*2),cue.sound);cursor=cue.at;}
 spans.push(raw.subarray(cursor*2),closing);
 const edited=Buffer.concat(spans);fs.writeFileSync(editName,edited);
 const tempo=(edited.length/(2*RATE))/(RUN-1.1);
 if(tempo<.77||tempo>1.22)throw Error("Natural cut for episode "+number+" is "+rawSec.toFixed(1)+" seconds, too far from 30 minutes for transparent speed adjustment.");
 function time(sec,after=true){
  const sample=Math.round(sec*RATE);let length=opening.length/2;
  for(const cue of inserts)if(cue.at<sample||after&&cue.at===sample)length+=cue.sound.length/2;
  return Math.round(((sample+length)/RATE/tempo)*100)/100;
 }
 const cues=[];
 for(const mark of marks){
  const parts=captionPieces(mark.text||""),count=parts.reduce((n,p)=>n+p.length,0);let done=0;
  for(const part of parts){
   const start=mark.start+(mark.end-mark.start)*done/count;done+=part.length;
   const end=mark.start+(mark.end-mark.start)*done/count;
   cues.push({start:time(start),end:time(end,false),name:names[mark.name],text:part.join(" ")});
  }
 }
 let inserted=opening.length/2;
 for(const cue of inserts){const start=(cue.at+inserted)/RATE/tempo;inserted+=cue.sound.length/2;const end=(cue.at+inserted)/RATE/tempo;cues.push({start:Math.round(start*100)/100,end:Math.round(end*100)/100,name:"",text:"["+cue.effect.replaceAll("-"," ")+"]"});}
 cues.sort((a,b)=>a.start-b.start);
 const audio=base+".mp3",target=path.join(out,audio);
 cmd("ffmpeg",["-hide_banner","-loglevel","error","-y","-f","s16le","-ar",String(RATE),"-ac","1","-i",editName,"-af","atempo="+tempo.toFixed(7)+",loudnorm=I=-18:TP=-1.5:LRA=9,apad,atrim=duration=1800","-ac","1","-ar","24000","-c:a","libmp3lame","-b:a","64k","-metadata","title="+shortTitle,"-metadata","artist=Gills & Grievances",target]);
 const dur=Number(cmd("ffprobe",["-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",target]));
 if(!Number.isFinite(dur)||Math.abs(dur-RUN)>.15||!cues.length)throw Error("Incorrect master duration");
 fs.mkdirSync(path.join(out,"scripts"),{recursive:true});fs.writeFileSync(path.join(out,"scripts",base+".txt"),authored+"\n");
 const result={id:base,number,set,shortTitle,title:"Gills & Grievances: "+shortTitle,seconds:RUN,local:true,audio,cues};
 fs.writeFileSync(path.join(dir,base+"-catalog.json"),JSON.stringify(result));
 console.log(JSON.stringify({number,rawSeconds:rawSec,seconds:dur,cues:cues.length,effects:effects.length,tempo:tempo.toFixed(3),bytes:fs.statSync(target).size}));
}
const only=Number(process.argv[3]);
if(only)oneEpisode(only);else{
 for(let i=1;i<=3;i++)if(!fs.existsSync(path.join(dir,"gills-"+i+"-catalog.json")))oneEpisode(i);
 const episodes=specs.map((_,i)=>readJson(path.join(dir,"gills-"+(i+1)+"-catalog.json")));
 fs.writeFileSync("rpg/script/tv-comedy-lineup.js","// Generated by scripts/rpg-render-comedy.mjs from the voiced episodes and timed sound cues.\nexport const COMEDY_EPISODES=Object.freeze([\n"+episodes.map(ep=>" "+quoteSafe(JSON.stringify(ep))).join(",\n")+"\n]);\n");
}

