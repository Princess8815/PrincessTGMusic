import {TRIAL_COLOR_TARGET as TARGET} from "./essence-trial-puzzles.js";
const COLORS=[0xf35861,0x5be08c,0x529dff],VALVES=[10.5,12.5,14.5,16.5];
const METAL=0x33374a,BRASS=0xa4875b,STONE=0x626782;
const cap=(n)=>Math.max(0,Math.min(255,Number(n)||0));
function rgbHex(rgb){return (cap(rgb[0])<<16)|(cap(rgb[1])<<8)|cap(rgb[2]);}
function fillColor(view,mat,rgb){
 mat.color.setRGB(cap(rgb[0])/255,cap(rgb[1])/255,cap(rgb[2])/255,view.T.SRGBColorSpace);
 mat.emissive.copy(mat.color);
}
function channel(view,group,x,z,dx,dz,color){
 const len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),p=(...args)=>view.piece(group,...args);
 p('box',METAL,x+dx/2,.027,z+dz/2,.16,.049,len+.06,yaw);
 p('box',color,x+dx/2,.055,z+dz/2,.064,.012,len-.04,yaw,0,'metal');
 const dots=[];
 for(let n=0;n<5;n++)dots.push(p('ball',color,x,.076,z,.053,.029,.065,0,0,'emissive'));
 return dots;
}
export function updatePrismRoom(view,w,time){
 const T=view.T,fx=(id,x,y,z)=>{
  const group=view.entity('prism-room:'+id,'entrance');
  group.position.set(x,y,z);
  return group;
 };
 const panel=fx('target',12.5,0,1.08);
 if(!panel.userData.built){
  const p=(...a)=>view.piece(panel,...a),c=rgbHex(TARGET);
  p('box',METAL,0,1.47,0,.91,.91,.18);
  p('box',BRASS,0,1.47,.103,.78,.78,.076,0,0,'metal');
  p('box',0x3e4559,0,1.47,.15,.64,.64,.031);
  p('box',c,0,1.47,.179,.53,.53,.032,0,0,"emissive");
  for(const x of [-.37,.37])for(const y of [1.1,1.84])p('ball',0xe0c58c,x,y,.158,.045,.045,.035,0,0,'metal');
  panel.userData.built=true;
 }
 const crucible=fx('mix',12.5,0,8.5);
 if(!crucible.userData.built){
  const p=(...a)=>view.piece(crucible,...a);
  p('cylinder',METAL,0,.085,0,.74,.17,.74);
  p('cylinder',STONE,0,.245,0,.45,.25,.45);
  p('cylinder',BRASS,0,.415,0,.57,.095,.57,0,0,'metal');
  for(let i=0;i<4;i++){const a=i*Math.PI/2;p('box',METAL,.297*Math.cos(a),.26,.297*Math.sin(a),.07,.38,.07);}
  const crystal=new T.Group();crucible.add(crystal);crystal.position.y=.44;
  const upper=view.piece(crystal,'cone',0x575363,0,.31,0,.42,.48,.42,Math.PI/4);
  const lower=view.piece(crystal,'cone',0x575363,0,.055,0,.42,.15,.42,Math.PI/4,Math.PI);
  // One material for this renderer's single animated mixer. Reused when
  // temporary dungeon actors are cleared and the player enters again.
  view.prismCrystalMaterial??=upper.material.clone();
  upper.material=lower.material=view.prismCrystalMaterial;
  crucible.userData.crystal=crystal;
  crucible.userData.built=true;
 }
 const rgb=w.trialColorMix??[0,0,0],stamp=rgbHex(rgb),crystal=crucible.userData.crystal;
 if(crucible.userData.rgb!==stamp){
  fillColor(view,view.prismCrystalMaterial,rgb);
  crucible.userData.rgb=stamp;
 }
 crystal.position.y=.44+.025*Math.sin(time*2.3);
 crystal.rotation.y=time*.55;
 for(const [i,x] of VALVES.entries()){
  const drain=i===3,color=COLORS[i]??0xc7954f,group=fx('valve-'+i,x,0,9.5),dx=12.5-x,dz=-1;
  if(!group.userData.built){
   const p=(...a)=>view.piece(group,...a);
   p('cylinder',METAL,0,.068,0,.50,.136,.50);
   p('cylinder',STONE,0,.26,0,.23,.30,.23);
   p('cylinder',BRASS,0,.376,0,.31,.063,.31,0,0,'metal');
   const handle=new T.Group();handle.position.y=.43;group.add(handle);
   p('box',0x454767,0,.435,0,.26,.086,.26);
   view.piece(handle,'box',color,0,.032,0,.37,.10,.10,0,0,'metal');
   for(const side of [-1,1])view.piece(handle,'ball',color,side*.18,.04,0,.092,.09,.094);
   const lens=p('ball',color,0,.37,.17,.10,.08,.065,0,0,'emissive');
   group.userData={...group.userData,built:true,handle,lens,dots:drain?[]:channel(view,group,0,-.14,dx,dz+.14,color)};
  }
  const open=!drain&&w.trialValveFlow?.[i]===true,ud=group.userData;
  let target=open?Math.PI/2:0;
  if(drain&&Number.isFinite(w.trialDrainUntil)&&w.trialDrainUntil>time)target=Math.PI/2;
  const last=Number.isFinite(ud.lastTime)?ud.lastTime:time-1/30;
  ud.lastTime=time;
  ud.handle.rotation.y+=(target-ud.handle.rotation.y)*Math.min(1,Math.max(.04,(time-last)*14));
  ud.lens.visible=open;
  for(let n=0;n<ud.dots.length;n++){
   const q=ud.dots[n];q.visible=open;if(!open)continue;
   const a=(time*1.7+n/ud.dots.length)%1;
   q.position.x=dx*a;q.position.z=-.14+(dz+.14)*a;
  }
 }
}
