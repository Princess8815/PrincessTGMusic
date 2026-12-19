// The Glasswater skyline is scenery, not a place: there is no atlas record,
// collision, road, quest or destination. From the far side of the ridge the
// tableau disappears entirely, including in dev flight.
const CENTER_Z=-9;
const smooth=(lo,hi,v)=>{const q=Math.min(1,Math.max(0,(v-lo)/(hi-lo)));return q*q*(3-2*q);};
function visibility(x,z){return smooth(42,57,x)*(1-smooth(93,106,x))*smooth(-68,-52,z)*(1-smooth(55,72,z));}

export function distantSkylineShapes(){
 const parts=[];
 const put=(type,color,x,y,z,w,h,d,turn=0)=>parts.push({type,color,x,y,z,w,h,d,turn});
 const stone=[0xd0c6b4,0xc2b8ad,0xe2d0b9,0xa8aeba,0xceb4ab];
 const roofs=[0x415e7b,0x626184,0x3e6d72,0x805d70,0x6b7c94];
 // Ragged foreground peaks and snow caps. The city sits on the far side
 // of the pass: the peaks at either end frame it rather than blocking it.
 for(const [x,y,z,w,h,d,turn] of [
  [112,28,-51,35,41,36,.42],[119,31,-40,31,44,29,.79],[118,24,-27,27,34,26,.17],
  [125,24,-14,36,36,29,.64],[124,24,2,36,37,31,.11],[119,27,19,33,40,34,1.2],
  [110,28,32,37,44,38,.41],[125,29,49,46,42,37,.9],
 ]){
  put("peak",0x557187,x,y,z,w,h,d,turn);
  if(h>=40)put("peak",0xcddeea,x,y+h*.35+.07,z,w*.3,h*.3,d*.3,turn);
 }
 // Behind the pass, terraced limestone and softly turquoise cascades.
 put("rock",0x728999,160,35,CENTER_Z,43,30,78,.06);
 put("rock",0x8799a8,168,42,CENTER_Z-1,32,20,64,.18);
 put("rock",0x9ca6ad,174,47,CENTER_Z-1,27,14,48,.10);
 put("box",0xaeb3bd,170,48,CENTER_Z,22,1.8,41);
 // Lower retaining walls run under the houses at each terrace edge.
 // This overlaps the shared bedrock instead of leaving detached rooftops.
 put("box",0x8497a5,152,38.4,CENTER_Z,11,7.0,65);
 put("box",0x92a0ab,152,41.9,CENTER_Z,11.5,.70,65);
 put("box",0x9badb7,160,43,CENTER_Z,12,7,55);
 put("box",0xaab5ba,160,46.5,CENTER_Z,12.5,.65,55);
 for(const [x,y,z,h,d] of [[148,37,-23,14,1.9],[147,38,13,15,1.3],[155,43,8,11,.75]]){
  put("box",0x8fc8d2,x,y,z,.13,h,d);
  put("box",0xd0edf0,x-.085,y+h*.08,z+.20,.04,h*.78,d*.2);
 }
 const roof=(x,y,z,w,d,c)=>put("roof",c,x,y,z,w,Math.max(1.1,w*.88),d);
 for(let tier=0;tier<3;tier++)for(let i=0;i<16;i++){
  const seed=(tier*71+i*61)%163/163,edge=Math.abs(i-7.5)/7.5;
  const x=148+tier*9+seed*3, z=CENTER_Z+(i-7.5)*(4.05-tier*.67)+(seed-.5)*1.5;
  const y=43+tier*3.6-edge*(tier===0?2.8:.8);
  const w=2.1+seed*1.6, d=1.75+seed*1.65, h=2.7+seed*4.5;
  put("box",stone[(tier+i)%stone.length],x,y+h*.5,z,w,h,d);
  put("box",0xdcd3bf,x,y+h-.24,z,w*1.09,.32,d*1.08);
  roof(x,y+h+.55,z,w*1.17,d*1.16,roofs[(tier+2*i)%roofs.length]);
  for(const side of [-1,1]){
   put("window",0x28445d,x-w*.5-.04,y+h*.60,z+side*d*.24,.06,h*.29,d*.14);
   if((i+side+tier)%3===0)put("window",0xecc685,x-w*.5-.08,y+h*.57,z+side*d*.24,.035,h*.22,d*.087);
  }
 }
 // A domed hall, spired towers and two small rotundas mark the high district.
 for(const [x,y,z,r,h,style] of [
  [170,48,-10,4.7,9.0,"hall"],[164,46,-23,2.7,9.8,"tower"],[160,46,-2,2.15,10.8,"tower"],
  [172,48,-30,2.2,7.1,"round"],[173,48,6,2.0,6.2,"round"],[158,44,17,2.7,7.2,"tower"],
  [159,44,-33,2.6,7.6,"tower"],[173,48,-4,1.6,14.5,"tower"],
 ]){
  put("round",0xddd0b9,x,y+h*.50,z,r*2,h,r*2);
  put("round",0xe6d7bd,x,y+h-.36,z,r*2.19,.75,r*2.19);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   put("window",0x547585,x+Math.cos(a)*r*.97,y+h*.70,z+Math.sin(a)*r*.97,.16,h*.31,.45,-a);
  }
  if(style!=="tower")put("dome",style==="hall"?0x739b9d:0x68778e,x,y+h-.07,z,r*2.05,r*.90,r*2.05);
  else put("spire",0x4a617e,x,y+h+r*.92,z,r*2.01,r*1.84,r*2.01);
  const tip=y+h+r*(style==="tower"?1.84:.83);
  put("round",0xdbbc82,x,tip+.36,z,.20,.77,.20);
  put("rock",0xe4c891,x,tip+.76,z,.42,.42,.42);
 }
 return parts;
}
function makeSkyline(T,name,shapes){
 const group=new T.Group();group.name=name+" (scenery only)";
 const geometry={
  box:new T.BoxGeometry(1,1,1),window:new T.BoxGeometry(1,1,1),round:new T.CylinderGeometry(.5,.5,1,10),
  rock:new T.IcosahedronGeometry(.5,0),peak:new T.ConeGeometry(.5,1,5,1),
  roof:new T.ConeGeometry(.57,1,4),ring:new T.TorusGeometry(.39,.11,6,16),spire:new T.ConeGeometry(.5,1,8),
  dome:new T.SphereGeometry(.5,12,6,0,Math.PI*2,0,Math.PI*.5)
 };
 geometry.roof.rotateY(Math.PI/4);
 geometry.dome.scale(1,2,1);
 const buckets=new Map();
 for(const row of shapes()){
  if(!buckets.has(row.type))buckets.set(row.type,[]);
  buckets.get(row.type).push(row);
 }
 const pose=new T.Object3D();
 for(const [type,rows] of buckets){
  // No fog or tone-mapping: apply atmospheric perspective in world colors
  // independently of the short rendering fog used in nearby terrain.
  const mat=new T.MeshBasicMaterial({color:0xffffff,fog:false,toneMapped:false,vertexColors:true});
  const geo=geometry[type],v=geo.attributes.position,sides=geo.attributes.normal;
  const shade=new Float32Array(v.count*3);
  for(let i=0;i<v.count;i++){
   const lit=.80+Math.max(-.04,-sides.getX(i)*.065+sides.getY(i)*.17-sides.getZ(i)*.05);
   shade.set([lit,lit,lit],i*3);
  }
  geo.setAttribute("color",new T.BufferAttribute(shade,3));
  const mesh=new T.InstancedMesh(geo,mat,rows.length);
  rows.forEach((row,i)=>{
   pose.position.set(row.x,row.y,row.z);pose.rotation.y=row.turn;
   pose.scale.set(row.w,row.h,row.d);pose.updateMatrix();
   mesh.setMatrixAt(i,pose.matrix);
  });
  mesh.userData.rows=rows;group.add(mesh);
 }
 for(const [type,geo] of Object.entries(geometry))if(!buckets.has(type))geo.dispose();
 return group;
}

