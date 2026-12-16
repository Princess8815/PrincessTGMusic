// These two NPCs have their own meshes, but share the animated rig and gait.
export const SISTER_MODELS=Object.freeze({
 coralie:Object.freeze({head:[.643,.491,.520],body:[.39,.56,.37],eye:[.132,.127,.155],belly:[.27,.39],tail:"ribbon"}),
 puddleton:Object.freeze({head:[.61,.51,.54],body:[.54,.49,.42],eye:[.147,.124,.157],belly:[.36,.35],tail:"paddle"})
});

const mouths=new WeakMap();
function smileFor(T){
 let mesh=mouths.get(T);if(mesh)return mesh;const shape=new T.Shape();
 shape.moveTo(-.5,.27);shape.quadraticCurveTo(0,.08,.5,.27);shape.bezierCurveTo(.43,-.15,.24,-.5,0,-.5);shape.bezierCurveTo(-.24,-.5,-.43,-.15,-.5,.27);
 mesh=new T.ShapeGeometry(shape,16);mouths.set(T,mesh);return mesh;
}

export function buildWillowfinSister(T,at,a){
 const form=Object.hasOwn(SISTER_MODELS,a.bodyModel)?SISTER_MODELS[a.bodyModel]:null;
 if(!form)return false;
 const coral=a.bodyModel==="coralie",{skin,belly,gill,eye}=a,tip=coral?0xff9a81:0xffef87,spot=coral?0xe66860:0xffdc42;
 const ball=(part,c,x,y,z,w,h,d,rz=0,ry=0,finish="skin")=>at(part,"ball",c,x,y,z,w,h,d,ry,rz,finish);
 const detail=(...args)=>{const m=ball(...args);if(m)m.castShadow=false;return m;};
 // Different body proportions, cheek outlines, eye shapes, foot shapes and tail profiles.
 ball("body",skin,0,coral?.414:.385,-.005,...form.body);
 ball("body",belly,0,coral?.385:.36,coral?.138:.155,...form.belly,.148);
 ball("head",skin,0,.774,.036,...form.head);
 for(const s of [-1,1]){
  const side=s<0?"left":"right";
  if(!coral)ball("head",skin,s*.132,.711,.174,.283,.237,.254,s*.13);
  const [ex,ew,eh]=form.eye,z=coral?.267:.263;
  ball("head",eye,s*ex,.8,z,ew,eh,.072,s*(coral?-.14:.10),s*.13,"gloss");
  detail("head",coral?0xc95774:0x298bca,s*ex,.77,z+.032,ew*.64,eh*.35,.018);
  detail("head",0xfff9f3,s*ex-.015,.829,z+.035,.032,.036,.018);
  detail("head",0xffffff,s*ex+.019,.784,z+.038,.013,.016,.01);
  if(coral)for(let j=0;j<2;j++)detail("head",eye,s*(ex+.044+j*.012),.843+j*.011,z-.002,.038,.009,.015,-s*.7);
  detail("head",coral?0xfb7182:0xf3a8b6,s*(coral?.215:.235),.743,coral?.227:.217,coral?.068:.078,.033,coral?.015:.029,s*.18);
  ball(side+"Arm",skin,s*(coral?.247:.29),.493,.028,coral?.12:.179,.206,.158,s*(coral?.41:.19));
  ball(side+"Elbow",skin,s*(coral?.293:.325),.352,.073,coral?.107:.154,.182,.153,s*.13);
  ball(side+"Elbow",skin,s*(coral?.315:.347),.272,.107,coral?.143:.169,.114,.16);
  ball(side+"Leg",skin,s*(coral?.142:.184),.25,0,coral?.147:.218,.257,.228,s*.11);
  ball(side+"Knee",skin,s*(coral?.152:.204),.102,.055,coral?.131:.202,.164,.198,s*.09);
  ball(side+"Knee",skin,s*(coral?.158:.212),.067,.133,coral?.161:.219,.11,.239);
  for(let j=-1;j<=1;j++){
   detail(side+"Knee",coral?tip:spot,s*(coral?.158:.212)+j*.041,.057,.232-Math.abs(j)*.01,.033,.029,.023);
   if(!coral)detail(side+"Elbow",spot,s*.347+j*.036,.28,.176,.027,.027,.022);
  }
  // Three swept gill branches. Coralie's arc back like soft coral; Puddleton's curl sharply upward.
  const branch=coral?[[.374,.889,.29,.92],[.428,.786,.35,.46],[.428,.684,.30,.11]]:
    [[.355,.911,.32,1.13],[.423,.83,.37,.65],[.454,.745,.34,.29]];
  for(const [x,y,len,angle] of branch){
   const part=side+"Gill",dx=Math.cos(angle),dy=Math.sin(angle),z=-.035;
   ball(part,skin,s*(x-.05),y-.014,z,len,.084,.10,s*angle,s*.16);
   ball(part,gill,s*x,y,z+.01,len,coral?.077:.083,.077,s*angle,s*.16);
   for(let i=0;i<5;i++){
    const t=(i-1.6)*len*.17,sz=coral?.067:.071;
    detail(part,i%3===0?tip:gill,s*(x+t*dx-.025*dy),y+t*dy+.023*dx,z+.025,sz,.029,.044,s*(angle+(coral?.95:.75)));
    if(i<4)detail(part,gill,s*(x+t*dx+.022*dy),y+t*dy-.021*dx,z+.019,sz*.78,.022,.038,s*(angle-.93));
   }
   detail(part,tip,s*(x+dx*len*.46),y+dy*len*.46,z+.009,.065,.042,.059,s*(angle+.45));
  }
 }
 const smile=detail("head",coral?0x852c43:0x143e60,0,.702,coral?.307:.333,coral?.141:.155,coral?.120:.111,.035,0,0,"gloss");
 if(smile)smile.geometry=smileFor(T);
 detail("head",coral?0xff8a82:0xf38196,0,.664,coral?.313:.333,.058,.025,.016);
 for(const s of [-1,1]) for(let i=0;i<3;i++){
  const xx=s*[.07,.135,.20][i],yy=[.938,.913,.885][i],zz=[.211,.206,.192][i]+(coral?0:.019);
  detail("head",spot,xx,yy,zz,coral?.027:.041,coral?.019:.026,.024,s*.18);
  if(coral)detail("head",spot,xx+s*.025,yy-.020,zz+.019,.018,.016,.014);
 }
 for(let i=0;i<5;i++)detail("body",spot,(i%2?1:-1)*(.135+i*.009),.29+i*.043,.143,.027+i%2*.009,.023,.026);
 if(coral){
  ball("tail",skin,-.045,.257,-.263,.215,.214,.37,-.24,.29);
  ball("tail",gill,-.137,.264,-.396,.287,.29,.36,-.49,.52);
  ball("tail",tip,-.341,.342,-.506,.31,.372,.303,-.58,.60);
  ball("tail",skin,-.423,.451,-.558,.20,.28,.203,-.44,.57);
  detail("tail",0xffb39d,-.414,.406,-.444,.057,.23,.046,-.69);
  detail("tail",0xffb39d,-.295,.325,-.353,.055,.168,.04,-.67);
  // Reference's hibiscus and shell jewelry, fitted to her own silhouette.
  for(let i=0;i<5;i++){const t=i*Math.PI*.4;detail("head",i%2?0xe84545:0xff5455,.217+Math.cos(t)*.065,1.011+Math.sin(t)*.053,.145,.111,.083,.049,t);}
  detail("head",0xffd16a,.217,1.015,.176,.042,.043,.045);
  detail("head",0xffb953,.246,1.055,.174,.105,.021,.024,.78);
  for(const [x,y,r] of [[.125,1.051,.56],[.085,1.02,-.17]])detail("head",0x649348,x,y,.110,.12,.059,.049,r);
  for(let i=-3;i<=3;i++)detail("body",0xffdc9d,i*.046,.548+Math.abs(i)*.016,.157,.033,.032,.03);
  for(let i=-2;i<=2;i++)detail("body",i%2?0xffd694:0xffecbb,i*.018,.507,.201,.029,.071,.024,i*.22);
 }else{
  ball("tail",skin,.019,.263,-.284,.24,.24,.385,.26,-.18);
  ball("tail",gill,.24,.235,-.448,.332,.25,.448,.47,-.55);
  ball("tail",skin,.29,.251,-.457,.283,.202,.398,.46,-.55);
  ball("tail",0x2b9de4,.33,.212,-.502,.24,.145,.341,.49,-.60);
  detail("tail",tip,.345,.285,-.452,.219,.037,.244,.42,-.55);
  for(const s of [-1,1])detail("body",0xffd946,s*.086,.548,.186,.153,.105,.069,s*.41);
  detail("body",0xffea82,0,.546,.226,.075,.077,.055);
  detail("body",0x2ba5e7,0,.547,.255,.037,.051,.023,0,0,"gloss");
 }
 return true;
}

