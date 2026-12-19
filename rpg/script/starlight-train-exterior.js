
// Terminal 1, in world tile units. Shared with ride poses and collision.
export const EXPRESS_CARS=3,EXPRESS_BASE=.06,EXPRESS_X=1.36,EXPRESS_Z=1.50;
 const coachY=y=>y<=.33?y:y<.43?.33+(y-.33)*.26:.356+(y-.43)*2.04;
 const DOOR_Z=.58,DOOR_HALF=.373,DOOR_BOTTOM=.43,DOOR_TOP=1.12;
 const LEAF_HALF=DOOR_HALF/2,LEAF_TRAVEL=DOOR_HALF;
 export const EXPRESS_DOOR=Object.freeze({offset:DOOR_Z*EXPRESS_Z,halfWidth:DOOR_HALF*EXPRESS_Z,sill:EXPRESS_BASE+coachY(DOOR_BOTTOM),head:EXPRESS_BASE+coachY(DOOR_TOP),side:.49*EXPRESS_X});
 export const EXPRESS_AXLE_SPAN=.80*EXPRESS_Z,EXPRESS_SPACING=2.54*EXPRESS_Z;
 export const EXPRESS_HULL=Object.freeze([
  [.39,1.23,.22,.45],[.455,1.24,.41,1.14],[.42,1.23,1.14,1.34],
 ].map(([x,z,base,top])=>Object.freeze([x*EXPRESS_X,z*EXPRESS_Z,coachY(base),coachY(top)])));
 export const EXPRESS_WHEEL=Object.freeze({radius:.155,y:.175,x:.201*EXPRESS_X,axles:[-.94,-.69,.69,.94].map(z=>z*EXPRESS_Z),depthRadius:.155*EXPRESS_Z});
 export const EXPRESS_HALF_LENGTH=EXPRESS_SPACING+1.34*EXPRESS_Z;
 export const EXPRESS_CLEAR_LENGTH=2.68*EXPRESS_Z,EXPRESS_CLEAR_WIDTH=1.048*EXPRESS_X,EXPRESS_CLEAR_HEIGHT=coachY(1.47);

const L={shell:0xd8d8ca,roof:0x4a5459,skirt:0x263239,band:0x233b46,teal:0x2b7773,brass:0xc5a472,
 frame:0x101c22,window:0x35535e,glint:0x587780,door:0x677a79,rubber:0x182125,
 steel:0x869099,machined:0x59686f,hub:0x303b40,light:0xf9e3ae,tail:0xb82e29};
// Cross-section of the carbody: tucked sill, curved shoulder and crowned roof.
const SHAPE=[[-.34,.25],[.34,.25],[.424,.36],[.455,.55],[.455,1.04],[.426,1.15],[.365,1.26],
 [.25,1.33],[.12,1.355],[-.12,1.355],[-.25,1.33],[-.365,1.26],[-.426,1.15],[-.455,1.04],[-.455,.55],[-.424,.36]];
const blade=(t,sx=1,sy=1,by=0)=>({t,sx,sy,by});
const cross=(s,[x,y])=>[x*s.sx,y*s.sy+s.by,s.t];
const front=[blade(-1.255,.80,.73,.10),blade(-1.19,.92,.84,.071),blade(-1.04,1,.98,.012),blade(-.96)];
const rear=[blade(1.17),blade(1.24,.94,.99)];
const windowCenters=cab=>cab?[-.72,-.37,.01]:[-.93,-.59,-.25,.08];
 const windowHalf=.123,windowBottom=.735,windowTop=1.00;
 const cabinOpenings=cab=>[...windowCenters(cab).map(z=>({z0:z-windowHalf,z1:z+windowHalf,low:windowBottom,high:windowTop})),{z0:DOOR_Z-DOOR_HALF,z1:DOOR_Z+DOOR_HALF,low:DOOR_BOTTOM,high:DOOR_TOP}];
 const sections=(cab,holes)=>[...(cab?front:[blade(-1.24,.94,.99),blade(-1.17)]),...holes.flatMap(h=>[blade(h.z0),blade(h.z1)]),...rear];
