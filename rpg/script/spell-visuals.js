const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const TAU=2*Math.PI;
const PALETTES={
 air:[0x8bdcf4,0xe5fbff,"ring"],
 water:[0x319df5,0xb4fcfa,"ball"],
 earth:[0xc38f57,0xffd596,"rock"],
 fire:[0xff6540,0xffc759,"cone"],
 blood:[0xc43663,0xff94b2,"leaf"],
 cosmic:[0xa88df7,0xf0dcff,"ring"],
 body:[0x64ca97,0xd7ffc0,"ball"],
};
export function spellVisualProfile(a){
 const kind=a.kind??"damage",utility=["restore","ward","teleport"].includes(kind);
 const element=kind==="restore"?"body":kind==="ward"?"cosmic":kind==="teleport"?"air":kind==="vampirism"?"blood":Object.hasOwn(PALETTES,a.element)?a.element:"cosmic";
 const rank=clamp(Number.isFinite(a.rank)?Math.floor(a.rank):1,1,7);
 const [color,light,shape]=PALETTES[element];
 const castColor=typeof a.color==="string"&&/^#[a-f\d]{6}$/i.test(a.color)?parseInt(a.color.slice(1),16):color;
 return {kind,utility,element,rank,color:element==="cosmic"&&!utility?castColor:color,light,shape,duration:utility?.84:.50+rank*.042,weight:.75+rank*.115};
}
const layer=(kind,color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>({kind,color,x,y,z,w,h,d,rx,ry,rz});
export function spellVisualFrame(a,time,tile,ground=()=>0){
 if(!a?.magic||!Number.isFinite(time)||!Number.isFinite(a.start)||!Number.isFinite(tile)||tile<=0)return [];
 const {fromX,fromY,x,y}=a;if(![fromX,fromY,x,y].every(Number.isFinite))return [];
 const p=spellVisualProfile(a),u=(time-a.start)/p.duration;if(u<0||u>=1)return [];
 const x0=fromX/tile,z0=fromY/tile,x1=p.utility?x0:x/tile,z1=p.utility?z0:y/tile,dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);
 const face=Math.atan2(dx,dz),y0=a.fromZ??ground(x0,z0)+.78,y1=a.toZ??ground(x1,z1)+.66;
 const nodes=[],f=p.weight;
 if(!p.utility&&u<.59){
  const speed=clamp(u/.61,0,1),count=3+Math.floor(p.rank/2);
  for(let i=count;i>=0;i--){
   const q=speed-i*.045;if(q<0||(len<.05&&i))continue;
   const swirl=Math.sin(q*TAU*(p.element==="air"?2:1))*(p.element==="water"?.29:p.element==="air"?.18:.05)*f;
   const px=x0+dx*q+Math.cos(face)*swirl,pz=z0+dz*q-Math.sin(face)*swirl;
   const py=y0+(y1-y0)*q+Math.sin(Math.PI*q)*(p.element==="earth"?.50:p.element==="fire"?.21:.15)*f;
   const scale=(1-i/(count+1))*(i?.22:.41)*f;
   const belly=p.element==="water"?scale*.58:scale;
   nodes.push(layer(p.shape,i%2?p.light:p.color,px,py,pz,scale,belly,p.element==="air"?scale:scale*(i?1:1.3),p.element==="air"?1.17:q*4,face,q*5));
   if(!i){
    nodes.push(layer("ball",p.light,px,py,pz,scale*.58,scale*.49,scale*.58));
    if(p.element==="air"){
     // One crossed ribbon and two small wind motes make the moving air core readable.
     const turn=q*TAU*2,orbit=scale*.42,dot=scale*.14;
     nodes.push(layer("ring",p.light,px,py,pz,scale*.85,scale*.85,scale*.85,.62+Math.sin(turn)*.40,face+Math.PI/2,turn));
     for(const side of [-1,1]){
      const dx=Math.cos(turn)*orbit*side,dy=Math.sin(turn)*orbit*.66*side;
      nodes.push(layer("ball",side<0?p.color:p.light,px+Math.cos(face)*dx,py+dy,pz-Math.sin(face)*dx,dot,dot,dot));
     }
    }
   }
  }
 }
  // Major spells inscribe a short casting circle before the element leaves the wand.
 if(!p.utility&&p.rank>=4&&u<.24){
  const q=u/.24,r=.54+q*.40,base=ground(x0,z0)+.05;
  nodes.push(layer("ring",p.light,x0,base,z0,r,r,r,-Math.PI/2));
  for(let i=0;i<4;i++){
   const angle=i*TAU/4+q*1.8;
   nodes.push(layer("rock",p.color,x0+Math.cos(angle)*r*.55,base+.06,z0+Math.sin(angle)*r*.55,.07,.07,.07,0,angle));
  }
 }
 const hitAt=p.utility?0:.59;
 if(u>=hitAt){
  const impact=(u-hitAt)/(1-hitAt),fall=1-impact,big=p.utility?1.2:a.impactHit===false?.53:1,groundY=ground(x1,z1);
  const bind=p.kind==="bind",radius=(p.utility?.62:.24)+(bind?.55:1.01)*Math.sin(impact*1.43)*f*big;
  const low=p.utility||bind||p.element==="earth",ringY=low?groundY+.09:y1;
  const particle=Math.max(.026,(p.utility?.115:.156)*Math.sqrt(fall)*f*big),ring=Math.max(.045,radius*2);
  if(low||p.element==="water"||p.element==="air")nodes.push(layer("ring",p.color,x1,ringY,z1,ring,ring,ring,-Math.PI/2));
  if(p.kind==="ward"||p.kind==="teleport"||p.element==="water")nodes.push(layer("ring",p.light,x1,ringY+(p.utility?.28+.82*impact:.12),z1,ring*.74,ring*.74,ring*.74,-Math.PI/2));
  if(p.rank===7&&!p.utility&&p.kind==="damage"){
   const power=Math.sin(Math.PI*clamp(impact,.08,.97));
   const scale=big*(.55+.45*power),turn=impact*5;
   for(let i=0;i<7;i++){
    const k=i/6,side=k-.5;
    if(p.element==="air"){
     const angle=turn+k*TAU*1.6,spread=(.26+k*.64)*scale;
     nodes.push(layer("ring",i%2?p.light:p.color,x1+Math.cos(angle)*spread*.44,groundY+.15+k*1.95*scale,z1+Math.sin(angle)*spread*.44,spread,spread,spread,-Math.PI/2+.27*Math.sin(angle),0,.22*Math.cos(angle)));
    }else if(p.element==="water"){
     const arch=Math.sin(Math.PI*k),roll=impact*1.45-.35;
     const waveX=x1+Math.cos(face)*side*2.9*scale+Math.sin(face)*roll;
     const waveZ=z1-Math.sin(face)*side*2.9*scale+Math.cos(face)*roll;
     nodes.push(layer("ball",i%2?p.light:p.color,waveX,groundY+.2+arch*1.15*scale,waveZ,.39*scale,.18*scale,.28*scale,-.25,face));
    }else if(p.element==="earth"){
     const advance=.25+impact*(.48+k*1.35);
     const rumble=Math.sin(i*7.7)*.78*scale;
     const boulder=(.31+((i*7)%5)*.065)*scale;
     nodes.push(layer("rock",i%3?p.color:p.light,x1+Math.sin(face)*advance+Math.cos(face)*rumble,groundY+boulder*.43+power*k*.38,z1+Math.cos(face)*advance-Math.sin(face)*rumble,boulder,boulder*.85,boulder,turn+k,face+k,k));
    }else if(p.element==="fire"){
     const angle=i*TAU/7-turn*.38,spread=(.55+impact*.62)*scale,flame=(.35+.55*Math.sin(i*2+impact*4)**2)*scale;
     nodes.push(layer("cone",i%3?p.color:p.light,x1+Math.cos(angle)*spread,groundY+.32+flame*.4,z1+Math.sin(angle)*spread,.23*scale,flame,.23*scale,.18,angle,.24));
    }
   }
   if(p.element==="fire")nodes.push(layer("ring",p.light,x1,groundY+.06,z1,1.65*scale,1.65*scale,1.65*scale,-Math.PI/2));
  }
  const count=p.utility?7:p.rank===7?5:5+p.rank;
  for(let i=0;i<count;i++){
   const angle=TAU*i/count+impact*(p.element==="air"?3.2:p.kind==="teleport"?3.5:.75),r=radius*(.62+(i%3)*.19);
   const rise=p.kind==="teleport"?impact*1.36:p.kind==="restore"?impact*.95:bind?.18+(i%2)*.28:p.element==="earth"?Math.sin(impact*Math.PI)*.91:p.element==="water"?Math.sin(impact*Math.PI)*.46:.44*impact;
   const tall=bind?particle*2.8:p.element==="earth"?particle*1.85:p.element==="fire"?particle*1.85:particle;
   nodes.push(layer(p.kind==="restore"?"leaf":bind?"cone":p.shape,i%3?p.color:p.light,x1+Math.cos(angle)*r,ringY+rise,z1+Math.sin(angle)*r,particle,tall,particle,p.element==="air"?Math.PI/2:0,angle,bind?.12:angle*.30));
  }
 }
 return nodes;
}
export function renderSpell3D(view,w,a,time,t,ground){
 if(a?.scene!==w)return;
 const nodes=spellVisualFrame(a,time,t,ground);
 if(!nodes.length)return;
 const root=view.entity("player-magic","spell-visual");
 const pieces=root.userData.spellParts??(root.userData.spellParts=[]);
 // A single entity reuses geometry and the renderer's shared materials; no shadow draw calls.
 for(let i=0;i<nodes.length||i<pieces.length;i++){
  const n=nodes[i];let m=pieces[i];if(!n){m.visible=false;continue;}
  const kind=view.geo[n.kind]?n.kind:"ball";
  if(!m){m=view.piece(root,kind,n.color,0,0,0,1,1,1,0,0,"emissive");m.castShadow=m.receiveShadow=false;pieces[i]=m;}
  m.visible=true;m.geometry=view.geo[kind];m.material=view.material(n.color,"emissive");
  m.position.set(n.x,n.y,n.z);m.scale.set(n.w,n.h,n.d);m.rotation.set(n.rx,n.ry,n.rz);
 }
}
export function drawSpell2D(c,w,a,time,t){
 if(a?.scene!==w)return;
 const nodes=spellVisualFrame(a,time,t);if(!nodes.length)return;
 c.save();
 for(const n of nodes){
  const x=n.x*t,y=(n.z-n.y*.55)*t,size=n.w*t*.5;
  c.fillStyle=c.strokeStyle="#"+n.color.toString(16).padStart(6,"0");c.lineWidth=Math.max(1,Math.min(3,size*.27));c.beginPath();
  if(n.kind==="ring"){c.ellipse(x,y,size,size*.51,0,0,TAU);c.stroke();}
  else if(["cone","rock","leaf"].includes(n.kind)){c.moveTo(x,y-size);c.lineTo(x+size*.67,y+size*.56);c.lineTo(x-size*.71,y+size*.44);c.closePath();c.fill();}
  else{c.ellipse(x,y,size,Math.max(1,n.h*t*.5),0,0,TAU);c.fill();}
 }
 c.restore();
}
