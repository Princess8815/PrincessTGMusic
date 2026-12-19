export const AIR_GAPS=Object.freeze([
 {start:9.03,end:14.10,x:12.73}
].map(Object.freeze));
const FLOOR_WIDTH=19;
const SUB=4;
const sharp=(x,n)=>((Math.imul(x+17,2654435761)^Math.imul(n+29,1597334677))>>>0)/4294967296;

// The slabs jammed between the cliff walls are safe to land on. Rubble below
// them is not. Keep the hit region tied to the visible top of each raised slab.
export const AIR_FALLEN_SLABS=Object.freeze([
 {x:13.42,z:12.62,w:1.12,d:.93},
 {x:12.86,z:10.48,w:1.10,d:.90},
].map(Object.freeze));
function slabFragments(p){
 const wing=p.w*.15;
 return [
  {x:p.x,z:p.z,w:p.w-2*wing,d:p.d},
  {x:p.x-p.w/2+wing/2,z:p.z+.055,w:wing,d:p.d*.70},
  {x:p.x+p.w/2-wing/2,z:p.z-.043,w:wing,d:p.d*.77}
 ];
}
export function airFallenSlabAt(x,z){
 return AIR_FALLEN_SLABS.find(p=>slabFragments(p).some(q=>Math.abs(x-q.x)<q.w/2+1e-6&&Math.abs(z-q.z)<q.d/2))??null;
}

export function airFracture(gap,x,side){
 const c=Math.floor(x*SUB),xx=(c+.5)/SUB;
 // An old foundation under the most direct crossing limits further collapse.
 // The edges elsewhere alternate chips with much deeper jagged breaks.
 const bite=sharp(c,gap.start*3+side);
 return Math.abs(xx-gap.x-.5)<.52?.035+.021*bite:.075+.52*bite*bite+.07*Math.sin(c*2.19)**2;
}
// One crooked rift, always too wide to clear in a single jump. Only the
// two pieces of old paving lodged inside it offer intermediate footing.
export function airGapBounds(gap,x){
 const c=Math.floor(x*SUB),xx=(c+.5)/SUB;
 const relief=Math.max(0,Math.min(1,(Math.abs(xx-gap.x-.5)-.68)/1.65));
 const bend=(.79*Math.sin(xx*.51)+.25*Math.cos(xx*1.17))*relief;
 const spread=(.64*Math.cos(xx*.69+.81)+.16*Math.sin(xx*1.2))*relief;
 return {north:gap.start+bend-spread*.5-airFracture(gap,x,-1),south:gap.end+bend+spread*.5+airFracture(gap,x,1)};
}
export const airRuinBand=z=>AIR_GAPS.some(g=>z>=g.start-3&&z<g.end+3);
export const airRiftAt=(x,z)=>x>=1&&x<FLOOR_WIDTH-1&&AIR_GAPS.some(g=>{
 const {north,south}=airGapBounds(g,x);return z>=north&&z<south;
});
export const airGapAt=(x,z)=>airRiftAt(x,z)&&!airFallenSlabAt(x,z);
const stone=[0x8e9da0,0xa7b1b0,0xb7bdb4,0x788d95];
const weathered=[0x647883,0x83979c,0x586e7a,0x9caead];
const dark=[0x435d70,0x4a6778,0x4e6977,0x576f78];

