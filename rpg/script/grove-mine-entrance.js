// The entrance is a surface-mounted mine portal on the ORIGINAL hillside.
// The heightfield cannot represent an overhang; a conforming dark doorway
// and timber frame give a tunnel mouth without excavating or raising soil.
export const GROVE_MINE_MOUTH=Object.freeze({x:86,y:1,returnX:83,returnY:1,faceX:87,z:1.5,backX:88.5});
export const isGroveMineEntrance=p=>p?.target==="ore-mine-gilded-grove-mine-1";
// Compatibility export: the mine never changes the terrain.
export function groveMineRecess(w,x,z,ground){return ground;}
export function drawGroveMineEntrance(add,height){
 const {faceX:start,backX:end,z}=GROVE_MINE_MOUTH,wood=0x61432d,dark=0x191d1a;
 // Short strips follow the same terrain triangulation, including across
 // the doorway. Thin panels have no exposed freestanding rear or roof.
 const n=12,m=8;
 function strip(a,b,c,d,color,offset,thick){
  const mid=(a+b)/2,v=(c+d)/2,y0=height(a,v),y1=height(b,v);
  const slope=(y1-y0)/(b-a),cross=(height(mid,d)-height(mid,c))/(d-c);
  const angle=Math.atan(slope),tilt=-Math.atan(cross/Math.sqrt(1+slope*slope));
  const y=(y0+y1)/2+offset;
  add("box",color,mid,y,v,Math.hypot(b-a,y1-y0)+.012,thick,d-c+.012,0,angle,tilt);
 }
 for(let i=0;i<n;i++){
  const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n;
  for(let j=0;j<m;j++)strip(a,b,z-.55+1.1*j/m,z-.55+1.1*(j+1)/m,dark,.045,.045);
  for(const s of [-1,1])strip(a,b,z+s*.60-.075,z+s*.60+.075,wood,.09,.12);
 }
 for(const a of [start,end-.13])for(let j=0;j<10;j++){
  const c=z-.69+1.38*j/10;strip(a,a+.13,c,c+.138,wood,.10,.13);
 }
 for(const s of [-1,1]){
  const x=start-.24,v=z+s*.86,y=height(x,v);
  add("cylinder",wood,x,y+.32,v,.065,.64,.065);
  add("glow-ball",0xffbd56,x,y+.68,v,.12,.18,.12);
 }
}
