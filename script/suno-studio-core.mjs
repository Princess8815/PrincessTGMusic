export const MAX_DRAFT = 50000;
export const MAX_AUDIO = 24 * 1024 * 1024;
export const DIRECTIONS = {
 title: "Song title", genre: "Genre and influences", mood: "Mood and energy", vocals: "Vocal character and delivery",
 instruments: "Instruments", rhythm: "Tempo, rhythm and groove", structure: "Section-by-section arrangement",
 production: "Mix and production", avoid: "Avoid / exclude"
};
export const count = s => [...s].length;

export function splitLyrics(raw, limit) {
 if (!Number.isInteger(limit) || limit < 500 || limit > 20000) throw Error("Set a target limit between 500 and 20,000.");
 if (count(raw) > MAX_DRAFT) throw Error("Draft exceeds 50,000 characters.");
 if (!raw.trim()) return [];
 const sections = raw.split(/(?<=\n)(?=\s*\[[^\]\n]+\]\s*(?:\r?\n|$))/u);
 const parts = [];
 let part = "";
 const append = line => {
  if (count(line) > limit) throw Error("A single line exceeds the target. Add a line break or increase the target.");
  if (count(part + line) > limit) { parts.push(part); part = ""; }
  part += line;
 };
 for (const section of sections) {
  if (count(section) <= limit) append(section);
  else for (const line of section.match(/[^\n]*\n|[^\n]+$/g) || []) append(line);
 }
 if (part) parts.push(part);
 return parts;
}

export function chatBrief(fields, lyrics, i, total, revision="") {
 const request = revision.trim()
  ? "Help me refine only the element named below. Suggest changes first; no generation and no lyric edits unless requested."
  : "Prepare this song using @Suno. Show the final inputs and any unsupported controls before generating. Wait for my approval before spending credits.";
 return [
  request,
  ...Object.entries(DIRECTIONS).filter(([k]) => fields[k]?.trim()).map(([k,label]) => label + ": " + fields[k].trim()),
  "Treat musical direction as guidance, not guaranteed production controls. No profanity or spoken narration. Use my lyrics verbatim; bracketed section labels are directions, not sung words.",
  ...(revision.trim() ? ["Element / change: " + revision.trim()] : []),
  ...(lyrics ? [total>1 ? `Lyrics part ${i+1} of ${total}. ${i===0 ? "Start the song with this part." : "Extend the existing take using only this part."}` : "Lyrics:",
   lyrics] : [])
 ].join("\n\n");
}

export function lyricLines(text) {
 return text.split(/\r?\n/).map((line, i) => ({index:i, text:line.replace(/\[[^\]\n]+\]/g," ").trim()}))
  .filter(line => /[\p{L}\p{N}]/u.test(line.text));
}
const tokens = text => text.toLowerCase().normalize("NFKC").match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu)?.map(s=>s.replace(/['’]/g,"")) ?? [];
export function lineTiming(lines, words, duration) {
 const observed = words.filter(w=>typeof w?.text==="string" && Number.isFinite(w.start) && Number.isFinite(w.end)
  && w.start>=0 && w.end>w.start && w.end<=duration+0.15)
  .flatMap(w=>tokens(w.text).map(token=>({token,start:w.start,end:Math.min(w.end,duration),loss:Number.isFinite(w.loss)?w.loss:null})));
 let pos=0, last=0;
 return lines.map(line=>{
  const expected=tokens(line.text);
  let found=-1;
  for(let j=pos;j<=pos+12 && j+expected.length<=observed.length;j++){
   if(observed[j].start<last-0.04) continue;
   if(expected.every((t,k)=>observed[j+k].token===t)){found=j;break;}
  }
  if(found===-1) return {...line,start:null,end:null,review:true,loss:null};
  const slice=observed.slice(found,found+expected.length), start=slice[0].start, end=slice.at(-1).end;
  const losses=slice.map(w=>w.loss).filter(x=>x!==null);
  const loss=losses.length ? Math.max(...losses) : null;
  const review=found!==pos || slice.some((w,k)=>k>0 && (w.start-slice[k-1].end>4 || w.start<slice[k-1].start)) || (loss!==null&&loss>0.6);
  pos=found+expected.length; last=end;
  return {...line,start,end,review,loss};
 });
}
export function clock(s, sep=".") {
 const ms=Math.round(s*1000),pad=(n,w=2)=>String(n).padStart(w,"0");
 return pad(Math.floor(ms/3600000))+":"+pad(Math.floor(ms/60000)%60)+":"+pad(Math.floor(ms/1000)%60)+sep+pad(ms%1000,3);
}
export function timedCues(rows, duration) {
 let last=0;
 return rows.filter(row=>row.start!==null||row.end!==null).map(row=>{
  if(!Number.isFinite(row.start)||!Number.isFinite(row.end)||row.start<0||row.end<=row.start||row.end>duration||row.start<last-0.002)
   throw Error("Check the start/end times for “"+row.text+"”. Times must be in order and within the track.");
  last=row.end;
  return row;
 });
}
export function subtitles(rows, format) {
 if(format==="lrc") return rows.map(r=>{
  const cs=Math.round(r.start*100);
  return "["+String(Math.floor(cs/6000)).padStart(2,"0")+":"+String(Math.floor(cs/100)%60).padStart(2,"0")+"."+String(cs%100).padStart(2,"0")+"]"+r.text;
 }).join("\n")+"\n";
 const sep=format==="srt"?",":".";
 return (format==="vtt"?"WEBVTT\n\n":"")+rows.map((r,i)=>(format==="srt"?(i+1)+"\n":"")
  +clock(r.start,sep)+" --> "+clock(r.end,sep)+"\n"+(format==="vtt"?r.text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"):r.text)).join("\n\n")+"\n";
}
