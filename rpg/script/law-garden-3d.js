// Starlight's garden uses small in-world models rather than a flat animation
// facing the camera. Only shared material/geometry references come from the view.
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
const stone=0xded2b4,cream=0xf8ecd0,shade=0x778780,bronze=0xab8050;
const bedding=[
 [0x194d41,0x3c7651,0x779753,0xf6a5c7,0xc75c91],
 [0x214c44,0x397454,0x82a45c,0xbaa7fa,0x7f62cb],
 [0x294e42,0x4c7b50,0x9caf5e,0xf5da91,0xf49b74],
 [0x1b514d,0x407e64,0x81aa78,0xcde9df,0x81c6cc],
];
function noise(seed){const n=sin(seed*567.129+71.23)*14697.245;return n-Math.floor(n);}
export function plantLawGarden(a,o){
 const {x,z,seed=0}=o,[dark,green,tip,petal,accent]=bedding[seed%4];
 const pts=(dx,dz,h)=>({x:x+dx,y:h,z:z+dz});
 if(o.kind==="law-willow"){
  for(let i=0;i<6;i++){
   const ca=cos(i*TAU/6),sa=sin(i*TAU/6);
   a.beam(pts(ca*.50,sa*.50,.04),pts(0,0,.47),.13,0x5d4536,"wood");
  }
  a.beam(pts(0,0,.02),pts(.25,-.24,2.15),.37,0x624a3d,"wood");
  for(let i=0;i<7;i++){
   const t=i*2.40+seed*.4,dx=cos(t)*(1+noise(i)*.57),dz=sin(t)*(1+noise(i+9)*.73);
   const h=1.95+noise(i+12)*.88;
   a.beam(pts(.12,-.1,1.25),pts(dx,dz,h+.4),.15,0x735948,"wood",i<3);
   a.part("leaf",i%2?green:dark,x+dx,h+.30,z+dz,1.65,1.28,1.44,t);
   a.part("leaf",i%2?tip:green,x+dx*.77,h+.83,z+dz*.84,1.31,.73,1.24,t,0,"skin",0,false);
   for(let k=0;k<3;k++)a.part("leaf",k%2?green:tip,x+dx+(k-1)*.24,h-.15-k*.12,z+dz,.42,.92,.56,t,k*.12,"skin",0,false);
  }
  return;
 }
 if(o.kind==="law-lantern"){
  a.part("box",shade,x,.075,z,.42,.15,.42);
  a.part("cylinder",bronze,x,.69,z,.085,1.25,.085,0,0,"metal");
  a.part("box",shade,x,1.30,z,.255,.09,.255);
  a.part("ball",0xffdd98,x,1.44,z,.24,.24,.24,0,0,"emissive",0,false);
  a.part("cone",shade,x,1.65,z,.31,.22,.31,Math.PI/4);
  return;
 }
 const radius=o.radius??.66;
 a.part("leaf",0x354a30,x,.09,z,radius*2,.22,radius*1.58,seed,0,"skin",0,false);
 for(let i=0;i<10;i++){
  const d=seed*17+i,theta=i*2.399+seed,rx=radius*(.22+noise(d)*.78);
  const px=x+cos(theta)*rx,pz=z+sin(theta)*rx*.84,h=.22+noise(d+59)*.46;
  a.part("leaf",i%3===0?dark:i%3===1?green:tip,px,h*.54,pz,.34,h,.28,theta,i%2?.34:-.3,"skin",0,false);
  if(i%5===0)a.part("leaf",green,px,h*.7,pz,.45,h*1.05,.42,theta,0,"skin",0,false);
  const c=i%3?petal:accent;
  for(let j=0;j<4;j++){
   const r=j*TAU/4+theta;
   a.part("ball",c,px+.076*cos(r),h+.045,pz+.076*sin(r),.142,.092,.142,r,0,"skin",0,false);
  }
  a.part("ball",0xffd388,px,h+.071,pz,.078,.068,.078,0,0,"skin",0,false);
 }
}
export function buildLawFountain(view,root,a,item){
 const T=view.T,{x,z,radius:r}=item,waterY=.30;
 const s=a.part;
 s("cylinder",shade,x,.078,z,r*2.03,.156,r*2.03);
 s("cylinder",stone,x,.196,z,r*2,.21,r*2);
 s("cylinder",0x337c79,x,waterY-.052,z,r*1.85,.10,r*1.85,0,0,"gloss",0,false);
 const owned=[],g=new T.Group();g.name="Law Garden fountain and wildlife";g.position.set(x,0,z);root.add(g);
 const torus=(name,radius,tube,y,color,finish)=>{
  const geo=new T.TorusGeometry(radius,tube,8,48);owned.push(geo);
  const mesh=new T.Mesh(geo,view.material(color,finish));mesh.name=name;mesh.rotation.x=-Math.PI/2;mesh.position.y=y;g.add(mesh);return mesh;
 };
 torus("carved basin coping",r-.07,.11,.32,cream,"skin");
 torus("basin brass inlay",r-.18,.022,.337,bronze,"metal");
 for(let i=0;i<12;i++){
  const t=i*TAU/12,dx=cos(t)*(r-.09),dz=sin(t)*(r-.09);
  s("box",i%3?stone:shade,x+dx,.235,z+dz,.15,.20,.08,-t,0,"skin");
 }
 s("cylinder",shade,x,.37,z,.80,.20,.80);
 s("cylinder",stone,x,.62,z,.44,.45,.44);
 s("cylinder",cream,x,.89,z,1.17,.16,1.17);
 torus("lower fountain bowl",.54,.065,.962,stone,"skin");
 s("cylinder",0x7ccbc1,x,.966,z,.95,.025,.95,0,0,"gloss",0,false);
 s("cylinder",stone,x,1.12,z,.24,.30,.24);
 s("cylinder",cream,x,1.32,z,.65,.13,.65);
 torus("upper fountain bowl",.31,.05,1.38,stone,"skin");
 s("ball",bronze,x,1.46,z,.19,.18,.19,0,0,"metal");
 const small=(p,type,c,xx,yy,zz,w,h,d,finish="skin")=>{
  const m=new T.Mesh(view.geo[type],view.material(c,finish));m.position.set(xx,yy,zz);m.scale.set(w,h,d);p.add(m);return m;
 };
 const droplets=new T.InstancedMesh(view.geo.ball,view.material(0xb7fff2,"gloss"),108);
 droplets.name="falling fountain spray";droplets.frustumCulled=false;g.add(droplets);
 const tmp=new T.Object3D();
 const rings=[0,1,2].map(i=>{
  const ripple=torus("water ripple",1,.011,.003+i*.001,0xa5d9ce,"gloss");
  ripple.position.y=waterY+.008+i*.002;return ripple;
 });
 const koi=[0xe59c59,0xf4dec0,0xd5715e,0xf1bc80].map((color,i)=>{
  const k=new T.Group();k.name="garden koi "+(i+1);g.add(k);
  small(k,"ball",color,0,0,0,.117,.056,.32,"gloss");
  small(k,"ball",i%2?0xc55940:0xf9e3ba,0,.017,.063,.093,.029,.112,"gloss");
  small(k,"ball",0x352828,-.044,.011,.105,.019,.015,.018);
  small(k,"ball",0x352828,.044,.011,.105,.019,.015,.018);
  const tail=small(k,"leaf",color,0,-.009,-.19,.16,.023,.13);
  return {k,tail};
 });
 const butterfly=[0xfa8abf,0xdac3fc,0xffc16b,0xb6ebc9].map((color,i)=>{
  const b=new T.Group();b.name="garden butterfly "+(i+1);root.add(b);
  small(b,"ball",0x302633,0,0,0,.018,.019,.12);
  const wings=[-1,1].map(side=>{
   const wing=new T.Group();b.add(wing);
   small(wing,"ball",color,side*.072,0,.025,.146,.015,.13);
   small(wing,"ball",color,side*.047,0,-.042,.096,.013,.087);
   small(wing,"ball",0xffefd0,side*.095,.007,.037,.033,.010,.031);
   return {wing,side};
  });
  return {b,wings};
 });
 const birds=[0x55766d,0xa66658].map((c,i)=>{
  const b=new T.Group();b.name="garden songbird "+(i+1);root.add(b);
  small(b,"ball",c,0,.104,0,.19,.20,.31);
  small(b,"ball",c,0,.21,.12,.15,.15,.16);
  small(b,"ball",0xe8cfaa,0,.105,.111,.144,.145,.11);
  small(b,"ball",0xe7a953,0,.204,.205,.047,.039,.075);
  for(const s of [-1,1])small(b,"ball",0x292c33,s*.060,.239,.155,.019,.021,.018);
  small(b,"leaf",0x40544f,0,.103,-.194,.098,.061,.18);
  return b;
 });
 const creatures=[...butterfly.map(k=>k.b),...birds];
 const update=(time,near=()=>true)=>{
  const active=near(x,z);
  for(const b of creatures)b.visible=active;
  if(!active)return;
  for(let i=0;i<108;i++){
   const j=Math.floor(i/9),k=i%9,t=(time*(.64+(j%3)*.06)+k/9+j*.137)%1,theta=j*TAU/12+time*.26;
   const r0=j%2===0?.31:.47,rad=r0+t*(j%2===0?1.22:1.07),yy=(j%2===0?1.38:.96)*(1-t)+waterY*t+(j%2===0?.91:.51)*4*t*(1-t);
   tmp.position.set(rad*cos(theta),yy,rad*sin(theta));tmp.scale.set(.039,.07-.03*t,.039);tmp.updateMatrix();droplets.setMatrixAt(i,tmp.matrix);
  }
  droplets.instanceMatrix.needsUpdate=true;
  for(let i=0;i<rings.length;i++){const f=(time*.58+i/3)%1;const k=.50+f*(r-.71);rings[i].scale.set(k,k,.45);}
  for(const [i,{k,tail}] of koi.entries()){
   const a=time*(.54+i*.03)+i*1.6,rad=.84+i*.119+.10*sin(a*1.25);
   k.position.set(rad*cos(a),waterY+.006+.012*sin(a*3),rad*sin(a));k.rotation.y=-a+.12*sin(a*4);tail.rotation.y=.45*sin(time*10+i);
  }
  for(const [i,{b,wings}] of butterfly.entries()){
   const a=time*.83+i*1.8,dx=(i<2?-2.65:2.42)+cos(a)*.75,dz=(i%2===0?-1.95:2.65)+sin(a*1.2)*.73;
   b.position.set(x+dx,.67+.45*(1+sin(a*1.5)),z+dz);b.rotation.y=-a*.92;
   for(const {wing,side} of wings)wing.rotation.z=side*(.16+.86*sin(time*(16+i)+i));
  }
  for(const [i,b] of birds.entries()){
   const a=time*.77+i*2,t=(time+i*.82)%3.8,hop=t<.42?.11*sin(t*Math.PI/.42):0;
   b.position.set(x+(i===0?1:-1)*(r-.06)*cos(a*.08),.42+hop,z+(i===0?1:-1)*(r-.06)*sin(a*.08));b.rotation.y=a+hop;
  }
 };
 update(0);
 return {update,dispose(){droplets.dispose();for(const geo of owned)geo.dispose();}};
}
