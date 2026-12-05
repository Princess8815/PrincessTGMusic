// Decorative mine infrastructure, separate from resource and terrain layers.
export const MINE_PROPS=[["mine-cart","Mine cart"],["mine-lantern","Lantern post"],["mine-support","Timber support"],["mine-crate","Supply crate"],["mine-barrel","Mine barrel"],["mine-ore-cart","Loaded ore cart"]];
export const MINE_RAILS=[{id:"rail-straight",name:"Straight mine rails",color:0x776b56},{id:"rail-curve",name:"Curved mine rails",color:0x776b56},{id:"rail-cross",name:"Crossing mine rails",color:0x776b56}];
export const isMineRail=id=>MINE_RAILS.some(r=>r.id===id);
export const isMineProp=id=>MINE_PROPS.some(([p])=>p===id);
const rot=(x,z,r)=>{switch(((r??0)%4+4)%4){case 1:return [-z,x];case 2:return [-x,-z];case 3:return [z,-x];default:return [x,z];}};
export function drawMineRail(add,p,x,z,height){
 const r=p.rotation??0,cx=x+.5,cz=z+.5,pt=(a,b)=>{const [u,v]=rot(a,b,r);return [cx+u,cz+v];};
 const beam=(col,a,b,c,d,w,h,raise)=>{const [x1,z1]=pt(a,b),[x2,z2]=pt(c,d),y1=height(x1,z1)+raise,y2=height(x2,z2)+raise,dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz);add("box",col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,w,h,Math.hypot(L,y2-y1)+.012,Math.atan2(dx,dz),0,-Math.atan2(y2-y1,L));};
 const straight=(cross=false)=>{const point=(a,b)=>cross?[b,a]:[a,b],line=(col,a,b,c,d,w,h,y)=>beam(col,...point(a,b),...point(c,d),w,h,y);for(let i=0;i<4;i++)line(0x79563a,-.36,-.375+i*.25,.36,-.375+i*.25,.09,.07,.055);for(const s of [-1,1])for(let i=0;i<4;i++)line(0x929a9b,s*.21,-.5+i*.25,s*.21,-.25+i*.25,.052,.06,.115);};
 if(p.id==="rail-curve"){for(let i=0;i<6;i++){const t=i*Math.PI/12,u=(i+1)*Math.PI/12;for(const s of [-1,1]){const rr=.5+s*.21;beam(0x969b9c,.5-rr*Math.cos(t),-.5+rr*Math.sin(t),.5-rr*Math.cos(u),-.5+rr*Math.sin(u),.052,.06,.115);}if(i%2===0)beam(0x79563a,.5-.86*Math.cos(t),-.5+.86*Math.sin(t),.5-.14*Math.cos(t),-.5+.14*Math.sin(t),.085,.07,.055);}}
 else{straight();if(p.id==="rail-cross")straight(true);}
}
export function drawMineProp(add,o,height){
 const x=o.x+.5,z=o.y+.5,y=height(x,z),r=o.rotation??0,wood=0x765137,iron=0x515c60;
 const part=(type,col,a,h,b,w,t,d,ry=0)=>{const [u,v]=rot(a,b,r);add(type,col,x+u,y+h,z+v,w,t,d,ry-r*Math.PI/2);};
 if(o.type==="mine-cart"||o.type==="mine-ore-cart"){
  part("box",iron,0,.30,0,.62,.12,.80);for(const s of [-1,1]){part("box",iron,s*.30,.48,0,.07,.30,.82);part("box",0x697176,0,.48,s*.38,.62,.30,.07);for(const b of [-.26,.26])part("ball",0x32383a,s*.30,.17,b,.19,.23,.23);}
  if(o.type==="mine-ore-cart")for(let i=0;i<5;i++)part("rock",i%2?0xa38b65:0x858b8d,(i%3-1)*.16,.48+(i%2)*.07,(Math.floor(i/3)-.5)*.30,.23,.23,.24,i*.7);
 }else if(o.type==="mine-lantern"){
  part("box",wood,0,.65,0,.10,1.3,.10);part("box",wood,.12,1.24,0,.34,.08,.10);part("box",iron,.24,1.05,0,.28,.08,.26);part("glow-box",0xffc56b,.24,1.20,0,.17,.23,.17);part("box",iron,.24,1.36,0,.28,.07,.26);for(const a of [-.105,.105])for(const b of [-.105,.105])part("box",iron,.24+a,1.20,b,.025,.26,.025);
 }else if(o.type==="mine-support"){
  for(const s of [-1,1]){part("box",wood,s*.39,1.3,0,.14,2.6,.18);part("box",0x4e3c2e,s*.39,.11,0,.21,.22,.25);}part("box",wood,0,2.55,0,.98,.20,.24);
 }else if(o.type==="mine-crate"){part("box",wood,0,.29,0,.67,.58,.64);for(const s of [-1,1]){part("box",0x9c784d,s*.24,.30,0,.09,.61,.67);part("box",0x9c784d,0,.58,s*.23,.69,.07,.10);}}
 else if(o.type==="mine-barrel"){part("cylinder",wood,0,.36,0,.56,.72,.56);for(const h of [.15,.56])part("cylinder",iron,0,h,0,.59,.07,.59);}
}
