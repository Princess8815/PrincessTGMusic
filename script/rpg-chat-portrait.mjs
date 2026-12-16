import {portraitDefaults,safeRpgChatPortrait} from "./rpg-chat-cosmetics.mjs";
const NS="http://www.w3.org/2000/svg";
export function rpgChatPortrait(document,record){
 const a=safeRpgChatPortrait(record)||portraitDefaults;
 const svg=document.createElementNS(NS,"svg");
 svg.setAttribute("viewBox","0 0 48 48");svg.setAttribute("class","gc-rpg-portrait");svg.setAttribute("focusable","false");svg.setAttribute("aria-hidden","true");
 const shape=(type,args)=>{const n=document.createElementNS(NS,type);for(const [k,v] of Object.entries(args))n.setAttribute(k,String(v));svg.append(n);return n;};
 const oval=(cx,cy,rx,ry,fill,extra={})=>shape("ellipse",{cx,cy,rx,ry,fill,...extra});
 const path=(d,fill,extra={})=>shape("path",{d,fill,...extra});
 oval(24,24,24,24,"#2d3049");
 const fl=(a.gillStyle==="Long"?9:a.gillStyle==="Rounded"?5:7);
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const x=24+side*(14+i*.45),y=17+i*5;
   oval(x,y,fl,a.gillStyle==="Rounded"?3.3:2.2,a.gills,{transform:"rotate("+(side*(24-i*24))+" "+x+" "+y+")"});
   if(a.gillStyle==="Feathery")for(const n of [-1,1])oval(x+side*3,y+n*1.45,3.2,1.04,a.gills,{transform:"rotate("+side*n*29+" "+(x+side*3)+" "+(y+n*1.45)+")"});
  }
 }
 oval(24,43,12,8,a.skin);oval(24,45,7,5,a.belly);
 if(a.pattern==="Stripes")for(let i=0;i<2;i++)path("M"+(16+13*i)+" 42 l3 1 2 3 -4 -1z",a.gills);
 else if(a.pattern!=="Plain")for(let i=0;i<4;i++)oval(17+i*4.5,43+i%2,a.pattern==="Spots"?1.7:.8,1,a.gills);
 oval(24,24,15,12,a.skin);oval(24,30,7,3.6,a.belly);
 for(const side of [-1,1]){
  const x=24+side*6;
  oval(x,23,a.eyes==="Sparkle"?2.4:1.8,a.eyes==="Sleepy"?.85:2.3,a.eyeColor);
  if(a.eyes!=="Sleepy")oval(x-.5,22,.62,.66,"#fff");
  if(a.blush)oval(24+side*9.7,27.4,2.3,1.1,a.gills,{opacity:.78});
  if(a.face==="Round glasses")oval(x,23,4.5,3.4,"none",{stroke:a.accessoryColor,"stroke-width":1.1});
  if(a.face==="Square glasses")shape("rect",{x:x-4.25,y:19.8,width:8.5,height:6.4,rx:1,fill:"none",stroke:a.accessoryColor,"stroke-width":1.1});
 }
 if(a.face!=="None")path("M22.5 23h3","none",{stroke:a.accessoryColor,"stroke-width":1.05});
 path("M21 29q3 2.5 6 0","none",{stroke:a.eyeColor,"stroke-width":.95,"stroke-linecap":"round"});
 if(a.neck==="Scarf")path("M15 36q9 4 18 0v3q-2 2-7 2v5h-4v-5q-4 0-7-2z",a.accessoryColor);
 if(a.neck==="Necklace"){path("M17 37q7 9 14 0","none",{stroke:a.accessoryColor,"stroke-width":1.7});oval(24,42,1.9,2,a.accessoryColor);}
 if(a.neck==="Bow tie")path("M19 37l5 2 5-2v5l-5-2-5 2z",a.accessoryColor);
 if(a.head==="Bow")path("M16 7l8 3 8-3v8l-8-3-8 3z",a.accessoryColor);
 if(a.head==="Flower"){for(let i=0;i<6;i++){const t=i*Math.PI/3;oval(31+Math.cos(t)*3.2,12+Math.sin(t)*3.2,2.35,2.35,a.accessoryColor);}oval(31,12,1.8,1.8,"#ffe082");}
 if(a.head==="Beanie"){path("M13 15q0-8 11-9 11 1 11 9z",a.accessoryColor);oval(24,6,2.4,2.4,a.accessoryColor);}
 if(a.head==="Crown")path("M16 8l4 3 4-6 4 6 4-3-2 8H18z",a.accessoryColor);
 return svg;
}

let rigModule;
export async function enhanceRpgChatPortrait(document,placeholder,record){
 const model=safeRpgChatPortrait(record);
 if(!model)return;
 try{
  rigModule??=import("../rpg/script/character-preview-3d.js?v=model-head-2");
  const url=await (await rigModule).characterPortraitUrl(model);
  if(!placeholder.isConnected||typeof url!=="string"||!/^data:image\/(?:png|jpeg|webp);base64,/.test(url))return;
  const img=document.createElement("img");
  img.className="gc-rpg-portrait";img.alt="";img.setAttribute("aria-hidden","true");
  img.decoding="async";img.src=url;
  await img.decode();
  if(placeholder.isConnected)placeholder.replaceWith(img);
 }catch{/* Keep the matching SVG on browsers without WebGL. */}
}
