// Sculpted NPCs share the articulated rig: legs, tails and gills move independently.
const gems=new WeakMap();
function shapes(T){
 if(gems.has(T))return gems.get(T);
 const star=new T.Shape();
 for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.215:.5;const x=r*Math.cos(a),y=r*Math.sin(a);if(i===0)star.moveTo(x,y);else star.lineTo(x,y);}star.closePath();
 const moon=new T.Shape();moon.moveTo(.24,.46);moon.bezierCurveTo(-.50,.58,-.63,-.33,-.10,-.47);moon.bezierCurveTo(.22,-.56,.42,-.31,.44,-.10);moon.bezierCurveTo(.03,-.36,-.21,.22,.24,.46);
 const smile=new T.Shape();smile.moveTo(-.50,.25);smile.quadraticCurveTo(0,.075,.50,.25);smile.bezierCurveTo(.35,-.74,-.35,-.74,-.50,.25);
 const geometry={star:new T.ShapeGeometry(star),moon:new T.ShapeGeometry(moon,18),smile:new T.ShapeGeometry(smile,16),halo:new T.TorusGeometry(.44,.023,8,40)};
 gems.set(T,geometry);return geometry;
}
export function buildSkyVillager(T,at,a){
 const glimmer=a.bodyModel==="glimmer";if(!glimmer&&a.bodyModel!=="nebble")return false;
 const {skin,belly,gill,eye}=a,gold=0xffcf6f,cream=0xffedbd,tip=glimmer?0xc3e8ae:0xaee9f7,accent=glimmer?0x247c60:0x8d57c1,geo=shapes(T);
 const orb=(part,color,x,y,z,w,h,d,rz=0,finish="skin")=>at(part,"ball",color,x,y,z,w,h,d,0,rz,finish);
 const cut=(kind,part,color,x,y,z,w,h,rz=0,rx=0)=>{
  const m=orb(part,color,x,y,z,w,h,.022,rz,"gloss");if(m){m.geometry=geo[kind];m.rotation.x=rx;m.castShadow=false;}return m;
 };
 // Glimmer stands upright with a tapered torso. Nebble has a rounder seated
 // silhouette, low feet and a much wider, layered comet tail.
 orb("body",skin,0,glimmer?.402:.35,-.012,glimmer?.35:.47,glimmer?.57:.43,glimmer?.33:.40);
 orb("body",belly,0,glimmer?.384:.326,.141,glimmer?.25:.34,glimmer?.40:.31,.147);
 orb("head",skin,0,glimmer?.781:.758,.043,glimmer?.64:.68,glimmer?.48:.45,glimmer?.51:.53);
 for(const sign of [-1,1]){
  const side=sign<0?"left":"right",sg=(x)=>x*sign,eg=glimmer?.139:.149;
  orb("head",eye,sg(eg),.799,.258,.118,.145,.060,sg(.12),"gloss");
  orb("head",glimmer?0x69c881:0x8570e6,sg(eg),.768,.287,.091,.062,.022,sg(.10));
  orb("head",glimmer?0xb1e8b0:0x9de7ff,sg(eg),.754,.296,.064,.024,.009);
  orb("head",0xffffff,sg(eg)-.021,.832,.29,.034,.033,.016);
  cut("star","head",0xffffff,sg(eg)+.022,.780,.301,.028,.031);
  orb("head",0xf299af,sg(.225),.726,.229,.077,.030,.021);
  for(let i=0;i<3;i++)orb("head",cream,sg(.052+i*.037),.925-i*.012,.229-i*.005,.013,.014,.009);
  const arm=glimmer?.22:.266;
  orb(side+"Arm",skin,sg(arm),.479,.035,glimmer?.136:.147,.218,.144,sg(glimmer?.60:.32));
  orb(side+"Elbow",skin,sg(arm+.044),glimmer?.405:.339,.108,.137,.163,.135,sg(.24));
  orb(side+"Elbow",skin,sg(arm+.082),glimmer?.395:.278,.161,.149,.101,.122,sg(.28));
  orb(side+"Leg",skin,sg(glimmer?.114:.19),.209,.013,glimmer?.156:.213,.248,.222,sg(.16));
  orb(side+"Knee",skin,sg(glimmer?.139:.221),.096,.069,glimmer?.148:.205,.164,.224);
  orb(side+"Knee",skin,sg(glimmer?.143:.226),.056,.146,glimmer?.171:.225,.098,.254);
  for(let i=-1;i<=1;i++)orb(side+"Knee",tip,sg(glimmer?.143:.226)+i*.046,.052,.252-Math.abs(i)*.013,.033,.031,.044);
  const branches=glimmer?[[.346,.904,.34,1.07],[.400,.808,.39,.52],[.406,.700,.35,-.15]]:[[.346,.879,.35,.95],[.419,.797,.41,.40],[.421,.709,.36,.04]];
  for(const [x,y,len,ang] of branches){
   const part=side+"Gill",dx=Math.cos(ang),dy=Math.sin(ang);
   orb(part,gill,sg(x),y,.003,len,.091,.089,sg(ang));
   for(let i=0;i<6;i++){
    const d=(i-1.7)*len*.147,sz=glimmer?.074:.078;
    orb(part,i===5?tip:gill,sg(x+d*dx-.026*dy),y+d*dy+.022*dx,.026,sz,.040,.042,sg(ang+.72));
    if(i>1)orb(part,tip,sg(x+d*dx),y+d*dy,.041,.048,.030,.029,sg(ang-.6));
   }
  }
 }
 cut("smile","head",glimmer?0x803c43:0x643264,0,.707,.294,.122,.091);
 orb("head",0xfa8b9e,0,.675,.301,.044,.020,.008);
 if(glimmer){
  orb("tail",skin,.058,.247,-.266,.226,.232,.35,.31);
  orb("tail",gill,.224,.267,-.419,.298,.31,.42,.70);
  orb("tail",tip,.370,.355,-.490,.306,.38,.34,.80);
  orb("tail",gill,.358,.34,-.383,.225,.31,.13,.80);
  const halo=cut("halo","head",gold,0,1.085,-.026,.59,.37,-.15,1.16);if(halo)halo.scale.z=.52;
  cut("star","head",cream,-.230,1.135,.048,.092,.092,.21);
  cut("star","head",gold,.218,.986,.176,.158,.157,.10);
  cut("star","head",0x63bc83,.218,.985,.190,.108,.108,.10);
  for(const s of [-1,1])orb("head",tip,.218+s*.078,1.033,.109,.108,.053,.061,s*.73);
 }else{
  orb("tail",skin,.019,.254,-.281,.258,.198,.38,.31);
  orb("tail",gill,.217,.24,-.414,.341,.265,.44,.55);
  orb("tail",tip,.346,.31,-.470,.345,.385,.39,.82);
  orb("tail",gill,.324,.275,-.36,.285,.268,.216,.66);
  orb("tail",tip,.453,.429,-.492,.170,.245,.243,.71);
  for(const side of [-1,1])orb("head",accent,.205+side*.081,1.003,.155,.159,.097,.071,side*-.55);
  cut("moon","head",gold,.207,1.004,.207,.119,.121,-.21);
  cut("star","head",cream,.258,.915,.204,.037,.042);
 }
 for(const s of [-1,1]){
  orb("body",glimmer?tip:gill,s*.175,.522,.13,.199,.093,.214,s*.24);
  orb("body",accent,s*.077,.522,.226,.145,.087,.078,s*-.38);
  orb("body",accent,s*.055,.453,.228,.047,.122,.028,s*.31);
 }
 cut(glimmer?"star":"moon","body",gold,0,.526,.272,.077,.079);
 cut("star","body",cream,0,.437,.246,.035,.043);
 return true;
}
export function drawSkyVillager2D(c,a){
 if(!["glimmer","nebble"].includes(a.bodyModel))return false;
 const glimmer=a.bodyModel==="glimmer",gold="#ffcf6f",tip=glimmer?"#c3e8ae":"#aee9f7";
 const oval=(x,y,w,h,color,r=0)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,r,0,Math.PI*2);c.fill();};
 const star=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<10;i++){const angle=Math.PI/2+i*Math.PI/5,rr=i%2?r*.46:r;const xx=x+Math.cos(angle)*rr,yy=y+Math.sin(angle)*rr;if(i===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.closePath();c.fill();};
 oval(15,-19,glimmer?9:13,glimmer?7:8,tip,-.66);oval(10,-16,11,7,a.gills,-.5);
 oval(0,-9,glimmer?9:12,12,a.skin);oval(0,-10,7,8,a.belly);
 for(const s of [-1,1]){oval(s*7,-.5,5,3.5,a.skin);oval(s*11,-8,4.5,2.9,a.skin,s*.3);for(let i=0;i<3;i++){oval(s*(17+i*.3),11-i*6,7,2.8,a.gills,s*(i*.24-.45));oval(s*21,11-i*6,3,1.5,tip,s*.45);}}
 oval(0,7,16.4,11.8,a.skin);
 for(const s of [-1,1]){oval(s*6.7,8,3.1,4.1,a.eyeColor);oval(s*6.7-.7,6.7,.92,1.14,"#fff");star(s*6.7+.7,9.1,1,"#fff");oval(s*10.4,12,2.0,1.1,"#fa9cbc");}
 oval(0,13,3,2,a.eyeColor);oval(0,14.1,1.6,.65,"#fa8b9e");
 for(const s of [-1,1])oval(s*4.8,-4.5,4.2,2.4,glimmer?"#247c60":"#8d57c1",s*.42);
 star(0,-4.4,2.8,gold);
 if(glimmer){c.strokeStyle=gold;c.lineWidth=1.3;c.beginPath();c.ellipse(0,-4.4,13,2,-.16,0,Math.PI*2);c.stroke();star(11,-1.5,4,gold);star(-10,-5.4,2.5,"#fff4bd");}
 else{oval(11,-.6,3.9,3.9,gold);oval(12.5,-1.8,3.5,3.2,a.skin);star(14,3,1.5,gold);}
 return true;
}
