import {gearPalette,gearStyle} from "./world-art-3d.js";

// The grip is the common origin of the left palm, held supply, and shield.
// Camera-space +Z points toward the player, so the forearm extends down and back.
export function leftHandPose(pose={},occupied=false,shield=false){
 return {x:-.43-(pose.handX??0),y:(shield?-.49:occupied?-.49:-.65)+(pose.handY??0)*.7,z:-.93,roll:.12-(pose.handRoll??0)*.65};
}
// One continuous skin follows forearm, wrist and palm. The material seam
// is at the cuff; there is no separate wrist object or armor shell.
const HAND_PROFILE={
 grip:[
  [-.033,-.475,.342,.002,.002],[-.034,-.425,.315,.047,.043],[-.034,-.326,.243,.062,.052],
  [-.029,-.211,.162,.059,.048],[-.022,-.153,.123,.052,.043],[-.016,-.11,.090,.053,.045],
  [-.008,-.055,.060,.069,.057],[0,.002,.045,.080,.057],[0,.049,.049,.070,.047],[0,.071,.058,.033,.029],[0,.077,.064,.002,.002],
 ],
 rest:[
  [.040,-.461,.280,.002,.002],[.039,-.412,.252,.041,.041],[.037,-.326,.202,.057,.050],
  [.030,-.214,.146,.054,.045],[.022,-.153,.114,.046,.038],[.017,-.112,.086,.046,.039],
  [.011,-.066,.057,.062,.049],[.004,-.013,.031,.072,.046],[0,.033,.020,.062,.038],[0,.066,.020,.030,.022],[0,.074,.020,.002,.002],
 ],
};
export function handBodyGeometry(T,side,occupied){
 const profile=occupied?HAND_PROFILE.grip:HAND_PROFILE.rest,n=16,vertices=[],indices=[],mirror=side==="right"&&occupied?-1:1;
 for(let i=0;i<profile.length;i++){
  const [x,y,z,w,d]=profile[i],before=profile[Math.max(0,i-1)],after=profile[Math.min(profile.length-1,i+1)];
  const dy=after[1]-before[1],dz=after[2]-before[2],v=Math.hypot(dy,dz);
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,depth=d*Math.sin(a);
   vertices.push(mirror*x+w*Math.cos(a),y-depth*dz/v,z+depth*dy/v);
  }
 }
 for(let i=0;i<profile.length-1;i++)for(let j=0;j<n;j++){
  const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;
  indices.push(a,c,b,b,c,d);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);
 const cuff=4*n*6;
 geometry.addGroup(0,cuff,0);geometry.addGroup(cuff,indices.length-cuff,1);
 geometry.computeVertexNormals();return geometry;
}

export function addFirstPersonHand(view,group,skin,glove,side,occupied){
 if(side==="right")return addCompactRightHand(view,group,skin,glove);
 const T=view.T,cache=view.firstPersonHandBodies??=new Map(),key=(occupied?side:"rest");
 if(!cache.has(key))cache.set(key,handBodyGeometry(T,side,occupied));
 const base=glove?gearPalette(glove.id)[0]:skin,finish=glove?gearStyle(glove):"skin";
 const body=new T.Mesh(cache.get(key),[view.material(skin,"skin"),view.material(base,finish)]);
 group.add(body);
 const finger=(x,y,z,w,h,d,rx,roll)=>{
  const mesh=view.piece(group,"ball",base,x,y,z,w,h,d,0,roll,finish);
  if(mesh?.rotation)mesh.rotation.x=rx;
 };
 if(occupied){
  const sign=side==="right"?-1:1;
  for(let i=0;i<3;i++)finger(sign*(-.046+i*.044),.052,.086,.053,.095,.063,-.24,0);
  finger(sign*.066,.026,.051,.068,.100,.078,-.17,sign*.47);
 }else{
  for(let i=0;i<3;i++)finger(-.039+i*.041,.057-(i===2?.007:0),.024,.048,.072,.061,-.34,.12-i*.10);
  finger(-.062,.012,.032,.054,.078,.065,-.18,.39);
 }
 return body;
}
// Original first-person right palm dimensions. Equipping a glove changes
// only the surface. The same short digits are used on the bare hand
// and every glove. Nothing extends behind the palm as a wrist or arm.
export function addCompactRightHand(view,group,skin,glove,bow=false,occupied=true){
 const tint=glove?gearPalette(glove.id)[0]:skin,finish=glove?gearStyle(glove):"skin",y=bow?-.035:-.12;
 const add=(x,dy,z,w,h,d,roll=0)=>view.piece(group,"ball",tint,x,y+dy,z,w,h,d,0,roll,finish);
 const palm=add(0,0,.035,.17,.20,.18);
 for(const [x,dy,roll] of [[-.049,.074,.15],[.001,.088,0],[.049,.071,-.15]]){
  add(x,dy+(occupied?0:.014),occupied?.098:.073,.047,occupied?.076:.068,.058,roll);
 }
 add(-.070,.021,.079,.048,.071,.061,-.49);
 return palm;
}
export function syncLeftHand(view,appearance,item,shield,pose,occupied,buildHand,buildItem,buildShield){
 const parent=view.hand,glove=appearance?.gear?.gloves,skin=appearance?.skin??"",key=JSON.stringify([skin,glove?.id??"",shield?.id??"",item?.id??""]);
 if(!view.leftHand||view.leftHandKey!==key){
  view.leftHand?.removeFromParent();const root=new view.T.Group();view.leftHand=root;view.leftHandKey=key;parent.add(root);
  buildHand(root,glove,occupied||!!shield);
  if(shield){const model=new view.T.Group();buildShield(model,shield);model.rotation.y=Math.PI;model.position.set(-.42,-.23,.14);root.add(model);}
  else if(occupied&&item){const model=new view.T.Group();buildItem(model,item);// Seat the supply against the palm, not above the fingertips.
   model.position.set(.01,-.07,.015);model.rotation.set(0,-.12,.10);root.add(model);}
  root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
 }
 const root=view.leftHand;if(root.parent!==parent)parent.add(root);
 const p=leftHandPose(pose,occupied,!!shield);root.position.set(p.x,p.y,p.z);root.rotation.set(0,-.12,p.roll);root.visible=true;return root;
}

export function rightHandPose(pose={},bow=false,occupied=true){
 const dx=pose.handX??0,dy=pose.handY??0,roll=pose.handRoll??0;
 if(bow)return {x:-.23+dx,y:-.19+dy,z:-1.05,pitch:0,yaw:0,roll:0};

 const bob=occupied?1:.65;
 return {x:.42+dx*bob,y:-.36+dy*bob,z:-.95,pitch:occupied?0:-.12,yaw:0,roll:-.45+roll*bob};
}
