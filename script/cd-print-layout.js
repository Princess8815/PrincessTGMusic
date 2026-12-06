// Separate original reverse illustrations; never use the corresponding front as the reverse.
const key=name=>String(name||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const artwork={
 accidentalsongwriterchallenge:{file:"accidental-songwriter-challenge.png",back:"accidental-songwriter-challenge-back.avif",side:"left"},
 aroundtheworld:{file:"around-the-world.png",back:"around-the-world-back.avif",side:"left"},
 challenges:{file:"challenges.png",back:"challenges-back.avif",side:"left"},
 dedication:{file:"dedication.png",back:"dedication-back.avif",side:"left"},
 fragile:{file:"fragile.png",back:"fragile-back.avif",side:"left"},
 holidays:{file:"holidays.png",back:"holidays-back.avif",side:"left"},
 sorrowandlost:{file:"sorrow-and-lost.png",back:"sorrow-and-lost-back.avif",side:"left"},
 unrestrained:{file:"unrestrained.png",back:"unrestrained-back.avif",side:"left"},
 untold:{file:"untold.png",back:"untold-back.avif",side:"left"}
};
export function printArtwork(name){
 const k=key(name);
 return artwork[k]||(k==="accidentalsongwriterschallenge"?artwork.accidentalsongwriterchallenge:null);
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
