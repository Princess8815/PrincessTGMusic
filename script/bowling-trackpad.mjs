// Trackpad gestures use logical lane coordinates, not device-dependent movementX.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function trackpadDirection(dx,up,sensitivity=45){const ratio=dx/Math.max(1,up),dead=.12,gain=clamp(sensitivity,0,100)/100;return Math.sign(ratio)*Math.max(0,Math.min(.9,Math.abs(ratio))-dead)*gain*up;}
export function trackpadSample(previous,{dx,dy,now,dt,source},sensitivity=45){
 if(![dx,dy,now,dt].every(Number.isFinite))return {swipe:null,shot:null};
 const up=source==="wheel"?Math.abs(dy):-dy,sign=Math.sign(dy);
 let s=previous;
 if(s&&(s.source!==source||now-s.last>90||now-s.start>240||(source==="wheel"&&sign&&sign!==s.sign)))s=null;
 if(!s){if(up<2||up<Math.abs(dx)*1.15||(source==="pointer"&&up/Math.max(8,dt)<.45))return {swipe:null,shot:null};s={dx:0,up:0,start:now-Math.min(50,Math.max(8,dt)),last:now,source,sign};}
 if(source==="pointer"&&dy>3)return {swipe:null,shot:null};
 s={...s,dx:s.dx+dx,up:s.up+Math.max(0,up),last:now};
 const ms=Math.max(50,now-s.start);
 if(s.up>=55&&s.up/ms>=.45&&s.up>Math.abs(s.dx)*1.15)return {swipe:null,shot:{dx:trackpadDirection(s.dx,s.up,sensitivity),dy:s.up,ms}};
 return {swipe:s,shot:null};
}
