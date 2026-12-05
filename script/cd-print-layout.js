// Front artwork used as a photographic background for these printable backs.
// The layout is specific to each composition; tracklists always come from the catalog.
const key=name=>String(name||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const artwork={
 accidentalsongwriterchallenge:{file:"accidental-songwriter-challenge.png",position:"38% 28%",side:"right"},
 aroundtheworld:{file:"around-the-world.png",position:"50% 25%",side:"left"},
 challenges:{file:"challenges.png",position:"30% 26%",side:"right"},
 dedication:{file:"dedication.png",position:"35% 27%",side:"right"},
 fragile:{file:"fragile.png",position:"50% 23%",side:"left"},
 holidays:{file:"holidays.png",position:"50% 25%",side:"left"},
 sorrowandlost:{file:"sorrow-and-lost.png",position:"29% 24%",side:"right"},
 unrestrained:{file:"unrestrained.png",position:"50% 25%",side:"left"},
 untold:{file:"untold.png",position:"40% 26%",side:"right"}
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
