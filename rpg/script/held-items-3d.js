import {MOONLIGHT_PLUSH_CONTOURS} from "./moonlight-plush-contours.js";
import {gearPalette,armorModel} from "./world-art-3d.js";
import {furnitureModel} from "./furniture-3d.js";
import {BLADE_LENGTH} from "./melee-contact.js";
export const ROTATING_TOOLS=["sword","hoe","seed_bag","watering_can"];
export function heldType(item){
 const k=String(item?.id??item?.name??"").toLowerCase(),cat=item?.category;
 if(item?.furnitureKind)return "furniture";
 if(["computer_case","computer_board","computer_memory","computer_display_kit"].includes(k))return "computer_part";
 if(item?.fishingMethod==="net"||/fishing_net/.test(k))return "fishing_net";
 if(item?.fishingMethod==="harpoon"||/harpoon/.test(k))return "harpoon";
 if(k==="bow_string")return "material";
 if(/bow/.test(k))return "bow";
 if(item?.weaponClass)return item.weaponClass;
 if(item?.toolType)return item.toolType;
 if(cat==="Armor"||/_(helmet|chestplate|leggings|boots|gloves|shield)$/.test(k))return "armor";
 if(k==="ash")return "ash";if(k==="stick")return "stick";if(k==="wood")return "wood";
 if(/_log$/.test(k))return "log";if(/plank/.test(k))return "plank";
 if(/nails$/.test(k))return "nails";if(/arrow$|arrow_shaft/.test(k))return "arrow";
 if(k==="wooden_handle")return "handle";if(/fishing_net/.test(k))return "fishing_net";if(/harpoon/.test(k))return "harpoon";if(/fishing_rod|fly_rod/.test(k))return "fishing_rod";
 if(/hammer/.test(k))return "hammer";if(k==="knife")return "dagger";
 if(cat==="Seed"||/seed/.test(k))return "seed";
 if(cat==="Plant")return "crop";
 if(/shrimp/.test(k))return "shrimp";if(/fish|trout|salmon|carp|bass|cod|tuna|perch|pike|catfish/.test(k))return "fish";
 if(/stone|ore|coal/.test(k))return "rock";if(/bar$|ingot/.test(k))return "bar";
 if(/bucket/.test(k))return "bucket";if(/slime/.test(k))return "slime";if(/berr/.test(k))return "berries";
 if(/meat|beef|chicken/.test(k))return "meat";if(/egg/.test(k))return "egg";
 if(k==="flower"||cat==="Forage")return "flower";if(k==="coin"||cat==="Currency")return "coin";
 if(/bones|claws/.test(k))return "bone";if(k==="thread")return "thread";if(k==="leather")return "leather";
 if(k==="feather")return "feather";if(k==="tinderbox")return "tinderbox";if(/lamp/.test(k))return "lamp";
 if(/letter/.test(k))return "letter";if(/token|collectible/.test(k))return "token";
 if(k==="sprinkler")return "sprinkler";if(cat==="Material")return "material";return "item";
}
const extraMetals={silver:[0xb6c1c8,0xf0f5f6,0x7b8992],electrum:[0xd6c58d,0xf6e9b4,0x94814e]};
export function heldPalette(id){const k=String(id??"");return /^rusty/.test(k)?[0x81624b,0xad8b6a,0x594239]:extraMetals[k.split("_")[0]]??gearPalette(k);}
const woods={wood:0x815b3a,oak:0x875b38,birch:0xd9c9a5,willow:0xa38b52,maple:0xb47d4b,dark_oak:0x473328,blood:0x873a43,magic:0x73549b,axolotl:0xc577a6,pine:0xbba06d,crystal:0x66a5bc,golden:0xc6a34a,cherry:0xad7262,frost:0xa1c6d6,ancient:0x625d44};
export function itemHash(id){let n=2166136261;for(const c of String(id))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function tint(c,n){return [16,8,0].reduce((s,b)=>s+(Math.max(0,Math.min(255,((c>>b)&255)+n))<<b),0);}
export function supplyLabelNeeded(item){return ["seed","crop","material","item"].includes(heldType(item));}
export const BOW_TIP_X=-.22,BOW_TIP_Y=.44;
export function bowDimensions(item){const id=String(item?.id??item?.name??"").toLowerCase().replaceAll(" ","_");return {size:item?.bowKind==="long"||/long_?bow/.test(id)?1.35:1,strung:!id.endsWith("_u")&&!id.endsWith("_(u)")};}
export function bowLimbMesh(){
 const positions=[],indices=[],rings=49,sides=12;
 for(let i=0;i<rings;i++){const t=2*i/(rings-1)-1,y=BOW_TIP_Y*t,x=BOW_TIP_X*t*t,slope=2*BOW_TIP_X*t/BOW_TIP_Y,norm=Math.hypot(1,slope),width=.029*(1-.68*Math.abs(t)),depth=.023*(1-.55*Math.abs(t));for(let j=0;j<sides;j++){const a=j*Math.PI*2/sides,offset=Math.cos(a)*width;positions.push(x+offset/norm,y-offset*slope/norm,Math.sin(a)*depth);}}
 for(let i=0;i<rings-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;indices.push(a,c,b,b,c,d);}
 const bottom=positions.length/3;positions.push(BOW_TIP_X,-BOW_TIP_Y,0);const top=positions.length/3;positions.push(BOW_TIP_X,BOW_TIP_Y,0);
 for(let j=0;j<sides;j++){const k=(j+1)%sides;indices.push(bottom,j,k,top,(rings-1)*sides+k,(rings-1)*sides+j);}
 return {positions,indices};
}
export function bowStringSegments(size=1,charge=0){const nock=BOW_TIP_X-.28*Math.max(0,Math.min(1,charge));return [-1,1].map(sign=>{const tip=[BOW_TIP_X,sign*BOW_TIP_Y*size,0],center=[nock,0,0],dx=center[0]-tip[0],dy=-tip[1];return {tip,center,x:(tip[0]+center[0])/2,y:tip[1]/2,length:Math.hypot(dx,dy),angle:Math.atan2(-dx,dy)};});}
export function heldGeometry(T){
 // Diamond-section blade: sharp silhouette, central ridge, tapered point, two beveled faces.
 const positions=[],indices=[],rings=[[0,.36,.24],[.12,.5,.5],[.79,.43,.44],[1,0,0]];
 for(const [y,w,d] of rings)positions.push(-w,y-.5,0,0,y-.5,d,w,y-.5,0,0,y-.5,-d);
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){const a=j*4+i,b=j*4+(i+1)%4;indices.push(a,b,a+4,b,b+4,a+4);}
 indices.push(0,2,1,0,3,2);const blade=new T.BufferGeometry();blade.setAttribute("position",new T.Float32BufferAttribute(positions,3));blade.setIndex(indices);const flat=blade.toNonIndexed();blade.dispose();flat.computeVertexNormals();
 const shape=(points)=>{const s=new T.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:.8,bevelEnabled:true,bevelSize:.035,bevelThickness:.1,bevelSegments:1,steps:1});geo.translate(0,0,-.4);return geo;};
 const limb=bowLimbMesh(),bowBody=new T.BufferGeometry();bowBody.setAttribute("position",new T.Float32BufferAttribute(limb.positions,3));bowBody.setIndex(limb.indices);bowBody.computeVertexNormals();
 return {bowBody,blade:flat,axeHead:shape([[-.5,-.20],[-.12,-.22],[.26,-.49],[.45,-.32],[.5,0],[.45,.32],[.26,.49],[-.12,.23],[-.5,.20]]),pickHead:shape([[-.5,-.35],[-.42,.08],[-.22,.36],[0,.46],[.22,.36],[.42,.08],[.5,-.35],[.28,-.08],[0,.05],[-.28,-.08]]),hoeHead:shape([[-.47,.36],[.47,.36],[.38,-.46],[-.38,-.46]]),handleRing:new T.TorusGeometry(.35,.045,8,24)};
}
export function heldModel(add,item,dynamicBow=false){
 const id=String(item?.id??item?.name??"").toLowerCase().replaceAll(" ","_"),type=heldType(item),[metal,edge,dark]=heldPalette(id),wood=woods[Object.keys(woods).sort((a,b)=>b.length-a.length).find(k=>id===k||id.startsWith(k+"_"))]??woods.wood,hash=itemHash(id),variation=(hash%997)/997;
 const p=(k,c,x,y,z,w,h,d,ry=0,rz=0,finish="skin")=>add(k,c,x,y,z,w,h,d,ry,rz,finish);
 const shaft=(h=.52)=>{p("cylinder",wood,0,h*.23,0,.052,h,.052);p("cylinder",0x513b2d,0,-.03,0,.065,.16,.065,0,0,"leather");for(let i=0;i<4;i++)p("cylinder",0x8d7155,0,-.09+i*.038,0,.068,.009,.068);};
 if(type==="computer_part"){
  if(id==="computer_case"){p("box",0x36545d,0,.07,0,.25,.36,.24);p("box",0x222e35,0,.08,.127,.21,.31,.025);p("ball",0x81e6b1,0,.18,.15,.032,.032,.018);}
  if(id==="computer_board"){p("box",0x427d5b,0,.08,0,.31,.26,.045);p("box",0xa5ab9c,-.02,.11,.03,.11,.10,.025);for(let i=0;i<4;i++)p("box",0xa79a4c,-.095+i*.064,0,.03,.04,.031,.024);}
  if(id==="computer_memory"){p("box",0x4f7d55,0,.056,0,.30,.13,.046);for(let i=0;i<4;i++)p("box",0x253038,-.10+i*.069,.066,.031,.058,.065,.026);p("box",0xb9a55b,0,.01,.01,.27,.023,.045);}
  if(id==="computer_display_kit"){p("box",0xd0d1bb,0,.16,0,.31,.23,.11);p("box",0x387f83,0,.177,.063,.25,.17,.02);p("box",0xb5beb5,0,.018,.035,.29,.034,.13);}
  return type;
 }
 if(type==="staff"){const hue=Number.parseInt((item.arcaneColor??"#b49b78").slice(1),16);shaft(.76);p("cylinder",wood,0,-.27,0,.05,.43,.05);p("cylinder",metal,0,.59,0,.078,.05,.078,0,0,"metal");p("rock",hue,0,.69,0,.10,.16,.12,0,0,item.arcaneType?"gloss":"skin");return type;}
 if(type==="maul"){shaft(.55);p("box",metal,0,.49,0,.36,.24,.28,0,0,"metal");p("box",edge,0,.49,0,.39,.12,.30,0,0,"metal");return type;}
 if(["sword","dagger","short_sword","long_sword","two_handed_sword","scimitar"].includes(type)){const h=BLADE_LENGTH[type];shaft(.23);p("ball",metal,0,-.14,0,.085,.08,.075,0,0,"metal");p("box",dark,0,.12,0,.245,.045,.085,0,0,"metal");for(const s of [-1,1])p("ball",edge,s*.115,.12,0,.065,.06,.08,0,0,"metal");p("blade",metal,0,.15+h/2,0,.115,h,.055,0,0,"metal");p("box",edge,0,.19+h*.25,.024,.016,h*.43,.008,0,0,"metal");return type;}
 if(type==="hatchet"||type==="pickaxe"||type==="hoe"){shaft(.60);const k=type==="hatchet"?"axeHead":type==="pickaxe"?"pickHead":"hoeHead";p("cylinder",dark,0,.43,0,.083,.12,.08,0,0,"metal");p(k,metal,type==="hatchet"?.10:0,.47,0,type==="pickaxe"?.49:.27,type==="hoe"?.19:.22,.085,0,type==="hoe"?-.32:0,"metal");if(type==="hatchet")p("axeHead",edge,.194,.47,0,.10,.207,.035,0,0,"metal");return type;}
 if(type==="hammer"){shaft(.48);p("box",metal,0,.36,0,.27,.14,.14,0,0,"metal");p("cylinder",edge,.14,.36,0,.14,.045,.14,0,Math.PI/2,"metal");p("box",dark,-.13,.36,0,.08,.09,.12,0,.15,"metal");return type;}
 if(type==="seed_bag"){p("ball",item.seedBagColor??0xc69c64,0,.09,0,.23,.24,.18,0,0,"cloth");p("ball",0xd9b47b,0,.216,0,.134,.093,.125,0,0,"cloth");p("cylinder",0x634631,0,.183,0,.116,.018,.113);p("box",0x657d48,0,.087,.087,.082,.056,.013,0,.04,"cloth");if(id==="rusty_sack"){p("box",0xb38b62,-.038,.074,.089,.050,.053,.012,0,-.34,"cloth");for(let i=0;i<3;i++)p("box",0x685137,-.056+i*.013,.095,.097,.007,.009,.01,0,-.3,"cloth");}if(id==="rainbow_seed_bag")for(const [i,color] of [0xe67476,0xe8b566,0x87bf70,0x67b7d8,0xb383de].entries())p("box",color,0,.055+i*.016,.097,.096,.013,.01,0,0,"cloth");return type;}
 if(type==="watering_can"){p("ball",metal,.04,.10,0,.29,.25,.23,0,0,"metal");p("cylinder",dark,.04,.24,0,.14,.04,.14,0,0,"metal");p("cylinder",edge,.04,.26,0,.11,.012,.11,0,0,"metal");p("cylinder",metal,.24,.14,0,.065,.28,.065,0,-1.12,"metal");p("cylinder",edge,.37,.21,0,.12,.045,.12,0,-1.12,"metal");p("handleRing",dark,-.085,.13,0,.36,.41,.30,0,0,"metal");return type;}
 if(type==="bow"){const {size,strung}=bowDimensions(item);p("bowBody",wood,0,0,0,1,size,1);p("cylinder",0x4a382b,0,0,0,.076,.15,.066,0,0,"leather");for(let i=0;i<6;i++)p("cylinder",0x72543b,0,-.062+i*.025,0,.078,.009,.069,0,0,"leather");for(const sign of [-1,1])p("ball",tint(wood,-20),BOW_TIP_X,sign*BOW_TIP_Y*size,0,.032,.026,.032);if(!dynamicBow&&strung)p("cylinder",0xe3d8bf,BOW_TIP_X,0,0,.007,2*BOW_TIP_Y*size,.007,0,0,"cloth");return type;}
 if(type==="fishing_net"){shaft(.62);for(let i=0;i<12;i++){const a=i*Math.PI/6;p("cylinder",wood,.19*Math.cos(a),.71+.19*Math.sin(a),0,.025,.105,.025,0,a+Math.PI/2);}for(let i=-2;i<=2;i++){p("cylinder",0xb9c6c0,i*.07,.71,0,.009,.28,.009);p("cylinder",0xb9c6c0,0,.71+i*.07,0,.009,.28,.009,0,Math.PI/2);}return type;}
 if(type==="harpoon"){shaft(.84);p("cone",metal,0,.94,0,.10,.30,.10);for(const i of [-1,1])p("cone",metal,i*.07,.84,0,.07,.17,.07,0,i*.48);return type;}
 if(type==="fishing_rod"){shaft(.32);const broken=id.includes("broken"),repaired=id.includes("repaired"),reinforced=id.includes("reinforced"),rodColor=reinforced?0x596b70:wood;for(let i=0;i<(broken?2:4);i++){p("cylinder",rodColor,.018*i,.28+i*.18,0,.045-i*.009,.20,.045-i*.009,0,-.12);p("handleRing",dark,.03+i*.018,.30+i*.18,.018,.08-i*.012,.08-i*.012,.08,0,0,"metal");}p("cylinder",metal,.065,.12,0,.12,.075,.12,0,Math.PI/2,"metal");if(!broken)p("cylinder",0xd8dfd8,.09,.68,.005,.006,.38,.006);else p("branch",0xc5a679,.039,.55,0,.022,.10,.022,0,-.75);if(repaired)for(let i=0;i<4;i++)p("cylinder",0xcab18a,.019,.42+i*.017,0,.06,.012,.06);if(reinforced)for(let i=0;i<3;i++)p("cylinder",edge,.018*i,.28+i*.18,0,.055,.045,.055,0,-.12,"metal");return type;}
 if(type==="stick"){p("branch",wood,0,.065,0,.037,.31,.04,0,-.32);p("branch",wood,.065,.14,0,.022,.13,.023,0,-.96);p("branch",0x9d7850,-.035,.02,.006,.016,.085,.02,0,.65);return type;}
 if(type==="wood"){for(let i=0;i<3;i++){p("box",tint(wood,i*9),0,.06+i*.04,(i-1)*.055,.29,.042,.065,0,.04*(i-1));p("box",0xb98d60,.14,.06+i*.04,(i-1)*.055,.025,.043,.066);}return type;}
 if(type==="log"){p("cylinder",wood,0,.1,0,.16,.38,.16,0,Math.PI/2);for(const s of [-1,1]){p("cylinder",0xc69b65,s*.19,.1,0,.14,.01,.14,0,Math.PI/2);p("cylinder",0xa87949,s*.197,.1,0,.08,.006,.08,0,Math.PI/2);}return type;}
 if(type==="ash"){for(let i=0;i<7;i++){const a=i*2.4;p("rock",i%2?0x777775:0x9c9b95,Math.cos(a)*.064,.035+(i%3)*.014,Math.sin(a)*.055,.075,.045,.066,0,i*.15);}return type;}
 if(type==="rock"){p("rock",id==="coal"?0x303337:0x939b96,0,.12,0,.24,.20,.22);if(/ore/.test(id))for(let i=0;i<3;i++)p("rock",metal,(i-1)*.055,.13+i*.025,.085,.065,.065,.045,0,0,"metal");return type;}
 if(type==="plank"){p("box",wood,0,.08,0,.30,.045,.12);for(let i=0;i<3;i++)p("box",tint(wood,18),0,.104,(i-1)*.035,.28,.006,.008);return type;}
 if(type==="slime"){p("ball",0x6cba78,0,.09,0,.23,.16,.19,0,0,"gloss");return type;}
 if(type==="berries"){for(let i=0;i<6;i++)p("ball",0xa8346a,Math.cos(i)*.055,.09+Math.sin(i*2)*.03,Math.sin(i)*.055,.075,.075,.075);p("leaf",0x60874b,0,.15,0,.11,.035,.08);return type;}
 if(type==="bar"){p("box",metal,0,.10,0,.24,.09,.13,0,.12,"metal");return type;}
 if(type==="seed"){const c=tint(0xb89b67,Math.round(variation*40)-20);p("box",c,0,.11,0,.18,.22,.065);p("box",0xe3cda0,0,.224,0,.19,.027,.071);p("box",0x6c8c50,0,.025,.035,.18,.034,.008);return type;}
 if(type==="shrimp"){for(let i=0;i<6;i++){const a=i*.48;p("ball",/^raw/.test(id)?(i%2?0x889b9c:0xb5b7aa):(i%2?0xe79578:0xefb198),.09*Math.cos(a),.12+.095*Math.sin(a),0,.085-i*.005,.075-i*.004,.075-i*.004,0,a);}p("leaf",0xd86d58,-.10,.15,0,.10,.05,.08);return type;}
 if(type==="fish"){const cooked=id.startsWith("cooked"),salmon=id.includes("salmon"),c=id==="dungeon_fish"?0x63969b:cooked?(salmon?0xe9976c:0xcda97c):salmon?0x7b9997:0x82a4b0;p("ball",c,0,.10,0,salmon?.30:.25,.12,.09);p("cone",tint(c,-22),-.15,.10,0,.11,.12,.065,0,Math.PI/2);p("leaf",tint(c,-15),-.01,.155,0,.09,.08,.045);if(cooked)for(let i=0;i<3;i++)p("box",0x8d664a,-.065+i*.06,.12,.045,.012,.055,.012,0,-.35);else p("ball",0x222a31,.095,.12,.04,.025,.025,.015);return type;}
 if(type==="bucket"){p("shade",metal,0,.12,0,.23,.23,.23,0,0,"metal");p("cylinder",id.includes("milk")?0xfff5e2:dark,0,.24,0,.20,.02,.20);p("handleRing",edge,0,.22,0,.32,.35,.30,0,0,"metal");return type;}
 if(type==="nails"){for(let i=0;i<4;i++){p("cylinder",metal,(i-1.5)*.04,.08,0,.018,.17,.018,0,(i-1.5)*.17,"metal");p("cylinder",edge,(i-1.5)*.04,.165,0,.045,.018,.045,0,0,"metal");}return type;}
 if(type==="arrow"||type==="handle"){p("cylinder",wood,0,.10,0,type==="handle"?.055:.025,.35,.035,0,-.48);if(type==="arrow"&&!id.includes("shaft")){p("blade",metal,.08,.27,0,.055,.09,.024,0,-.48,"metal");for(const s of [-1,1])p("leaf",0xe0d3ac,-.08,.015,s*.015,.045,.09,.03,0,-.48);}if(type==="handle")for(let i=0;i<4;i++)p("cylinder",0x553a29,-.06+i*.015,.01+i*.035,0,.059,.012,.043,0,-.48);return type;}
 if(type==="meat"){const c=id.includes("chicken")?0xdca89b:id.includes("beef")?0xa94c4b:0xb76564;p("ball",c,0,.10,0,.23,.15,.17);p("ball",0xe8c9b2,.06,.13,.04,.10,.04,.09);if(id.includes("chicken"))p("cylinder",0xf2e4c9,-.13,.10,0,.045,.11,.04,0,Math.PI/2);return type;}
 if(type==="egg"){p("ball",0xf1dfbc,0,.095,0,.12,.19,.13);return type;}
 if(type==="flower"){p("branch",0x518448,0,.10,0,.025,.24,.024);for(let i=0;i<6;i++){const a=i*Math.PI/3;p("ball",0xffdc75,Math.cos(a)*.065,.24+Math.sin(a)*.065,0,.075,.075,.035);}p("ball",0xa87537,0,.24,.026,.065,.065,.04);return type;}
 if(type==="coin"){p("cylinder",0xd9b04d,0,.095,0,.18,.025,.18,0,0,"metal");p("cylinder",0xffdb78,0,.11,0,.14,.009,.14,0,0,"metal");return type;}
 if(type==="bone"){p("cylinder",0xe1d6bf,0,.10,0,.042,.22,.043,0,-.60);for(const s of [-1,1])for(const j of [-1,1])p("ball",id.includes("claw")?0x9c8c78:0xeee4d1,s*.06+j*.027,.10+s*.09,0,.065,.062,.065);return type;}
 if(type==="thread"){p("cylinder",0xe7d5bb,0,.10,0,.11,.15,.11);for(const y of [.025,.175])p("cylinder",wood,0,y,0,.16,.035,.16);for(let i=0;i<6;i++)p("cylinder",0xc7ae8e,0,.045+i*.020,0,.115,.007,.115);return type;}
 if(type==="leather"){p("box",0xa3744b,0,.08,0,.22,.035,.15,0,.15,"leather");p("box",0xc19870,-.02,.11,.01,.20,.025,.14,0,-.12,"leather");return type;}
 if(type==="feather"){p("leaf",0xded8c8,0,.13,0,.083,.25,.025,0,-.37);p("branch",0x9b8664,0,.10,.018,.012,.27,.013,0,-.37);return type;}
 if(type==="tinderbox"||type==="letter"){p("box",type==="letter"?0xe8d8b8:0x666b6d,0,.08,0,.19,.12,.07);p("box",type==="letter"?0xb7483c:0xa6a6a0,0,.10,.041,type==="letter"?.045:.14,.043,.01);return type;}
 if(type==="lamp"){p("ball",0xd1a34d,0,.08,0,.18,.10,.13,0,0,"metal");p("cone",0xffd57b,.07,.17,0,.05,.10,.05);p("handleRing",0xa37838,-.095,.085,0,.10,.10,.05,0,0,"metal");return type;}
 if(type==="token"){p("rock",0x8c6eae,0,.12,0,.18,.24,.10);p("ball",0xf2ca67,0,.14,.058,.09,.09,.03,0,0,"metal");return type;}
 if(type==="sprinkler"){p("cylinder",metal,0,.04,0,.17,.08,.17,0,0,"metal");p("cylinder",metal,0,.14,0,.035,.18,.035,0,0,"metal");p("box",edge,0,.23,0,.20,.03,.04,0,0,"metal");return type;}
 if(type==="armor"){const slot=item.equipmentSlot??(/helmet/.test(id)?"head":/chest/.test(id)?"chest":/leggings/.test(id)?"legs":/boots/.test(id)?"boots":/gloves/.test(id)?"gloves":"offhand");const base={head:.92,chest:.43,legs:.21,boots:.11,gloves:.29,offhand:.35}[slot]??.35;armorModel((k,c,x,y,z,w,h,d,ry,rz,part,finish)=>p(k,c,(x+(slot==="offhand"?.42:0))*.4,.10+(y-base)*.4,z*.4,w*.4,h*.4,d*.4,ry,rz,finish),{[slot]:item});return type;}
 if(item?.moonlightPlush){
  // Lightweight fallback for mesh-only consumers. The live view uses the
  // textured plush mesh from the same atlas as the inventory and cabinet.
  const {row,col}=item.moonlightPlush,[bottom,color,contours]=MOONLIGHT_PLUSH_CONTOURS[row*10+col];
  const points=contours.flat(),width=(Math.max(...points.map(p=>p[0]))-Math.min(...points.map(p=>p[0])))/96*.27;
  const height=(bottom-Math.min(...points.map(p=>p[1])))/96*.27;
  p("ball",color,0,height*.49,0,width,height,.072+variation*.015,0,0,"cloth");
  return type;
 }
 if(type==="furniture"){const rows=[];const bench=/garden bench/i.test(item.name??"");furnitureModel((...a)=>rows.push(a),item.name??id,0,0,0,bench?1.65:1,1);const top=Math.max(...rows.map(r=>r[3]+r[6]/2),1),factor=.22/Math.max(top,1);for(const [k,c,x,y,z,w,h,d,ry,rz,rx] of rows){const mesh=p(k,c,x*factor,y*factor,z*factor,w*factor,h*factor,d*factor,ry,rz);if(mesh?.rotation)mesh.rotation.x=rx??0;}return type;}
 if(type==="crop"){
  const green=0x568b43,leaf=tint(green,Math.round(variation*34)-17),s=.92+variation*.16,fruit=/purple|black|concord/.test(id)?0x86538c:/white|snow/.test(id)?0xe8e4cb:/yellow|golden|lemon/.test(id)?0xe4bc55:/green|honeydew/.test(id)?0x90b858:0xd47a4b;
  const ball=(c,x,y,z,w,h,d,rz=0)=>p("ball",c,x,y,z,w*s,h*s,d*s,0,rz),fol=(x,y,z,w,h,d,rz=0)=>p("leaf",leaf,x,y,z,w*s,h*s,d*s,0,rz);
  if(/wheat|barley|oat|rye|rice|millet|sorghum|spelt|quinoa|triticale|teff|amaranth|buckwheat/.test(id)){for(let j=0;j<3;j++){const x=(j-1)*.055;p("branch",0xa79652,x,.12,0,.015,.27,.015,0,(j-1)*-.2);for(let i=0;i<5;i++)ball(0xc9ac60,x+(i%2?.019:-.019),.18+i*.025,0,.041,.053,.035,(i%2?.4:-.4));}}
  else if(/carrot|parsnip|salsify|daikon/.test(id)){p("cone",/parsnip|daikon|snow/.test(id)?0xe6dbad:0xe48a3d,0,.12,0,.10*s,.24*s,.10*s,0,Math.PI);for(let i=0;i<3;i++)fol((i-1)*.045,.26,0,.045,.12,.04,(i-1)*-.5);}
  else if(/onion|garlic|shallot|beet|radish|turnip|kohlrabi|rutabaga/.test(id)){ball(/garlic|white|turnip/.test(id)?0xe9ddbc:/red|beet|radish/.test(id)?0xa65577:0xc7a071,0,.10,0,.16,.17,.15);for(let i=0;i<3;i++)fol((i-1)*.037,.215,0,.044,.12,.05,(i-1)*-.35);}
  else if(/potato|yam|taro|cassava|ginger|turmeric|galangal|burdock|lotus_root|artichoke|celeriac/.test(id)){for(let i=0;i<3;i++)ball(tint(/purple/.test(id)?0x886394:0xb38a5c,i*9),(i-1)*.052,.08+(i%2)*.04,0,.11,.12,.10,i*.3);}
  else if(/cucumber|zucchini|pepper|jalapeno|serrano|habanero|poblano|cayenne|okra|luffa|chayote|eggplant|banana|plantain|squash/.test(id)){ball(/eggplant/.test(id)?0x785284:/pepper|habanero/.test(id)?fruit:/banana|plantain/.test(id)?0xe0c459:/yellow|butternut/.test(id)?0xd8b56b:0x729c4e,0,.10,0,.13,.24,.13,-.55);fol(.066,.19,0,.05,.06,.04);}
  else if(/corn/.test(id)){ball(/blue/.test(id)?0x6676ab:0xe7c45c,0,.12,0,.115,.24,.105);for(const a of [-1,1])fol(a*.045,.09,0,.085,.19,.055,a*-.4);for(let i=0;i<5;i++)ball(0xf4d983,0,.06+i*.035,.054,.035,.032,.018);}
  else if(/grape|berr|currant|rosehip/.test(id)){for(let i=0;i<7;i++)ball(/white/.test(id)?0xeee3c7:/black|concord/.test(id)?0x654b85:/grape|goose/.test(id)?0x91ae57:0xbb4158,Math.cos(i*2.4)*.06,.09+(i%3)*.045,Math.sin(i*2.4)*.045,.075,.075,.075);fol(0,.23,0,.12,.055,.09);}
  else if(/pumpkin|melon|gourd|cantaloupe|honeydew/.test(id)){for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ball(/watermelon|honeydew/.test(id)?0x75a052:/white/.test(id)?0xe5dfc2:0xdb9147,Math.cos(a)*.055,.105,Math.sin(a)*.055,.12,.19,.12);}p("branch",green,0,.21,0,.04,.06,.04);}
  else if(/bean|pea|lentil|chickpea|peanut|nut|almond|pecan/.test(id)){for(let i=0;i<4;i++)ball(/pea|green|edamame/.test(id)?0x8ba653:0xb99165,(i-1.5)*.048,.09,0,.07,.10,.06,.4);}
  else if(/tomato|apple|pear|quince|persimmon|pomegranate|fig|cherry|pineapple|mango|papaya|guava|passionfruit|dragon_fruit|tomatillo/.test(id)){ball(/tomato|apple|cherry|pomegranate/.test(id)&&!/yellow|green|purple/.test(id)?0xc84f46:fruit,0,.10,0,.19,/pear|papaya|pineapple/.test(id)?.23:.17,.17);p("branch",0x80603e,0,.20,0,.02,.06,.02);fol(.045,.205,0,.08,.04,.045);}
  else if(/broccoli|cauliflower|romanesco/.test(id)){p("branch",green,0,.08,0,.075,.16,.07);for(let i=0;i<6;i++)ball(/cauliflower/.test(id)?0xe0ddc1:leaf,Math.cos(i*2.4)*.055,.18+(i%2)*.035,Math.sin(i*2.4)*.05,.09,.085,.09);}
  else {for(let i=0;i<7;i++){const a=i*2.4;fol(Math.cos(a)*.055,.11+(i%3)*.025,Math.sin(a)*.05,.085,.18,.045,(i%2?1:-1)*.45);}}
  return type;
 }
 if(type==="material"){
  if(id==="bat_wing"){for(const side of [-1,1]){p("leaf",0x453044,side*.062,.12,0,.16,.10,.04,0,side*.6);p("branch",0x664b65,side*.055,.14,.02,.018,.12,.02,0,side*.82);}return type;}
  if(id.startsWith("deep_sword_")){p(id.endsWith("hilt")?"box":"blade",0x6c9dbc,0,.135,0,.095,.23,.04,0,variation-.5,"metal");p("rock",0x5c4d8b,0,.06,.015,.09,.06,.06);return type;}
  if(/silk|tail|wood/.test(id)){for(let i=0;i<3;i++)p("branch",tint(0x897468,i*8),i*.036-.036,.10+i*.023,0,.024,.22,.03,0,(i-1)*.32);return type;}
  p("rock",tint(/essence|dust/.test(id)?0x6b93c1:/scrap/.test(id)?metal:0x967a70,Math.round(variation*35)-17),0,.09,0,.19,.14,.15,0,variation-.5,/essence|dust/.test(id)?"gloss":"skin");return type;
 }
 // Future unclassified items are shown as a named inventory parcel, never a blank blob.
 p("box",0xbba17b,0,.10,0,.18,.20,.09);p("box",0x96784e,0,.10,.048,.035,.20,.009);return type;
}