function pearlHarbour(){
 const out=[],a=(type,color,x,y,z,w,h,d,turn=0)=>out.push({type,color,x,y,z,w,h,d,turn});
 const shore=0xd9be9d,stone=0xe8d5bd,green=0x507e71,blue=0x39758c;
 a("rock",0x74908b,-391,3,277,59,15,45,.24);
 a("rock",shore,-393,7,276,55,7,42,.24);
 a("rock",0x79958b,-402,10,283,38,15,28,.21);
 a("box",shore,-387,9.5,270,36,6,10,.10);
 a("box",stone,-388,12.7,265,36,1.0,1,.10);
 for(let i=0;i<24;i++){
  const row=Math.floor(i/8),j=i%8,x=-411+j*6+row*.9,z=274+row*7+Math.sin(i*2)*1.3;
  const y=11+row*2+(j<5&&row>0?2:0),h=2.6+(i*37%7)*.55,c=i%4===0?0xdab0a0:stone;
  a("box",c,x,y+h*.5,z,3.45,h,3.55);
  a("roof",[0x84666f,blue,0x9c6661,green][i%4],x,y+h+1,z,4.2,2.3,4.25,.14);
  a("window",0x496784,x,y+h*.66,z-1.80,.92,h*.27,.085);
 }
 a("rock",0x7d9d99,-417,7,279,14,18,15,.27);
 a("round",stone,-417,23,279,4.6,18,4.6);
 for(const y of [18,23,26,31])a("round",0x67848a,-417,y,279,4.7,.8,4.7);
 a("round",0xf2d58d,-417,33,279,4.8,3,4.8);
 a("spire",blue,-417,37.1,279,6,5,6);
 a("round",0xdac18a,-417,39.9,279,.3,1.0,.3);
 for(let i=0;i<5;i++){
  a("rock",0x6f8d88,-357+i*4,2,291+i*3,6,6+i*.7,8,.3*i);
 }
 return out;
}
function stormwatch(){
 const out=[],a=(type,color,x,y,z,w,h,d,turn=0)=>out.push({type,color,x,y,z,w,h,d,turn});
 a("peak",0x5e6985,275,33,155,48,43,53,.26);a("rock",0x9199af,275,50,153,43,17,33,.45);
 for(const [x,z,y,w,h] of [[259,144,48,8,13],[258,160,50,6,9],[268,165,52,5,11],[280,153,53,13,14],[281,138,51,7,9]]){
  a("round",0xadaebe,x,y+h*.5,z,w,h,w);a("round",0xd2c7b9,x,y+h-.5,z,w*1.13,1.2,w*1.13);
  a("dome",w===13?0x516d92:0x62818e,x,y+h,z,w*1.12,w*.37,w*1.12);
  for(const q of [-1,0,1])a("window",0x92c9d5,x-w*.49,y+h*.70,z+q*w*.13,.10,h*.32,.43);
 }
 a("round",0x415675,280,72,153,.42,4.3,.42);a("rock",0xcedbdf,280,75,153,1.5,1.5,1.5);
 a("box",0xadb0bc,259,49.2,152,2.8,1.25,18);a("box",0xadb0bc,274,52.5,161,20,1.25,3);
 return out;
}
function moonwardRuins(){
 const out=[],a=(type,color,x,y,z,w,h,d,turn=0)=>out.push({type,color,x,y,z,w,h,d,turn});
 const red=0x9f7977,sand=0xc7a98a,cap=0xd4b89a;
 for(const [x,y,z,w,h,d] of [[-317,17,-275,39,26,32],[-337,15,-290,25,26,34],[-304,12,-298,25,23,26]]){
  a("rock",red,x,y,z,w,h,d,.44);a("rock",sand,x,y+h*.28,z,w*.83,h*.68,d*.90,.44);
 }
 for(const [x,z,y,w,d] of [[-320,-276,28,22,14],[-329,-279,29,15,15],[-330,-284,30,8,8]])a("box",sand,x,y,z,w,1.5,d);
 for(let i=0;i<7;i++){
  const x=-333+i*4.0,z=-270.55,h=[7.5,3.2,7.7,7.7,1.6,6.2,4][i];
  a("box",cap,x,29+h*.5,z,1.50,h,1.60);
  if(h>6)a("box",cap,x,29+h,z,2.08,.62,2.18);
 }
 a("box",cap,-323,36.48,-270.55,5.9,.92,2.0);
 a("box",sand,-326,37.3,-276,9,12,7);
 a("box",cap,-326,44,-276,10.3,1.5,8.5);
 a("ring",0xe2c4a8,-326,49,-275.4,8.1,8.1,1.55);
 a("rock",red,-307,29,-269,4.8,3.2,2.7,1.2);
 a("rock",sand,-310,29,-270,2.8,2,2.2,.5);
 return out;
}
const VISTAS=[
 {name:"Glasswater",shapes:distantSkylineShapes,opacity:visibility},
 {name:"Pearl Harbour",shapes:pearlHarbour,opacity:(x,z)=>smooth(-436,-415,x)*(1-smooth(-348,-334,x))*smooth(171,185,z)*(1-smooth(220,234,z))},
 {name:"Stormwatch Observatory",shapes:stormwatch,opacity:(x,z)=>smooth(171,194,x)*(1-smooth(221,240,x))*smooth(207,218,z)*(1-smooth(242,259,z))},
 {name:"Moonward Ruins",shapes:moonwardRuins,opacity:(x,z)=>smooth(-317,-300,x)*(1-smooth(-270,-246,x))*smooth(-252,-236,z)*(1-smooth(-204,-185,z))},
];
export function distantVistaAt(worldId,mode,flying,x,z){
 if(worldId!=="outside"||flying||!["first","third"].includes(mode))return null;
 for(const vista of VISTAS){const fade=vista.opacity(x,z);if(fade>0)return {vista,fade};}
 return null;
}

