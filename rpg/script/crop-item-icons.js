import {fishItemIcon} from "./fish-visuals.js";
import {PLANT_VISUALS,plantProfile,plantModel} from "./plant-visuals.js";
// Inline SVG avoids image loading, external assets and data-URL CSP restrictions.
const NS="http://www.w3.org/2000/svg",cache=new Map();
const hex=c=>"#"+c.toString(16).padStart(6,"0");
function node(doc,tag,attrs){const e=doc.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;}
function artwork(doc,id,host){
 const p=plantProfile(id),f=p.family,ink=hex(p.fruit),green=hex(p.leaf),light=hex(p.light),edge="#243b2e";
 const add=(tag,attrs)=>host.append(node(doc,tag,attrs));
 const ellipse=(cx,cy,rx,ry,fill,angle=0,stroke=edge)=>add("ellipse",{cx,cy,rx,ry,fill,stroke,"stroke-width":.85,transform:"rotate("+angle+" "+cx+" "+cy+")"});
 const path=(d,fill,stroke=edge,width=1)=>add("path",{d,fill,stroke,"stroke-width":width,"stroke-linejoin":"round","stroke-linecap":"round"});
 const leaf=(x,y,angle=0,len=12,w=4)=>{path("M"+x+" "+y+" q"+(-w*2)+" "+(-len*.6)+" 0 "+(-len)+" q"+(w*2)+" "+(len*.4)+" 0 "+len,green);host.lastChild.setAttribute("transform","rotate("+angle+" "+x+" "+y+")");};
 const crown=(x,y,n=5)=>{for(let i=0;i<n;i++)leaf(x,y,(i-(n-1)/2)*24,9+(i%3)*2,2.8);};
 const shine=(x,y,rx,ry)=>ellipse(x,y,rx,ry,"#ffffff",0,"none");
 const fruit=(x,y,rx,ry)=>{ellipse(x,y,rx,ry,ink);ellipse(x-rx*.32,y-ry*.35,rx*.22,ry*.16,"#fff",0,"none");host.lastChild.setAttribute("opacity",".40");};
 if(f==="root"||f==="bulb"){
  if(/carrot|parsnip|daikon|salsify|scorzonera|burdock/.test(id)){path("M15 16 Q24 10 33 16 Q31 32 17 44 Q20 27 15 16Z",ink);for(let i=0;i<3;i++)path("M"+(18+i)+" "+(23+i*5)+" l5 2","none","#674936",.8);crown(24,16);}
  else{fruit(24,29,13,12);path("M24 40 l-2 5 5 -4","none",edge);if(f==="bulb")for(const x of [19,29])path("M"+x+" 18 Q"+(x-4)+" 30 "+x+" 39","none","#a18a69",.8);crown(24,19);}
 }else if(f==="tuber"){
  for(let i=0;i<3;i++){const x=14+i*9,y=30-(i%2)*7;ellipse(x,y,7,/fingerling|ginger|galangal|cassava/.test(id)?12:8,ink,35+i*18);for(let j=0;j<2;j++)ellipse(x-2+j*4,y-2+j*5,.9,.9,"#6c5245",0,"none");}
 }else if(f==="gourd"||f==="vine"){
  const long=/butternut|cucumber|zucchini|luffa|bottle|spaghetti|delicata|bitter/.test(id);
  if(long){ellipse(24,26,8,17,ink,43);path("M12 35 Q23 26 35 13","none",light,1.2);}
  else{for(let i=-2;i<=2;i++)ellipse(24+i*4,28,7,14,ink,i*7);if(/watermelon/.test(id))for(let i=-1;i<=1;i++)path("M"+(24+i*8)+" 15 Q"+(29+i*8)+" 28 "+(24+i*8)+" 41","none",green,2);}
  path("M24 15 q-2 -5 3 -8","none",green,3);leaf(26,13,65,10,3);
 }else if(f==="pepper"||f==="eggplant"||f==="pod"){
  const long=f==="pod"||/serrano|cayenne|anaheim|jalapeno|banana_pepper|shishito/.test(id);
  if(long){for(let i=0;i<3;i++){const x=12+i*10;path("M"+x+" 12 Q"+(x+10)+" 17 "+(x+3)+" 29 Q"+(x-1)+" 36 "+(x-5)+" 40 Q"+(x+1)+" 23 "+x+" 12Z",ink);path("M"+x+" 13 l2 -5","none",green,2.4);}}
  else{ellipse(24,29,f==="eggplant"?11:13,15,ink,p.variant*5);if(f==="pepper"){ellipse(18,28,7,12,ink,-8);ellipse(30,28,7,12,ink,8);}crown(24,15,4);}
 }else if(f==="fruit"||f==="orchard"){
  if(/pear/.test(id)){path("M24 10 Q30 10 31 20 Q43 31 34 39 Q24 46 14 39 Q5 30 17 20 Q18 10 24 10Z",ink);}
  else if(/chestnut|hazelnut|walnut|pecan|almond/.test(id)){ellipse(19,29,9,13,ink,-24);ellipse(31,28,8,12,ink,30);path("M16 19 l6 19 M28 18 l5 18","none","#624732",1.5);}
  else if(/cherry_tomato|ground_cherry/.test(id)){fruit(15,29,9,9);fruit(31,31,9,9);fruit(25,20,8,8);}
  else{fruit(24,28,13,/plum|mango|fig/.test(id)?16:13);}
  path("M24 16 q-3 -7 2 -9","none",green,2.5);leaf(25,13,65,10,4);
 }else if(f==="berry"||f==="grape"){
  const berry=/strawberry/.test(id);for(let i=0;i<(berry?3:8);i++){const x=24+Math.cos(i*2.4)*((i%3)*5+2),y=25+Math.sin(i*2.4)*((i%3)*5+2)+(berry?4:i*.8);if(berry){path("M"+(x-6)+" "+(y-6)+" Q"+x+" "+(y-10)+" "+(x+6)+" "+(y-6)+" Q"+(x+7)+" "+y+" "+x+" "+(y+9)+" Q"+(x-7)+" "+y+" "+(x-6)+" "+(y-6)+"Z",ink);ellipse(x,y,1,1,"#e9d5a0",0,"none");}else fruit(x,y,5.5,5.5);}
  crown(24,17,4);
 }else if(f==="corn"){
  ellipse(24,25,8,17,ink,-15);for(let j=0;j<6;j++)for(let i=0;i<3;i++)ellipse(19+i*4+j*.65,12+j*4,1.7,1.8,light,0,"#927946");path("M18 41 Q5 26 13 16 Q20 28 24 41Z",green);path("M24 41 Q37 28 34 13 Q31 27 24 41Z",green);
 }else if(f==="tropical"){
  if(id==="pineapple"){ellipse(24,29,12,15,ink);for(let i=0;i<4;i++)for(let j=0;j<3;j++)path("M"+(16+j*7)+" "+(19+i*6)+" l3 3 -3 3 -3 -3Z","none","#87643c",.8);crown(24,17,6);}
  else if(/banana|plantain/.test(id)){for(let i=0;i<3;i++)path("M"+(10+i*5)+" 12 Q"+(12+i*5)+" 35 "+(36+i*2)+" 28 Q"+(32+i*2)+" 44 "+(18+i*4)+" 36 Q"+(6+i*4)+" 28 "+(10+i*5)+" 12Z",ink);}
  else{fruit(24,28,12,16);if(id==="dragon_fruit")for(let i=0;i<4;i++)leaf(16+i*4,20+i*5,70,6,2);crown(24,15,3);}
 }else if(f==="floret"||f==="head"||f==="sprouts"){
  path("M20 42 L21 26 29 26 28 42Z",green);for(let i=0;i<7;i++){const q=i*2.4,x=24+Math.cos(q)*8,y=23+Math.sin(q)*7;ellipse(x,y,7,7,ink);if(f==="head")path("M"+(x-4)+" "+y+" q4 -5 8 0","none",light,.8);}
 }else{
  // Leaf vegetables, herbs, flowers, grains and wild plants use their actual
  // mature model, projected into a small illustrated inventory silhouette.
  const parts=[];plantModel((...a)=>parts.push(a),id,1,0,0,0);
  const projected=parts.map(([type,c,x,y,z,w,h,d,ry,rz=0])=>({c,x:x+z*.25,y:-y+z*.16,w,h:Math.max(h,d*.45),rz}));
  const minX=Math.min(...projected.map(a=>a.x-a.w/2)),maxX=Math.max(...projected.map(a=>a.x+a.w/2)),minY=Math.min(...projected.map(a=>a.y-a.h/2)),maxY=Math.max(...projected.map(a=>a.y+a.h/2)),scale=35/Math.max(.01,maxX-minX,maxY-minY);
  for(const a of projected.sort((a,b)=>b.y-a.y))ellipse(24+(a.x-(minX+maxX)/2)*scale,24+(a.y-(minY+maxY)/2)*scale,Math.max(.8,a.w*scale/2),Math.max(.8,a.h*scale/2),hex(a.c),-a.rz*180/Math.PI);
 }
 // Cultivar-specific tiny leaf accent: distinguishes closely related varieties.
 const q=p.variant;ellipse(39-q*.4,39,2.2,3.8,light,38+q*9,"#36523a");
}
export function cropItemIcon(id,doc=typeof document==="undefined"?null:document){
 if(!doc||typeof id!=="string")return null;const seed=id.endsWith("_seed"),base=seed?id.slice(0,-5):id;
 if(!Object.hasOwn(PLANT_VISUALS,base)&&id!=="wild_seed")return fishItemIcon(id,doc);
 const key=id;let svg=cache.get(key);if(svg?.ownerDocument===doc)return svg.cloneNode(true);
 svg=node(doc,"svg",{viewBox:"0 0 48 48",width:"48",height:"48","aria-hidden":"true",focusable:"false",class:"crop-item-icon"});
 if(seed){const p=plantProfile(base),packet=node(doc,"path",{d:"M8 5 L40 5 42 43 6 43Z",fill:"#e5d2a0",stroke:"#5b4832","stroke-width":1.5});svg.append(packet,node(doc,"path",{d:"M8 5H40V12H8Z M7 37H41V43H7Z",fill:hex(p.leaf)}));const g=node(doc,"g",{transform:"translate(8 8) scale(.67)"});svg.append(g);artwork(doc,id==="wild_seed"?"wild-daisy":base,g);svg.append(node(doc,"ellipse",{cx:38,cy:34,rx:2.2,ry:3.5,fill:"#a17a49",stroke:"#765431","stroke-width":.6}));}
 else artwork(doc,base,svg);
 cache.set(key,svg);return svg.cloneNode(true);
}