export function drawAirRuinFloor(add,ground,near){
 // Lay only the paving that survived each tear. Draw the usable surface
 // and collision with the same per-quarter-tile profile.
 for(let x=1;x<FLOOR_WIDTH-1;x++)for(let i=0;i<SUB;i++){
  const u=x+(i+.5)/SUB,bounds=AIR_GAPS.map(g=>airGapBounds(g,u)).sort((a,b)=>a.north-b.north);
  for(let z=1;z<22;z++){
   if(!airRuinBand(z)||!near(u,z+.5))continue;
   let cursor=z;
   const tile=(a,b)=>{
    if(b-a<.0001)return;
    const v=(a+b)/2,y=ground(u,v),c=stone[Math.floor(sharp(x,z)*stone.length)];
    add("box",c,u,y-.035,v,.251,.068,b-a);
    add("box",weathered[(x+z)%4],u,y-.16,v,.25,.21,b-a);
   };
   for(const {north,south} of bounds){
    if(south<=cursor||north>=z+1)continue;
    tile(cursor,Math.max(cursor,north));cursor=Math.max(cursor,south);
   }
   tile(cursor,z+1);
  }
 }
 for(const g of AIR_GAPS){
  for(let x=1;x<FLOOR_WIDTH-1;x++){
   if(!near(x+.5,(g.start+g.end)/2,6))continue;
   for(let i=0;i<SUB;i++){
    const u=x+(i+.5)/SUB,{north,south}=airGapBounds(g,u);
    for(const [edge,side] of [[north,-1],[south,1]]){
     const y=ground(u,edge),stain=sharp(x+i*17,g.start+side),drop=.34+stain*.97;
     if(stain>.25&&((x*SUB+i+g.start)%3===0||stain>.78)){
      add("rock",weathered[(x+i+2)%4],u,y-.15-drop*.30,edge+side*.17,.25+stain*.48,drop,.28+stain*.37,stain*3,side*(stain-.4)*.47);
     }
     if(stain>.80)add("box",dark[x%4],u,y-.98,edge+side*.23,.49,.17,.32,stain*.54,side*.36);
     if((x+i)%3===0){
      add("box",0x6a807c,u,y+.008,edge+side*.19,.025,.016,.35,.48+stain*.6);
      add("rock",stone[(x+1)%4],u+side*.07,y+.016,edge+side*.17,.17,.12,.21,stain*3);
     }
    }
    const center=(north+south)/2,y=ground(u,center);
    add("box",0x405d6d,u,y-2.45,center,.252,.19,south-north+.25);
   }
   const u=x+.52,{north,south}=airGapBounds(g,u),center=(north+south)/2,length=south-north,y=ground(u,center);
   for(let i=0;i<4;i++){
    const a=sharp(x+i*35,g.start+6),b=sharp(x+i*22,g.start+19),px=u+(a-.5)*.72,pz=center+(b-.5)*length*.7;
    const height=.18+b*.42,w=.22+a*.68;
    add(i===0?"box":"rock",dark[(x+i)%4],px,y-2.18+height*.29,pz,w,height,.33+b*.65,a*2.7,b*.64-.31);
   }
   if(x%4===1){
    const d=sharp(x,g.start+9);
    add("box",weathered[x%4],u,y-2.03,center+.18,1.05,.20,.72,d*2,d*.87-.51,.22);
    add("rock",dark[x%4],u-.32,y-2.00,center-.16,.83,.71,.67,.26);
   }
  }
  // A snapped column drum and its cap, resting among the fallen limestone.
  const {north,south}=airGapBounds(g,4.7),center=(north+south)/2,y=ground(4.7,center);
  if(near(4.7,center,4)){
   add("cylinder",0x758b90,4.7,y-1.93,center,.61,1.33,.61,.7,1.15,.31);
   add("rock",0x8da0a0,5.36,y-1.98,center+.17,.83,.48,.71,2.1,.2);
  }
 }
 for(const p of AIR_FALLEN_SLABS){
  if(!near(p.x,p.z))continue;
  const y=ground(p.x,p.z);
  add("rock",0x6d8188,p.x,y-.64,p.z,p.w+.02,1.07,p.d+.04,.4,.17);
  for(const q of slabFragments(p))add("box",0xc1c2b4,q.x,y-.085,q.z,q.w,.17,q.d);
  // Several hairline fractures on the one visible, usable flat top.
  add("box",0x7f958f,p.x-.14,y+.004,p.z,.020,.011,.39,.55);
  add("box",0x87968f,p.x+.09,y+.004,p.z+.14,.018,.011,.23,-.55);
 }
}
