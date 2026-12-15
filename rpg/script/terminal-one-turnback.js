// A single-track balloon loop east of Willowfin Central. The curved return leg rejoins the same turnout westbound.
const CURVES=[
 [[0,0],[3.5,0],[7.5,0],[10,0]],
 [[10,0],[14,0],[17,-3],[17,-7]],
 [[17,-7],[17,-11],[14,-14],[10,-14]],
 [[10,-14],[6,-14],[4.5,-10],[4.5,-7]],
 [[4.5,-7],[4.5,-2.8],[3.2,0],[0,0]],
];
export function willowfinTurnbackLine(anchor,floor,grade=.11){
 const line=[{...anchor}],metric=[0];
 for(const curve of CURVES)for(let i=1;i<=16;i++){
  const t=i/16,u=1-t,k=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];
  const x=anchor.x+curve.reduce((n,p,j)=>n+p[0]*k[j],0),z=anchor.z+curve.reduce((n,p,j)=>n+p[1]*k[j],0);
  metric.push(metric.at(-1)+Math.hypot(x-line.at(-1).x,z-line.at(-1).z));line.push({x,z,y:floor(x,z)});
 }
 for(let i=1;i<line.length;i++)line[i].y=Math.max(line[i].y,line[i-1].y-grade*(metric[i]-metric[i-1]));
 for(let i=line.length-2;i>=0;i--)line[i].y=Math.max(line[i].y,line[i+1].y-grade*(metric[i+1]-metric[i]));
 for(let i=0;i<line.length;i++)line[i].y=Math.min(anchor.y+grade*Math.min(metric[i],metric.at(-1)-metric[i]),line[i].y);
 line.at(-1).y=anchor.y;return {line,metric};
}
