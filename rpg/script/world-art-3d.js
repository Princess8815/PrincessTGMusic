import {plantModel,wildPlantId} from "./plant-visuals.js";
// Render-only world art. Geometry is seeded by tile position; it never changes resources or collisions.
export function visualNoise(x,z,s=0){let n=Math.imul(Math.floor(x),374761393)^Math.imul(Math.floor(z),668265263)^Math.imul(s+1,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export function treeModel(add,kind,x,y,z){
 const n=s=>visualNoise(x,z,s),h=.85+n(1)*.35,b=.84+n(2)*.34,a=n(3)*6.283,at=(t,c,dx,dy,dz,w,hh,d,ry=0,rz=0,rx=0)=>add(t,c,x+dx*b,y+dy*h,z+dz*b,w*b,hh*h,d*b,ry,rz,rx);
 if(kind==="stick"||kind==="stump"){at("cylinder",0x795437,0,.12,0,.27,.24,.27);at("cylinder",0xd6ae78,0,.245,0,.22,.02,.22);if(kind==="stick")for(let i=0;i<3;i++)at("box",0x846242,(i-1)*.15,.07,.12,.08,.09,.55,a+i*.6);return;}
 const palette={regular:[0x487d43,0x78a952,0x80583b],oak:[0x355e36,0x598c43,0x765039],willow:[0x638e48,0x98ba60,0x817052],pine:[0x315e4b,0x52836a,0x77583e],birch:[0x8baa4f,0xb5c975,0xe0d8c1],maple:[0xb65d37,0xe09a46,0x78523d],dark_oak:[0x294e39,0x46764a,0x503d30],blood:[0x8d354c,0xc24d62,0x543744],magic:[0x6c56a7,0x9e85db,0x59487b],axolotl:[0xc56f9f,0xefafd1,0x825a74],crystal:[0x60b6cb,0xb2e9f1,0x637e96],golden:[0xc8a23b,0xf3d878,0x946a3c]};
 const [leaf,light,bark]=palette[kind]??palette.regular;
 if(kind==="pine"){at("cylinder",bark,0,.75,0,.23,1.5,.23);for(let i=0;i<3;i++)at("cone",i===2?light:leaf,0,.95+i*.55,0,1.5-i*.35,1.15-i*.1,1.5-i*.35,a);return;}
 if(kind==="willow"){at("cylinder",bark,0,.95,0,.26,1.9,.26);at("leaf",light,0,1.85,0,1.45,.58,1.45);for(let i=0;i<7;i++){const q=a+i*Math.PI*2/7,dx=Math.cos(q)*.57,dz=Math.sin(q)*.57,len=.8+n(i+8)*.45;at("leaf",i%2?leaf:light,dx,1.68-len*.4,dz,.33,len,.34,q);at("leaf",leaf,dx*1.08,1.35-len*.45,dz*1.08,.19,.55,.20,q);}return;}
 if(kind==="crystal"){at("cylinder",bark,0,.6,0,.26,1.2,.26);for(let i=0;i<5;i++){const q=a+i*1.26;at("rock",i%2?leaf:light,Math.cos(q)*.27,1.4+n(i+9)*.5,Math.sin(q)*.27,.38,1.05,.38,q,.18);}return;}
 if(kind==="dead"){at("cylinder",bark,0,.9,0,.23,1.8,.23);for(let i=0;i<3;i++){const q=a+i*2.1;at("cylinder",bark,Math.cos(q)*.23,1.25+i*.12,Math.sin(q)*.23,.12,.65,.12,q,.65);}return;}
 const oak=kind==="oak"||kind==="dark_oak",birch=kind==="birch",trunk=oak?1.35:birch?2.1:1.75;
 at("branch",bark,0,trunk/2,0,oak?.38:.25,trunk,oak?.36:.24,0,(n(4)-.5)*.08);for(let i=0;i<4;i++){const q=a+i*1.57;at("branch",bark,Math.cos(q)*.15,.12,Math.sin(q)*.15,.11,.40,.13,q,1.13);}
 for(let i=0;i<(oak?5:4);i++){const q=a+i*2.399,reach=oak?.61:.40,dy=.55+n(i+12)*.25;at("branch",bark,Math.cos(q)*reach*.55,trunk*.73+dy*.20,Math.sin(q)*reach*.55,.14,Math.hypot(reach,dy),.14,-q,Math.atan2(reach,dy));}
 if(birch)for(let i=0;i<4;i++)at("box",0x55544c,.08,.35+i*.33,.04,.12,.055,.17,a+i);
 const crown=oak?1.65:trunk+.12,spread=oak?.70:.46;at("leaf",leaf,0,crown,0,oak?1.45:.95,.87,oak?1.38:.96,a);for(let i=0;i<(oak?11:8);i++){const q=a+i*2.399,rad=spread*(.45+n(i+20)*.65),dy=(n(i+40)-.5)*.75,scale=.44+n(i+60)*.32;at("leaf",i%3===0?light:leaf,Math.cos(q)*rad,crown+dy,Math.sin(q)*rad,scale,scale*(.75+n(i+80)*.35),scale*.92,q,n(i+90)*.6);}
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
const metals={matriarch:[0x654875,0xd6a86a,0x382748],tin:[0xb0bbc1,0xe0e8e9,0x6c7a83],copper:[0xb66e48,0xe4a77d,0x754632],bronze:[0xa47b42,0xd8af68,0x6e5031],iron:[0x65717c,0xa6b2bc,0x424d58],zinc:[0xa9bac4,0xd5e5e9,0x71848c],steel:[0x879ba9,0xd4e2e9,0x4f6374],brass:[0xc3a24e,0xf0d584,0x8b6e30],nickel:[0x99a39c,0xc9d4cc,0x616e66],stainless_steel:[0xc0ccd0,0xe6f2f4,0x788b91],platinum:[0xc8c3da,0xf4efff,0x878198],titanium:[0x647d95,0xa6c4d6,0x40546c],mithril:[0x5788bd,0x9ad5f5,0x345b91],adamantite:[0x488e70,0x8cd6ac,0x285c49],runite:[0x5172bc,0x8aa8f2,0x303e80],axolotlite:[0xcc76a9,0xffbfe2,0x844975],leather:[0x95663f,0xc89969,0x59402d],dragon:[0xb33d49,0xf07f68,0x742735],gold:[0xd4aa4b,0xffdf84,0x91652a]};
export function gearPalette(id){const key=String(id??"").toLowerCase().replace(/ /g,"_");return metals[Object.keys(metals).sort((a,b)=>b.length-a.length).find(k=>key===k||key.startsWith(k+"_"))]??[0x8b8794,0xc7c1d2,0x5b5967];}
export function equippedVisuals(equipment){return Object.fromEntries(VISIBLE_GEAR.flatMap(slot=>{const id=equipment?.get?.(slot)?.id,item=equipment?.item?.(slot);return id&&item?[[slot,{id,name:item.name}]]:[];}));}
export function gearStyle(gear){const key=(String(gear?.id??"")+" "+String(gear?.name??"")).toLowerCase();return /leather|hide|matriarch/.test(key)?"leather":/cloth|robe|linen|hood/.test(key)?"cloth":"metal";}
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
