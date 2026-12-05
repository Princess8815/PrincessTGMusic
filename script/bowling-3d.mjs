// Three.js renders the lane; Rapier owns all dynamic positions and rotations.
export async function createBowling3D(canvas,audio){
 const [THREE,{default:R}]=await Promise.all([import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"),import("https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.17.3/rapier.es.js")]);
 await R.init();
 const width=1.054,length=18.288,radius=.108;
 // Use a regulation-size stable pin base and reduce energy carried by repeated impacts.
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x20283a);
 const camera=new THREE.PerspectiveCamera(48,1.5,.05,80);camera.position.set(0,1.55,-3.8);camera.lookAt(0,.48,4.8);
 scene.add(new THREE.HemisphereLight(0xffffff,0x655344,2.1));
 const light=new THREE.DirectionalLight(0xffecd0,2.3);light.position.set(3,7,10);light.castShadow=true;light.shadow.mapSize.set(2048,2048);Object.assign(light.shadow.camera,{left:-4,right:4,top:13,bottom:-13,near:.1,far:40});scene.add(light,light.target);light.target.position.set(0,0,10);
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
 world.createCollider(R.ColliderDesc.cuboid(width/2,.06,7).setTranslation(0,-.06,5.7).setFriction(.045).setRestitution(.10));
 world.createCollider(R.ColliderDesc.cuboid(width/2,.06,3.65).setTranslation(0,-.06,16.35).setFriction(.24).setRestitution(.10));
 const gutter=material(0x39414c,.7);
 for(const side of [-1,1]){
  box(side*.656,-.16,9.3,.25,.10,21,gutter,.25);
  box(side*.815,-.035,9.3,.065,.15,21,gutter,.3);
 }
 box(0,-.22,20.7,1.65,.15,1.4,gutter,.5);
 box(0,.45,21.2,1.7,1,.16,material(0x191b23),.5);
 const venueWall=material(0x242b3b);box(0,1.15,20.15,3.8,.5,.2,venueWall);
 const sweepBar=box(0,.1,18.1,1.25,.075,.09,material(0xf2b743));sweepBar.visible=false;let sweepTime=1;function triggerSweep(){sweepTime=0;sweepBar.visible=true;}
 const themes=[[0x20283a,0x242b3b,0xffecd0],[0x343047,0x754d89,0xf8d1ff],[0x18394a,0x247c95,0xd5f5ff],[0x302637,0xb14763,0xffc5d1],[0x293c32,0x47765b,0xe1ffdc],[0x211e44,0x9c5ad6,0xe8c9ff]];function setVenue(i){const t=themes[i]??themes[0];scene.background.setHex(t[0]);venueWall.color.setHex(t[1]);light.color.setHex(t[2]);}
 for(let i=-3;i<=3;i++)if(i){box(i*1.7,-.05,9.3,1.08,.1,21,boards[1]);box(i*1.7,.65,20,1.4,1.3,.2,material(0x30394a));}
 box(0,.001,0,width,.002,.025,material(0x57362a));
 for(let i=-3;i<=3;i++){const mark=new THREE.Mesh(new THREE.ConeGeometry(.025,.08,3),material(0x59412d));mark.rotation.x=-Math.PI/2;mark.position.set(i*.135,.002,4.6+Math.abs(i)*.25);scene.add(mark);}
 // Full-height convex hull matching the pin profile, with physical base and neck.
 const profile=[[0,0],[.0285,0],[.043,.018],[.057,.065],[.061,.115],[.052,.17],[.032,.225],[.024,.27],[.029,.315],[.027,.35],[.014,.38],[0,.381]];
 const geometry=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y-.17)),24);
 const vertices=[];for(const [r,y] of profile)for(let i=0;i<16;i++){const a=i*Math.PI/8;vertices.push(r*Math.cos(a),y-.17,r*Math.sin(a));}
 const hull=new Float32Array(vertices),white=material(0xfdf9eb,.29),red=material(0xb71c35,.35),ballMat=new THREE.MeshStandardMaterial({color:0xad6df2,roughness:.24,metalness:.08,emissive:0x36145c,emissiveIntensity:.35});
 const ballGeo=new THREE.SphereGeometry(radius,32,24);
 let pins=[],ball=null,preview=null,visualBall=null,visualTime=0,visualDuration=0,visualStart=0,visualEnd=0,critter=null,crossTime=0,critterHit=false;
 const pink=material(0xffa1c3),gills=material(0xd75190),eyes=material(0x282136);function animal(){const g=new THREE.Group();const blob=(x,y,z,sx,sy,sz,mat)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;};blob(0,.075,0,.12,.065,.075,pink);blob(.10,.10,0,.085,.075,.09,pink);blob(-.14,.045,0,.13,.035,.035,pink);for(const s of [-1,1]){blob(.14,.12,s*.065,.014,.016,.012,eyes);for(let j=0;j<3;j++)blob(.04-j*.018,.12+j*.024,s*(.08+j*.018),.015,.045,.014,gills);for(const x of [-.06,.06])blob(x,.022,s*.065,.04,.022,.035,pink);}return g;}
 function crossing(){if(critter)scene.remove(critter);critter=null;critterHit=false;if(Math.random()<.035){critter=animal();crossTime=0;critter.position.set(-.85,0,2.8+Math.random()*2);scene.add(critter);}}
 function takeHit(){const hit=critterHit;critterHit=false;return hit;}
 function clearCrossing(){if(critter)scene.remove(critter);critter=null;critterHit=false;}
 function setBallColor(color){ballMat.color.setHex(color);}
 function setStanding(n,animate=true){rack(animate);while(pins.length>n)remove(pins.pop());}
 function replayPins(n){const keep=Math.max(0,Math.min(pins.length,n));for(let i=0;i<pins.length-keep;i++){const p=pins[i];p.fall=0;p.body.setRotation({x:.707,y:0,z:0,w:.707},true);p.body.setTranslation({x:p.x,y:.075,z:p.z},true);p.body.setLinvel({x:0,y:0,z:0},true);p.body.setAngvel({x:0,y:0,z:0},true);}if(pins.length>keep)audio?.impact(8);}
 function launchReplay(position,dx,dy,ms,hit){clearBall();visualBall=ballMesh();scene.add(visualBall);visualTime=0;visualStart=position*.00405;visualEnd=hit===0?(visualStart<0?-.67:.67):Math.max(-.4,Math.min(.4,visualStart+dx/Math.max(10,dy)*1.6));visualDuration=Math.max(1.8,Math.min(4.4,18.7/(3.2+Math.hypot(dx,dy)/Math.max(50,ms)*3)));visualBall.position.set(visualStart,radius,launchZ);}
 function pinMesh(){const group=new THREE.Group(),m=new THREE.Mesh(geometry,white);m.castShadow=true;group.add(m);for(const y of [.095,.123]){const band=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.014,24),red);band.position.y=y;group.add(band);}return group;}
 function ballMesh(){const group=new THREE.Group(),m=new THREE.Mesh(ballGeo,ballMat);m.castShadow=true;group.add(m);for(const [x,z] of [[-.03,-.025],[.03,-.025],[0,.035]]){const hole=new THREE.Mesh(new THREE.SphereGeometry(.012,10,8),material(0x21172f));hole.position.set(x,Math.sqrt(radius*radius-x*x-z*z),z);group.add(hole);}return group;}
 function remove(o){if(!o)return;pinHandles.delete(o.collider?.handle);scene.remove(o.mesh);world.removeRigidBody(o.body);}
 function upright(p){const q=p.body.rotation(),t=p.body.translation();return !p.gutter&&1-2*(q.x*q.x+q.z*q.z)>.64&&t.y>.09&&Math.abs(t.x)<width/2+.025&&t.z<20.15;}
 function rack(animate=true){if(animate)triggerSweep();pins.forEach(remove);pins=[];for(let row=0;row<4;row++)for(let i=0;i<=row;i++){const x=(i-row/2)*.3048,z=length+row*.3048*Math.sqrt(3)/2;const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,.171,z).setCcdEnabled(true).setLinearDamping(.20).setAngularDamping(.26));const collider=R.ColliderDesc.convexHull(hull);if(!collider)throw Error("Pin collider creation failed");const c=world.createCollider(collider.setMass(1.60).setFriction(.40).setRestitution(.16).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(18),body);pinHandles.add(c.handle);const mesh=pinMesh();scene.add(mesh);pins.push({body,mesh,x,z,collider:c});}}
 function clearBall(){audio?.stop();if(visualBall){scene.remove(visualBall);visualBall=null;}remove(ball);ball=null;if(preview){scene.remove(preview);preview=null;}}
 function aim(position){if(!preview){preview=ballMesh();scene.add(preview);}preview.position.set(position*.00405,radius+.002,launchZ);preview.visible=true;}
 function launch(position,dx,dy,ms){clearBall();const angle=Math.max(-.09,Math.min(.09,dx/Math.max(12,dy)*.085)),speed=Math.max(3.5,Math.min(8.5,3.2+Math.hypot(dx,dy)/Math.max(50,ms)*3.0));const vx=Math.sin(angle)*speed,vz=Math.cos(angle)*speed;
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(position*.00405,radius+.002,launchZ).setCcdEnabled(true).setLinearDamping(.012).setAngularDamping(.02));
  const c=world.createCollider(R.ColliderDesc.ball(radius).setMass(6.35).setFriction(.19).setRestitution(.12).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(25),body);
  body.setLinvel({x:vx,y:0,z:vz},true);body.setAngvel({x:vz/radius,y:Math.max(-9,Math.min(9,dx/Math.max(12,dy)*12)),z:-vx/radius},true);
  const mesh=ballMesh();scene.add(mesh);ball={body,mesh,collider:c,gutter:false};
 }
 function sync(o){const p=o.body.translation(),q=o.body.rotation();o.mesh.position.set(p.x,p.y,p.z);o.mesh.quaternion.set(q.x,q.y,q.z,q.w);}
 function step(){if(sweepBar.visible){sweepTime+=1/240;sweepBar.position.z=18.05+Math.min(1,sweepTime/.6)*1.8;sweepBar.position.y=.1+Math.max(0,sweepTime-.4)*.7;if(sweepTime>.75)sweepBar.visible=false;}if(visualBall){visualTime+=1/240;const t=Math.min(1,visualTime/visualDuration);visualBall.position.set(visualStart+(visualEnd-visualStart)*t,radius,launchZ+(length-launchZ)*t);visualBall.rotation.x+=.045;audio?.speed(5);}for(const p of pins)if(p.fall!==undefined)p.fall+=1/240;if(critter){crossTime+=1/240;critter.position.x=-.85+crossTime*.25;critter.position.y=Math.abs(Math.sin(crossTime*16))*.012;if(ball){const p=ball.body.translation();if(Math.hypot(p.x-critter.position.x,p.z-critter.position.z)<.19){critterHit=true;scene.remove(critter);critter=null;}}if(critter&&critter.position.x>.85){scene.remove(critter);critter=null;}}world.step(events);events.drainContactForceEvents(e=>{const a=e.collider1(),b=e.collider2();const isPin=h=>pinHandles.has(h);const isBall=h=>ball?.collider.handle===h;if((isPin(a)&&isPin(b))||(isPin(a)&&isBall(b))||(isPin(b)&&isBall(a))){const force=e.totalForceMagnitude();if(force>45)audio?.impact(Math.min(18,force/100));}});if(ball){const p=ball.body.translation(),v=ball.body.linvel();audio?.speed(Math.hypot(v.x,v.z));if(!ball.gutter&&Math.abs(p.x)>width/2+.025&&p.y<radius-.035){ball.gutter=true;audio?.gutter();}if(ball.gutter&&p.z>length-.7){clearBall();}}}
 function ballFinished(){if(visualBall)return visualTime>=visualDuration;if(!ball)return true;const p=ball.body.translation(),v=ball.body.linvel();return p.z>20.8||p.y<-.8||Math.hypot(v.x,v.y,v.z)<.12;}
 function count(){return pins.filter(upright).length;}
 function sweep(){triggerSweep();const keep=[];for(const p of pins){if(upright(p)){p.body.setTranslation({x:p.x,y:.171,z:p.z},true);p.body.setRotation({x:0,y:0,z:0,w:1},true);p.body.setLinvel({x:0,y:0,z:0},true);p.body.setAngvel({x:0,y:0,z:0},true);keep.push(p);}else remove(p);}pins=keep;}
 function fitCamera(aspect){
 camera.aspect=aspect;
 // Frame every legal starting position and the complete pin deck, even on narrow displays.
 camera.position.set(0,1.55,-3.8);camera.lookAt(0,.48,4.8);camera.fov=48;
 const corners=[];for(const x of [-.55,.55])for(const y of [0,.24])corners.push(new THREE.Vector3(x,y,launchZ));for(const x of [-.85,.85])for(const y of [0,.55])corners.push(new THREE.Vector3(x,y,length+.95));
 for(let i=0;i<30;i++){camera.updateProjectionMatrix();camera.updateMatrixWorld(true);if(corners.every(p=>{const q=p.clone().project(camera);return Math.abs(q.x)<.92&&Math.abs(q.y)<.90&&q.z>-1&&q.z<1;}))break;camera.fov+=2;}
 camera.updateProjectionMatrix();
 }
 let renderW=0,renderH=0;
 function render(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);if(w!==renderW||h!==renderH){renderW=w;renderH=h;renderer.setSize(w,h,false);fitCamera(w/h);}pins.forEach(p=>{sync(p);if(p.fall!==undefined&&p.fall<.35){const t=p.fall/.35;p.mesh.position.set(p.x,.171+(.075-.171)*t,p.z);p.mesh.quaternion.setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2*t);}});if(ball)sync(ball);renderer.render(scene,camera);}
 function positionAtPointer(clientX){
 const rect=canvas.getBoundingClientRect(),target=(clientX-rect.left)/Math.max(1,rect.width)*2-1;
 camera.updateMatrixWorld(true);
 const left=new THREE.Vector3(-.405,radius+.002,launchZ).project(camera).x,right=new THREE.Vector3(.405,radius+.002,launchZ).project(camera).x;
 return Math.max(-100,Math.min(100,((target-left)/(right-left)*200-100)));
 }
 return {rack,aim,launch,clearBall,step,ballFinished,count,sweep,render,positionAtPointer,crossing,takeHit,clearCrossing,setStanding,replayPins,setBallColor,setVenue,launchReplay};
}
