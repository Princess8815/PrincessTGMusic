// Print-only album themes, based on the corresponding front artwork.
// No embedded tracklists: these are supplied by the live album catalog.
const key=name=>String(name||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const themes={
 accidentalsongwriterchallenge:["#241337","#ff79bd","#56e9ff","#ffd78a","notes"],
 aroundtheworld:["#081d46","#77dfff","#b38bff","#ffda7f","orbit"],
 challenges:["#101e35","#56e8ff","#a9c5e8","#ffcb76","mountain"],
 dedication:["#28101e","#e99ab9","#b67b55","#ffd59e","piano"],
 fragile:["#352036","#f3b4d1","#b7a7ed","#fff0d5","heart"],
 holidays:["#102b32","#e8c371","#d95661","#fff3cf","snow"],
 sorrowandlost:["#0b2037","#93bad8","#c092ab","#f0d0a0","rain"],
 unrestrained:["#25080f","#ff576a","#45d9ff","#ffe2cf","chain"],
 untold:["#190d35","#c9a5ff","#70dfff","#f2e1ff","book"]
};
export function printTheme(name){
 const k=key(name);
 return themes[k]|| (k==="accidentalsongwriterschallenge"?themes.accidentalsongwriterchallenge:null);
}
export function balancedVolumes(total,count){
 if(!Number.isInteger(total)||!Number.isInteger(count)||total<1||count<1||count>total)throw Error("Choose between 1 and the number of tracks.");
 return Array.from({length:count},(_,i)=>Math.floor(total/count)+(i<total%count?1:0));
}
export function splitVolumes(tracks,counts,names=[]){
 if(!counts.length||counts.some(n=>!Number.isInteger(n)||n<1)||counts.reduce((a,b)=>a+b,0)!==tracks.length)throw Error("Volume track counts must add up to all "+tracks.length+" songs.");
 let start=0;
 return counts.map((count,i)=>{
  const result={number:i+1,label:counts.length>1?"Volume "+(i+1):"",name:String(names[i]||"").trim(),tracks:tracks.slice(start,start+count)};
  start+=count;return result;
 });
}
