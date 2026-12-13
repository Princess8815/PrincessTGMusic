import {EXTRA_FISH} from "./food-catalog.js";
// Each species owns a reproducible texture. The same art is used for swimming,
// the fishing meter and inventory; cooked fish retain their markings.
const definitions=new Map();
for(const f of Object.values(EXTRA_FISH))definitions.set(f.raw.replace(/^raw_/,""),f);
for(const id of ["shrimp","trout","salmon"])definitions.set(id,{raw:"raw_"+id,cooked:"cooked_"+id});
const profiles=new Map(),textures=new Map();
function hash(text){let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const palettes={silver:[190,25,63],amber:[36,72,53],azure:[205,72,46],prismatic:[280,65,55],astral:[255,49,36],reed:[94,36,45],copper:[19,67,48],jade:[157,55,39],velvet:[319,57,40],obsidian:[220,19,24],pond:[114,28,58],salmon:[9,66,58],trout:[162,36,48],shrimp:[13,57,64]};
const hsl=(h,s,l)=>"hsl("+((h%360+360)%360)+" "+s+"% "+Math.max(8,Math.min(96,l))+"%)";
export function fishSpeciesId(id){if(typeof id!=="string")return null;const key=id.replace(/^(raw_|cooked_)/,"");return definitions.has(key)?key:null;}
export function fishTextureProfile(id){
 const key=fishSpeciesId(id);if(!key)return null;if(profiles.has(key))return profiles.get(key);
 const seed=hash(key),r=random(seed),base=palettes[key.split("_")[0]]??[r()*360,48,52];
 const hue=base[0]+(r()-.5)*36,sat=Math.min(95,base[1]+r()*15),light=base[2]+(r()-.5)*15;
 const shape=/shrimp/.test(key)?"shrimp":/eel|lamprey|loach/.test(key)?"eel":/flounder|halibut/.test(key)?"flat":/swordfish|marlin|gar|paddlefish/.test(key)?"bill":/catfish|barbel/.test(key)?"whisker":/koi|carp|bream|sunfish|gourami|tilapia/.test(key)?"deep":/tuna|mackerel|dorado|pike|salmon|trout/.test(key)?"torpedo":"standard";
 const pattern=key.includes("spotted")?0:key.includes("striped")?1:key.includes("golden")?2:key.includes("crested")?3:key.includes("longfin")?4:Math.floor(r()*6);
 const p={key,seed,shape,pattern,hue,sat,light,accent:hue+65+r()*130,fin:hue+(r()-.5)*85,depth:.85+r()*.30,tail:.8+r()*.36,finSize:key.includes("longfin")?1.65:.75+r()*.65,marks:Array.from({length:22},()=>[r(),r(),r()]),signature:Array.from({length:8},(_,i)=>(seed>>>(i*4))&15)};
 profiles.set(key,p);return p;
}
export function paintFish(ctx,p,cooked=false){
 const {shape,pattern,hue,sat,light,accent,fin,depth,tail,finSize}=p;
 const slender=shape==="eel"?.46:shape==="torpedo"||shape==="bill"?.74:shape==="deep"||shape==="flat"?1.30:1;
 const d=17*depth*slender,cy=48,front=shape==="bill"?132:126,back=shape==="eel"?31:45;
 const edge="#19323c",body=hsl(hue,sat,light),belly=hsl(hue+12,sat*.48,light+28),dark=hsl(hue,sat,light-23),mark=hsl(accent,Math.max(35,sat),light-18),bright=hsl(accent,sat,light+22),finColor=hsl(fin,sat,light-8);
 function path(points,fill,stroke=edge,width=1.7){ctx.beginPath();points(ctx);ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
 if(shape==="shrimp"){
  for(let i=0;i<7;i++){const a=-.85+i*.40,x=88+Math.cos(a)*28,y=48+Math.sin(a)*24;ctx.beginPath();ctx.ellipse(x,y,12-i*.65,10-i*.55,a,0,Math.PI*2);ctx.fillStyle=cooked?(i%2?"#de805a":"#f9bf9a"):(i%2?body:belly);ctx.fill();ctx.strokeStyle=cooked?"#99543f":dark;ctx.lineWidth=1.5;ctx.stroke();}
  path(c=>{c.moveTo(72,67);c.lineTo(49,79);c.lineTo(48,64);c.lineTo(65,57);},finColor);
  ctx.strokeStyle=bright;ctx.lineWidth=1.8;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(101,37+i*3);ctx.quadraticCurveTo(132,15+i*8,145,24+i*8);ctx.stroke();}
  ctx.fillStyle=edge;ctx.beginPath();ctx.arc(112,29,3.2,0,Math.PI*2);ctx.fill();
 }else{
  path(c=>{c.moveTo(back+9,cy);c.quadraticCurveTo(23,cy-d*.65,20,cy-d*tail);c.lineTo(25,cy);c.lineTo(20,cy+d*tail);c.quadraticCurveTo(33,cy+d*.5,back+9,cy);},finColor);
  path(c=>{c.moveTo(62,cy-d*.5);c.lineTo(71,Math.max(5,cy-d-9*finSize));c.lineTo(99,cy-d*.7);},finColor);
  path(c=>{c.moveTo(70,cy+d*.5);c.lineTo(86,Math.min(91,cy+d+9*finSize));c.lineTo(99,cy+d*.5);},finColor);
  const outline=()=>{ctx.beginPath();ctx.moveTo(back,cy);ctx.bezierCurveTo(60,cy-d*1.2,111,cy-d*1.3,front,cy-3);ctx.quadraticCurveTo(front+5,cy+3,front-3,cy+8);ctx.bezierCurveTo(106,cy+d*1.18,63,cy+d*1.03,back,cy);ctx.closePath();};
  const grad=ctx.createLinearGradient(0,cy-d,0,cy+d);grad.addColorStop(0,dark);grad.addColorStop(.38,body);grad.addColorStop(1,belly);outline();ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();ctx.save();ctx.clip();
  if(pattern===1||pattern===3){for(let i=0;i<6+(p.seed%3);i++){const x=51+i*10;ctx.strokeStyle=i%2?mark:bright;ctx.lineWidth=3+p.marks[i][0]*4;ctx.beginPath();ctx.moveTo(x,cy-d*1.2);ctx.quadraticCurveTo(x-8,cy,x+5,cy+d);ctx.stroke();}}
  else if(pattern===4){for(let i=0;i<4;i++){ctx.strokeStyle=i%2?bright:mark;ctx.lineWidth=2+i*.65;ctx.beginPath();ctx.moveTo(40,cy-d*.65+i*d*.43);ctx.quadraticCurveTo(85,cy-d*.8+i*d*.42,127,cy-d*.4+i*d*.25);ctx.stroke();}}
  else if(pattern===2||pattern===5){for(let i=0;i<9;i++){const [a,b,c]=p.marks[i];ctx.fillStyle=i%2?bright:mark;ctx.globalAlpha=.55;ctx.beginPath();ctx.ellipse(53+a*68,cy+(b-.5)*d*1.65,5+c*9,2+c*4,a*3,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}
  else{for(const [a,b,c] of p.marks){ctx.fillStyle=c>.5?bright:mark;ctx.beginPath();ctx.ellipse(49+a*72,cy+(b-.5)*d*1.7,1.3+c*3.2,1+c*2.3,0,0,Math.PI*2);ctx.fill();}}
  // Species-specific scale placement and lateral markings remain distinguishable
  // even when two related species share the same broad pattern and silhouette.
  ctx.strokeStyle="#f3ffff45";ctx.lineWidth=.7;for(let x=52;x<119;x+=7)for(let y=cy-d;y<cy+d;y+=6){ctx.beginPath();ctx.arc(x+(y%2)*3,y,4,-1.1,1.1);ctx.stroke();}
  for(let i=0;i<8;i++){ctx.fillStyle=i%2?dark:bright;ctx.beginPath();ctx.ellipse(54+i*8,cy-2+(p.signature[i]-7.5)*d*.075,2.2,1.6,0,0,Math.PI*2);ctx.fill();}
  if(cooked){ctx.fillStyle="#be71356b";ctx.fillRect(0,0,160,96);ctx.strokeStyle="#704524a6";ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(72+i*14,cy-d);ctx.lineTo(66+i*14,cy+d);ctx.stroke();}}
  ctx.restore();
  ctx.strokeStyle=dark;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(110,cy-d*.57);ctx.quadraticCurveTo(101,cy,111,cy+d*.62);ctx.stroke();
  path(c=>{c.moveTo(91,cy+2);c.lineTo(70,cy+8*finSize);c.lineTo(101,cy+8);},finColor);
  if(shape==="bill")path(c=>{c.moveTo(122,cy-3);c.lineTo(151,cy-1);c.lineTo(126,cy+4);},dark);
  if(shape==="whisker"){ctx.strokeStyle=belly;ctx.lineWidth=1.5;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(123,cy+3);ctx.quadraticCurveTo(140,cy+3+i*4,146,cy+10+i*4);ctx.stroke();}}
  ctx.fillStyle="#f4eec7";ctx.beginPath();ctx.arc(117,cy-d*.20,4.1,0,Math.PI*2);ctx.fill();ctx.fillStyle=edge;ctx.beginPath();ctx.arc(118,cy-d*.20,2.6,0,Math.PI*2);ctx.fill();ctx.fillStyle="white";ctx.beginPath();ctx.arc(117.3,cy-d*.20-.9,.8,0,Math.PI*2);ctx.fill();
 }
}
export function fishTexture(id,doc=typeof document==="undefined"?null:document){
 const p=fishTextureProfile(id);if(!doc||!p)return null;
 const cooked=id.startsWith("cooked_"),key=p.key+":"+(cooked?"cooked":"raw");
 let canvas=textures.get(key);if(canvas?.ownerDocument===doc)return canvas;
 canvas=doc.createElement("canvas");canvas.width=160;canvas.height=96;paintFish(canvas.getContext("2d"),p,cooked);textures.set(key,canvas);return canvas;
}
export function fishItemIcon(id,doc=typeof document==="undefined"?null:document){
 const source=fishTexture(id,doc);if(!source)return null;const icon=doc.createElement("canvas");icon.width=80;icon.height=48;icon.className="fish-item-icon";icon.setAttribute("aria-hidden","true");icon.getContext("2d").drawImage(source,0,0,80,48);return icon;
}