export function drawWillowfinSister2D(c,a){
 if(!Object.hasOwn(SISTER_MODELS,a.bodyModel))return false;
 const coral=a.bodyModel==="coralie",skin=a.skin,belly=a.belly,gill=a.gills,eye=a.eyeColor,spot=coral?"#ec625f":"#ffdf45",tip=coral?"#ffd5a8":"#fff087";
 const shape=(fill,edge,draw)=>{c.beginPath();draw();c.closePath();c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=.85;c.stroke();}};
 const oval=(x,y,rx,ry,fill,angle=0,edge=null)=>shape(fill,edge,()=>c.ellipse(x,y,rx,ry,angle,0,Math.PI*2));
 const edge=coral?"#904746":"#285c77";
 shape(gill,edge,()=>{
  c.moveTo(-3,-4);
  if(coral){c.bezierCurveTo(-14,-8,-28,-17,-24,-29);c.bezierCurveTo(-20,-35,-16,-20,-9,-21);c.bezierCurveTo(2,-23,6,-11,6,-4);}
  else {c.bezierCurveTo(5,-16,8,-25,21,-29);c.bezierCurveTo(27,-29,26,-17,18,-12);c.quadraticCurveTo(11,-8,5,-4);}
 });
 shape(skin,null,()=>{c.moveTo(0,-7);if(coral){c.quadraticCurveTo(-19,-11,-22,-27);c.quadraticCurveTo(-11,-16,-4,-15);}else{c.quadraticCurveTo(15,-24,23,-26);c.quadraticCurveTo(22,-17,5,-9);}c.lineTo(0,-7);});
 for(const s of [-1,1]){
  oval(s*(coral?8:11),-11,coral?5.3:6,coral?3.2:4,skin,s*.23,edge);
  oval(s*(coral?9:11),1,coral?6.3:7,coral?3.7:4.8,skin,s*.25,edge);
  for(let j=0;j<3;j++)oval(s*(coral?7:9)+2*j,3,1.2,.7,spot);
  for(let i=0;i<3;i++){
   c.save();c.translate(s*(coral?12:10),i*5+2);c.rotate(s*(coral?(-.44+i*.28):(-.95+i*.38)));
   oval(s*7,0,coral?9:10,coral?3.2:3,gill,0,edge);
   for(let j=0;j<5;j++)oval(s*(5+j*2.4),-1.9,2.6,1.15,j%2===0?tip:gill,-s*.84);
   c.restore();
  }
 }
 oval(0,-8,coral?10.6:13,coral?13:11.5,skin,0,edge);
 oval(0,-7,coral?6.3:8,7.4,belly);
 oval(0,8,coral?15.5:15,coral?12:13,skin,0,edge);
 if(!coral)oval(0,14,10,4.2,belly);
 for(const s of [-1,1]){
  oval(s*(coral?7.3:6.5),8,coral?3.35:3.65,coral?4.2:4.5,eye,s*.15);
  oval(s*(coral?7.3:6.5)-.8,6.5,1.16,1.3,"#fff");
  oval(s*(coral?7.3:6.5)+.65,9.1,.59,.76,"#fff");
  oval(s*10.6,12,2.5,1.3,coral?"#f26976":"#f7a3bb");
  for(let i=0;i<3;i++)oval(s*(3+i*2.5),-1.1+i*.75,coral?.8:1.05,.65,spot);
 }
 oval(0,13,3.4,2.5,eye);
 oval(0,14.1,1.8,.9,"#fa8296");
 if(coral){
  oval(6,-5,3,1.6,"#729947",.65);
  for(let i=0;i<5;i++)oval(9+Math.cos(i*1.26)*2.9,-3+Math.sin(i*1.26)*2.9,2.6,2.3,i%2?"#ff7471":"#e75155",i);
  oval(9,-3,1.36,1.45,"#ffe089");
  for(let i=-2;i<=2;i++)oval(i*2.5,-4-Math.abs(i)*.58,1,1.05,"#ffdfab");
  oval(0,-3.2,1.6,2.1,"#ffefd4");
 }else{
  for(const s of [-1,1])oval(s*3.5,-3.3,4,2.35,"#ffda35",s*.37);
  oval(0,-3.2,1.6,1.6,"#43b8f6");
 }
 return true;
}
