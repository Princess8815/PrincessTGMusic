// Coordinates are relative to the booth's center and local ground.
export const MIDWAY_LANTERN_X=Object.freeze([-.84,-.42,0,.42,.84]);
const STEEL=0x253447,WOOD=0xbd865b,IVORY=0xffe6ae,GOLD=0xffcf61,AQUA=0x61dfff;
const palette={"ring-toss":0xb06539,"water-race":0x247685,lanterns:0x70428d};
const clamp=(n,a=0,b=1)=>Number.isFinite(n)?Math.max(a,Math.min(n,b)):a;
const across=v=>(clamp(v)-.5)*1.86;

export function buildMidwayBooth(view,root,art,o,ground){
 const id=o.gameId,ink=palette[id];if(!ink)return null;
 const x=o.x+.5,z=o.y+.5,T=view.T;
 const node=new T.Group(),owned=[];
 node.name="midway:"+id;node.position.set(x,ground,z);root.add(node);
 const set=(shape,c,dx,y,dz,w,h,d,ry=0,rz=0,finish="skin")=>art.part(shape,c,x+dx,ground+y,z+dz,w,h,d,ry,rz,finish);
 const dynamic=(shape,c,name,dx,y,dz,w,h,d,finish="emissive")=>{
  const mesh=view.piece(node,shape,c,dx,y,dz,w,h,d,0,0,finish);
  mesh.name=name;mesh.castShadow=false;return mesh;
 };
 const torus=new T.TorusGeometry(.11,.016,8,24);
 const makeRing=(c,name)=>{
  const mesh=new T.Mesh(torus,view.material(c,"gloss"));
  mesh.rotation.x=-Math.PI/2;mesh.name=name;node.add(mesh);return mesh;
 };
 const state={id,node,dispose:()=>owned.forEach(obj=>obj.dispose())};
 const accent=o.color??GOLD;
 const caseDepth=id==="water-race"?1.56:1.19;
 set("box",STEEL,0,.35,-.14,2.32,.70,caseDepth);
 set("box",ink,0,.43,caseDepth/2-.14,2.23,.47,.058);
 for(let i=0;i<7;i++)set("box",i%2?ink:accent,(i-3)*.325,.43,caseDepth/2-.096,.096,.36,.024);
 set("box",WOOD,0,.748,-.14,2.44,.115,caseDepth+.14,0,0,"wood");
 for(const s of [-1,1]){
  set("box",STEEL,s*1.11,1.31,-.62,.095,1.20,.095);
  set("box",accent,s*1.11,1.46,-.62,.13,.033,.13);
 }
 set("box",ink,0,1.42,-.78,2.2,.87,.065);
 set("box",STEEL,0,1.86,-.24,2.48,.10,1.41);
 for(let i=0;i<9;i++)set("box",i%2?IVORY:accent,(i-4)*.274,1.925,-.22,.271,.053,1.44);
 art.label(o.label??o.name??"Midway",{x,y:ground+2.085,z:z+.40},2.35,.34,ink);
 if(id==="ring-toss"){
  owned.push(torus);
  set("box",0x553932,0,.83,-.25,2.12,.058,.91);
  const bottle=[0x287e58,0x397d9c,0x956348];
  for(let row=0;row<2;row++)for(let col=0;col<7;col++){
   const bx=(col-3)*.28+(row?.08:0),bz=row?-.51:-.27,b=.862+row*.11,c=bottle[(col+row)%3];
   if(row)set("box",0x765644,bx,b-.058,bz,.23,.12,.20);
   set("cylinder",c,bx,b+.105,bz,.14,.205,.14,0,0,"gloss");
   set("cylinder",IVORY,bx,b+.106,bz,.145,.060,.145);
   set("ball",c,bx,b+.20,bz,.137,.085,.137);
   set("cylinder",c,bx,b+.253,bz,.061,.093,.061,0,0,"gloss");
   set("cylinder",accent,bx,b+.307,bz,.074,.028,.074,0,0,"metal");
  }
  for(const [i,c] of [GOLD,0xe69456,0x7ccdd1].entries())makeRing(c,"spare ring").position.set(-.9,.825+i*.025,.335);
  state.ring=makeRing(0xffcd66,"thrown ring");state.ring.visible=false;
  state.aim=dynamic("ball",0xf6fcff,"ring aim indicator",0,.867,.34,.10,.09,.10);
  state.goal=dynamic("box",GOLD,"ring aim goal",0,.828,.34,.25,.022,.10);
  state.power=dynamic("box",0x58d6e2,"ring launch power",0,.828,.52,.075,.027,.09);
  state.powerGoal=dynamic("box",GOLD,"ring power goal",0,.823,.52,.25,.022,.105);
  for(const dz of [.34,.52])set("box",STEEL,0,.812,dz,1.98,.025,.105);
 }else if(id==="water-race"){
  torus.dispose();
  for(const lane of [-.31,.31]){
   set("box",0x37677c,0,.825,lane-.13,2.13,.080,.45);
   set("box",0x4dacc2,0,.865,lane-.13,2.04,.031,.32,0,0,"gloss");
   for(const e of [-1,1])set("box",IVORY,0,.867,lane-.13+e*.196,2.11,.071,.035);
   for(let i=0;i<5;i++)set("box",i%2?IVORY:STEEL,.91,.886,lane-.13+(i-2)*.073,.06,.016,.073);
  }
  const makeFloat=(clr,captain,name,lane)=>{
   const g=new T.Group();g.name=name;g.position.set(-.93,.89,lane);node.add(g);
   view.piece(g,"ball",clr,0,.027,0,.217,.069,.163,0,0,"gloss");
   view.piece(g,"ball",captain,-.017,.074,0,.102,.073,.109);
   view.piece(g,"ball",captain,.025,.118,0,.065,.068,.068);
   view.piece(g,"box",GOLD,.057,.114,0,.038,.026,.039);
   return g;
  };
  state.playerFloat=makeFloat(0x258fcf,0xc8f7ff,"player float",.18);
  state.rivalFloat=makeFloat(0xc35b72,0xffb5a6,"rival float",-.44);
  state.target=dynamic("ball",GOLD,"water jet target",0,1.05,-.455,.135,.13,.06);
  set("box",STEEL,0,1.05,-.478,1.98,.04,.044);
  set("cylinder",STEEL,0,.852,.478,.143,.089,.143);
  const barrel=dynamic("cylinder",0x3c8d9f,"water nozzle",0,.926,.47,.09,.19,.09,"metal");
  state.nozzle=barrel;
  state.jet=dynamic("cylinder",AQUA,"water stream",0,.97,.08,.025,.8,.025);
  state.droplets=Array.from({length:4},(_,i)=>dynamic("ball",0xbbf8ff,"water spray "+i,0,1,0,.046,.046,.046));
  state.start=new T.Vector3(0,.93,.48);state.end=new T.Vector3();state.dir=new T.Vector3();state.up=new T.Vector3(0,1,0);
 }else{
  torus.dispose();
  state.lamps=[];state.selector=dynamic("box",0xa7e9f0,"lantern selected",0,.84,.101,.27,.045,.065);
  for(const [i,lx] of MIDWAY_LANTERN_X.entries()){
   set("cylinder",STEEL,lx,.886,-.18,.245,.16,.245);
   set("box",STEEL,lx,1.05,-.255,.265,.28,.13);
   set("box",accent,lx,1.19,-.174,.238,.044,.215,0,0,"metal");
   set("ball",0x9f81a1,lx,1.05,-.183,.194,.195,.146,0,0,"gloss");
   state.lamps.push(dynamic("ball",0xffe794,"lantern "+(i+1),lx,1.05,-.15,.183,.184,.153));
   art.label(String(i+1),{x:x+lx,y:ground+.925,z:z-.04},.265,.117,STEEL);
  }
 }
 updateMidwayBooth(state,null,0);
 return state;
}

