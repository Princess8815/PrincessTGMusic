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
  const leg=group(hips,s*.235,0,0),knee=group(leg,s*.026,-.245,-.027),foot=group(knee,0,-.221,.022);
  part(leg,'cylinder',stone,s*.012,-.125,-.014,.27,.28,.27,0,s*.11);
  part(knee,'ball',col,0,0,.048,.17,.18,.17,0,0,'emissive');
  part(knee,'cylinder',stone,0,-.123,-.014,.21,.27,.22,0,s*.06);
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
function phaseFor(r,e,t,combatTime){
 const cue=e.specialCast??e.specialMotion;
 if(!cue){r.cue=null;return null;}
 const key=String(cue.id??cue.kind)+':'+cue.start;
 if(r.cue!==key){r.cue=key;r.cueAt=t;}
 const span=Math.max(100,(cue.until??0)-(cue.start??0)||550);
 return {p:clamp(Number.isFinite(combatTime)?(combatTime-cue.start)/span:(t-r.cueAt)*1000/span),cast:e.specialCast===cue,kind:cue.kind};
}
export function animateTrialGuardian(r,t,e,combatTime){
 const dt=clamp(t-(r.lastTime??t),0,.1),dx=Number.isFinite(e.x)&&r.lastX!==null?e.x-r.lastX:0,dz=Number.isFinite(e.y)&&r.lastZ!==null?e.y-r.lastZ:0,d=Math.hypot(dx,dz);
 r.lastX=Number.isFinite(e.x)?e.x:null;r.lastZ=Number.isFinite(e.y)?e.y:null;r.lastTime=t;
 const wanted=d>.006&&d<40&&dt>0?clamp(d/(dt*54),.35,1):0;
 r.pace+=(wanted-r.pace)*Math.min(1,dt*14);if(r.pace>.02)r.gait=(r.gait+(d>.006&&d<40?d*.16:dt*7))%(PI*2);
 const stride=r.pace,walk=Math.sin(r.gait),sway=Math.cos(r.gait),idle=Math.sin(t*2.15+r.index);
 const cue=phaseFor(r,e,t,combatTime),aim=cue?.cast?smooth(cue.p):0,fire=cue&&!cue.cast?Math.max(0,1-cue.p)**2:0;
 const elapsed=t-(e.attackAnim?.start??-10),attack=elapsed>=0&&elapsed<.47?Math.sin(clamp(elapsed/.47)*PI)**1.4:0;
 const hurt=e.hp>0?clamp(((e.hitUntil??0)-t-.46)/.24):0;
 let dead=0;if(e.hp<=0){r.diedAt??=t;dead=smooth((t-(e.deathAnim?.start??r.diedAt))/.75);}else r.diedAt=null;
 const power=Math.max(aim,fire,attack),idx=r.index;
 r.root.position.y=-.055*dead;
 r.root.rotation.set(.05*stride+.42*dead,-.08*dead,-1.52*dead);
 r.hips.position.y=.60+Math.abs(walk)*stride*.035;
 r.hips.rotation.z=.08*sway*stride; 
 r.body.position.y=.60+.023*idle+Math.abs(walk)*stride*.05-.055*aim+.025*fire;
 r.body.rotation.set(.03*idle+.25*fire-.13*aim-.17*hurt,walk*stride*.12+((idx===0?-.42:idx===1?.26:-.17)*aim)+(idx===0?.55:-.21)*fire,.035*sway*stride+.17*hurt);
 r.head.rotation.set(-.09*bodyPitch(r.body)-.22*aim+.18*hurt,Math.sin(t*.85+idx)*(.08-.065*power)-r.body.rotation.y*.45,-r.body.rotation.z*.55);
 for(const {leg,knee,foot,s} of r.legs){
  const swing=walk*s,lift=Math.max(0,swing)*stride;
  leg.rotation.set(stride*swing*.54-.18*aim+.18*dead,0,s*.04+s*.075*power);
  knee.rotation.x=lift*.79+.22*aim+.29*dead;
  foot.rotation.x=-lift*.47-stride*swing*.21;
 }
 for(const {arm,elbow,hand,s} of r.arms){
  const right=s===1,base=-walk*stride*s*.49+.06*idle+(right?-.86:.27)*attack;
  let x=base,z=-s*.09,el=.06+stride*.17;
  if(idx===0){x+=(right?-1.46:-.20)*aim+(right?1.17:.16)*fire;z+=-s*(right?.42:.21)*aim;el+=(right?.58:.18)*aim;}
  else if(idx===1){x-=.83*aim+.41*fire;z-=s*(.25*aim+.67*fire);el+=.77*aim+.12*fire;}
  else{const cross=cue?.kind==='cross';x-=(right?1.12:.63)*aim+(right?.48:.91)*fire;z-=s*(cross?.61:.32)*aim+s*.55*fire;el+=(right?.44:.80)*aim;}
  arm.rotation.set(x+.34*dead,0,z+s*.36*hurt-s*.30*dead);
  elbow.rotation.x=-el;hand.rotation.x=(idx===2&&right?-.22:0)-.35*fire;
 }
 r.orbs.visible=dead<.95;r.orbs.rotation.y=t*(e.alert?1.55:.86)+idx+aim*1.25;r.orbs.position.y=1.30+.09*Math.sin(t*4+idx)+(!dead?.16*aim:0)-dead*.40;
 r.orbs.scale.setScalar(Math.max(.05,1+.18*fire-.82*dead));
}
function bodyPitch(body){return body.rotation.x;}
