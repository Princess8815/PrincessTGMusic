// A real opening in the outdoor terrain, leading to the existing Willowfin mine.
export const WILLOWFIN_SHAFT_ID="willowfin-shaft";
export const WILLOWFIN_MINE_TARGET="ore-mine-willowfin-mines-1";
export const SHAFT_DEPTH=3.6;
export const isMineShaft=p=>p?.devShaft===true;
export const shaftDirection=r=>[[0,1],[-1,0],[0,-1],[1,0]][((r??0)%4+4)%4];
export function shaftLanding(x,y,r){const [dx,dz]=shaftDirection(r);return {x:x+dx,y:y+dz};}
export function shaftAt(w,x,z){return w.id==="outside"?(w.portals??[]).find(p=>isMineShaft(p)&&Math.floor(x)===p.x&&Math.floor(z)===p.y):null;}
export function shaftOpening(p,x,z){return !!p&&Math.abs(x-p.x-.5)<.25&&Math.abs(z-p.y-.5)<.25;}
export function shaftBlocked(w,x,z,r){
 if(w.id!=="outside")return false;
 return (w.portals??[]).some(p=>isMineShaft(p)&&Math.abs(x-p.x-.5)<.39+r&&Math.abs(z-p.y-.5)<.39+r);
}
// Trim terrain triangles only inside the square aperture, never the banks or neighboring tiles.
// Terrain and path geometry use the same quarter-tile subdivisions.
export function cutShaftTriangles(data,shafts){
 if(!shafts.length)return data;
 const {positions,indices}=data,out=[];
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const x=(positions[a]+positions[b]+positions[c])/3,z=(positions[a+2]+positions[b+2]+positions[c+2])/3;
  if(!shafts.some(p=>shaftOpening(p,x,z)))out.push(indices[i],indices[i+1],indices[i+2]);
 }
 return {...data,indices:out};
}
export function drawMineShaft(add,p,height){
 const x=p.x+.5,z=p.y+.5,base=height(x,z),bottom=base-SHAFT_DEPTH,wood=0x765039,stone=0x70675b;
 const [dx,dz]=shaftDirection(p.devRotation),sx=dz,sz=-dx;
 const box=(color,a,b,y,w,h,d)=>add("box",color,x+sx*a+dx*b,y,z+sz*a+dz*b,dx?d:w,h,dx?w:d);
 // Stone-lined vertical chamber with an open center and dark floor below.
 box(0x191917,0,0,bottom-.08,.85,.16,.85);
 for(const side of [-1,1]){
  box(stone,side*.31,0,(base+bottom)/2,.12,base-bottom,.74);
  box(stone,0,side*.31,(base+bottom)/2,.50,base-bottom,.12);
 }
 // Each edge has a terrain-following timber collar; all four corners remain anchored.
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const a=(i-1.5)*.19;
  const y1=height(x+sx*a+dx*side*.32,z+sz*a+dz*side*.32);
  const y2=height(x+sx*side*.32+dx*a,z+sz*side*.32+dz*a);
  box(wood,a,side*.32,y1+.045,.20,.24,.16);
  box(wood,side*.32,a,y2+.045,.16,.24,.20);
 }
 // Ladder on the wall facing the landing, visible all the way down.
 for(const side of [-1,1])box(0x986a43,side*.15,-.205,(base+bottom)/2+.12,.045,base-bottom+.24,.055);
 for(let y=bottom+.15;y<base+.18;y+=.22)box(0xc39a63,0,-.205,y,.34,.045,.06);
}
export function drawMineShaftExit(add,p,height){
 const x=p.x+.5,z=p.y+.5,y=height(x,z),wood=0x986a43;
 for(const s of [-1,1])add("box",wood,x+s*.19,y+1.25,z,.075,2.5,.08);
 for(let h=.15;h<2.5;h+=.24)add("box",0xc39a63,x,y+h,z,.44,.06,.09);
 add("box",0x544638,x,y+2.45,z,.72,.14,.48);
}