export function updateMidwayBooth(d,active,time){
 const r=active?.round,playing=!!r&&!r.done;
 if(d.id==="ring-toss"){
  const t=active?.track;
  for(const m of [d.aim,d.goal,d.power,d.powerGoal])m.visible=playing;
  if(t){
   d.aim.position.x=across(r?.phase===1?r.locked:t.aim);
   d.goal.position.x=across(t.aimTarget);
   d.power.position.x=across(t.power);
   d.powerGoal.position.x=across(t.powerTarget);
   d.power.scale.y=r?.phase===1?.032:.019;
  }
  if(r?.lastThrow&&d.last!==r.lastThrow){d.last=r.lastThrow;d.thrownAt=time;}
  if(!r){d.last=null;d.thrownAt=null;}
  const tFly=d.last?Math.max(0,(time-d.thrownAt)/.56):2,land=d.last?.points>0;
  d.ring.visible=tFly<1.85;
  if(d.ring.visible){
   const t=clamp(tFly),fall=land?0:Math.max(0,tFly-1);
   d.ring.position.set(across(d.last.aim)*t,.97+Math.sin(Math.PI*t)*(.23+.31*clamp(d.last.power))-t*.075-fall*.095,.65-(land?1.03:.77)*t+fall*.17);
   d.ring.rotation.x=-Math.PI/2+(land?.45:.88)*Math.sin(Math.PI*t)+fall*4;
   d.ring.rotation.z=Math.PI*2*t;
  }
 }else if(d.id==="water-race"){
  d.playerFloat.position.x=-.92+1.74*clamp((r?.progress??0)/100);
  d.rivalFloat.position.x=-.92+1.74*clamp((r?.rival??0)/100);
  d.target.position.x=across(active?.jetTarget??.5);
  d.target.visible=playing;
  d.end.set(across(r?.aim??.5),1.05,-.455);
  d.dir.subVectors(d.end,d.start);
  d.nozzle.quaternion.setFromUnitVectors(d.up,d.dir.clone().normalize());
  d.jet.visible=playing;
  if(playing){
   d.jet.position.copy(d.start).lerp(d.end,.5);
   d.jet.scale.y=d.dir.length();
   d.jet.quaternion.copy(d.nozzle.quaternion);
  }
  for(const [i,p] of d.droplets.entries()){
   p.visible=playing;
   if(p.visible){const t=(time*3.6+i*.25)%1;p.position.copy(d.start).lerp(d.end,t);p.position.y+=Math.sin(t*Math.PI)*.035;}
  }
 }else{
  for(const [i,m] of d.lamps.entries())m.visible=playing&&r.target===i;
  d.selector.visible=playing;
  d.selector.position.x=MIDWAY_LANTERN_X[r?.selected]??0;
 }
}
