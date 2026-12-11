import {POOL,POCKETS,BALL_COLORS,DART_NUMBERS,DART_R,DART_Y,DART_Z,cueBall,dartAimPoint,poolPlacementValid} from "./lounge-games.js";
function texture(T,canvas){const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;}
export function makeDartBoard(T){const canvas=document.createElement("canvas");canvas.width=canvas.height=1024;const c=canvas.getContext("2d"),R=480,cx=512,cy=512;const circle=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(cx,cy,r*R,0,Math.PI*2);c.fill();};circle(1.05,"#222124");const wedge=(r1,r2,a,b,col)=>{c.fillStyle=col;c.beginPath();c.arc(cx,cy,r2*R,a,b);c.arc(cx,cy,r1*R,b,a,true);c.closePath();c.fill();c.strokeStyle="#b9b6a6";c.lineWidth=1.3;c.stroke();};for(let i=0;i<20;i++){const a=-Math.PI/2+(i-.5)*Math.PI/10,b=a+Math.PI/10,angle=(a+b)/2;wedge(.094,.89,a,b,i%2?"#d6c6a2":"#26282a");wedge(.49,.545,a,b,i%2?"#b33c43":"#2a7954");wedge(.84,.89,a,b,i%2?"#b33c43":"#2a7954");c.fillStyle="#eee9da";c.font="bold 45px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText(DART_NUMBERS[i],cx+R*.96*Math.cos(angle),cy+R*.96*Math.sin(angle));}circle(.094,"#29794e");circle(.037,"#bb3941");return texture(T,canvas);}
export function buildLoungeMachine(v,o,x,y,z){const T=v.T,root=new T.Group();root.position.set(x,y,z);v.signRoot.add(root);const p=(type,col,a,b,d,w,h,l,ry=0,rz=0,finish="skin")=>v.piece(root,type,col,a,b,d,w,h,l,ry,rz,finish);
 if(o.game==="pool"){
  // A regulation-proportioned wooden six-pocket table, leather pocket liners and rubber cushions.
  const wood=0x633e29,trim=0x9a6943,cloth=0x23694e;
  p("box",wood,0,.51,0,2.39,.31,1.28);p("box",0x382b25,0,.31,0,1.86,.09,.78);
  for(const a of [-.91,.91])for(const b of [-.42,.42]){p("box",wood,a,.31,b,.19,.62,.19);p("box",trim,a,.065,b,.24,.13,.24);}
  const shape=new T.Shape();shape.moveTo(-1.18,-.63);shape.lineTo(1.18,-.63);shape.lineTo(1.18,.63);shape.lineTo(-1.18,.63);shape.closePath();
  for(const [a,b] of POCKETS){const h=new T.Path();h.absarc(a,b,POOL.pocket,0,Math.PI*2,true);shape.holes.push(h);}
  const felt=new T.Mesh(new T.ShapeGeometry(shape,32),v.material(cloth));felt.rotation.x=-Math.PI/2;felt.position.y=POOL.y;root.add(felt);
  for(const sign of [-1,1]){for(const a of [-.55,.55]){p("box",trim,a,.748,sign*.64,.89,.12,.14);p("box",cloth,a,.746,sign*.568,.87,.055,.045);}
   p("box",trim,sign*1.19,.748,0,.14,.12,.90);p("box",cloth,sign*1.118,.746,0,.045,.055,.88);}
  for(const [a,b] of POCKETS){p("cylinder",0x16181b,a,POOL.y-.045,b,.155,.07,.155);const rim=new T.Mesh(new T.TorusGeometry(POOL.pocket,.011,8,32),v.material(0x30231b));rim.rotation.x=-Math.PI/2;rim.position.set(a,POOL.y+.003,b);root.add(rim);}
  for(const sign of [-1,1])for(let i=-3;i<=3;i++){if(i===0)continue;p("box",0xe2d4ad,i*.27,.811,sign*.65,.026,.006,.026,Math.PI/4);}
  for(const sign of [-1,1])for(let i=-1;i<=1;i++)p("box",0xe2d4ad,sign*1.19,.811,i*.26,.026,.006,.026,Math.PI/4);
  // Pocket shelf and cue rack details on the table apron.
  p("box",0x211c19,0,.51,.648,.32,.115,.019);p("box",trim,0,.41,.655,.38,.035,.025);
 }else{
  p("box",0x49352a,0,.81,0,.18,1.62,.22);p("box",0x372a23,0,.07,0,.86,.14,.62);
  p("box",0x644632,0,DART_Y,.39,1.18,1.18,.18);p("cylinder",0x242326,0,DART_Y,.51,1.04,.08,1.04).rotation.x=Math.PI/2;
  const key="lounge-dartboard";let mat=v.signMaterials.get(key);if(!mat){mat=new T.MeshBasicMaterial({map:makeDartBoard(T),toneMapped:false,transparent:true});v.signMaterials.set(key,mat);}
  const face=new T.Mesh(new T.CircleGeometry(DART_R*1.065,64),mat);face.position.set(0,DART_Y,DART_Z);root.add(face);
  p("box",0x422d25,0,.82,.51,1.03,.09,.24);p("box",0xd7bf8d,0,.025,1.88,1.05,.035,.065);
 }
}
function poolBall(v,root,n){const T=v.T,group=new T.Group();root.add(group);const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;const c=canvas.getContext("2d"),col="#"+BALL_COLORS[n].toString(16).padStart(6,"0");c.fillStyle=n>8?"#f5f2e4":col;c.fillRect(0,0,512,256);if(n>8){c.fillStyle=col;c.fillRect(0,76,512,104);}if(n)for(const x of [128,384]){c.fillStyle="#f5f2e4";c.beginPath();c.arc(x,128,27,0,Math.PI*2);c.fill();c.fillStyle="#222";c.font="bold 32px sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(n,x,128);}const mesh=new T.Mesh(new T.SphereGeometry(POOL.r,24,16),new T.MeshStandardMaterial({map:texture(T,canvas),roughness:.20}));group.add(mesh);mesh.castShadow=true;return group;}
function dartModel(v,root,color){const T=v.T,g=new T.Group();root.add(g);const p=(type,c,x,y,z,w,h,d)=>v.piece(g,type,c,x,y,z,w,h,d);p("cylinder",0xb2b5b9,0,0,.055,.012,.11,.012).rotation.x=Math.PI/2;p("cylinder",0xd3ac68,0,0,.115,.024,.075,.024).rotation.x=Math.PI/2;p("cylinder",0x41444a,0,0,.171,.012,.08,.012).rotation.x=Math.PI/2;for(let i=0;i<2;i++){const f=p("box",color,0,0,.21,.072,.006,.07);f.rotation.z=i*Math.PI/2;}return g;}
// High-contrast, unlit aiming reticle drawn in front of the board and landed darts.
export function makeDartReticle(T){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=128;
 const c=canvas.getContext("2d");
 const trace=()=>{c.beginPath();c.moveTo(64,9);c.lineTo(64,43);c.moveTo(64,85);c.lineTo(64,119);c.moveTo(9,64);c.lineTo(43,64);c.moveTo(85,64);c.lineTo(119,64);c.moveTo(77,64);c.arc(64,64,13,0,Math.PI*2);};
 c.lineCap="round";c.lineJoin="round";
 trace();c.strokeStyle="#080b12";c.lineWidth=13;c.stroke();
 trace();c.strokeStyle="#ffffff";c.lineWidth=5;c.stroke();
 c.beginPath();c.arc(64,64,4,0,Math.PI*2);c.fillStyle="#090d13";c.fill();
 c.beginPath();c.arc(64,64,2.2,0,Math.PI*2);c.fillStyle="#7bffff";c.fill();
 const map=texture(T,canvas);
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
 const mark=new T.Mesh(new T.PlaneGeometry(.088,.088),mat);mark.renderOrder=10000;return mark;
}
export function updateLoungeSurface(v,play,w,camera){const T=v.T,o=play.station,x=o.x+.5,z=o.y+.5,y=v.height(w,x,z),p=play.state?.lounge,pool=play.id==="pool";
 if(v.arcadeSurface?.play!==play){v.clearArcadeSurface();const pieces=new T.Group();pieces.position.set(x,y,z);v.scene.add(pieces);const mesh=new T.Mesh(new T.PlaneGeometry(pool?2.58:DART_R*2,pool?1.46:DART_R*2),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));if(pool){mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y+POOL.y+.002,z);}else mesh.position.set(x,y+DART_Y,z+DART_Z+.003);v.scene.add(mesh);
 const a={play,pieces,mesh,camera,balls:new Map(),darts:[]};
 if(pool){const cue=new T.Group();pieces.add(cue);v.piece(cue,"cylinder",0xc3a16b,0,0,.44,.026,.83,.026).rotation.x=Math.PI/2;v.piece(cue,"cylinder",0x342922,0,0,.73,.036,.27,.036).rotation.x=Math.PI/2;v.piece(cue,"cylinder",0xede6d7,0,0,.035,.023,.052,.023).rotation.x=Math.PI/2;v.piece(cue,"cylinder",0x4279ac,0,0,.006,.024,.014,.024).rotation.x=Math.PI/2;a.cue=cue;const mark=new T.Mesh(new T.TorusGeometry(.012,.003,6,20),new T.MeshBasicMaterial({color:0xedae44}));mark.rotation.x=-Math.PI/2;pieces.add(mark);a.mark=mark;const ring=new T.Mesh(new T.TorusGeometry(.045,.004,8,32),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=9000;pieces.add(ring);a.freeCursor=ring;a.highlights=[];}
 else{for(let i=0;i<4;i++)a.darts.push(dartModel(v,pieces,i===3?0x5ed2db:0xe5a94f));const mark=makeDartReticle(T);pieces.add(mark);a.mark=mark;a.reticle=mark;}
 v.arcadeSurface=a;}
 const a=v.arcadeSurface;a.camera=camera;if(!p)return;
 if(pool){const active=new Set();for(const b of p.balls){active.add(b.n);if(!a.balls.has(b.n))a.balls.set(b.n,poolBall(v,a.pieces,b.n));const g=a.balls.get(b.n);g.visible=true;g.position.set(b.x,POOL.y+POOL.r,b.z);g.rotation.set(b.roll*.75,0,b.roll*.66);}for(const [n,g] of a.balls)g.visible=active.has(n);const b=cueBall(p);a.cue.visible=!!b&&(p.phase==="aim"||p.phase==="stroke")&&!play.finished;a.mark.visible=a.cue.visible&&p.turn===0&&p.phase==="aim";if(b&&a.cue.visible){const dx=Math.cos(p.angle),dz=Math.sin(p.angle),pull=p.phase==="stroke"?.055+(p.stroke?.power??0)*.29*(1-Math.min(1,p.stroke.t/.13)):.055+p.charge*.29;a.cue.position.set(b.x-dx*pull,POOL.y+POOL.r,b.z-dz*pull);a.cue.rotation.y=Math.atan2(-dx,-dz);a.mark.position.set(b.x+p.englishX*.018,POOL.y+POOL.r*2+.003,b.z-p.englishY*.018);}
 const choosing=p.turn===0&&["call","place"].includes(p.phase)&&!play.finished;
 a.freeCursor.visible=choosing;if(choosing){a.freeCursor.position.set(p.cursor.x,POOL.y+.115,p.cursor.z);a.freeCursor.material.color.setHex(p.phase==="place"?(poolPlacementValid(p,p.cursor.x,p.cursor.z)?0x50ff75:0xff4f57):0xffffff);}
 const entries=[];if(p.call&&!play.finished&&["call","aim","stroke"].includes(p.phase)){
 for(const token of p.call.route){if(token[0]==="b"){const q=p.balls.find(q=>q.n===Number(token.slice(1)));if(q)entries.push({x:q.x,z:q.z,color:q.n===p.call.target?0x52ff6c:0xffe247,r:.043});}else{const rail=token.slice(1);entries.push({x:rail==="left"?-1.16:rail==="right"?1.16:0,z:rail==="top"?-.60:rail==="bottom"?.60:0,color:0xffe247,r:.045,rail});}}
 if(p.call.target!=null&&!p.call.route.includes("b"+p.call.target)){const q=p.balls.find(q=>q.n===p.call.target);if(q)entries.push({x:q.x,z:q.z,color:0x52ff6c,r:.043});}
 if(p.call.pocket!=null){const [x,z]=POCKETS[p.call.pocket];entries.push({x,z,color:0x52ff6c,r:.079});}}
 while(a.highlights.length<entries.length){const g=new T.Mesh(new T.TorusGeometry(1,.085,8,32),new T.MeshBasicMaterial({color:0xffe247,depthTest:false,depthWrite:false}));g.rotation.x=-Math.PI/2;g.renderOrder=8000;a.pieces.add(g);a.highlights.push(g);}
 for(let i=0;i<a.highlights.length;i++){const g=a.highlights[i],e=entries[i];g.visible=!!e;if(e){g.position.set(e.x,POOL.y+.09,e.z);g.material.color.setHex(e.color);g.scale.set(e.rail?(e.rail==="top"||e.rail==="bottom"?.96:.05):e.r,e.rail?(e.rail==="left"||e.rail==="right"?.44:.05):e.r,e.r);}}
 }
 else{for(let i=0;i<3;i++){const q=p.landed[i],g=a.darts[i];g.visible=!!q;if(q){g.position.set(q.x*DART_R,DART_Y+q.y*DART_R,DART_Z);g.rotation.set(0,0,i*.17);}}const f=p.flight,g=a.darts[3];g.visible=!!f;if(f){const t=Math.min(1,f.t/.32);g.position.set(f.x*DART_R*t,DART_Y+f.y*DART_R*t-.10*Math.sin(Math.PI*t),DART_Z+(1-t)*1.65);g.rotation.x=-.18*(1-t);}a.mark.visible=p.turn===0&&!play.finished;const aim=dartAimPoint(p);a.mark.position.set(aim.x*DART_R,DART_Y+aim.y*DART_R,DART_Z+.018);}
}
