// Park architecture: all pieces use the same sunlit paint, timber and brass
// as the midway booths. The art is instanced by the parent park renderer.
const brass=0xd4ab62,navy=0x233e53,cream=0xf4dfb8,wood=0xa2744c,black=0x3e504d;
const TAU=2*Math.PI;
export function parkDistrictArt(a,o,clampFloor=0){
 const {x,z,kind}=o,y=clampFloor,ang=o.rotation??0,c=o.color??navy,dx=Math.cos(ang),dz=-Math.sin(ang);
 const local=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
 const part=(type,color,u,h,v,w,hg,d,yaw=0,finish="skin")=>{
  const [xx,zz]=local(u,v);a.part(type,color,xx,y+h,zz,w,hg,d,ang+yaw,0,finish,0,false);
 };
 const sign=(title,u,h,v,width,ht,color=c,reverse=false)=>{
  const [xx,zz]=local(u,v);
  a.label(title,{x:xx,y:y+h,z:zz},width,ht,color,ang+(reverse?Math.PI:0));
 };
 if(kind==="district-directory"){
  for(const s of [-1,1]){
   part("box",black,s*1.24,.11,0,.32,.22,.33);
   part("box",wood,s*1.24,1.13,0,.17,2.18,.18,0,"wood");
   part("ball",brass,s*1.24,2.29,0,.21,.21,.21,0,"metal");
  }
  sign(o.label,0,1.96,0,2.6,.50,c);
  for(let i=0;i<(o.rows?.length??0);i++){
   sign(o.rows[i],0,1.42-i*.35,.008,2.55,.32,c);
   if(o.rear)sign(o.rear[i]??o.rows[i],0,1.42-i*.35,-.018,2.55,.32,c,true);
  }
  if(o.rear)sign(o.rearTitle??o.label,0,1.96,-.02,2.6,.50,c,true);
 }else if(kind==="district-gateway"){
  const width=o.width??5.6;
  for(const s of [-1,1]){
   part("box",0xabaa91,s*width/2,.19,0,.55,.38,.58);
   part("box",wood,s*width/2,1.52,0,.29,2.87,.32,0,"wood");
   part("box",c,s*width/2,2.81,0,.52,.24,.47);
   part("cylinder",brass,s*width/2,3.04,0,.35,.17,.35,0,"metal");
   part("ball",0xffd9a2,s*width/2,3.25,0,.29,.27,.29,0,"emissive");
  }
  part("box",c,0,2.75,0,width+.62,.38,.31,0,"metal");
  part("box",brass,0,2.96,0,width+.63,.07,.34,0,"metal");
  sign(o.label,0,2.74,.16,width*.88,.43,c);
  sign(o.rear??o.label,0,2.74,-.16,width*.88,.43,c,true);
 }else if(kind==="midway-festoon"){
  const width=o.width??19;
  for(const s of [-1,1]){
   part("box",black,s*width/2,.10,0,.36,.20,.36);
   part("box",wood,s*width/2,1.85,0,.17,3.5,.17,0,"wood");
   part("ball",brass,s*width/2,3.7,0,.19,.19,.19,0,"metal");
  }
  let last=null;
  for(let j=0;j<=25;j++){
   const u=width*(j/25-.5),h=3.54-.61*Math.sin(Math.PI*j/25);
   const [xx,zz]=local(u,0),pt={x:xx,y:y+h,z:zz};
   if(last)a.beam(last,pt,.024,black,"metal",false);last=pt;
   if(j===0||j===25)continue;
   part("box",navy,u,h-.052,0,.055,.10,.056);
   part("ball",[0xfbe0a5,0xffbd8e,0xa5e1d6,0xffdd95][j%4],u,h-.144,0,.110,.132,.115,0,"emissive");
  }
 }else if(kind==="booth-queue-art"){
  // Brass set into flush wood, with lane corners outside both the portrait
  // play position and the clear east-west public through route.
  part("box",brass,0,.014,2.40,2.44,.025,.072,0,"metal");
  for(const s of [-1,1]){
   part("box",brass,s*1.20,.014,1.63,.065,.025,1.57,0,"metal");
   for(const zz of [1.1,2.17])part("box",cream,s*1.19,.019,zz,.095,.025,.17);
  }
  part("box",c,0,.016,2.73,.63,.024,.11,0,"metal");
 }else if(kind==="park-pergola"){
  const width=o.width??3.5;
  for(const s of [-1,1])for(const v of [-1.02,1.02]){
   part("box",black,s*width/2,.115,v,.36,.23,.36);
   part("box",wood,s*width/2,1.40,v,.19,2.61,.22,0,"wood");
  }
  for(const s of [-1,1])part("box",c,s*width/2,2.57,0,.24,.20,2.71,0,"wood");
  for(let j=0;j<9;j++)part("box",wood,width*(j/8-.5),2.71,0,.14,.14,2.57,0,"wood");
  for(const v of [-.97,.97])part("box",c,0,2.58,v,width+.44,.20,.17,0,"wood");
  for(const s of [-1,1]){
   part("box",wood,s*(width/2-.32),.44,0,.41,.11,1.52,0,"wood");
   part("box",c,s*(width/2-.51),.71,0,.085,.35,1.52);
   for(const v of [-.51,.51])part("box",black,s*(width/2-.32),.24,v,.28,.41,.17);
   for(let j=0;j<7;j++){
    const z0=.31*(j-3);
    part("leaf",j%3?0x507b60:0x79a269,s*(width/2+.05),2.71+.06*(j%2),z0,.47,.22,.53);
    if(j%2)part("ball",o.blossom??0xe7b9d0,s*(width/2+.15),2.86,z0,.187,.12,.15);
   }
  }
  sign(o.label,0,2.61,1.10,width*.83,.28,c);
 }else if(kind==="park-map-cabinet"){
  part("box",black,0,.17,0,1.27,.34,.49);
  part("box",wood,0,.86,0,1.37,1.37,.34,0,"wood");
  part("box",c,0,1.68,0,1.64,.21,.68);
  part("box",0xdad3b3,0,1.04,.185,1.11,.74,.07);
  // A miniature map in wood, with its midway, crosswalks, and blue gardens.
  for(const h of [.83,1.08,1.25])part("box",0x9f7059,0,h,.227,.84,.038,.026);
  for(const u of [-.33,0,.32])part("box",0xa4835c,u,1.01,.231,.035,.51,.025);
  for(const [u,h,color] of [[-.34,.76,0x3d7e65],[.34,.82,0x418c9a],[-.22,1.23,0x7473a5],[.15,.80,0xcca255]])part("ball",color,u,h,.245,.087,.080,.031);
  sign("Park Map",0,1.52,.204,1.29,.25,c);
 }else if(kind==="district-bin"){
  part("cylinder",c,0,.28,0,.35,.51,.36,0,"metal");
  part("cylinder",black,0,.553,0,.37,.065,.37,0,"metal");
  part("box",brass,0,.35,.175,.12,.09,.07,0,"metal");
 }else if(kind==="park-curb"){
  part("box",0xa49f88,0,.061,0,o.length,.122,.11,0,"skin");
 }else if(kind==="park-planter-ribbon"){
  const length=o.length??2.4;
  part("box",black,0,.10,0,length,.20,.44);
  part("box",0x6b634f,0,.222,0,length*.97,.064,.38);
  for(let j=0;j<Math.ceil(length*3);j++){
   const u=length*((j+.5)/Math.ceil(length*3)-.5),v=j%2?.085:-.095,h=.36+.08*(j%3);
   part("leaf",j%2?0x477e54:0x638f5e,u,h-.035,v,.38,.29,.34);
   for(let k=0;k<4;k++){const p=k*TAU/4;part("ball",j%3?c:0xfbe3a6,u+.073*Math.cos(p),h+.12,v+.076*Math.sin(p),.149,.098,.147);}
  }
 }
}
export function parkClueArt(a,o){
 const x=o.x+.5,z=o.y+.5;
 const p=(type,c,dx,y,dz,w,h,d,ry=0,finish="skin")=>a.part(type,c,x+dx,y,z+dz,w,h,d,ry,0,finish,0,false);
 const label=(title,h,v,c=navy)=>a.label(title,{x,y:h,z:z+v},1.12,.24,c);
 if(o.id==="brass-ticket"){
  p("box",black,0,.11,0,.41,.22,.39);
  p("box",wood,0,.48,0,.29,.76,.31,0,"wood");
  p("box",navy,0,.90,0,.95,.10,.73);
  p("box",cream,0,.958,0,.83,.04,.60);
  p("box",brass,.09,.994,.055,.45,.045,.22,.21,"metal");
  for(const u of [-.065,.03,.128])p("box",0x8c643e,u,1.017,.072,.014,.005,.116,.21);
  label("ADMISSIONS",.77,.37);
 }else if(o.id==="night-ledger"){
  p("box",black,0,.11,0,.52,.22,.52);
  p("box",wood,0,.49,0,.37,.82,.37,0,"wood");
  p("box",0x684b42,0,.935,0,1.01,.10,.73,0,"wood");
  p("box",0x553954,0,1.001,.035,.73,.043,.48,.05);
  p("box",cream,-.16,1.033,.044,.33,.028,.41,.11);
  p("box",cream,.167,1.033,.042,.33,.028,.41,-.035);
  for(const u of [-.17,.17])for(let j=0;j<5;j++)p("box",0x8e775d,u,1.048,-.08+j*.036,.228,.005,.009);
  p("box",0x8a4153,0,1.05,.055,.033,.012,.39);
  label("NIGHT LOG",.78,.369);
 }else if(o.id==="sealed-letter"){
  p("box",black,0,.12,0,.48,.24,.47);
  p("box",wood,0,.46,0,.62,.69,.43,0,"wood");
  p("box",navy,0,.855,0,.88,.10,.62);
  p("box",cream,.06,.922,.016,.52,.037,.30,.18);
  p("box",0xb59d7d,.051,.945,.013,.35,.007,.011,.18);
  p("cylinder",0xa84855,.046,.951,.064,.111,.025,.11);
  p("cylinder",0xd17b7f,.046,.966,.064,.060,.008,.064);
  label("HARBOR MAIL",.72,.32);
 }else if(o.id==="founders-signal"){
  p("cylinder",black,0,.11,0,.77,.22,.77);
  p("box",wood,0,.76,0,.18,1.43,.18,0,"wood");
  p("box",navy,0,1.35,0,.41,.10,.39);
  p("cone",navy,0,1.84,0,.52,.25,.51,Math.PI/4,"metal");
  p("ball",0xf4cc85,0,1.55,0,.27,.30,.27,0,"emissive");
  for(const s of [-1,1])for(const q of [-1,1])p("box",black,s*.143,1.55,q*.143,.045,.38,.045);
  label("TIDEMARK SIGNAL",1.13,.265);
 }
}
