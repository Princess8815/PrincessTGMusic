import {buildSkyVillager} from "./willowfin-sky-models.js";
import {buildWillowfinSister} from "./willowfin-sister-models.js";

// Visual-only articulated character rig. All pivots use the original model's scale.
export const RIG_PIVOTS={body:[0,.37,0],head:[0,.70,0],tail:[0,.27,-.13],leftArm:[-.27,.56,.025],rightArm:[.27,.56,.025],leftElbow:[-.30,.39,.065],rightElbow:[.30,.39,.065],leftLeg:[-.18,.32,0],rightLeg:[.18,.32,0],leftKnee:[-.18,.17,.02],rightKnee:[.18,.17,.02],leftGill:[-.30,.79,0],rightGill:[.30,.79,0]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function gaitPose(phase,amount,time,working=false,attack=1,holding=false,mounted=false){
 const a=clamp(amount,0,1),s=Math.sin(phase),c=Math.cos(phase),hit=attack<1?Math.sin(Math.PI*clamp(attack,0,1)):0;
 const stride=mounted?0:a,work=working?Math.sin(time*10)*.28+.28:0;
 return {bob:mounted?Math.abs(s)*.025*a:Math.abs(c)*.025*stride+Math.sin(time*2.6)*.006*(1-a),sway:s*.045*stride,lean:-.09*stride,head:Math.sin(time*2.1)*.018*(1-a)+c*.025*stride,tail:Math.sin(phase*.65+1)*.35*stride+Math.sin(time*2.2)*.13*(1-stride),gill:Math.sin(time*3.4)*.065+s*.045*stride,
 leftLeg:s*.62*stride,rightLeg:-s*.62*stride,leftKnee:Math.max(0,-c)*.65*stride,rightKnee:Math.max(0,c)*.65*stride,
 leftArm:-s*.42*stride,rightArm:(holding?-.20-s*.14*stride:-s*-.42*stride)-hit*.82-work,leftElbow:.08+Math.max(0,s)*.14*stride,rightElbow:(holding?.25:.08)+hit*.32+work*.3,
 handX:c*.020*a,handY:Math.abs(s)*.024*a+Math.sin(time*2.2)*.004*(1-a),handRoll:s*.045*a};
}
export function climbPose(phase){
 const s=Math.sin(phase),c=Math.cos(phase),p=gaitPose(0,0,0);
 // Compact alternating reach. Keep the body against the rungs and the
 // opposite foot planted instead of swinging both legs out behind the body.
 return {...p,bob:0,lean:.07,head:-.06,sway:s*.018,tail:.055*c,gill:.018*c,
  leftArm:-1.98+s*.32,rightArm:-1.98-s*.32,leftElbow:.46+c*.13,rightElbow:.46-c*.13,
  leftLeg:-.38-s*.30,rightLeg:-.38+s*.30,leftKnee:.58+s*.22,rightKnee:.58-s*.22,
  handY:s*.13,handX:0,handRoll:c*.07};
}
export function swimPose(time,moving){const s=Math.sin(time*5)*(moving?1:.35),p=gaitPose(0,0,time);return {...p,bob:Math.sin(time*2)*.025,lean:-.25,leftArm:-.7+s*.6,rightArm:-.7-s*.6,leftElbow:.45,rightElbow:.45,leftLeg:s*.28,rightLeg:-s*.28,tail:s*.5,handY:s*.055};}
export function updateGait(state,time,x,z,moving,walkTime=null){
 const dt=clamp(time-(state.time??time),0,.1),dx=x-(state.x??x),dz=z-(state.z??z),distance=Math.hypot(dx,dz);
 const teleported=distance>=1;
 const walking=!teleported&&(moving??distance>.0002);
 // Slow walkers take shorter strides rather than holding a full running pose
 // while their movement barely advances the animation.
 const speed=dt>0?distance/dt:0;
 if(walking&&speed>.001)state.speed=state.speed==null?speed:state.speed+(speed-state.speed)*(1-Math.exp(-dt*18));
 if(!walking)state.speed=null;
 const target=walking?clamp((state.speed??0)/2.3,.32,1):0;state.amount=(state.amount??0)+(target-(state.amount??0))*(1-Math.exp(-dt*14));
 state.phase=(state.phase??0)+(walking?Math.min(distance,.5)*10.5:0);
 if(walking&&distance<.00001&&Number.isFinite(walkTime)&&Number.isFinite(state.walkTime))state.phase+=Math.max(0,walkTime-state.walkTime)*10;
 if(!walking&&state.amount<.01)state.amount=0;
 state.time=time;state.x=x;state.z=z;state.walkTime=walkTime;
 return state;
}
export function smoothFacing(current,target,dt){if(!Number.isFinite(current))return target;const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));return current+delta*(1-Math.exp(-Math.max(0,dt)*18));}
export function buildRig(T,group,piece,appearance,armor){
 const root=new T.Group();group.add(root);const parts={root};
 const parent={head:"body",leftArm:"body",rightArm:"body",tail:"root",leftLeg:"root",rightLeg:"root",leftKnee:"leftLeg",rightKnee:"rightLeg",leftElbow:"leftArm",rightElbow:"rightArm",leftGill:"head",rightGill:"head"};
 const origin={root:[0,0,0],...RIG_PIVOTS};
 for(const name of Object.keys(RIG_PIVOTS)){const p=parent[name]??"root",g=new T.Group();parts[name]=g;const v=origin[name],a=origin[p];g.position.set(v[0]-a[0],v[1]-a[1],v[2]-a[2]);parts[p].add(g);}
 const at=(part,type,c,x,y,z,w,h,d,ry=0,rz=0,finish="skin")=>{const p=origin[part];return piece(parts[part],type,c,x-p[0],y-p[1],z-p[2],w,h,d,ry,rz,finish);};
 if(!buildSkyVillager(T,at,appearance)&&!buildWillowfinSister(T,at,appearance)){
 const {skin,belly,gill,eye,accessory}=appearance;
 at("body","ball",skin,0,.42,0,.46,.57,.39);at("body","ball",belly,0,.39,.145,.30,.40,.15);
 at("head","ball",skin,0,.77,.03,.68,.45,.51);
 at("head","ball",skin,0,.70,.245,.21,.12,.10);
 const tail=appearance.tail??"Curved";
 at("tail","ball",skin,0,.26,-.30,.22,.24,.44);at("tail","ball",gill,tail==="Curved"?.065:0,tail==="Curved"?.34:.28,-.52,tail==="Fan"?.31:.13,tail==="Fan"?.34:.23,tail==="Straight"?.42:.32);
 if(appearance.pattern&&appearance.pattern!=="Plain"){for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*.21,y=.44+Math.sin(a)*.17;at("body","ball",gill,x,y,.14,appearance.pattern==="Stripes"?.14:appearance.pattern==="Freckles"?.035:.07,.035,.025,0,appearance.pattern==="Stripes"?.3:0);}}

 for(const [s,side] of [[-1,"left"],[1,"right"]]){
  const sleepy=appearance.eyes==="Sleepy",sparkle=appearance.eyes==="Sparkle";
  at("head","ball",eye,s*.18,.81,.25,sparkle?.092:.073,sleepy?.036:sparkle?.112:.089,.05,0,0,"gloss");
  if(!sleepy)at("head","ball",0xffffff,s*.18-.014,.834,.274,sparkle?.032:.019,.022,.012);
  if(appearance.blush)at("head","ball",gill,s*.235,.715,.237,.09,.046,.025);
  if(appearance.face&&appearance.face!=="None"){const x=s*.18;for(let k=0;k<12;k++){const a=k*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a);at("head","ball",accessory,x+dx*.065,.81+dy*.066,.287,.019,.019,.018);}if(appearance.face==="Square glasses")for(const y of [.745,.875])at("head","box",accessory,x,y,.293,.133,.015,.014);}

  at(side+"Arm","ball",skin,s*.28,.47,.035,.15,.24,.15,0,s*.12);
  at(side+"Elbow","ball",skin,s*.30,.33,.075,.14,.20,.14);at(side+"Elbow","ball",skin,s*.30,.25,.10,.15,.13,.17);
  at(side+"Leg","ball",skin,s*.18,.245,0,.20,.22,.22);at(side+"Knee","ball",skin,s*.18,.115,.045,.17,.19,.21);at(side+"Knee","ball",skin,s*.18,.075,.12,.19,.12,.27);
  for(let i=0;i<3;i++){const shape=appearance.gillStyle??"Feathery",length=shape==="Long"?.40:shape==="Rounded"?.22:.30;at(side+"Gill","ball",gill,s*(.35+i*.022),.81-i*.08,-.015,length,shape==="Rounded"?.14:.105,.10,0,s*(.50-i*.32));if(shape==="Feathery")for(let j=0;j<3;j++)at(side+"Gill","ball",gill,s*(.42+j*.035),.83-i*.08+(j-1)*.023,-.008,.09,.038,.055,0,s*.5);}

 }
 if(appearance.face&&appearance.face!=="None")at("head","box",accessory,0,.81,.29,.11,.018,.018);
 if(!appearance.gear?.head){
  if(appearance.head==="Bow"){for(const s of [-1,1])at("head","ball",accessory,s*.14,1.005,.04,.22,.14,.10,0,s*.35);at("head","ball",accessory,0,1.005,.10,.09,.09,.08);}
  if(appearance.head==="Flower"){for(let i=0;i<6;i++){const a=i*Math.PI/3;at("head","ball",accessory,.23+Math.cos(a)*.07,.99+Math.sin(a)*.07,.09,.09,.09,.04);}at("head","ball",0xffdb7b,.23,.99,.125,.07,.07,.04);}
  if(appearance.head==="Beanie"){at("head","ball",accessory,0,1.00,.015,.54,.24,.40);at("head","ball",accessory,0,1.14,.015,.12,.12,.12);}
  if(appearance.head==="Crown"){at("head","cylinder",accessory,0,1.00,.02,.35,.095,.31);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;at("head","cone",accessory,Math.cos(a)*.14,1.10,.02+Math.sin(a)*.12,.10,.20,.10);}}
 }
 if(appearance.neck==="Scarf"){at("body","ball",accessory,0,.60,.035,.45,.10,.40);at("body","box",accessory,.11,.46,.225,.11,.25,.035);}
 if(appearance.neck==="Necklace"){for(let i=0;i<9;i++){const a=i*Math.PI/8;at("body","ball",accessory,Math.cos(a)*.17,.60-Math.sin(a)*.11,.205,.035,.035,.035);}at("body","ball",accessory,0,.46,.215,.065,.075,.035);}
 if(appearance.neck==="Bow tie"){for(const s of [-1,1])at("body","ball",accessory,s*.075,.58,.218,.13,.075,.045,0,s*.3);at("body","ball",accessory,0,.58,.245,.06,.06,.045);}

 if(appearance.tutorialCostume==="grower"){
  at("body","ball",0x593b47,0,.36,.22,.32,.35,.049);
  at("body","box",0xf6d9a3,0,.38,.25,.16,.117,.026);
  for(const x of [-.12,.12])at("body","box",0x593b47,x,.51,.207,.04,.21,.025,0,x);
  at("body","ball",0xa77a52,-.22,.37,-.071,.18,.22,.24);
 }else if(appearance.tutorialCostume==="scout"){
  at("body","ball",0x173d63,0,.44,-.165,.38,.46,.145);
  at("body","box",0x1f5576,-.13,.43,.17,.085,.40,.04,0,-.40);
  at("body","ball",0xd6eeaa,.098,.49,.221,.087,.087,.038,0,0,"gloss");
  at("head","ball",0x194667,.17,.98,-.03,.35,.113,.35,0,-.16);
  at("head","ball",0x8de3cd,.27,1.035,.034,.14,.038,.17,0,.27);
 }
 }
 armor((type,c,x,y,z,w,h,d,ry=0,rz=0,part="body",finish="metal")=>at(part,type,c,x,y,z,w,h,d,ry,rz,finish),appearance.gear);
 const grip=new T.Group();grip.position.set(0,-.12,.065);parts.rightElbow.add(grip);parts.grip=grip;
 return parts;
}
export function applyGait(rig,p){rig.root.position.y=p.bob;rig.body.rotation.set(p.lean,0,p.sway);rig.head.rotation.set(p.head,0,-p.sway*.6);rig.tail.rotation.y=p.tail;rig.leftGill.rotation.z=p.gill;rig.rightGill.rotation.z=-p.gill;for(const k of ["leftLeg","rightLeg","leftKnee","rightKnee","leftArm","rightArm","leftElbow","rightElbow"])rig[k].rotation.x=p[k];}