export function updateDistantSkyline(renderer,world,player,mode,sky,day){
 const x=player.x/world.tileSize,z=player.y/world.tileSize;
 const match=distantVistaAt(world.id,mode,player.devFlying,x,z);
 if(!match){if(renderer.distantSkyline)renderer.distantSkyline.visible=false;return;}
 const {vista,fade}=match,T=renderer.T;
 if(!renderer.distantVistaGroups)renderer.distantVistaGroups=new Map();
 if(renderer.distantSkyline)renderer.distantSkyline.visible=false;
 let group=renderer.distantVistaGroups.get(vista.name);
 if(!group){
  group=makeSkyline(T,vista.name,vista.shapes);
  renderer.distantVistaGroups.set(vista.name,group);
  renderer.scene.add(group);
 }
 renderer.distantSkyline=group;group.visible=true;
 const stamp=[Math.round(day*32),Math.round(fade*48)].join(":");
 if(group.userData.stamp===stamp)return;
 group.userData.stamp=stamp;
 const tint=new T.Color();
 for(const mesh of group.children){
  mesh.userData.rows.forEach((row,i)=>{
   const peak=row.type==="peak",window=row.type==="window";
   const warmth=window&&row.color===0xecc685;
   tint.setHex(row.color).multiplyScalar(warmth?.70+day*.30:.23+day*.77);
   tint.lerp(sky,1-fade*(peak?.65:warmth?.82:.76));mesh.setColorAt(i,tint);
  });
  mesh.instanceColor.needsUpdate=true;
 }
}

export function disposeDistantSkylines(renderer){
 for(const group of renderer.distantVistaGroups?.values()??[]){
  group.removeFromParent();
  for(const mesh of group.children){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
 }
 renderer.distantVistaGroups?.clear();renderer.distantSkyline=null;
}
