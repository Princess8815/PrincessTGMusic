import {gearPalette,gearStyle} from "./world-art-3d.js";

// The grip is the common origin of the left palm, held supply, and shield.
// Camera-space +Z points toward the player, so the forearm extends down and back.
export function leftHandPose(pose={},occupied=false,shield=false){
 return {x:-.43-(pose.handX??0),y:(shield?-.49:occupied?-.49:-.65)+(pose.handY??0)*.7,z:-.93,roll:.12-(pose.handRoll??0)*.65};
}
// The glove covers the existing wrist, palm and fingers with a different
// surface. It does not create a gauntlet shell or change the hand's shape.
function handSurface(piece,skin,glove){
 const [base]=glove?gearPalette(glove.id):[skin],finish=glove?gearStyle(glove):"skin";
 const sphere=(c,material,x,y,z,w,h,d,rx=0,rz=0)=>{
  const mesh=piece("ball",c,x,y,z,w,h,d,0,rz,material);
  if(mesh?.rotation)mesh.rotation.x=rx;
 };
 return {
  arm:(...args)=>sphere(skin,"skin",...args),
  wrist:(...args)=>sphere(base,finish,...args),
  palm:(...args)=>sphere(base,finish,...args),
 };
}
export function leftHandModel(piece,skin,glove,occupied){
 const hand=handSurface(piece,skin,glove);
 hand.arm(-.034,-.244,.186,.129,.348,.132,-.64,-.14);
 hand.wrist(-.015,-.082,.082,.150,.227,.146,-.54,-.08);
 hand.palm(0,.017,.045,.166,.115,.15);
 for(let i=0;i<3;i++)hand.palm(-.047+i*.046,occupied?.065:.035,.090,.055,occupied?.092:.070,.063,-.22);
 hand.palm(.074,.038,.035,.070,.105,.080,0,.42);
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
 if(occupied)return {x:.47+dx,y:-.33+dy,z:-1.04,pitch:-.17,yaw:.07,roll:-.36+roll};
 // The empty hand hangs diagonally by the shield. It should not read as
 // an upright fist in the middle of the view when the sword is sheathed.
 return {x:.48+dx*.65,y:-.36+dy*.65,z:-1.06,pitch:-.71,yaw:-.23,roll:.24+roll*.65};
}
export function rightHandModel(piece,skin,glove,occupied){
 if(occupied)return leftHandModel((type,c,x,y,z,w,h,d,ry,rz,finish)=>piece(type,c,-x,y,z,w,h,d,-ry,-rz,finish),skin,glove,true);
 const hand=handSurface(piece,skin,glove);
 hand.arm(.036,-.259,.162,.112,.31,.117,.16,-.13);
 hand.wrist(.016,-.102,.074,.132,.181,.125,.26,-.11);
 hand.palm(.009,-.029,.029,.150,.152,.112,.10,-.10);
 for(let i=0;i<3;i++)hand.palm(-.039+i*.042,.052-(i===2?.007:0),.025,.050,.075,.061,-.37,.12-i*.10);
 hand.palm(-.067,.013,.030,.054,.074,.063,-.20,.39);
}
