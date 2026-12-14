const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const PI=Math.PI;
export function buildTrialGuardian(view,g,index,col){
 const T=view.T,group=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a;};
 const root=group(g),hips=group(root,0,.60,0),body=group(root,0,.60,0),head=group(body,0,.70,.055),orbs=group(root,0,1.3,0);
 const dark=[0x533c45,0x374f5c,0x403659][index],stone=[0x806873,0x77939e,0x7c6d99][index];
 const part=(parent,type,c,x,y,z,a,b,d,ry=0,rz=0,fx='skin')=>view.piece(parent,type,c,x,y,z,a,b,d,ry,rz,fx);
 part(body,'rock',stone,0,.32,0,.76,.61,.51,.12);
 part(body,'ball',col,0,.37,.29,.19,.22,.10,0,0,'emissive');
 part(head,'rock',dark,0,.12,-.015,.42,.37,.39,.2);
 part(head,'box',0x25273a,0,.12,.179,.30,.108,.041);
 const legs=[],arms=[];
 for(const s of [-1,1]){
  part(head,'ball',col,s*.079,.12,.211,.072,.04,.061,0,0,'emissive');
  const leg=group(hips,s*.235,0,0),knee=group(leg,s*.018,-.31,0),foot=group(knee,0,-.29,0);
  part(leg,'cylinder',stone,s*.012,-.148,-.014,.27,.33,.27,0,s*.11);
  part(knee,'ball',col,0,0,.048,.17,.18,.17,0,0,'emissive');
  part(knee,'cylinder',stone,0,-.137,-.014,.21,.31,.22,0,s*.06);
  part(foot,'rock',dark,0,.005,.078,.34,.26,.56,s*.16);
  legs.push({leg,knee,foot,s});
  const arm=group(body,s*.425,.53,0),elbow=group(arm,s*.062,-.243,.020),hand=group(elbow,s*.037,-.196,.05);
  part(arm,'rock',stone,0,.048,0,.44,.35,.39,s*.32);
  part(arm,'box',col,-s*.057,.12,.205,.12,.065,.033,s*.16,0,'emissive');
  part(arm,'cylinder',stone,s*.040,-.109,.019,.21,.30,.21,0,s*.22);
  part(elbow,'rock',stone,s*.014,-.110,.032,.20,.30,.21,s*.11);
  part(hand,'rock',dark,0,0,.012,.28,.28,.30,s*.16);
  if(index===0&&s===1){
   part(hand,'cylinder',0x4a3546,.19,-.12,.07,.09,.73,.09,0,-.34);
   part(hand,'box',0x8c6870,.31,.21,.07,.45,.29,.35,0,-.26,'metal');
   part(hand,'box',col,.31,.21,.26,.27,.035,.024,0,-.26,'emissive');
  }else if(index===1){
   part(arm,'cone',stone,s*.355,.12,-.12,.28,1.05,.24,0,-s*.82,'metal');
   part(elbow,'cone',col,s*.407,-.023,-.14,.17,.51,.15,0,-s*1.38,'emissive');
  }else if(index===2&&s===1){
   part(hand,'branch',dark,.16,.015,.043,.075,1.38,.08,0,-.13,'metal');
   part(hand,'cone',col,.25,.77,.043,.28,.40,.28,0,-.13,'emissive');
  }
  arms.push({arm,elbow,hand,s});
 }
 for(let i=0;i<3;i++){const a=i*PI*2/3;part(orbs,'rock',col,Math.cos(a)*.60,0,Math.sin(a)*.60,.12,.18,.12,a,0,'emissive');}
 return {root,hips,body,head,orbs,legs,arms,index,lastX:null,lastZ:null,lastTime:null,pace:0,gait:0};
}
// Pose channels: lift, pitch, twist, side lean, hip shift, then left/right
// shoulder pitch, shoulder flare, elbow bend, wrist pitch.
const IDLE=[0,0,0,0,0, 0,0,0,0, 0,0,0,0];
const STEPS=[
 {gather:[-.13,.27,-.25,.18,-.08, -.42,.58,.7,.15, .65,.22,.38,-.3],
  held:[.06,-.43,-.62,-.26,-.16, -.88,.61,.67,.22, -2.85,.38,.88,-.26],
  hit:[-.25,.74,.79,.27,.20, .34,.32,.83,-.26, -.74,.12,.10,.68],
  carry:[-.16,.55,.39,.15,.15, .19,.34,.64,-.35, -.33,.26,.25,.82]},
 {gather:[-.19,.33,.12,-.17,-.10, .62,1.08,.96,.31, .83,1.17,1.03,.24],
  held:[.11,-.38,.33,.16,-.18, -1.84,1.20,1.11,-.23, -1.37,.98,1.04,-.32],
  hit:[.06,.48,-.15,-.10,.26, -.95,1.17,.13,.47, -.98,1.26,.11,.55],
  carry:[-.10,.22,-.10,.03,.14, -.69,1.01,.29,.23, -.64,1.02,.31,.24]},
 {gather:[-.15,.17,.39,-.15,-.09, -.17,.59,.89,-.22, .06,.53,.78,.41],
  held:[.08,-.39,-.30,.23,-.04, -1.42,.89,1.00,.32, -2.50,.38,.67,-.55],
  hit:[-.06,.28,.15,-.19,.17, -1.29,1.19,.12,.64, -1.37,.73,.14,.20],
  carry:[-.11,.12,.28,-.11,.08, -.52,.88,.28,.34, -.90,.59,.25,.12]}
];
const CROSSFIRE=[-.04,.17,-.28,.13,.07, -.86,1.43,.08,.61, -.86,1.43,.08,.49];
const STAGGER=[-.095,-.26,-.22,.24,-.18, .61,.74,.52,-.23, .56,.89,.65,.34];
const KNEEL=[-.31,.32,.14,-.27,.16, -.44,.37,.71,.28, -.91,.57,.60,-.28];
const FALL=[-.13,.46,-.12,.08,.05, .44,.68,.57,.26, -1.16,.93,.47,-.92];
const lerp=(a,b,k)=>a+(b-a)*k;
const mod=(v,d)=>((v%d)+d)%d;
function sequence(p,frames){
 let i=1;
 while(i<frames.length-1&&p>frames[i][0])i++;
 const [a,x]=frames[i-1],[b,y]=frames[i],k=smooth((p-a)/(b-a));
 return x.map((n,j)=>lerp(n,y[j],k));
}
function phaseFor(r,e,t,combat){
 const cue=e.specialCast??e.specialMotion;
 if(!cue){r.cue=null;return null;}
 const key=String(cue.id??cue.kind)+':'+cue.start;
 if(r.cue!==key){r.cue=key;r.cueAt=t;}
 const span=Math.max(100,(cue.until??0)-(cue.start??0)||550);
 return {p:clamp(Number.isFinite(combat)?(combat-cue.start)/span:(t-r.cueAt)*1000/span),cast:e.specialCast===cue,kind:cue.kind};
}
const measure=(t,start)=>Number.isFinite(start)?t-start:Infinity;
const signedAngle=v=>mod(v+PI,2*PI)-PI;
// Solve impact distance along the leg's sagittal plane, not a rotation
// sine. A supporting sole stays level while hip height and lunge change.
function solveFoot(leg,knee,foot,hip,lift,z){
 const len1=.31,len2=.29,dy=Math.max(.05,hip-.13-lift),dist=clamp(Math.hypot(dy,z),.04,len1+len2-.003);
 const bend=Math.acos(clamp((dist*dist-len1*len1-len2*len2)/(2*len1*len2),-1,1));
 const aim=Math.atan2(-z,dy);
 const upper=aim-Math.atan2(len2*Math.sin(bend),len1+len2*Math.cos(bend));
 leg.rotation.set(upper,0,0);
 knee.rotation.set(bend,0,0);
 foot.rotation.set(-upper-bend+(lift>.01?-lift*.86:0),0,0);
}
export function animateTrialGuardian(r,t,e,combatTime,player,tile=32){
 const dt=clamp(t-(r.lastTime??t),0,.10),dx=Number.isFinite(e.x)&&r.lastX!==null?e.x-r.lastX:0,dz=Number.isFinite(e.y)&&r.lastZ!==null?e.y-r.lastZ:0;
 r.lastX=Number.isFinite(e.x)?e.x:null;r.lastZ=Number.isFinite(e.y)?e.y:null;r.lastTime=t;
 const idx=r.index,profile=STEPS[idx],d=Math.hypot(dx,dz);
 const face=e.facingAngle??(d>.001?Math.atan2(dz,dx):r.lastFacing??0);r.lastFacing=face;
 const speed=dt>0&&d<28?d/dt:0,wanted=speed>1?clamp(speed/19):0;
 r.pace+=(wanted-r.pace)*Math.min(1,dt*(wanted>r.pace?15:7));
 if(d>.005&&d<28)r.gait=mod(r.gait+d/(tile*.88),1);
 const eye=player&&Number.isFinite(player.x)&&Number.isFinite(player.y)&&Number.isFinite(e.x)&&Number.isFinite(e.y)?Math.atan2(player.y-e.y,player.x-e.x):face;
 const gaze=clamp(-signedAngle(eye-face),-.92,.92);
 r.gaze=(r.gaze??0)+(gaze-(r.gaze??0))*Math.min(1,dt*13);
 const step=r.gait*2*PI,breath=Math.sin(t*2.35+idx),walk=r.pace,beat=Math.cos(step*2);
 const cue=phaseFor(r,e,t,combatTime),basic=measure(t,e.attackAnim?.start),hurt=measure(t,e.hitUntil-.75);
 let pose=IDLE,activity=0;
 if(cue){
  if(cue.cast){
   pose=sequence(cue.p,[[0,IDLE],[.28,profile.gather],[.67,profile.held],[1,profile.held]]);
   activity=smooth(cue.p/.28);
  }else{
   const hit=idx===2&&cue.kind==='cross'?CROSSFIRE:profile.hit;
   pose=sequence(cue.p,[[0,profile.held],[idx===0?.26:.18,hit],[.50,hit],[.79,profile.carry],[1,IDLE]]);
   activity=1-smooth((cue.p-.61)/.39);
  }
 }else if(basic>=0&&basic<.62){
  pose=sequence(basic/.62,[[0,IDLE],[.22,profile.gather],[.43,profile.hit],[.63,profile.carry],[1,IDLE]]);
  activity=Math.sin(PI*clamp(basic/.62));
 }
 const flinch=hurt>=0&&hurt<.43?Math.sin(PI*clamp(hurt/.43))**.62:0;
 if(flinch>0)pose=pose.map((n,i)=>lerp(n,STAGGER[i],flinch*.76));
 let death=0,settle=0;
 if(e.hp<=0){
  r.diedAt??=t;
  death=clamp(measure(t,e.deathAnim?.start??r.diedAt)/1.40);activity=1;
  pose=sequence(death,[[0,IDLE],[.13,STAGGER],[.32,STAGGER],[.55,KNEEL],[.64,KNEEL],[.86,FALL],[1,FALL]]);
  settle=smooth((death-.52)/.48);
 }else r.diedAt=null;
 const [lift,pitch,twist,lean,shift]=pose,gaitBlend=walk*(1-activity*.93)*(1-flinch*.70);
 r.root.rotation.set(.17*settle,-.1*settle,-1.50*settle);
 r.root.position.y=-.27*settle;
 const raised=Math.min(.03,Math.max(-.3,lift*.52));
 r.hips.position.y=.626+raised+.020*beat*gaitBlend;
 r.hips.position.z=shift*.29;
 r.body.position.set(.09*Math.sin(step)*gaitBlend,.626+lift+.023*breath*(1-activity)+.052*beat*gaitBlend,shift);
 r.body.rotation.set(pitch+.07*beat*gaitBlend,twist+.18*Math.sin(step)*gaitBlend,lean+.10*Math.sin(step)*gaitBlend);
 const range=player&&Number.isFinite(player.x)&&Number.isFinite(e.x)?Math.hypot(player.x-e.x,player.y-e.y)/tile:2;
 r.head.rotation.set(clamp(-(pitch+.04)*.57-.24/Math.max(.85,range),-.74,.49)+.42*settle,clamp(r.gaze-twist*.78,-1.22,1.22)*(1-settle),-lean*.67+.21*settle);
 const carrier=dt>0&&d<28?dx*Math.cos(face)+dz*Math.sin(face):0;
 if(carrier<-.01)r.backing=true;else if(carrier>.01)r.backing=false;
 for(const {leg,knee,foot,s} of r.legs){
  const u=mod(r.gait+(s===1?.5:0),1),stance=.61;
  // In stance the local foot retreats exactly the distance the body
  // advances (.88 tile per cycle); only the unloaded foot lifts.
  const p=clamp((u-stance)/(1-stance)),z=u<stance?.268-u*.88:lerp(-.268,.268,smooth(p));
  const swingLift=u<stance?0:Math.sin(PI*p)*.19;
  const planted=(r.backing?-z:z)*gaitBlend- r.hips.position.z+s*.13*activity;
  solveFoot(leg,knee,foot,r.hips.position.y,swingLift*gaitBlend,planted);
 }
 for(const {arm,elbow,hand,s} of r.arms){
  const i=s===1?9:5,pulse=Math.sin(step+(s===1?PI:0));
  arm.rotation.set(pose[i]+pulse*gaitBlend*.76+.045*breath*(1-activity),pose[2]*-.17,-s*(.13+pose[i+1]));
  elbow.rotation.set(-pose[i+2]-.13-Math.max(0,pulse)*gaitBlend*.32,0,-s*.08);
  hand.rotation.set(pose[i+3],0,s*activity*.17);
 }
 const wake=(cue?.cast?cue.p:0),launch=cue&&!cue.cast?Math.sin(PI*cue.p):0;
 r.orbs.visible=settle<.96;r.orbs.rotation.y=t*(e.alert?2.03:1.03)+idx+2*wake;
 r.orbs.position.y=1.30+.09*Math.sin(t*4+idx)+.33*wake-.55*settle;
 r.orbs.scale.setScalar(Math.max(.03,1+.37*launch-.93*settle));
 for(const [i,orb] of r.orbs.children.entries()){
  const a=i*PI*2/3,rad=.60-.20*wake+.42*launch+.39*settle;
  orb.position.set(Math.cos(a)*rad,.10*Math.sin(t*5+a)+Math.sin(PI*settle)*.57,Math.sin(a)*rad);
 }
}
