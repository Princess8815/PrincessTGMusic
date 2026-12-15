import * as T from '../rpg/vendor/three/three.module.min.js';
import {buildRig,applyGait,gaitPose} from '../rpg/script/character-rig-3d.js';

const W=768,H=432, scene=new T.Scene(),camera=new T.PerspectiveCamera(43,W/H,.03,160);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:"high-performance"});
renderer.setSize(W,H);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
const film=document.createElement("canvas");film.width=W;film.height=H;document.body.append(film);
const ctx=film.getContext("2d",{alpha:false});
const geo={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,12,9),cylinder:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,8),leaf:new T.IcosahedronGeometry(.5,1)};
const materials=new Map();
const colors=k=>new T.Color(k);
const make=(parent,type,c,x,y,z,w,h,d,ry=0,rz=0,finish="")=>{
 const id=c+finish;
 if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color:c,roughness:finish==="gloss"?.32:.88,emissive:finish==="light"?c:0,emissiveIntensity:.74,side:T.FrontSide}));
 const o=new T.Mesh(geo[type],materials.get(id));o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz);parent.add(o);return o;
};
const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g;};
const detail=(parent,fn)=>{const g=group(parent);const add=(...a)=>make(g,...a);fn(add);return g;};
const indoor=group(), lane=group(), road=group(), family=group(), wheels=[];
const hemi=new T.HemisphereLight(0xffe0b2,0x4d6572,1.05);
const sun=new T.DirectionalLight(0xffd79b,2.35), lamp=new T.PointLight(0xffb56c,26,12,2), rim=new T.DirectionalLight(0x85c7e6,1.15);
sun.position.set(-7,12,8);rim.position.set(4,4,-7);lamp.position.set(-1.7,2.3,.7);scene.add(hemi,sun,lamp,rim);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
let rand=62327;
const jitter=()=>{rand=(Math.imul(rand,1664525)+1013904223)>>>0;return rand/4294967296;};
const wood=[0x654637,0x77513b,0x684d3b,0x866049,0x543d31,0x6d513e], stone=[0x556064,0x697075,0x697472,0x515557];
const plank=(o,x,y,z,w,h,d,i)=>make(o,"box",wood[i%wood.length],x,y,z,w,h,d);
function batch(g){
 const buckets=new Map();
 for(const o of [...g.children]){
  if(!o.isMesh)continue;
  const k=o.geometry.uuid+"/"+o.material.uuid;
  if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);
 }
 for(const list of buckets.values())if(list.length>1){
  const b=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((o,i)=>{o.updateMatrix();b.setMatrixAt(i,o.matrix);g.remove(o);});g.add(b);
 }
}
const shell=group(indoor);
for(let i=0;i<19;i++){
 const x=-4.1+i*.45;plank(shell,x,-.085,.65,.44,.16,9,i);
 for(let s=0;s<3;s++){const n=jitter();make(shell,"box",i%2?0x5f4938:0x65503c,x+(jitter()-.5)*.27,-.002,-3.2+jitter()*7,.012,.004,.2+n*.63);}
}
for(let i=0;i<15;i++){const y=.12+i*.24;plank(shell,-2.73,y,-2.65,2.85,.232,.23,i);plank(shell,1.95,y,-2.65,4.45,.232,.23,i+2);
 plank(shell,-4.21,y,.10,.24,.231,5.5,i+1);plank(shell,4.22,y,-.3,.24,.231,4.7,i+2);}
