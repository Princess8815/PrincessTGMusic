// Dedicated inbound bypass to westbound Platform 1 approach. Both tangents run along the rails.
export function willowfinTurnbackLine(inbound,outbound,floor,grade=.11){
 const A=[inbound.x,inbound.z],B=[outbound.x,outbound.z],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],
 east=[B[0]+16,B[1]-12],north=[B[0]+9,B[1]-16];
 const curves=[
  [A,[A[0]+5,A[1]],[A[0]+5,north[1]],north],
  [north,[east[0],north[1]],[east[0]+.65,east[1]-2.6],east],
  [east,[east[0]-1,east[1]+4],[B[0]+8,B[1]], [B[0]+5,B[1]]],
  [[B[0]+5,B[1]],mid([B[0]+5,B[1]],B),mid([B[0]+5,B[1]],B),B],
 ];
 const line=[{...inbound}],metric=[0];
 for(const curve of curves)for(let i=1;i<=32;i++){
  const t=i/32,u=1-t,k=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];
  const x=curve.reduce((n,p,j)=>n+p[0]*k[j],0),z=curve.reduce((n,p,j)=>n+p[1]*k[j],0);
  metric.push(metric.at(-1)+Math.hypot(x-line.at(-1).x,z-line.at(-1).z));line.push({x,z,y:floor(x,z)});
 }
 const end=metric.at(-1);
 for(let i=1;i<line.length;i++)line[i].y=Math.max(line[i].y,line[i-1].y-grade*(metric[i]-metric[i-1]),outbound.y-grade*(end-metric[i]));
 for(let i=line.length-2;i>0;i--)line[i].y=Math.max(line[i].y,line[i+1].y-grade*(metric[i+1]-metric[i]),inbound.y-grade*metric[i]);
 for(let i=1;i<line.length-1;i++)line[i].y=Math.min(inbound.y+grade*metric[i],outbound.y+grade*(end-metric[i]),line[i].y);
 line[line.length-1]={...outbound};return {line,metric};
}
