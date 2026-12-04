// Grades are rise/run on the same visual surface used by the renderer.
export const WALK_GRADE=.72,SLIDE_GRADE=1.0;
export function slopeMotion(gradient,dx,dy){
 const {dx:gx,dz:gy,grade}=gradient;
 if(grade>=SLIDE_GRADE){const force=Math.min(1.9,.55+(grade-SLIDE_GRADE)*.65);return {dx:-gx/grade*force,dy:-gy/grade*force,sliding:true};}
 const rise=dx*gx+dy*gy;
 if(rise>WALK_GRADE)return {dx:0,dy:0,sliding:false};
 const factor=rise>0?1-rise*.55:Math.min(1.22,1-rise*.22);
 return {dx:dx*factor,dy:dy*factor,sliding:false};
}
export function uphillAllowed(height,x,y,nx,ny,tile){const run=Math.hypot(nx-x,ny-y)/tile;return !run||(height(nx/tile,ny/tile)-height(x/tile,y/tile))/run<=WALK_GRADE+.06;}
