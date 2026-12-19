
// Terminal 1, in world tile units. Shared with ride poses and collision.
export const EXPRESS_CARS=3,EXPRESS_SPACING=2.54,EXPRESS_BASE=.06;
export const EXPRESS_HULL=Object.freeze([
 [.39,1.23,.22,.45],[.455,1.24,.41,1.14],[.42,1.23,1.14,1.34],
].map(Object.freeze));
export const EXPRESS_WHEEL=Object.freeze({radius:.155,y:.175,x:.201,axles:[-.94,-.69,.69,.94]});
export const EXPRESS_HALF_LENGTH=EXPRESS_SPACING+1.26;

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
const sections=cab=>[...(cab?front:[blade(-1.24,.94,.99),blade(-1.17)]),blade(.84),...rear];
const triangle=(batch,a,b,c,color)=>batch.tri(a,b,c,color);
function quad(batch,a,b,c,d,color){triangle(batch,a,b,c,color);triangle(batch,a,c,d,color);}
function shell(batch,cab){
 const frames=sections(cab);
 for(let i=1;i<frames.length;i++)for(let j=0;j<SHAPE.length;j++){
  const a=SHAPE[j],b=SHAPE[(j+1)%SHAPE.length];
  const col=j>=5&&j<=11?L.roof:j<=2||j>=14?L.skirt:L.shell;
  quad(batch,cross(frames[i-1],a),cross(frames[i-1],b),cross(frames[i],b),cross(frames[i],a),col);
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
   g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("color",new T.Float32BufferAttribute(b.color,3));g.computeVertexNormals();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materials[name]);mesh.castShadow=name==="paint";mesh.receiveShadow=name!=="lamp";root.add(mesh);
  }
  box.dispose();disc.dispose();return root;
 }
 return {tri,part,done};
}
function partFactory(T){
 const style=props=>new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...props});
 return {paint:style({roughness:.62,metalness:.24}),metal:style({roughness:.47,metalness:.50}),glass:style({roughness:.31,metalness:.13}),lamp:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})};
}
function body(T,m,cab){
 const b=builder(T),p=b.part;shell(b,cab);
 p(L.skirt,0,.36,0,.79,.16,2.34,"metal");
 for(const side of [-1,1]){
  // Thin painted stripes and a solid charcoal window band, separate from the panes.
  const from=cab?-.94:-1.16,to=1.16,midZ=(from+to)/2,span=to-from;
  p(L.band,side*.455,.848,midZ,.012,.39,span);
  p(L.teal,side*.463,.627,midZ,.013,.071,span);
  p(L.brass,side*.467,.572,midZ,.010,.017,span);
  p(L.steel,side*.434,.421,midZ,.018,.032,span,"metal");
  const windows=cab?[-.72,-.37,.00]:[-.93,-.57,-.21,.15];
  for(const z of windows){
   p(L.frame,side*.468,.861,z,.024,.292,.320,"glass");
   p(L.window,side*.481,.866,z,.014,.250,.277,"glass");
   p(L.glint,side*.489,.957,z,.004,.017,.248,"glass");
   p(L.skirt,side*.488,.776,z,.007,.013,.263);
   p(L.rubber,side*.489,.862,z+.105,.007,.246,.012);
  }
  // Dark vestibule, sliding door pocket, grab rails and tread.
  p(L.rubber,side*.468,.738,.66,.023,.584,.434);
  for(const dz of [-.226,.226])p(L.steel,side*.480,.733,.66+dz,.026,.600,.020,"metal");
  p(L.steel,side*.475,.443,.66,.127,.037,.455,"metal");
  p(L.brass,side*.508,.466,.66,.025,.009,.403);
  p(L.steel,side*.482,1.06,.66,.020,.041,.465,"metal");
  p(L.skirt,side*.439,.573,1.079,.021,.157,.196);
  for(let j=0;j<4;j++)p(L.machined,side*.451,.53+j*.026,1.079,.007,.010,.175,"metal");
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
 p(L.door,side*.481,.736,0,.024,.541,.203);
 p(L.frame,side*.498,.862,0,.008,.225,.153,"glass");
 p(L.window,side*.504,.866,0,.006,.192,.127,"glass");
 p(L.teal,side*.498,.614,0,.009,.037,.197);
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
   const leaf=kit.doors.get(side).clone();leaf.position.z=.66+slide*.103;skin.add(leaf);doors.push({side,slide,leaf});
  }
  if(kit.plates){
   const mesh=new T.Mesh(kit.plates.geometry,kit.plates.material);mesh.position.set(side*.467,.697,-.35);mesh.rotation.y=side*Math.PI/2;skin.add(mesh);
  }
 }
 if(cab&&kit.plates){const sign=new T.Mesh(kit.plates.cabGeometry,kit.plates.cabMaterial);sign.position.set(0,1.056,-1.277);sign.rotation.y=Math.PI;skin.add(sign);}
 if(index===2)skin.rotation.y=Math.PI;
 root.add(skin);
 return {root,doors,index};
}
export function poseExpressDoors(car,side,open){
 for(const d of car.doors){
  const valid=d.side*(car.index===2?-1:1)===side;
  d.leaf.position.z=.66+d.slide*(.103+(valid?.112*open:0));
 }
}
