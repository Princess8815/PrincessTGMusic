import {buildRig,applyGait,gaitPose,updateGait} from "./character-rig-3d.js";
export function buildKnight(T,group,piece,armor,appearance){
 const color=Number.parseInt(appearance.color?.slice(1),16)||0xb48258,metal=appearance.name?.toLowerCase().includes("bronze")?"bronze":appearance.name?.toLowerCase().includes("steel")?"steel":"iron",gear=Object.fromEntries([["head","helmet"],["chest","chestplate"],["legs","leggings"],["boots","boots"],["gloves","gloves"]].map(([slot,item])=>[slot,{id:metal+"_"+item}]));
 const rig=buildRig(T,group,piece,{skin:color,belly:color,gill:color,eye:0x222c32,accessory:color,gear},armor);
 piece(rig.grip,"box",0x64432d,0,.07,0,.065,.27,.065);piece(rig.grip,"box",0xc6c9c9,0,.23,0,.24,.05,.08);piece(rig.grip,"blade",0xc6c9c9,0,.55,0,.12,.64,.06);return rig;
}
export function knightPose(e,time,phase,amount,combatTime){
 const progress=e.attackAnim?Math.min(1,Math.max(0,(time-e.attackAnim.start)/.55)):1,p=gaitPose(phase,amount,time,false,progress,true);
 const c=e.specialCast??(e.specialMotion?.until>combatTime?e.specialMotion:null);if(c){const q=Math.max(0,Math.min(1,(combatTime-c.start)/Math.max(1,c.until-c.start))),lift=Math.sin(q*Math.PI/2);
  if(["rock","rockShield","circle","leap","ring","burst"].includes(c.kind)){p.leftArm=-1.8*lift;p.rightArm=-2.1*lift;p.leftElbow=.6;p.rightElbow=.6;p.lean=-.16*lift;p.leftKnee=.35;p.rightKnee=.35;}
  else if(["guard","reflect","evade","heal","rally"].includes(c.kind)){p.leftArm=-1.1*lift;p.rightArm=-.9*lift;p.leftElbow=1.1;p.rightElbow=1.1;p.lean=.12;}
  else{p.rightArm=-1.45*lift;p.rightElbow=.7;p.leftArm=.4;p.sway=.3*lift;p.lean=.18*lift;}
 }return p;
}
export function animateKnight(group,e,x,z,time,combatTime){const gait=group.userData.knightGait??={};updateGait(gait,time,x,z);applyGait(group.userData.knightRig,knightPose(e,time,gait.phase,gait.amount,combatTime));}
