import {splitMask,OIL_PATTERNS,LANE_STYLES,CITIES,VENUES} from "./bowling-modes.mjs";
// Three.js renders the lane; Rapier owns all dynamic positions and rotations.
export async function createBowling3D(canvas,audio){
 const [THREE,{default:R}]=await Promise.all([import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"),import("https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.17.3/rapier.es.js")]);
 await R.init();
 const width=1.054,length=18.288,radius=.108;
 // Use a regulation-size stable pin base and reduce energy carried by repeated impacts.
 const mobile=globalThis.matchMedia?.("(pointer:coarse)").matches||((globalThis.navigator?.maxTouchPoints||0)>0&&globalThis.innerWidth<=1024);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile,powerPreference:mobile?"low-power":"high-performance"});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,mobile?1.25:2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x20283a);
 const camera=new THREE.PerspectiveCamera(48,1.5,.05,80);camera.position.set(0,1.55,-3.8);camera.lookAt(0,.48,4.8);
 scene.add(new THREE.HemisphereLight(0xffffff,0x655344,2.1));
 const light=new THREE.DirectionalLight(0xffecd0,2.3);light.position.set(3,7,10);light.castShadow=true;light.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);Object.assign(light.shadow.camera,{left:-4,right:4,top:13,bottom:-13,near:.1,far:40});scene.add(light,light.target);light.target.position.set(0,0,10);
 const world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/240;world.numSolverIterations=12;
 const events=new R.EventQueue(true),pinHandles=new Set();
 const material=(color,roughness=.45)=>new THREE.MeshStandardMaterial({color,roughness});
 function box(x,y,z,w,h,d,mat,friction=null){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;scene.add(mesh);
  if(friction!==null)world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(friction).setRestitution(.12));
  return mesh;
 }
 const launchZ=-.45;
 // Visible approach and lane share the exact same physical surface height.
 const approach=material(0xbb945f,.44);
 box(0,-.065,-2.4,1.65,.13,3.2,approach,.22);
 const boards=[0xd6ad73,0xcda16a,0xe1bc83].map(c=>material(c,.32));
 for(let i=0;i<39;i++)box(-width/2+(i+.5)*width/39,-.013,9.25,width/39-.0004,.024,21,boards[i%3]);
 // Oiled front and dry back are separate colliders, not scripted curves.
 let oilColliders=[],oil=OIL_PATTERNS[0];function setOilPattern(id){oil=OIL_PATTERNS.find(x=>x[0]===id)??OIL_PATTERNS[0];for(const c of oilColliders)world.removeCollider(c,true);oilColliders=[];const start=-1.3,cut=oil[4],end=20;for(const [a,b,friction] of [[start,cut,oil[2]],[cut,end,oil[3]]])oilColliders.push(world.createCollider(R.ColliderDesc.cuboid(width/2,.06,(b-a)/2).setTranslation(0,-.06,(a+b)/2).setFriction(friction).setRestitution(.10)));}setOilPattern("house");
 function setLaneStyle(id){const s=LANE_STYLES.find(x=>x[0]===id)??LANE_STYLES[0];boards.forEach((m,i)=>m.color.setHex(s[i+2]));}
 const gutter=material(0x39414c,.7);
 for(const side of [-1,1]){
  box(side*.656,-.16,9.3,.25,.10,21,gutter,.25);
  box(side*.815,-.035,9.3,.065,.15,21,gutter,.3);
 }
 box(0,-.22,20.7,1.65,.15,1.4,gutter,.5);
 box(0,.45,21.2,1.7,1,.16,material(0x191b23),.5);
 const venueWall=material(0x242b3b);box(0,1.15,20.15,3.8,.5,.2,venueWall);
 const sweepBar=box(0,.1,18.1,1.25,.075,.09,material(0xf2b743));sweepBar.visible=false;let sweepTime=4;function triggerSweep(){sweepTime=0;sweepBar.visible=true;sweepBar.position.set(0,.55,18.0);for(const p of pins)if(!upright(p))p.swept=true;}
 function pinsetterReady(){return sweepTime>=3.2;}
 let venueSign=null;const themes=[[0x20283a,0x242b3b,0xffecd0],[0x343047,0x754d89,0xf8d1ff],[0x18394a,0x247c95,0xd5f5ff],[0x302637,0xb14763,0xffc5d1],[0x293c32,0x47765b,0xe1ffdc],[0x211e44,0x9c5ad6,0xe8c9ff]];function setVenue(i){const t=themes[i%themes.length]??themes[0];scene.background.setHex(t[0]);venueWall.color.setHex(t[1]);light.color.setHex(t[2]);if(venueSign){scene.remove(venueSign);venueSign.material.map.dispose();venueSign.material.dispose();venueSign.geometry.dispose();}const cv=document.createElement("canvas");cv.width=1024;cv.height=192;const ctx=cv.getContext("2d");ctx.fillStyle="#181a2d";ctx.fillRect(0,0,1024,192);ctx.fillStyle="#f2e7ff";ctx.font="bold 58px sans-serif";ctx.textAlign="center";ctx.fillText(VENUES[i]??VENUES[0],512,77);ctx.font="36px sans-serif";ctx.fillText(CITIES[i]??CITIES[0],512,142);const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;venueSign=new THREE.Mesh(new THREE.PlaneGeometry(3.7,.69),new THREE.MeshBasicMaterial({map}));venueSign.position.set(0,1.48,20.03);venueSign.rotation.y=Math.PI;scene.add(venueSign);}
 for(let i=-3;i<=3;i++)if(i){box(i*1.7,-.05,9.3,1.08,.1,21,boards[1]);box(i*1.7,.65,20,1.4,1.3,.2,material(0x30394a));}
 box(0,.001,0,width,.002,.025,material(0x57362a));
 for(let i=-3;i<=3;i++){const mark=new THREE.Mesh(new THREE.ConeGeometry(.025,.08,3),material(0x59412d));mark.rotation.x=-Math.PI/2;mark.position.set(i*.135,.002,4.6+Math.abs(i)*.25);scene.add(mark);}
 // Full-height convex hull matching the pin profile, with physical base and neck.
 const profile=[[0,0],[.0285,0],[.043,.018],[.057,.065],[.061,.115],[.052,.17],[.032,.225],[.024,.27],[.029,.315],[.027,.35],[.014,.38],[0,.381]];
 const geometry=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y-.17)),24);
 const vertices=[];for(const [r,y] of profile)for(let i=0;i<16;i++){const a=i*Math.PI/8;vertices.push(r*Math.cos(a),y-.17,r*Math.sin(a));}
 const hull=new Float32Array(vertices),white=material(0xfdf9eb,.29),red=material(0xb71c35,.35),ballMat=new THREE.MeshStandardMaterial({color:0xad6df2,roughness:.24,metalness:.08,emissive:0x36145c,emissiveIntensity:.35});
 const ballGeo=new THREE.SphereGeometry(radius,32,24);
 let pins=[],ball=null,preview=null,equipment={weight:10,power:5,accuracy:5,spin:0,ability:"none",pattern:"solid"},critter=null,crossTime=0,critterHit=false;
 const pink=material(0xffa1c3),gills=material(0xd75190),eyes=material(0x282136);function animal(){const g=new THREE.Group();const blob=(x,y,z,sx,sy,sz,mat)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;};blob(0,.075,0,.12,.065,.075,pink);blob(.10,.10,0,.085,.075,.09,pink);blob(-.14,.045,0,.13,.035,.035,pink);for(const s of [-1,1]){blob(.14,.12,s*.065,.014,.016,.012,eyes);for(let j=0;j<3;j++)blob(.04-j*.018,.12+j*.024,s*(.08+j*.018),.015,.045,.014,gills);for(const x of [-.06,.06])blob(x,.022,s*.065,.04,.022,.035,pink);}return g;}
 function crossing(){if(critter)scene.remove(critter);critter=null;critterHit=false;if(Math.random()<.035){critter=animal();crossTime=0;critter.position.set(-.85,0,2.8+Math.random()*2);scene.add(critter);}}
 function takeHit(){const hit=critterHit;critterHit=false;return hit;}
 function clearCrossing(){if(critter)scene.remove(critter);critter=null;critterHit=false;}
 function setBallColor(color){ballMat.color.setHex(color);}
 function setEquipment(g){equipment={...g};setBallColor(g.color);}
 function mask(){return pins.filter(upright).reduce((m,p)=>m|(1<<p.index),0);}
 function setMask(m,animate=false){rack(animate);pins=pins.filter(p=>{if(m&(1<<p.index))return true;remove(p);return false;});}
 function isSplit(){return splitMask(mask());}
 function setStanding(n,animate=true){rack(animate);while(pins.length>n)remove(pins.pop());}
 function pinMesh(){const group=new THREE.Group(),m=new THREE.Mesh(geometry,white);m.castShadow=true;group.add(m);for(const y of [.095,.123]){const band=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.014,24),red);band.position.y=y;group.add(band);}return group;}
 function ballMesh(){const group=new THREE.Group(),m=new THREE.Mesh(ballGeo,ballMat);m.castShadow=true;group.add(m);for(const [x,z] of [[-.03,-.025],[.03,-.025],[0,.035]]){const hole=new THREE.Mesh(new THREE.SphereGeometry(.012,10,8),material(0x21172f));hole.position.set(x,Math.sqrt(radius*radius-x*x-z*z),z);group.add(hole);}return group;}
 function remove(o){if(!o)return;pinHandles.delete(o.collider?.handle);scene.remove(o.mesh);world.removeRigidBody(o.body);}
 function upright(p){if(p.blasted)return false;const q=p.body.rotation(),t=p.body.translation();return !p.gutter&&1-2*(q.x*q.x+q.z*q.z)>.64&&t.y>.09&&Math.abs(t.x)<width/2+.025&&t.z<20.15;}
 function rack(animate=false){if(animate)triggerSweep();pins.forEach(remove);pins=[];for(let row=0;row<4;row++)for(let i=0;i<=row;i++){const x=(i-row/2)*.3048,z=length+row*.3048*Math.sqrt(3)/2;const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,.171,z).setCcdEnabled(true).setLinearDamping(.20).setAngularDamping(.26));const collider=R.ColliderDesc.convexHull(hull);if(!collider)throw Error("Pin collider creation failed");const c=world.createCollider(collider.setMass(1.60).setFriction(.40).setRestitution(.16).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(18),body);pinHandles.add(c.handle);const mesh=pinMesh();scene.add(mesh);body.sleep();pins.push({body,mesh,x,z,index:row*(row+1)/2+i,collider:c});}}
 function clearBall(){audio?.stop();remove(ball);ball=null;if(preview){scene.remove(preview);preview=null;}}
 function aim(position){if(!preview){preview=ballMesh();scene.add(preview);}preview.position.set(position*.00405,radius+.002,launchZ);preview.visible=true;}
 function createBall(w,position,dx,dy,ms,g,roll=1){const precision=1+(g.accuracy-5)*.005+(g.ability==="precision"&&roll<.15?.25:0);const angle=Math.max(-.09,Math.min(.09,dx/Math.max(12,dy)*.085/precision)),speed=Math.max(3.5,Math.min(11,(3.2+Math.hypot(dx,dy)/Math.max(50,ms)*3.0)*(1+(g.power-5)*.004)*(g.ability==="surge"&&roll<.10?1.2:1)));const vx=Math.sin(angle)*speed,vz=Math.cos(angle)*speed;
  const body=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(position*.00405,radius+.002,launchZ).setCcdEnabled(true).setLinearDamping(.012).setAngularDamping(.02));
  const collider=w.createCollider(R.ColliderDesc.ball(radius).setMass(g.weight*.45359237).setFriction(g.ability==="ice"&&roll<.12?.025:.19).setRestitution(.12).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(25),body);
  body.setLinvel({x:vx,y:0,z:vz},true);body.setAngvel({x:vz/radius,y:Math.max(-9,Math.min(9,dx/Math.max(12,dy)*12/precision)),z:-vx/radius},true);return {body,collider,hook:Math.max(-1,Math.min(1,dx/Math.max(12,dy)))*(g.spin??0)/100};
 }
 function launch(position,dx,dy,ms,roll=Math.random()){clearBall();const b=createBall(world,position,dx,dy,ms,equipment,roll),mesh=ballMesh();scene.add(mesh);ball={...b,mesh,gutter:false,roll,contacted:false};}
 let abilityNotice="",flash=null,flashAge=0;function takeAbility(){const n=abilityNotice;abilityNotice="";return n;}
 function hookStep(b){const p=b.body.translation(),v=b.body.linvel();if(p.z<oil[4]||p.z>length||Math.abs(p.x)>width/2)return;b.body.applyImpulse({x:b.hook*.0005*Math.max(0,v.z)*Math.max(.2,oil[3]/.24),y:0,z:0},true);}
 function triggerAbility(){if(!ball||ball.contacted)return;ball.contacted=true;const {ability}=equipment;if(ability==="explosion"&&ball.roll<.05){abilityNotice="Explosion! Every pin falls!";const p=ball.body.translation();if(flash){scene.remove(flash);flash.geometry.dispose();flash.material.dispose();}flash=new THREE.Mesh(new THREE.SphereGeometry(.15,16,12),new THREE.MeshBasicMaterial({color:0xff982b,transparent:true,opacity:.75}));flash.position.set(p.x,.18,p.z);scene.add(flash);flashAge=0;for(const pin of pins){pin.blasted=true;pin.body.applyImpulse({x:(pin.x-p.x)*4,y:1.4,z:3.3},true);pin.body.setAngvel({x:8,y:2,z:pin.x>0?5:-5},true);}audio?.impact(18);}else if(ability==="gravity"&&ball.roll<.10){abilityNotice="Gravity surge!";for(const pin of pins){if(Math.abs(pin.x-ball.body.translation().x)<.28)pin.body.applyImpulse({x:pin.x*.4,y:.1,z:.7},true);}}}

 // Test the same Rapier rigid bodies in isolated snapshots. Never alter pins to fit a score.
 async function planBotShot(target,skill,valid=()=>true){const snapshot=world.takeSnapshot(),handles=pins.map(p=>({handle:p.body.handle,index:p.index,x:p.x,z:p.z})),g={...equipment},count=handles.length;let best=null;const wanted=Math.min(target,count),precision=1+(g.accuracy-5)*.005;
 const candidates=[];const add=(position,aimX,speed)=>{const angle=Math.atan2(aimX-position*.00405,length-launchZ),dy=160,dx=angle/.085*dy*precision,ms=Math.max(50,Math.hypot(dx,dy)*3/Math.max(.5,speed/(1+(g.power-5)*.004)-3.2));candidates.push({position,dx,dy,ms});};
 if(!wanted){add(94,1.2,6);add(-94,-1.2,6);}
 const pockets=wanted===count&&count===10?[-.115,.115,-.075,.075,0]:handles.map(p=>p.x);for(const x of pockets){add((Math.random()-.5)*150,x,7.7);add((Math.random()-.5)*120,x,8.7);}
 for(let i=0;i<6;i++)add((Math.random()-.5)*190,(Math.random()-.5)*1.25,4.5+Math.random()*4.4);
 for(let i=0;i<Math.min(candidates.length,skill>=240?16:10)&&valid();i++){const shot=candidates[i],w=R.World.restoreSnapshot(snapshot);let hit=0;try{const b=createBall(w,shot.position,shot.dx,shot.dy,shot.ms,g),body=b.body;let settled=0,removed=false;for(let n=0;n<3600;n++){if(!removed)hookStep(b);w.step();if(!removed){const p=body.translation(),v=body.linvel();if(p.z>20.8||p.y<-.8||n>100&&Math.hypot(v.x,v.y,v.z)<.12||Math.abs(p.x)>width/2+.025&&p.y<radius-.035&&p.z>length-.7||n>=2880){w.removeRigidBody(body);removed=true;}}if(removed&&++settled>=720)break;}const remaining=handles.filter(h=>{const p=w.getRigidBody(h.handle);if(!p)return false;const q=p.rotation(),t=p.translation();return 1-2*(q.x*q.x+q.z*q.z)>.64&&t.y>.09&&Math.abs(t.x)<width/2+.025&&t.z<20.15;}).length;hit=count-remaining;}finally{w.free();}
 const error=Math.abs(hit-wanted);if(!best||error<best.error)best={...shot,error};if(error===0)break;await new Promise(r=>setTimeout(r,0));}
 return best??candidates[0];
 }
 function sync(o){const p=o.body.translation(),q=o.body.rotation();o.mesh.position.set(p.x,p.y,p.z);o.mesh.quaternion.set(q.x,q.y,q.z,q.w);}
 function step(){if(flash){flashAge+=1/240;flash.scale.setScalar(1+flashAge*12);flash.material.opacity=Math.max(0,.75-flashAge);if(flashAge>.8){scene.remove(flash);flash.geometry.dispose();flash.material.dispose();flash=null;}}if(ball)hookStep(ball);if(sweepBar.visible){sweepTime+=1/240;const t=sweepTime;sweepBar.position.y=t<.65?.55-.45*t/.65:t<2.45?.1:.1+.45*Math.min(1,(t-2.45)/.65);sweepBar.position.z=18+Math.max(0,Math.min(1,(t-.65)/1.7))*2.05;if(t>.65&&t<2.45){for(const p of pins)if(p.swept){const a=p.body.translation();if(a.z<sweepBar.position.z+.12&&a.z>17.5)p.body.setTranslation({x:a.x,y:Math.min(a.y,.12),z:Math.max(a.z,sweepBar.position.z+.12)},true);}}if(t>=3.2)sweepBar.visible=false;}if(critter){crossTime+=1/240;critter.position.x=-.85+crossTime*.25;critter.position.y=Math.abs(Math.sin(crossTime*16))*.012;if(ball){const p=ball.body.translation();if(Math.hypot(p.x-critter.position.x,p.z-critter.position.z)<.19){critterHit=true;scene.remove(critter);critter=null;}}if(critter&&critter.position.x>.85){scene.remove(critter);critter=null;}}world.step(events);events.drainContactForceEvents(e=>{const a=e.collider1(),b=e.collider2();const isPin=h=>pinHandles.has(h);const isBall=h=>ball?.collider.handle===h;if((isPin(a)&&isPin(b))||(isPin(a)&&isBall(b))||(isPin(b)&&isBall(a))){const force=e.totalForceMagnitude();if((isPin(a)&&isBall(b))||(isPin(b)&&isBall(a)))triggerAbility();if(force>45)audio?.impact(Math.min(18,force/100));}});if(ball){const p=ball.body.translation(),v=ball.body.linvel();audio?.speed(Math.hypot(v.x,v.z));if(!ball.gutter&&Math.abs(p.x)>width/2+.025&&p.y<radius-.035){ball.gutter=true;audio?.gutter();}if(ball.gutter&&p.z>length-.7){clearBall();}}}
 function ballFinished(){if(!ball)return true;const p=ball.body.translation(),v=ball.body.linvel();return p.z>20.8||p.y<-.8||Math.hypot(v.x,v.y,v.z)<.12;}
 function count(){return pins.filter(upright).length;}
 function sweep(){const keep=[];for(const p of pins){if(upright(p)){p.body.setTranslation({x:p.x,y:.171,z:p.z},true);p.body.setRotation({x:0,y:0,z:0,w:1},true);p.body.setLinvel({x:0,y:0,z:0},true);p.body.setAngvel({x:0,y:0,z:0},true);p.body.sleep();keep.push(p);}else remove(p);}pins=keep;}
 function fitCamera(aspect){
 camera.aspect=aspect;
 // Frame every legal starting position and the complete pin deck, even on narrow displays.
 camera.position.set(0,1.55,-3.8);camera.lookAt(0,.48,4.8);camera.fov=48;
 const corners=[];for(const x of [-.55,.55])for(const y of [0,.24])corners.push(new THREE.Vector3(x,y,launchZ));for(const x of [-.85,.85])for(const y of [0,.55])corners.push(new THREE.Vector3(x,y,length+.95));
 for(let i=0;i<30;i++){camera.updateProjectionMatrix();camera.updateMatrixWorld(true);if(corners.every(p=>{const q=p.clone().project(camera);return Math.abs(q.x)<.92&&Math.abs(q.y)<.90&&q.z>-1&&q.z<1;}))break;camera.fov+=2;}
 camera.updateProjectionMatrix();
 }
 let renderW=0,renderH=0;
 function render(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);if(w!==renderW||h!==renderH){renderW=w;renderH=h;renderer.setSize(w,h,false);fitCamera(w/h);}pins.forEach(sync);if(ball)sync(ball);renderer.render(scene,camera);}
 function positionAtPointer(clientX){
 const rect=canvas.getBoundingClientRect(),target=(clientX-rect.left)/Math.max(1,rect.width)*2-1;
 camera.updateMatrixWorld(true);
 const left=new THREE.Vector3(-.405,radius+.002,launchZ).project(camera).x,right=new THREE.Vector3(.405,radius+.002,launchZ).project(camera).x;
 return Math.max(-100,Math.min(100,((target-left)/(right-left)*200-100)));
 }
 return {rack,aim,launch,clearBall,step,ballFinished,count,sweep,render,positionAtPointer,crossing,takeHit,clearCrossing,setStanding,setBallColor,setVenue,setEquipment,setOilPattern,setLaneStyle,takeAbility,mask,setMask,isSplit,planBotShot,triggerSweep,pinsetterReady};
}
