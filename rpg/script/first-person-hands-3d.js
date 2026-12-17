import {gearPalette,gearStyle} from "./world-art-3d.js";

// The grip is the common origin of the left palm, held supply, and shield.
// Camera-space +Z points toward the player, so the forearm extends down and back.
export function leftHandPose(pose={},occupied=false,shield=false){
 return {x:-.43-(pose.handX??0),y:(shield?-.49:occupied?-.49:-.65)+(pose.handY??0)*.7,z:-.93,roll:.12-(pose.handRoll??0)*.65};
}
export function leftHandModel(piece,skin,glove,occupied){
 const [base,edge,dark]=glove?gearPalette(glove.id):[skin,skin,skin],finish=glove?gearStyle(glove):"skin";
 const p=(type,c,x,y,z,w,h,d,rz=0,f="skin",rx=0)=>{const m=piece(type,c,x,y,z,w,h,d,0,rz,f);if(m?.rotation)m.rotation.x=rx;return m;};
 p("ball",skin,-.035,-.20,.17,.145,.45,.16,-.14,"skin",-.68);
 p("ball",base,-.015,-.065,.070,.155,.20,.15,-.08,finish,-.38);
 if(glove){p("ball",dark,-.024,-.14,.125,.175,.08,.18,-.10,finish,-.60);p("ball",edge,-.024,-.125,.113,.18,.043,.18,-.10,finish,-.60);}
 // Palm under the item, rounded digits curling around its near side.
 p("ball",base,0,.017,.045,.166,.115,.15,0,finish);
 for(let i=0;i<3;i++)p("ball",base,-.047+i*.046,occupied?.065:.035,.090,.055,occupied?.092:.070,.063,0,finish,-.22);
 p("ball",glove?edge:skin,.074,.038,.035,.070,.105,.080,.42,finish);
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

export function rightHandPose(pose={},bow=false){
 return {x:(bow?-.23:.42)+(pose.handX??0),y:(bow?-.19:-.28)+(pose.handY??0),z:bow?-1.05:-1.02};
}
export function rightHandModel(piece,skin,glove,occupied){
 return leftHandModel((type,c,x,y,z,w,h,d,ry,rz,finish)=>piece(type,c,-x,y,z,w,h,d,-ry,-rz,finish),skin,glove,occupied);
}
