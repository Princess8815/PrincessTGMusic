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
export function updateGait(state,time,x,z,moving,walkTime=null){
 const dt=clamp(time-(state.time??time),0,.1),dx=x-(state.x??x),dz=z-(state.z??z),distance=Math.hypot(dx,dz);
 const walking=moving??(distance>.0002&&distance<1);
 const target=walking?1:0;state.amount=(state.amount??0)+(target-(state.amount??0))*(1-Math.exp(-dt*14));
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
 const {skin,belly,gill,eye,accessory}=appearance;
 at("body","ball",skin,0,.42,0,.46,.57,.39);at("body","ball",belly,0,.39,.145,.30,.40,.15);
 at("head","ball",skin,0,.77,.03,.68,.45,.51);
 at("head","ball",skin,0,.70,.245,.21,.12,.10);
 at("tail","ball",skin,0,.26,-.30,.22,.24,.44);at("tail","ball",gill,0,.28,-.52,.13,.23,.32);
 for(const [s,side] of [[-1,"left"],[1,"right"]]){
  at("head","ball",eye,s*.18,.81,.25,.073,.089,.05,0,0,"gloss");at("head","ball",0xffffff,s*.18-.014,.834,.274,.019,.022,.012);
  at(side+"Arm","ball",skin,s*.28,.47,.035,.15,.24,.15,0,s*.12);
  at(side+"Elbow","ball",skin,s*.30,.33,.075,.14,.20,.14);at(side+"Elbow","ball",skin,s*.30,.25,.10,.15,.13,.17);
  at(side+"Leg","ball",skin,s*.18,.245,0,.20,.22,.22);at(side+"Knee","ball",skin,s*.18,.115,.045,.17,.19,.21);at(side+"Knee","ball",skin,s*.18,.075,.12,.19,.12,.27);
  for(let i=0;i<3;i++){at(side+"Gill","ball",gill,s*(.35+i*.022),.81-i*.08,-.015,.30,.105,.10,0,s*(.50-i*.32));for(let j=0;j<3;j++)at(side+"Gill","ball",gill,s*(.42+j*.035),.83-i*.08+(j-1)*.023,-.008,.09,.038,.055,0,s*.5);}
 }
 if(appearance.head&&!appearance.gear?.head&&appearance.head!=="None")at("head","cone",accessory,0,1.08,.02,.29,.24,.25);
 armor((type,c,x,y,z,w,h,d,ry=0,rz=0,part="body",finish="metal")=>at(part,type,c,x,y,z,w,h,d,ry,rz,finish),appearance.gear);
 const grip=new T.Group();grip.position.set(0,-.12,.065);parts.rightElbow.add(grip);parts.grip=grip;
 return parts;
}
export function applyGait(rig,p){rig.root.position.y=p.bob;rig.body.rotation.set(p.lean,0,p.sway);rig.head.rotation.set(p.head,0,-p.sway*.6);rig.tail.rotation.y=p.tail;rig.leftGill.rotation.z=p.gill;rig.rightGill.rotation.z=-p.gill;for(const k of ["leftLeg","rightLeg","leftKnee","rightKnee","leftArm","rightArm","leftElbow","rightElbow"])rig[k].rotation.x=p[k];}
