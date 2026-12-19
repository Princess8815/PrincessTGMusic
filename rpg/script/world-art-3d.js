import {plantModel,wildPlantId} from "./plant-visuals.js";
// Render-only world art. Geometry is seeded by tile position; it never changes resources or collisions.
export function visualNoise(x,z,s=0){let n=Math.imul(Math.floor(x),374761393)^Math.imul(Math.floor(z),668265263)^Math.imul(s+1,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
// [shadow leaf, lit leaf, bark, height, crown radius, crown depth, cluster count]
// The silhouettes are distinct even with color disabled: pines taper,
// birches reach up, and oaks fork low into a wide, weighty crown.
const TREE_ART={
 regular:[0x34623b,0x79a84f,0x7b5238,2.04,.70,.85,8],
 oak:[0x2c5432,0x689547,0x725039,1.68,1.01,.72,10],
 dark_oak:[0x253f2f,0x486e3a,0x52392d,1.84,.95,.84,10],
 birch:[0x577b39,0x9eae61,0xdcd1b6,2.70,.53,1.22,8],
 maple:[0x873e2e,0xdc9150,0x774b37,1.97,.92,.71,9],
 pine:[0x254a3b,0x548565,0x715037,2.57,.79,.85,8],
 willow:[0x416b37,0x91ac56,0x756148,1.93,.80,.81,8],
 blood:[0x672b42,0xbd5364,0x583637,1.78,.83,.78,8],
 magic:[0x57448c,0xa086d0,0x59487b,2.22,.66,1.1,8],
 axolotl:[0xa55287,0xe7a1c4,0x825a74,1.93,.87,.74,9],
 crystal:[0x4c9eb4,0xb2e9f1,0x637e96,1.20,.60,.82,8],
 golden:[0x927533,0xe9c65d,0x946237,2.20,.80,.87,9]
};
const blendColor=(a,b,t)=>[16,8,0].reduce((c,k)=>c+(Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)<<k),0);
export function treeCanopyGeometry(T){
 const g=new T.IcosahedronGeometry(.5,1),p=g.getAttribute("position");
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const radius=1+.115*Math.sin(x*15+y*9-z*6)+.068*Math.cos(z*18-y*8+x*4);
  p.setXYZ(i,x*radius,y*radius,z*radius);
 }
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function treeModel(add,kind,x,y,z){
 const n=s=>visualNoise(x,z,s),h=.88+n(1)*.29,b=.85+n(2)*.30,a=n(3)*Math.PI*2;
 const at=(t,c,dx,dy,dz,w,hh,d,ry=0,rz=0,rx=0)=>add(t,c,x+dx*b,y+dy*h,z+dz*b,w*b,hh*h,d*b,ry,rz,rx);
 if(kind==="stick"||kind==="stump"){
  at("branch",0x765137,0,.11,0,.30,.23,.29,a);
  at("cylinder",0xc99f66,0,.226,0,.162,.02,.162);
  if(kind==="stick")for(let i=0;i<3;i++)at("branch",i%2?0x8a6240:0x684b37,(i-1)*.15,.075,.08,.075,.51,.085,a+i*.65,0,Math.PI/2);
  return;
 }
 const [shade,light,bark,trunk,spread,depth,count]=TREE_ART[kind]??TREE_ART.regular;
 const wide=kind==="oak"||kind==="dark_oak",birch=kind==="birch",willow=kind==="willow",pine=kind==="pine",dead=kind==="dead";
 const trunkWidth=wide?.40:willow?.31:birch?.235:.275;
 const segment=(base,tip,width,color=bark)=>{
  const dx=(tip[0]-base[0])*b,dy=(tip[1]-base[1])*h,dz=(tip[2]-base[2])*b;
  at("branch",color,(base[0]+tip[0])*.5,(base[1]+tip[1])*.5,(base[2]+tip[2])*.5,width,Math.hypot(dx,dy,dz)/h,width,0,-Math.atan2(dx,Math.hypot(dy,dz)),Math.atan2(dz,dy));
 };
 const lob=(cx,cy,cz,w,d,seed)=>at("tree-crown",blendColor(shade,light,.20+n(seed)*.69),cx,cy,cz,w,d,w*(.8+n(seed+5)*.4),a+n(seed+2)*Math.PI,(n(seed+4)-.5)*.45);
 const bend=(n(4)-.5)*(willow?.32:.20),sway=[Math.cos(a)*bend,Math.sin(a)*bend];
 const getTrunk=t=>[sway[0]*t*t,trunk*t,sway[1]*t*t];
 segment([0,-.035,0],getTrunk(.63),trunkWidth,blendColor(bark,0x483326,.17));
 segment(getTrunk(.62),getTrunk(1),trunkWidth*.66);
 for(let i=0;i<3;i++){
  const q=a+i*Math.PI*2/3,len=trunkWidth*(.63+n(i+7)*.48);
  segment([Math.cos(q)*len,.025,Math.sin(q)*len],[0,len*.83,0],trunkWidth*.40);
 }
 if(birch)for(let i=0;i<5;i++){
  const q=a+i*2.399,t=.14+i*.14,pt=getTrunk(t);
  at("box",i%2?0x6e594d:0x554e43,pt[0]+Math.sin(q)*.078,pt[1],pt[2]+Math.cos(q)*.078,.116,.025+n(82+i)*.018,.026,q,.06*(i-2));
 }
 if(pine){
  for(let i=0;i<5;i++){
   const q=a+i*2.399,cy=1.17+i*.37,width=(1.60-i*.25)*(.84+n(13+i)*.25),off=.074*(1-i/5);
   at("cone",blendColor(shade,light,.2+i*.115),Math.cos(q)*off,cy,Math.sin(q)*off,width,1.00-i*.075,width*.96,q,(n(i+30)-.5)*.12);
   if(i<3)lob(Math.cos(q)*width*.27,cy-.23,Math.sin(q)*width*.27,width*.54,.26,60+i);
  }
  return;
 }
 if(kind==="crystal"){
  for(let i=0;i<6;i++){
   const q=a+i*2.399,reach=.31+n(14+i)*.19,tip=[Math.cos(q)*reach,1.26+n(38+i)*.45,Math.sin(q)*reach];
   segment(getTrunk(.76),tip,.082);
   at("rock",blendColor(shade,light,n(50+i)),tip[0],tip[1]+.20,tip[2],.26+n(62+i)*.16,.64+n(72+i)*.30,.28,q,.27*(i%2?1:-1));
  }
  return;
 }
 const crowns=[];
 for(let i=0;i<(wide?5:4);i++){
  const q=a+i*2.399,reach=spread*(.58+n(i+20)*.34),t=(wide?.47:.55)+i*.062;
  const start=getTrunk(t),elbow=[Math.cos(q)*reach*.61,trunk*(.79+i*.035),Math.sin(q)*reach*.61];
  const end=[Math.cos(q)*reach,trunk*(willow?.99:.96)+n(32+i)*depth*.36,Math.sin(q)*reach];
  segment(start,elbow,trunkWidth*.43);
  segment(elbow,end,trunkWidth*.25);
  crowns.push(end);
 }
 if(dead)return;
 if(willow){
  lob(sway[0],trunk+.22,sway[1],1.51,.66,66);
  for(let i=0;i<7;i++){
   const q=a+i*Math.PI*2/7,r=.56+n(44+i)*.19,len=.77+n(51+i)*.48;
   lob(Math.cos(q)*r,trunk-.16-len*.18,Math.sin(q)*r,.35,len,67+i);
   if(i%2===0)lob(Math.cos(q)*r*1.12,trunk-.50-len*.29,Math.sin(q)*r*1.12,.21,len*.64,79+i);
  }
  return;
 }
 lob(sway[0],trunk+.23,sway[1],spread*1.43,depth,57);
 for(let i=0;i<count;i++){
  const q=a+i*2.399,anchor=crowns[i%crowns.length],r=spread*(.40+n(i+35)*.55),outer=i<crowns.length;
  const cx=outer?anchor[0]:Math.cos(q)*r,cz=outer?anchor[2]:Math.sin(q)*r;
  const cy=outer?anchor[1]+.13:trunk+.17+(n(i+49)-.37)*depth;
  const width=spread*(outer?.77:.60)*(1+n(i+61)*.28);
  lob(cx,cy,cz,width,depth*(.52+n(i+17)*.30),79+i);
 }
}
export function sceneryModel(add,kind,x,y,z,seed=0){
 const a=visualNoise(x,z,seed)*6.283,at=(t,c,dx,dy,dz,w,h,d,ry=0,rz=0,rx=0)=>add(t,c,x+dx,y+dy,z+dz,w,h,d,ry,rz,rx);
 switch(kind){
 case "bush":case "flowers":case "mushrooms":plantModel(add,wildPlantId(kind,x,z,seed),1,x,y,z);break;
 case "pebbles":for(let i=0;i<3;i++)at("rock",0x8e9893,(i-1)*.13,.045,.05*i,.15,.11,.14,a+i);break;
 case "barrel":at("cylinder",0x9e7043,0,.33,0,.52,.66,.52);for(const h of [.13,.53])at("cylinder",0x666e70,0,h,0,.55,.065,.55);at("cylinder",0xc19966,0,.665,0,.46,.025,.46);break;
 case "crate":at("box",0x9a744b,0,.25,0,.55,.50,.55);for(const s of [-1,1]){at("box",0xc5a06a,s*.22,.25,.285,.065,.49,.035);at("box",0xc5a06a,0,.25+s*.20,.285,.51,.065,.035);}at("box",0xc5a06a,0,.25,.29,.065,.55,.03,0,.75);break;
 case "bench":for(const s of [-1,1])at("box",0x675448,s*.33,.16,0,.12,.32,.28);at("box",0xba9062,0,.34,0,.87,.12,.42);at("box",0xae8255,0,.57,-.17,.87,.29,.09);break;
 case "lamp":at("cylinder",0x515d5d,0,.65,0,.075,1.3,.075);at("box",0x49575b,0,1.29,0,.25,.08,.25);at("box",0xffdb81,0,1.43,0,.20,.24,.20);at("cone",0x49575b,0,1.63,0,.36,.19,.36,a);break;
 case "well":at("cylinder",0x777e78,0,.27,0,.77,.54,.77);at("cylinder",0x39586a,0,.55,0,.60,.045,.60);for(const s of [-1,1])at("box",0x8a6244,s*.31,.85,0,.09,1.05,.09);at("roof",0xa46d55,0,1.45,0,.9,.45,.73);break;
 case "logs":for(let i=0;i<3;i++)at("cylinder",0x91663e,(i-1)*.19,.14+(i===1?.14:0),0,.20,.63,.20,a,0,Math.PI/2);break;
 case "pillar":at("box",0x939b91,0,.09,0,.45,.18,.45);at("cylinder",0xa1aaa0,0,.47,0,.29,.69,.29);at("box",0x8d978c,0,.86,0,.42,.13,.42);break;
 }
}
export const VISIBLE_GEAR=["head","chest","legs","boots","gloves","offhand","ammo"];
const metals={novice_wizard:[0x7552a6,0xe6c476,0x44285d],matriarch:[0x654875,0xd6a86a,0x382748],tin:[0xb0bbc1,0xe0e8e9,0x6c7a83],copper:[0xb66e48,0xe4a77d,0x754632],bronze:[0xa47b42,0xd8af68,0x6e5031],iron:[0x65717c,0xa6b2bc,0x424d58],zinc:[0xa9bac4,0xd5e5e9,0x71848c],steel:[0x879ba9,0xd4e2e9,0x4f6374],brass:[0xc3a24e,0xf0d584,0x8b6e30],nickel:[0x99a39c,0xc9d4cc,0x616e66],stainless_steel:[0xc0ccd0,0xe6f2f4,0x788b91],platinum:[0xc8c3da,0xf4efff,0x878198],titanium:[0x647d95,0xa6c4d6,0x40546c],mithril:[0x5788bd,0x9ad5f5,0x345b91],adamantite:[0x488e70,0x8cd6ac,0x285c49],runite:[0x5172bc,0x8aa8f2,0x303e80],axolotlite:[0xcc76a9,0xffbfe2,0x844975],leather:[0x95663f,0xc89969,0x59402d],dragon:[0xb33d49,0xf07f68,0x742735],gold:[0xd4aa4b,0xffdf84,0x91652a]};
export function gearPalette(id){const key=String(id??"").toLowerCase().replace(/ /g,"_");return metals[Object.keys(metals).sort((a,b)=>b.length-a.length).find(k=>key===k||key.startsWith(k+"_"))]??[0x8b8794,0xc7c1d2,0x5b5967];}
export function equippedVisuals(equipment){return Object.fromEntries(VISIBLE_GEAR.flatMap(slot=>{const id=equipment?.get?.(slot)?.id,item=equipment?.item?.(slot);return id&&item?[[slot,{id,name:item.name}]]:[];}));}
export function gearStyle(gear){const key=(String(gear?.id??"")+" "+String(gear?.name??"")).toLowerCase();return /leather|hide|matriarch/.test(key)?"leather":/cloth|robe|linen|hood|novice_wizard/.test(key)?"cloth":"metal";}
export function armorModel(piece,gear,firstPerson=false){
 const emit=(slot,fn)=>{if(!gear?.[slot])return;const [c,e,d]=gearPalette(gear[slot].id),finish=gearStyle(gear[slot]);const p=(part,type,color,x,y,z,w,h,depth,ry=0,rz=0)=>piece(type,color,x,y,z,w,h,depth,ry,rz,part,finish);fn(p,c,e,d,finish);};
 if(firstPerson){emit("gloves",(p,c,e)=>{p("body","ball",c,0,-.09,.075,.22,.23,.20);p("body","cylinder",e,0,.015,.075,.23,.075,.23);});return;}
 emit("head",(p,c,e,d,f)=>{
  p("head","ball",c,0,.94,-.035,.73,.39,.58);p("head","ball",d,0,.81,-.16,.59,.30,.34);
  p("head","box",e,0,.95,.26,.55,.065,.065);p("head","box",c,0,1.07,.02,.095,.07,.39);
  for(const s of [-1,1]){p("head","box",c,s*.29,.79,.16,.075,.18,.14,0,s*.13);p("head","ball",e,s*.29,.85,.24,.053,.053,.035);}
  if(f==="metal"){p("head","box",d,0,.995,.28,.08,.095,.035);p("head","ball",e,0,1.02,.30,.07,.07,.04);}
 });
 emit("chest",(p,c,e,d,f)=>{
  p("body","ball",d,0,.42,0,.52,.59,.43);p("body","ball",c,0,.45,.065,.49,.53,.43);p("body","ball",c,0,.45,-.13,.42,.49,.22);
  if(f==="metal"){for(let i=0;i<3;i++)p("body","ball",i===0?e:c,0,.34+i*.075,.25,.30-i*.025,.13,.085);p("body","box",e,0,.54,.264,.045,.15,.025);}
  else{for(const s of [-1,1])p("body","box",e,s*.10,.47,.262,.045,.35,.025,0,s*.22);}
  p("body","box",d,0,.225,.035,.48,.08,.40);p("body","box",e,0,.23,.25,.12,.09,.045);p("body","box",d,0,.23,.277,.055,.044,.018);
  for(const [s,side] of [[-1,"left"],[1,"right"]]){p(side+"Arm","ball",c,s*.29,.55,.04,.24,.19,.23);p(side+"Arm","ball",e,s*.30,.59,.055,.22,.075,.21);p(side+"Arm","ball",d,s*.30,.49,.055,.19,.10,.20);p("body","ball",e,s*.16,.53,.249,.037,.037,.024);}
 });
 emit("legs",(p,c,e,d)=>{for(const [s,side] of [[-1,"left"],[1,"right"]]){p(side+"Leg","ball",c,s*.18,.25,.01,.22,.24,.26);p(side+"Leg","box",e,s*.18,.265,.148,.13,.075,.035);p(side+"Knee","ball",d,s*.18,.15,.075,.19,.21,.23);p(side+"Knee","ball",c,s*.18,.18,.155,.15,.12,.09);p(side+"Knee","ball",e,s*.18,.195,.20,.065,.045,.025);}});
 emit("boots",(p,c,e,d)=>{for(const [s,side] of [[-1,"left"],[1,"right"]]){const x=s*.18,k=side+"Knee";p(k,"ball",d,x,.027,.13,.207,.038,.294);p(k,"ball",c,x,.091,.13,.216,.16,.30);p(k,"ball",c,x,.147,.071,.195,.19,.22);p(k,"ball",e,x,.082,.231,.18,.10,.13);p(k,"ball",d,x,.188,.071,.207,.06,.216);p(k,"ball",e,x,.201,.071,.197,.032,.207);p(k,"ball",e,x,.144,.187,.125,.052,.036);}});
 emit("gloves",(p,c,e,d)=>{for(const [s,side] of [[-1,"left"],[1,"right"]]){p(side+"Elbow","ball",c,s*.30,.26,.10,.17,.17,.19);p(side+"Elbow","cylinder",d,s*.30,.35,.075,.18,.095,.18);p(side+"Elbow","box",e,s*.30,.27,.20,.13,.055,.035);}});
 emit("offhand",(p,c,e,d)=>{p("leftElbow","shield",d,-.42,.35,.24,.40,.51,.09,0,-.12);
  // The back is a finished shield, not an unlit dark silhouette. The solid rim,
  // inset rear plate, leather arm loop and raised hand grip face the wielder.
  p("leftElbow","shield",e,-.42,.35,.185,.365,.475,.025,0,-.12);
  p("leftElbow","shield",c,-.42,.35,.164,.321,.416,.026,0,-.12);
  for(const dx of [-.105,.105]){p("leftElbow","box",0x73523a,-.42+dx,.35,.135,.045,.225,.045,0,-.12);for(const dy of [-.087,.087])p("leftElbow","ball",e,-.42+dx,.35+dy,.110,.036,.036,.022);}
  p("leftElbow","box",0x503c2d,-.42,.35,.098,.20,.055,.06,0,-.12);p("leftElbow","shield",e,-.42,.35,.30,.36,.47,.045,0,-.12);p("leftElbow","shield",c,-.42,.35,.334,.30,.40,.035,0,-.12);p("leftElbow","ball",e,-.42,.37,.37,.14,.14,.085);for(const s of [-1,1])p("leftElbow","ball",d,-.42+s*.11,.46,.35,.045,.045,.035);});
 emit("ammo",(p,c,e,d)=>{p("body","cylinder",0x77563d,.21,.52,-.25,.13,.43,.13,0,-.35);for(let i=0;i<3;i++){p("body","cylinder",0x94744d,.16+i*.05,.79,-.25,.022,.28,.022,0,-.35);p("body","cone",e,.16+i*.05,.94,-.25,.065,.10,.065);}});
}