const triangle=(batch,a,b,c,color)=>batch.tri(a,b,c,color);
function quad(batch,a,b,c,d,color){triangle(batch,a,b,c,color);triangle(batch,a,c,d,color);}
function shell(batch,cab){
 const holes=cabinOpenings(cab),frames=sections(cab,holes);
 for(let i=1;i<frames.length;i++)for(let j=0;j<SHAPE.length;j++){
  const a=SHAPE[j],b=SHAPE[(j+1)%SHAPE.length];
  const col=j>=5&&j<=11?L.roof:j<=2||j>=14?L.skirt:L.shell;
  const previous=frames[i-1],next=frames[i],face=(lo,hi)=>quad(batch,cross(previous,lo),cross(previous,hi),cross(next,hi),cross(next,lo),col);
  const opening=holes.find(h=>previous.t===h.z0&&next.t===h.z1);
  if(opening&&Math.sign(a[0])===Math.sign(b[0])&&Math.min(a[1],b[1])<opening.high&&Math.max(a[1],b[1])>opening.low){
   // Remove the actual side panels in the doorway, leaving roof and sill intact.
   const clip=y=>[a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),y];
   if(a[1]<=b[1]){
    if(a[1]<opening.low)face(a,clip(opening.low));
    if(b[1]>opening.high)face(clip(opening.high),b);
   }else{
    if(a[1]>opening.high)face(a,clip(opening.high));
    if(b[1]<opening.low)face(clip(opening.low),b);
   }
  }else face(a,b);
 }
 for(const [i,s] of [[0,frames[0]],[1,frames.at(-1)]]){
  const center=[0,.78*s.sy+s.by,s.t];
  for(let j=0;j<SHAPE.length;j++){
   const a=cross(s,SHAPE[j]),b=cross(s,SHAPE[(j+1)%SHAPE.length]);
   triangle(batch,center,i?a:b,i?b:a,i||!cab?L.skirt:L.teal);
  }
 }
}
function builder(T){
 const chunks=new Map(),box=new T.BoxGeometry(1,1,1).toNonIndexed(),disc=new T.CylinderGeometry(.5,.5,1,14).toNonIndexed();
 const mat=new T.Matrix4(),vec=new T.Vector3(),rot=new T.Euler(),q=new T.Quaternion(),p=new T.Vector3(),scale=new T.Vector3();
 const c=new T.Color();
 function sink(kind){
  if(!chunks.has(kind))chunks.set(kind,{p:[],color:[]});
  return chunks.get(kind);
 }
 function tri(a,b,d,col,kind="paint"){
  const out=sink(kind);c.setHex(col);
  out.p.push(...a,...b,...d);for(let i=0;i<3;i++)out.color.push(c.r,c.g,c.b);
 }
 function part(col,x,y,z,w,h,d,kind="paint",type="box",rx=0,ry=0,rz=0){
  const out=sink(kind),pos=(type==="disc"?disc:box).getAttribute("position");
  mat.compose(p.set(x,y,z),q.setFromEuler(rot.set(rx,ry,rz)),scale.set(w,h,d));c.setHex(col);
  for(let i=0;i<pos.count;i++){vec.fromBufferAttribute(pos,i).applyMatrix4(mat);out.p.push(vec.x,vec.y,vec.z);out.color.push(c.r,c.g,c.b);}
 }
 function done(materials){
  const root=new T.Group();
  for(const [name,b] of chunks){
   const g=new T.BufferGeometry();
   for(let i=0;i<b.p.length;i+=3){b.p[i]*=EXPRESS_X;b.p[i+1]=coachY(b.p[i+1]);b.p[i+2]*=EXPRESS_Z;}
   g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("color",new T.Float32BufferAttribute(b.color,3));g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materials[name]);mesh.castShadow=name==="paint";mesh.receiveShadow=name!=="lamp"&&name!=="pane"&&name!=="cabin";root.add(mesh);
  }
  box.dispose();disc.dispose();return root;
 }
 return {tri,part,done};
}
function partFactory(T){
 const style=props=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...props});
 return {paint:style({roughness:.62,metalness:.24}),metal:style({roughness:.47,metalness:.50}),glass:style({roughness:.31,metalness:.13}),pane:new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),cabin:style({roughness:.89,emissive:0x3b3024}),lamp:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})};
}
function body(T,m,cab){
 const b=builder(T),bld=b,p=b.part;shell(b,cab);
 p(L.skirt,0,.36,0,.79,.16,2.34,"metal");
 for(const side of [-1,1]){
  // Thin painted stripes and a solid charcoal window band, separate from the panes.
  const from=cab?-.94:-1.16,to=1.16;
  for(const [a,b] of [[from,DOOR_Z-DOOR_HALF],[DOOR_Z+DOOR_HALF,to]]){
   const z=(a+b)/2,span=b-a;
   p(L.band,side*.455,.688,z,.012,.094,span);
   p(L.band,side*.450,1.020,z,.012,.040,span);
   p(L.teal,side*.463,.627,z,.013,.071,span);
   p(L.brass,side*.467,.572,z,.010,.017,span);
   p(L.steel,side*.434,.421,z,.018,.032,span,"metal");
  }
  for(const z of windowCenters(cab)){
   const yc=(windowBottom+windowTop)/2,h=windowTop-windowBottom;
   for(const dz of [-windowHalf,windowHalf])p(L.frame,side*.462,yc,z+dz,.034,h+.024,.022,"glass");
   for(const y of [windowBottom,windowTop])p(L.frame,side*.462,y,z,.034,.024,windowHalf*2+.026,"glass");
   const x=side*.465;
   quad({tri:(a,b,c,color)=>bld.tri(a,b,c,color,"pane")},[x,windowBottom,z-windowHalf],[x,windowTop,z-windowHalf],[x,windowTop,z+windowHalf],[x,windowBottom,z+windowHalf],0x9fc7c7);
   p(L.glint,side*.472,windowTop-.023,z-.02,.006,.008,.159,"glass");
  }
  for(const dz of [-DOOR_HALF,DOOR_HALF])p(L.steel,side*.455,(DOOR_BOTTOM+DOOR_TOP)/2,DOOR_Z+dz,.052,DOOR_TOP-DOOR_BOTTOM,.021,"metal");
  p(L.steel,0,DOOR_BOTTOM-.018,DOOR_Z,.98,.036,DOOR_HALF*2,"metal");
  p(L.brass,side*.508,DOOR_BOTTOM+.003,DOOR_Z,.028,.009,DOOR_HALF*2);
  p(L.steel,side*.464,DOOR_TOP+.016,DOOR_Z,.045,.032,DOOR_HALF*2+.04,"metal");
  // The open door shows a recessed, lit vestibule rather than a black decal.
  p(0x34464b,0,.74,DOOR_Z+DOOR_HALF+.024,.93,.59,.041,"cabin");
  // Thin grab poles mark the vestibule without blocking the view down the aisle.
  if(side===1)for(const x of [-.32,.32])p(0xb2a477,x,.744,DOOR_Z-DOOR_HALF-.028,.019,.60,.019,"metal");
  if(side===1) p(L.light,0,1.094,DOOR_Z,.34,.013,.23,"lamp");
  p(L.skirt,side*.439,.573,1.079,.021,.157,.196);
  for(let j=0;j<4;j++)p(L.machined,side*.451,.53+j*.026,1.079,.007,.010,.175,"metal");
 }
 // Low-detail warm-lit passenger cabin, scaled with the physical car.
 const rearFloor=-1.16,frontFloor=1.17,center=(rearFloor+frontFloor)/2;
 p(0x253842,0,.412,center,.84,.035,frontFloor-rearFloor,"cabin");
 p(0xa04753,0,.432,center,.36,.010,frontFloor-rearFloor,"cabin");
 p(0xd4c6a3,0,1.162,center,.75,.027,frontFloor-rearFloor,"cabin");
 for(const z of [-.88,-.27,.50,.98])p(L.light,0,1.142,z,.21,.013,.17,"lamp");
 for(const z of windowCenters(cab).map(z=>z-.10)){
  for(const side of [-1,1]){
   p(0x293e47,side*.309,.50,z,.192,.12,.20,"cabin");
   p(0x4e8b86,side*.309,.567,z,.231,.069,.232,"cabin");
   p(0xab515d,side*.309,.668,z+.100,.203,.180,.056,"cabin");
   p(0xe1c9a3,side*.309,.722,z+.065,.151,.033,.015,"cabin");
   for(const dx of [-.112,.112])p(0xc4a279,side*.309+dx,.622,z,.022,.028,.173,"cabin");
  }
 }
 for(const z of [-.815,.815]){
  p(L.skirt,0,.243,z,.58,.20,.48,"metal");
  for(const side of [-1,1]){
   p(L.machined,side*.272,.205,z,.060,.107,.495,"metal");
   p(L.hub,side*.305,.214,z,.016,.051,.34,"metal");
   p(L.steel,side*.303,.273,z,.040,.055,.080,"metal","disc");
   for(const zz of [z-.125,z+.125]){
    p(L.hub,side*EXPRESS_WHEEL.x,.175,zz,.31,.072,.31,"metal","disc",0,0,Math.PI/2);
    p(L.steel,side*.242,.175,zz,.181,.016,.181,"metal","disc",0,0,Math.PI/2);
    p(L.machined,side*.253,.175,zz,.086,.024,.086,"metal","disc",0,0,Math.PI/2);
    p(L.steel,0,.175,zz,.061,.433,.061,"metal","disc",0,0,Math.PI/2);
   }
  }
 }
 for(const z of [-.51,.11,.82]){
  p(L.roof,0,1.349,z,.37,.083,.36,"metal");
  for(let i=0;i<6;i++)p(L.machined,0,1.394,z-.125+i*.05,.292,.008,.012,"metal");
 }
 p(L.skirt,0,1.415,.16,.037,.111,.04,"metal");
 if(cab){
  for(const side of [-1,1]){
   const inner=side*.025,outer=side*.313;
   quad(b,[inner,.795,-1.263],[outer,.815,-1.263],[outer*.87,1.021,-1.263],[inner,1.031,-1.263],L.frame);
   quad(b,[inner+side*.014,.812,-1.269],[outer-side*.020,.833,-1.269],[outer*.80,1.006,-1.269],[inner+side*.014,1.014,-1.269],L.window);
   p(L.glint,side*.147,.985,-1.273,.178,.017,.004,"glass");
   p(L.rubber,side*.143,.862,-1.277,.018,.110,.008,"metal","box",0,0,side*.79);
   p(L.frame,side*.243,.649,-1.254,.23,.102,.033);
   p(L.light,side*.257,.650,-1.274,.108,.046,.013,"lamp");
   p(L.tail,side*.171,.646,-1.273,.026,.029,.014,"lamp");
  }
  p(L.frame,0,1.056,-1.268,.235,.061,.013);
  p(L.light,0,.554,-1.263,.082,.020,.008,"lamp");
  p(L.machined,0,.353,-1.254,.65,.083,.097,"metal");
  p(L.hub,0,.320,-1.331,.107,.077,.133,"metal");
  p(L.brass,0,.473,-1.264,.25,.017,.015);
 }
 for(const end of (cab?[1]:[-1,1])){
  p(L.rubber,0,.753,end*1.24,.53,.737,.099);
  for(const offset of [1.237,1.256,1.273]){
   for(const side of [-1,1])p(L.skirt,side*.267,.753,end*offset,.028,.718,.014);
   p(L.skirt,0,1.113,end*offset,.517,.032,.014);
  }
  p(L.hub,0,.287,end*1.266,.133,.071,.151,"metal");
 }
 return b.done(m);
}
function door(T,m,side){
 const b=builder(T),p=b.part;
 const half=LEAF_HALF+.003,y0=.755,y1=1.005,wh=.115,x=side*.49;
 const panel=(lo,hi,a,bz)=>p(L.door,side*.481,(lo+hi)/2,(a+bz)/2,.024,hi-lo,bz-a);
 panel(DOOR_BOTTOM,y0,-half,half);panel(y1,DOOR_TOP,-half,half);
 panel(y0,y1,-half,-wh);panel(y0,y1,wh,half);
 for(const z of [-wh,wh])p(L.frame,x,(y0+y1)/2,z,.024,y1-y0+.020,.013,"glass");
 for(const y of [y0,y1])p(L.frame,x,y,0,.024,.014,wh*2,"glass");
 quad({tri:(a,d,e,c)=>b.tri(a,d,e,c,"pane")},[x,y0,-wh],[x,y1,-wh],[x,y1,wh],[x,y0,wh],0xa3c6c9);
 p(L.teal,side*.498,.614,0,.009,.037,.312);
 p(L.steel,side*.503,.682,0,.007,.096,.021,"metal");
 return b.done(m);
}
function nameplates(T){
 if(typeof document==="undefined")return null;
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=96;
 const ctx=canvas.getContext("2d");if(!ctx)return null;
 ctx.fillStyle="#233b46";ctx.fillRect(0,0,512,96);
 ctx.fillStyle="#e6d9aa";ctx.font="bold 48px sans-serif";ctx.textBaseline="middle";ctx.textAlign="center";ctx.fillText("ROUTE 1  ·  STARLIGHT EXPRESS",256,48,486);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const route=document.createElement("canvas");route.width=256;route.height=66;
 const d=route.getContext("2d");d.fillStyle="#101b21";d.fillRect(0,0,256,66);d.fillStyle="#f4cc79";d.font="bold 48px sans-serif";d.textAlign="center";d.textBaseline="middle";d.fillText("ROUTE 1",128,32);
 const routeMap=new T.CanvasTexture(route);routeMap.colorSpace=T.SRGBColorSpace;
 return {geometry:new T.PlaneGeometry(.85,.103),material:new T.MeshBasicMaterial({map,toneMapped:false}),
  cabGeometry:new T.PlaneGeometry(.225,.057),cabMaterial:new T.MeshBasicMaterial({map:routeMap,toneMapped:false})};
}
export function makeExpressKit(T){
 const materials=partFactory(T);
 return {cab:body(T,materials,true),coach:body(T,materials,false),
  doors:new Map([-1,1].map(side=>[side,door(T,materials,side)])),plates:nameplates(T)};
}
export function makeExpressCar(T,kit,index){
 const root=new T.Group(),cab=index!==1,skin=new T.Group();
 skin.add((cab?kit.cab:kit.coach).clone());
 const doors=[];
 for(const side of [-1,1]){
  for(const slide of [-1,1]){
   const leaf=kit.doors.get(side).clone();leaf.position.z=(DOOR_Z+slide*LEAF_HALF)*EXPRESS_Z;skin.add(leaf);doors.push({side,slide,leaf});
  }
  if(kit.plates){
   const mesh=new T.Mesh(kit.plates.geometry,kit.plates.material);mesh.position.set(side*.467*EXPRESS_X,coachY(.697),-.35*EXPRESS_Z);mesh.scale.set(EXPRESS_Z,2.04,1);mesh.rotation.y=side*Math.PI/2;skin.add(mesh);
  }
 }
 if(cab&&kit.plates){const sign=new T.Mesh(kit.plates.cabGeometry,kit.plates.cabMaterial);sign.position.set(0,coachY(1.056),-1.277*EXPRESS_Z);sign.scale.set(EXPRESS_X,2.04,1);sign.rotation.y=Math.PI;skin.add(sign);}
 if(index===2)skin.rotation.y=Math.PI;
 root.add(skin);
 return {root,doors,index};
}
export function poseExpressDoors(car,side,open){
 for(const d of car.doors){
  const valid=d.side*(car.index===2?-1:1)===side;
  d.leaf.position.z=(DOOR_Z+d.slide*(LEAF_HALF+(valid?LEAF_TRAVEL*open:0)))*EXPRESS_Z;
 }
}