for(let i=0;i<13;i++){const y=.16+i*.245;if(y>.86&&y<2.3){plank(shell,-4.05,y,1.46,.17,.23,1.2,i);}else plank(shell,-4.05,y,2.30,.17,.23,2.88,i);}
for(const x of [-3.95,-2.12,0,2.0,4.02])plank(shell,x,3.53,-.05,.2,.29,6,4);
for(const x of [-1.42,-.22])plank(shell,x,1.45,-2.54,.15,2.92,.19,4);
plank(shell,-.83,2.76,-2.53,1.37,.17,.20,4);
make(shell,"box",0x182c36,-.78,1.33,-3.4,3.6,3.15,.13);
for(let i=0;i<7;i++)make(shell,"box",stone[i%4],2.65+(i%2)*.44,.14+i*.16,-2.35,.76,.14,.28);
for(const y of [.94,2.18])plank(shell,-4.04,y,2.60,.30,.12,1.38,4);
for(const z of [1.95,2.55,3.22])plank(shell,-4.02,1.55,z,.24,1.22,.09,1);
make(shell,"box",0x486473,-4.13,1.58,2.60,.035,1.14,1.29,0,0,"light");
plank(shell,-2.85,2.25,-2.46,2.03,.10,.62,3);plank(shell,2.74,1.48,-2.37,1.5,.10,.63,4);
for(let i=0;i<9;i++){const x=-3.67+i*.20;make(shell,"cylinder",[0x8f8156,0x81745e,0x55786a][i%3],x,2.34+(i%3)*.04,-2.36,.14,.13+(i%3)*.08,.14);}
for(let i=0;i<5;i++){plank(shell,2.7,1.55+i*.05,-2.16,1.14-i*.15,.048,.37,i); }
for(const x of [-2.9,2.64]){plank(shell,x,.28,-1.98,1.24,.56,.61,3);plank(shell,x,.56,-1.98,1.31,.13,.69,1);}
batch(shell);
const door=group(indoor);door.position.set(-1.30,0,-2.54);
for(let i=0;i<6;i++)plank(door,.096+i*.176,1.34,0,.169,2.61,.117,i+1);
for(const y of [.62,2.14])plank(door,.535,y,.076,1.07,.13,.087,4);
make(door,"ball",0xb78d52,.96,1.21,.132,.10,.10,.088,0,0,"gloss");
const table=group(indoor);table.position.set(-.08,0,.64);
for(let i=0;i<7;i++)plank(table,0,.68,-.47+i*.157,2.73,.11,.153,i);
for(const x of [-1.17,1.17])for(const z of [-.43,.43])plank(table,x,.34,z,.17,.69,.17,4);
const plates=group(table);
for(const [x,z] of [[-.89,.24],[-.79,-.27],[.85,.24],[.83,-.29],[.12,-.01]]){
 make(plates,"cylinder",0x5a4636,x,.746,z,.34,.028,.32);
 make(plates,"cylinder",0xac9979,x,.76,z,.29,.018,.274);
}
const bread=make(table,"leaf",0xc89458,.11,.794,-.032,.17,.075,.137,.4,.12);
for(let i=0;i<7;i++)make(table,"leaf",0xc9975e,.02+jitter()*.22,.779,-.1+jitter()*.18,.027,.023,.02);
const candle=group(table);candle.position.set(.51,.77,-.29);
make(candle,"cylinder",0x876641,0,0,0,.24,.032,.24);
make(candle,"cylinder",0xcbb68d,0,.14,0,.075,.28,.075);
const flame=make(candle,"ball",0xffb95e,0,.327,0,.046,.115,.049,0,.09,"light");
for(const [x,z] of [[-1.61,.94],[-1.46,-.12],[1.58,1.02],[1.48,-.16]]){
 plank(indoor,x,.24,z,.52,.09,.51,1);
 for(const sx of [-.18,.18])for(const sz of [-.18,.18])plank(indoor,x+sx,.13,z+sz,.065,.27,.065,4);
}
const bucket=group(indoor);bucket.position.set(-2.38,0,1.19);
make(bucket,"cylinder",0x363037,0,.079,0,.61,.16,.61);
make(bucket,"cylinder",0x5f4c37,0,.26,0,.59,.07,.59);
for(let i=0;i<13;i++){const a=i*Math.PI*2/13;make(bucket,"box",wood[i%6],Math.cos(a)*.283,.31,Math.sin(a)*.283,.154,.53,.063,Math.PI*.5-a,.04);}
make(bucket,"cylinder",0x658394,0,.42,0,.52,.021,.52,0,0,"gloss");
const drop=make(bucket,"ball",0xabd9e4,0,2.2,0,.055,.11,.055,0,0,"gloss");
const ring=new T.Mesh(new T.TorusGeometry(.12,.011,5,22),new T.MeshBasicMaterial({color:0xa0d1d3,transparent:true,opacity:.5}));ring.rotation.x=-Math.PI/2;ring.position.y=.438;bucket.add(ring);
const letter=group();for(const [w,h,d,x,c] of [[.38,.025,.26,0,0xdac296],[.25,.013,.136,0,0xeee0ad],[.065,.022,.063,.098,0x972f37]])make(letter,"box",c,x,.016,0,w,h,d);
function actor(key,skin,gill,belly,accessory,head,neck,scale,costume){
 const root=group(family);root.scale.setScalar(scale);
 const rig=buildRig(T,root,make,{skin,gill,belly,eye:0x232436,accessory,head,neck,gillStyle:key==="El"?"Long":key==="Li"?"Rounded":"Feathery",pattern:key==="Co"?"Freckles":"Plain",eyes:key==="Li"?"Sparkle":"Round",blush:key==="Li"},()=>{});
 if(costume){make(rig.body,"ball",costume,0,.04,.07,.391,.45,.30);make(rig.body,"box",accessory,-.07,.05,.224,.052,.35,.028,0,.23);}
 const mouth=make(rig.head,"ball",0x4f3443,0,-.046,.299,.096,.021,.036);
 const tear=make(rig.head,"ball",0xcde9f1,-.164,.055,.273,.032,.073,.028,0,-.18,"gloss");
 tear.visible=false;
 const shadow=new T.Mesh(new T.CircleGeometry(.39,22),new T.MeshBasicMaterial({color:0x202036,transparent:true,opacity:.20,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 const eyes=rig.head.children.filter(x=>x.isMesh&&(x.material.color.getHex()===0x232436||x.material.color.getHex()===0xffffff));
 return {root,rig,mouth,tear,shadow,eyes,eyeSizes:eyes.map(x=>x.scale.y)};
}
const actors={
 Pl:actor("Pl",0xbc92b3,0x885278,0xe9c6cf,0x547979,null,"Scarf",1.20,0x73516b),
 Li:actor("Li",0xf0aa90,0xcb646c,0xffccb0,0xf2ca55,"Bow",null,.80,0x576b6f),
 El:actor("El",0xb17a9a,0x723d62,0xe8acaf,0xb97658,"Flower","Scarf",1.26,0x804359),
 Co:actor("Co",0x92a8a1,0x526b72,0xc4c5ac,0x726652,"Beanie","Scarf",1.38,0x535b4e),
 Ma:actor("Ma",0x8cbac0,0x4b7185,0xabd8d2,0xc59d54,"Beanie","Bow tie",1.33,0x354451)
};
const bag=detail(actors.Ma.rig.body,A=>{A("box",0x8d5735,.32,-.04,-.10,.31,.335,.17,0,-.24);A("box",0xc69d5f,.32,.088,-.109,.313,.073,.18,0,-.24);A("box",0xd2a968,.35,.029,-.009,.065,.066,.02);});
const pack=detail(actors.Pl.rig.body,A=>{A("box",0x78533d,0,-.03,-.234,.39,.39,.231,0,.14);A("box",0xab8559,0,.104,-.25,.40,.085,.246,0,.14);});pack.visible=false;
function tree(o,x,z,h,type){
 make(o,"cylinder",0x65533f,x,h*.29,z,.17*h,.59*h,.16*h);
 if(type===0)for(let i=0;i<3;i++)make(o,"cone",[0x32544e,0x46694f,0x537853][i],x,h*(.47+i*.20),z,h*(.66-i*.12),h*.62,h*(.66-i*.12),i*.4);
 else for(let i=0;i<5;i++)make(o,"leaf",i%2?0x6a8753:0x486d50,x+Math.cos(i*1.7)*h*.21,h*(.67+i*.055),z+Math.sin(i*1.7)*h*.19,.65*h,.48*h,.58*h,i*.9);
}
function hut(o,x,z,s,color){
 make(o,"box",0x808276,x,.13*s,z,3.35*s,.3*s,2.6*s);
 make(o,"box",color,x,.96*s,z,3.14*s,1.67*s,2.38*s);
 for(const q of [-1,1]){const r=make(o,"box",0x79505b,x,1.94*s,z+q*.65*s,3.52*s,.14*s,1.58*s);r.rotation.x=q*.40;}
 make(o,"box",0x825543,x,.71*s,z+1.21*s,.63*s,1.19*s,.12*s);
 for(const q of [-1,1]){
  make(o,"box",0x6c5342,x+q*.88*s,1.12*s,z+1.23*s,.57*s,.56*s,.10*s);
  make(o,"box",0xf3cb87,x+q*.88*s,1.12*s,z+1.29*s,.43*s,.42*s,.018*s,0,0,"light");
  make(o,"box",0x897158,x+q*.88*s,1.12*s,z+1.31*s,.047*s,.453*s,.02*s);
 }
 make(o,"box",0x837b74,x+.89*s,2.16*s,z-.32*s,.33*s,.79*s,.34*s);
}
const yard=group(lane);
make(yard,"box",0x758259,0,-.24,0,45,.45,43);
make(yard,"box",0x9e8567,-.20,-.005,2.4,36,.036,2.95);
hut(yard,-2.66,-2.76,1.65,0x988163);
for(let i=0;i<68;i++){const x=(jitter()-.50)*33,z=(jitter()-.67)*29;if(z<-7||Math.abs(x)>7)tree(yard,x,z,1.7+jitter()*3.7,i%3);}
for(let i=0;i<73;i++){const x=(jitter()-.5)*35,z=(jitter()-.5)*24;if(z>.94&&z<3.93)continue;
 make(yard,"leaf",i%8===0?0xad8b75:0x61744d,x,.1,z,.20+jitter()*.39,.22+jitter()*.25,.22,i*.121);}
for(let i=0;i<16;i++){const x=-7.4+i*.74;if(x>-4.4&&x<.5)continue;make(yard,"box",0x887050,x,.39,-.82,.14,.79,.16);if(i<15)make(yard,"box",0x967c58,x+.38,.43,-.82,.725,.11,.09);}
batch(yard);
const approach=group(road);
make(approach,"box",0x7e9e66,0,-.26,-6,65,.46,55);
make(approach,"box",0x619ba1,0,.014,1.61,64,.04,4.5,0,0,"gloss");
make(approach,"box",0xb39b73,0,.018,-8.5,2.0,.05,19);
for(let i=0;i<22;i++){const z=-.69+i*.21;plank(approach,0,.15,z,2.4,.17,.206,i);}
for(const x of [-1.15,1.15]){
 for(const z of [-.7,.4,1.5,2.6,3.72])plank(approach,x,.53,z,.13,.92,.13,4);
 for(const y of [.55,.92])plank(approach,x,y,1.50,.13,.11,4.52,1);
}
for(const [x,z,s,c] of [[-3.5,-6,1.2,0xdfc497],[4.9,-6.8,1.12,0xe5c5a7],[-7.8,-11,1.32,0xc59c7e],[7.2,-13,1.45,0xd1cf9c],[-4,-17,1.0,0xc9a08d],[3.7,-17.9,1.28,0xd8bd91],[.1,-22,1.35,0xb8c3a2]])hut(approach,x,z,s,c);
for(let i=0;i<75;i++){const x=(jitter()-.5)*46,z=-jitter()*29;if(Math.abs(x)<9&&z>-23)continue;tree(approach,x,z,1.8+jitter()*4.2,i%3);}
const waterRipples=group(road);for(let i=0;i<25;i++)make(waterRipples,"box",i%3===1?0xb0d3c6:0x83aeb0,(i%2?1:-1)*(1.8+jitter()*15),.043,-.5+jitter()*4.2,.3+jitter()*.8,.006,.025);
for(let i=0;i<12;i++)make(approach,"leaf",0x7a8b67,(i%2?1:-1)*(2.9+jitter()*7),.08,4+jitter()*3,1.04,.52,.70);
batch(approach);
const wagon=group();
const bodyW=group(wagon);
for(let i=0;i<10;i++)plank(bodyW,-.51+i*.115,.65,-.05,.109,.14,1.6,i);
for(const x of [-.61,.61])for(let i=0;i<3;i++)plank(bodyW,x,.76+i*.09,-.09,.067,.074,1.52,i+2);
plank(bodyW,0,.87,-.79,1.2,.38,.094,2);
plank(bodyW,0,.87,.43,1.19,.12,.43,3);
for(const x of [-.40,.40])plank(bodyW,x,.63,1.17,.088,.07,1.43,4);
for(const x of [-.69,.69])for(const z of [-.56,.49]){
 const hub=group(wagon);hub.position.set(x,.39,z);hub.rotation.y=Math.PI/2;
 const disk=group(hub);wheels.push(disk);
 const metal=new T.Mesh(new T.TorusGeometry(.327,.034,6,17),new T.MeshStandardMaterial({color:0x463d31,roughness:.8}));disk.add(metal);
 const rimWood=new T.Mesh(new T.TorusGeometry(.283,.035,6,17),new T.MeshStandardMaterial({color:0x9c7049,roughness:.8}));disk.add(rimWood);
 for(let i=0;i<8;i++){const r=i*Math.PI/4;make(disk,"box",0xae8156,Math.sin(r)*.135,-Math.cos(r)*.135,0,.041,.27,.045,0,r);}
 make(disk,"cylinder",0x754e36,0,0,0,.139,.15,.139).rotation.x=Math.PI/2;
}
const pony=group(wagon);pony.position.z=2.0;
make(pony,"ball",0x795b47,0,.87,0,.55,.59,1.01);
make(pony,"ball",0x72543e,0,1.14,.39,.31,.64,.34,0,.12);
make(pony,"ball",0x7d6048,0,1.38,.53,.30,.37,.56);
make(pony,"ball",0x332d2b,0,1.30,.745,.245,.18,.23);
for(const q of [-1,1]){make(pony,"cone",0x72543e,q*.081,1.61,.49,.11,.21,.14,0,q*.3);make(pony,"ball",0x292226,q*.144,1.445,.586,.035,.04,.043);}
const legs=[];
for(const x of [-.167,.167])for(const z of [-.31,.29]){
 const l=group(pony);l.position.set(x,.75,z);make(l,"cylinder",0x685044,0,-.255,0,.105,.53,.11);make(l,"box",0x342d2a,0,-.55,.022,.13,.13,.15);legs.push(l);
}
const strap=new T.Mesh(new T.TorusGeometry(.245,.026,5,13),new T.MeshStandardMaterial({color:0x4b392e}));strap.position.set(0,.89,.24);pony.add(strap);
const caseBag=detail(wagon,A=>{A("box",0x84624c,-.28,.88,-.41,.39,.39,.32,0,.13);A("box",0xb48e59,-.28,1.04,-.39,.37,.064,.28,0,.13);});
const sunlightFg=new T.Fog(0xb4cdb3,17,59), nightFog=new T.Fog(0x354657,8,30);
const daylight=colors(0xb4ccbd), interior=colors(0x394c5a), dawn=colors(0xc3c5a5);
const rain=Array.from({length:58},()=>[jitter(),jitter(),jitter()]);
const eyesFor=(a,t,id)=>{const v=(t+.77*id)%4.16;const s=v>.27&&v<.37?.15:1; a.eyes.forEach((e,i)=>e.scale.y=a.eyeSizes[i]*s);};
const face=(from,x,z)=>Math.atan2(x-from.root.position.x,z-from.root.position.z);
const set=(key,x,z,y=0)=>{const a=actors[key];a.root.position.set(x,y,z);return a;};
let cues=[], total=195;
const shot=(x,y,z,tx,ty,tz)=>[x,y,z,tx,ty,tz];
const cuts=[
 [0,shot(-1.31,.75,2.34,-2.40,.40,1.15),shot(-1.69,.53,1.91,-2.38,.43,1.19)],
 [1,shot(-.74,1.93,3.78,-.09,.80,.43),shot(-.56,1.78,3.37,-.10,.83,.41)],
 [2,shot(-.62,1.35,2.43,-1.24,.78,.79),shot(-.70,1.31,2.22,-1.37,.83,.83)],
 [4,shot(1.38,1.03,2.71,.69,.85,.44),shot(.97,1.06,2.45,.54,.89,.62)],
 [5,shot(-2.63,1.48,1.24,-1.09,1.03,-2.00),shot(-2.39,1.39,.91,-1.00,1.08,-2.34)],
 [7,shot(-1.37,1.27,.24,-.85,.99,-2.37),shot(-1.31,1.32,.15,-.85,1.04,-2.4)],
 [9,shot(-.10,1.34,1.73,-1.14,.84,.89),shot(-.22,1.43,1.76,-1.28,.90,.87)],
 [10,shot(-2.20,1.43,1.03,-.83,1.16,-2.35),shot(-1.76,1.49,.24,-.83,1.18,-2.40)],
 [11,shot(-.34,1.40,2.49,-.82,.83,.62),shot(-.51,1.37,2.22,-.98,.89,.68)],
 [13,shot(-.24,1.81,3.28,-.43,.92,-.04),shot(-.47,1.64,3.17,-.51,1.09,-.33)],
 [14,shot(-1.26,1.31,.12,-.84,1.04,-2.39),shot(-1.32,1.36,.10,-.83,1.08,-2.41)],
 [16,shot(-2.54,1.54,.88,-.78,1.07,-1.38),shot(-2.39,1.44,.67,-.72,1.06,-1.48)],
 [17,shot(.12,1.45,2.33,-.69,1.07,-.13),shot(-.13,1.43,2.14,-.66,1.10,-.22)],
 [18,shot(-2.09,1.38,.09,-.81,1.10,-2.30),shot(-1.98,1.43,-.12,-.82,1.15,-2.34)],
 [19,shot(.70,1.52,1.31,-.61,1.08,-.52),shot(.58,1.57,1.16,-.67,1.12,-.57)],
 [21,shot(-1.42,1.27,1.27,-.64,.86,-.28),shot(-1.18,1.24,1.04,-.68,.87,-.49)],
 [22,shot(1.97,1.57,2.03,1.16,.94,.39),shot(1.80,1.46,1.78,1.13,.97,.27)],
 [24,shot(1.99,1.51,2.18,.87,.94,.27),shot(1.76,1.48,1.83,.73,.98,.13)],
 [25,shot(-2.40,1.52,.98,-.68,1.03,-.32),shot(-2.17,1.43,.73,-.63,1.08,-.38)],
 [27,shot(.57,1.43,2.01,.18,1.06,.12),shot(.51,1.43,1.76,.12,1.06,.11)],
 [28,shot(.61,1.33,1.31,.55,.93,.14),shot(.62,1.29,1.22,.53,.93,.08)],
 [30,shot(-2.00,1.45,1.77,-.92,.98,-.54),shot(-1.84,1.43,1.54,-.89,1.01,-.62)],
 [31,shot(1.56,1.08,2.33,.95,.67,1.00),shot(1.43,1.08,2.18,.91,.72,.99)],
 [34,shot(-.46,1.53,2.66,-.11,.98,.18),shot(-.39,1.51,2.31,-.04,1.01,.13)],
 [36,shot(-2.20,1.44,.87,-.71,1.15,-.88),shot(-2.04,1.49,.69,-.73,1.20,-.99)],
 [37,shot(-.77,1.72,3.39,-.51,.97,-.48),shot(-.94,1.86,3.62,-.51,.96,-.58)],
 [38,shot(7.20,3.18,7.52,-.9,.94,.22),shot(5.28,2.7,6.48,-.48,.91,.35)],
 [39,shot(2.41,1.83,4.08,.64,.96,.48),shot(2.04,1.68,3.49,.74,.92,.48)],
 [42,shot(2.92,1.14,3.10,1.24,.69,1.21),shot(2.62,1.07,2.81,1.23,.72,1.18)],
 [45,shot(.39,1.33,3.48,.71,.93,1.02),shot(.44,1.29,3.07,.69,.96,1.03)],
 [46,shot(-3.75,1.63,3.49,-.54,.92,.36),shot(-2.81,1.53,2.89,-.54,.93,.31)],
 [47,shot(3.22,1.47,3.33,.90,1.01,.28),shot(2.83,1.40,2.87,.92,1.01,.28)],
 [51,shot(1.05,1.97,4.88,.77,.97,.55),shot(1.42,1.91,4.56,.95,.96,.54)],
 [53,shot(-.61,2.49,5.15,2.09,.87,1.43),shot(2.01,2.22,5.41,4.04,1.04,1.66)],
 [55,shot(9.0,5.5,8.6,0,1.21,-6.3),shot(5.25,4.47,6.57,.15,1.12,-9.1)]
];
const during=(i,t)=>cues[i].start<=t&&t<cues[i].end;
const from=(i)=>cues[i].start;
function animate(t){
 const startDawn=Math.max(cues[37].end+.70,from(38)-1.6),depart=from(53)-.55,bridge=from(55)-.23;
 const night=t<startDawn, travelling=t>=bridge;
 indoor.visible=night;lane.visible=!night&&!travelling;road.visible=travelling;
 const bg=night?interior:travelling?daylight:dawn;scene.background=bg;
 scene.fog=night?nightFog:sunlightFg;
 hemi.intensity=night?.84:1.84;sun.intensity=night?.88:2.25;rim.intensity=night?1.0:.73;
 lamp.intensity=night?12.8+Math.sin(t*10)*1.3+Math.sin(t*5)*.5:0;
 flame.scale.y=.115+Math.sin(t*14)*.016;flame.rotation.z=Math.sin(t*6)*.13;
 const fall=(t*1.30)%1;
 drop.visible=fall<.88;drop.position.y=.46+2.78*(1-(fall/.88)**2);
 ring.material.opacity=.5*clamp((1-fall)*7);ring.scale.setScalar(fall>.88?1.2+4*(fall-.88):.08);
 const carry=clamp((t-depart)*2.03), speed=night?0:travelling?1:carry;
 wagon.visible=!night;wagon.position.set(travelling?0:4.10+Math.max(0,t-depart)*1.22,Math.sin(t*5)*.023*speed,travelling?2.47-(t-bridge)*1.40:1.66);
 wagon.rotation.y=travelling?Math.PI:Math.PI/2;
 bodyW.rotation.z=Math.sin(t*4.2)*.02*speed;
 wheels.forEach((w,i)=>w.rotation.z=-Math.max(0,t-depart)*3.4);legs.forEach((l,i)=>l.rotation.x=Math.sin(t*10+(i===0||i===3?0:Math.PI))*.47*speed);
 waterRipples.position.x=Math.sin(t*.58)*.19;
 pack.visible=!night;bag.visible=true;letter.visible=night?t>=from(9):t>=from(51);
 const speech=cues.findIndex(c=>t>=c.start&&t<c.end);
 door.rotation.y=1.48*smooth((t-cues[5].end-.03)/.72);
 letter.position.set(.30,.756,.31);letter.rotation.set(0,.7,0);
 bread.position.x=.11+.59*smooth((t-from(2))/.72);
 const goDoor=smooth((t-from(5))/.97), worry=smooth((t-from(14))/.92), plead=smooth((t-from(17))/.75), hands=smooth((t-from(28))/.65)*(1-smooth((t-from(30))/.7));
 const hug=smooth((t-from(40))/.65)*(1-smooth((t-from(46)+.3)/.8));
 const elHug=smooth((t-from(47)+.55)/.74)*(1-smooth((t-from(51)+.4)/.7));
 if(night){
  set("Pl",-1.34+.71*worry+.52*hands,.83-1.38*plead+.36*hands);
  set("El",1.32-.87*hands,.17+.34*hands);
  const takeDoor=smooth((t-cues[5].end+.04)/.54);set("Co",-1.72+.49*goDoor-1.11*takeDoor,-.20-1.44*goDoor+.39*takeDoor);
  set("Li",1.49,1.01);set("Ma",-.78,-2.80+.40*smooth((t-from(6))/.65));
  actors.Ma.root.visible=t>from(6)-.28;
  if(t>=from(9)){letter.position.set(-.65,.92,-2.32);if(t>=from(11))letter.position.set(-.49+.35*plead,.76,.38-1.23*plead);letter.rotation.y=.25;}
 }else{
  set("Pl",.68+Math.max(0,t-from(52))*.61,1.12-.47*elHug);
  set("El",.99+.07*elHug,.09+.34*elHug);
  set("Co",-1.36,.01);
  set("Li",1.65-.49*hug+Math.max(0,t-depart)*1.02,.87+.42*hug+smooth((t-depart)/.7)*.32);
  set("Ma",3.42+Math.max(0,t-depart)*1.22,2.04);
  if(t>=depart){set("Pl",wagon.position.x-.41,1.81,.69);set("Ma",wagon.position.x+.44,1.81,.69);}
  if(travelling){set("Pl",-.22,wagon.position.z+.47,.69);set("Ma",.23,wagon.position.z-.40,.69);}
  actors.Ma.root.visible=true;letter.position.set(actors.Pl.root.position.x-.18,actors.Pl.root.position.y+.5,actors.Pl.root.position.z+.22);
 }
 for(const [id,[key,a]] of Object.entries(Object.entries(actors))){
  if(key!=="Ma")a.root.visible=!travelling||key==="Pl";
  const intensity=night&&key==="Co"&&t>from(5)&&t<from(6)?.86:!night&&key==="Li"&&t>depart&&!travelling?.85:!night&&key==="Pl"&&t>from(52)&&t<depart?.63:0;
  const p=gaitPose(t*9+Number(id)*.84,intensity,t);
  const speaker=cues[speech]?.c;
  const active=speaker===key;
  p.head+=active?Math.sin(t*4.72)*.037:0;
  if(night&&key==="Pl"&&during(2,t)){p.rightArm=-1.15;p.rightElbow=.62;}
  if(night&&key==="Ma"&&during(9,t)){p.rightArm=-.88;p.rightElbow=.50;}
  if(night&&key==="Pl"&&during(21,t)){p.rightArm=-.86;p.rightElbow=.50;}
  if(night&&hands>.03&&["Pl","El"].includes(key)){p.leftArm=-.81*hands;p.rightArm=-1.16*hands;p.leftElbow=.49*hands;}
  if(!night&&key==="Li"&&t>depart){p.rightArm=-.76+Math.sin(t*6)*.33;p.rightElbow=.63;}
  if(!night&&(key==="Li"&&hug>.05||key==="Pl"&&(hug>.05||elHug>.05)||key==="El"&&elHug>.05)){p.leftArm=-.89;p.rightArm=-1.15;p.leftElbow=.77;p.rightElbow=.82;}
  if(travelling||!night&&t>=depart&&["Pl","Ma"].includes(key)){p.leftLeg=-.93;p.rightLeg=-.93;p.leftKnee=.91;p.rightKnee=.91;}
  applyGait(a.rig,p);
  if(night){
   a.root.rotation.y=key==="Ma"?.03:key==="Co"?(t>from(5)?2.82:1.19):key==="Pl"?(t>from(15)?2.28:1.19):key==="El"?-1.11:-.79;
   if(t>=from(24)&&t<from(30)&&["Pl","El"].includes(key))a.root.rotation.y=key==="Pl"?1.03:-.90;
  }else if(travelling)a.root.rotation.y=Math.PI;
  else if(t>=depart&&["Pl","Ma"].includes(key))a.root.rotation.y=key==="Pl"?-.84:1.55;
  else if(t>=depart&&key==="Li")a.root.rotation.y=1.26;
  else a.root.rotation.y=key==="Pl"?.27:key==="Li"?(t>=from(42)&&t<from(45)?.57:-.50):key==="Ma"?-1.14:.54;
  a.tear.visible=key==="Pl"&&((night&&t>from(28)&&t<from(30))||(!night&&t>=from(45)&&t<depart));
  a.tear.position.y=.104-((t*.64)%1)*.173;
  a.shadow.visible=a.root.visible&&a.root.position.y<.2;a.shadow.position.set(a.root.position.x,.011,a.root.position.z);
  a.shadow.scale.setScalar(a.root.scale.x);
  if(active&&speaker!=="Ma")a.rig.head.rotation.y=Math.sin(t*2.01)*.09;
  if((night&&key==="Pl"&&t>from(27)&&t<from(30))||(!night&&key==="Pl"&&t>from(45)&&t<from(51)))a.rig.head.rotation.x+=.10;
  a.mouth.scale.y=active?.019+(.5+.5*Math.sin(t*18+Math.sin(t*27)))*.053:.018;
  eyesFor(a,t,Number(id));
 }
 let selected=0;
 for(let i=1;i<cuts.length;i++){
  const idx=cuts[i][0];let start=cues[idx].start-.10;
  if(idx===5)start=cues[4].end+.07;
  if(idx===38)start=startDawn;
  if(idx===53)start=depart;
  if(idx===55)start=bridge;
  if(t>=start)selected=i;
 }
 const [i,a,b]=cuts[selected],start=i===0?0:i===38?startDawn:from(i);
 const next=cuts[selected+1]?.[0];const h=smooth((t-start)/Math.max(1.4,next?from(next)-start:3.4));
 const v=a.map((n,j)=>T.MathUtils.lerp(n,b[j],h));
 camera.position.set(...v.slice(0,3));camera.lookAt(...v.slice(3));
 renderer.render(scene,camera);ctx.drawImage(renderer.domElement,0,0);
 if(night&&selected<2){
  ctx.save();ctx.beginPath();ctx.rect(0,0,W*.23,H*.80);ctx.clip();
  ctx.strokeStyle="rgba(195,220,223,.13)";ctx.lineWidth=1;ctx.beginPath();
  for(const [x,y,u] of rain){const py=((y+t*(.90+u*.45))%1)*H;ctx.moveTo(x*W*.27,py);ctx.lineTo(x*W*.27+5,py+15+u*15);}
  ctx.stroke();ctx.restore();
 }
 const grad=ctx.createRadialGradient(W*.49,H*.49,H*.26,W*.49,H*.49,W*.68);grad.addColorStop(0,"#11131e00");grad.addColorStop(1,night?"#080f22a0":"#16312661");ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 const last=cues.at(-1).end+.33;
 const fade=Math.max(1-smooth(t/.85),smooth((t-last)/1.08),Math.max(0,1-Math.abs(t-startDawn+.42)/.59)*.82);
 ctx.fillStyle="rgba(7,15,22,"+clamp(fade)+")";ctx.fillRect(0,0,W,H);
 if(t>last+.78){
  ctx.globalAlpha=smooth((t-last-.78)/.85);
  ctx.fillStyle="#ffe1ab";ctx.textAlign="center";ctx.font="bold 57px Georgia";
  ctx.fillText("Axolotl RPG",W/2,H*.475);
  ctx.fillStyle="#dab58b";ctx.fillRect(W/2-60,H*.53,120,1);
  ctx.fillStyle="#fff0d7";ctx.font="21px Georgia";ctx.fillText("Welcome to Willowfin Village",W/2,H*.613);ctx.globalAlpha=1;
 }
}
export function prepare(cueList){cues=cueList;total=Math.max(194,Math.ceil(cues.at(-1).end+4.28));return {film,animate,total};}
