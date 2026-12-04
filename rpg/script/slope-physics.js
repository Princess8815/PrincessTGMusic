// Grades are rise/run on the same visual surface used by the renderer.
export const WALK_GRADE=.72,SLIDE_GRADE=1.0;
export function slopeMotion(gradient,dx,dy){
 const {dx:gx,dz:gy,grade}=gradient;
 if(grade>=SLIDE_GRADE){
  // Keep lateral steering on a slope, but never add an uphill component.
  // Bounded velocity prevents alternating huge drops and airborne frames.
  const nx=gx/grade,ny=gy/grade,along=dx*nx+dy*ny,tx=dx-along*nx,ty=dy-along*ny;
  const force=Math.min(1.10,.42+(grade-SLIDE_GRADE)*.32);
  return {dx:-nx*force+tx*.70,dy:-ny*force+ty*.70,sliding:true};
 }
 const rise=dx*gx+dy*gy;
 if(rise>WALK_GRADE)return {dx:0,dy:0,sliding:false};
 const factor=rise>0?1-rise*.55:Math.min(1.22,1-rise*.22);
 return {dx:dx*factor,dy:dy*factor,sliding:false};
}
export function uphillAllowed(height,x,y,nx,ny,tile){const run=Math.hypot(nx-x,ny-y)/tile;return !run||(height(nx/tile,ny/tile)-height(x/tile,y/tile))/run<=WALK_GRADE+.06;}
