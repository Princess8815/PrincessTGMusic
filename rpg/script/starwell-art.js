// Scenic islands are never added to terrain, supports, or the minimap.
const TAU=Math.PI*2;
const random=(i,j)=>{const n=Math.sin(i*67.37+j*92.13)*43758.5453;return n-Math.floor(n);};
const layers=["cap","seam","shoulder","ridge","root"];
const palette=[0x7774a4,0x7c639f,0x4b4776,0x333557,0x292c47];
export function starwellBackdrop(width,height,mobile=false){
 const islands=[];
 for(const [band,n,d,y] of [[0,12,8,-5],[1,16,22,-10],[2,22,38,-4],[3,24,58,-8]]){
  if(mobile&&band===3)continue;
  for(let k=0;k<n;k++){
   const i=k+101*band+1,a=TAU*(k+.60*random(i,0)+band*.25)/n;
   const w=3+random(i,1)*(band===0?4:11),depth=w*(.65+.49*random(i,2)),ledge=2.5+random(i,3)*w*.76;
   const radius=Math.hypot(width,height)/2+d+random(i,4)*5;
   islands.push({i,x:width/2+Math.cos(a)*radius,z:height/2+Math.sin(a)*radius,y:k%4===0?5+random(i,5)*12:k%4===1?.5+random(i,5)*4:y+(random(i,5)-.5)*(band?20:2),w,d:depth,h:ledge});
  }
 }
 return islands;
}
export function drawStarwellBackdrop(add,width,height,mobile=false){
 // Keep the existing constellation maze on firm footing, but show its
 // foundations as separate overhanging rock shelves at the room perimeter.
 for(let i=0;i<4;i++){
  const z=(i+.5)*height/4,n=i+1,x=width/2+(i%2===0?.21:-.18);
  const w=width+2.8+(i%2)*1.3,d=height/4+.85,h=3.5+random(i,15)*3.4;
  for(const [j,layer] of layers.entries())add("loom-rock-"+layer+"-"+n,palette[j],x,-.23,z,w,h,d);
 }
 for(const edge of [-1,1])for(let i=0;i<9;i++){
  const z=1.65+i*(height-3.3)/8,x=edge<0?.32:width-.32;
  const h=.44+random(i,edge+17)*.62,a=random(i,edge+18)*TAU;
  add("rock-4",0x635789,x,h*.43,z,.51,h,.55,a,.29*edge);
  add("glow-rock",i%3===0?0xa4e5e7:0xa896f2,x+edge*.08,h*.70,z-.09,.11,h*.55,.15,a,.29*edge);
 }
 for(const {i,x,y,z,w,d,h} of starwellBackdrop(width,height,mobile)){
  const n=1+i%5;
  const colors=i%4===2?[0x668998,0x527d8f,0x425e77,0x37465e,0x29394f]:palette;
  for(const [j,layer] of layers.entries())add("loom-rock-"+layer+"-"+n,colors[j],x,y,z,w,h,d);
  if(i%3===0&&i<220){
   add("glow-rock",i%2?0xb3a3ff:0x75dfe9,x+w*.16,y+.58,z+d*.17,.4,1.5,.47,i,.31);
   add("glow-rock",0xb3a3ff,x-w*.12,y+.29,z-d*.12,.26,.87,.29,i,-.32);
  }
 }
 for(let i=1;i<=(mobile?58:124);i++){
  const a=random(i,8)*TAU,r=29+random(i,9)*53;
  const size=.039+random(i,10)*.13;
  add("glow-box",[0x9daaff,0xf0d2ff,0xc4ecff][i%3],width/2+Math.cos(a)*r,4+random(i,11)*29,height/2+Math.sin(a)*r,size,size,size,i);
 }
}

// Crystal and rock clusters follow the original solid tiles exactly; the
// gaps still follow the existing altar route. Low border stones expose sky.
export function drawStarwellBarrier(add,x,z,y,edge=false){
 const i=x+z*31,xx=x+.5,zz=z+.5;
 const h=(edge?.31:.56)+random(i,23)*(edge?.35:.35);
 const a=(random(i,24)-.5)*.38, pigment=[0x484672,0x524a7d,0x404c70][i%3];
 add("rock-3",pigment,xx,y+h*.37,zz,1.24,h*1.18,1.19,a,(random(i,29)-.5)*.21);
 if(i%3!==1||!edge){
  const crystal=(edge?.31:.50)+random(i,25)*(edge?.61:.75);
  const off=(random(i,26)-.5)*.26;
  add("rock-4",0x6b6496,xx+off,y+h*.62+crystal*.32,zz-off,.55,crystal*1.38,.52,a,.22);
  if(i%3===0||!edge&&i%4===0){
   add("glow-rock",i%2?0xc4a1ff:0x6de4e0,xx+off-.09,y+h*.73+crystal*.45,zz-off+.12,.20,crystal*.76,.18,a,.27);
   add("rock-4",pigment,xx+.29,y+h*.69,zz-.23,.36,crystal*.76,.43,-a,-.18);
  }
 }
}
