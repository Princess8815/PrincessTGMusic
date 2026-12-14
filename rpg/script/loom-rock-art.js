// Matching top polygons for foot support and the flat landing surfaces.
const corners=[[.13,.23,.18,.15],[.29,.12,.25,.17],[.16,.27,.10,.28],[.24,.17,.24,.12],[.19,.11,.30,.22]];
const variant=i=>i%corners.length;
const edge=i=>{const [a,b,c,d]=corners[variant(i)].map(n=>n*.49);return [[a-.5,-.5],[.5-b,-.5],[.5,b-.5],[.5,.5-c],[.5-c,.5],[d-.5,.5],[-.5,.5-d],[-.5,a-.5]];};
const outlines=corners.map((_,i)=>edge(i));
export function loomRockSupported(i,x,z,w,d){
 if(x<0||z<0||x>w||z>d)return false;
 const xx=x/w-.5,zz=z/d-.5,outline=outlines[variant(i)];
 return outline.every(([a,b],j)=>{const [c,h]=outline[(j+1)%outline.length];return (c-a)*(zz-b)-(h-b)*(xx-a)>=-1e-8;});
}
export function loomRockGeometries(T){
 const out={};
 for(let i=0;i<outlines.length;i++){
  const line=outlines[i],offset=[-.08,.11,-.12,.05,.07][i],skew=[.12,-.08,.10,-.09,.04][i];
  const layers=[line.map(([x,z])=>[x,0,z]),line.map(([x,z],j)=>[x*(.83+.13*Math.cos(j*2.7+i))+offset*.31,-.18-.06*(j%3),z*(.86+.12*Math.sin(j*2.4+i))+skew*.25]),line.map(([x,z],j)=>[x*(.40+.13*Math.sin(j*3+i))+offset,-.56-.11*Math.sin(j*2.31+i),z*(.42+.16*Math.cos(j*2.3+i))+skew])];
  const mesh=(name,tris)=>{const pts=tris.flat(),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[x+.5,z-y*.53+.5]),2));g.computeVertexNormals();out['loom-rock-'+name+'-'+i]=g;};
  mesh('cap',line.map((_,j)=>[[0,0,0],layers[0][(j+1)%8],layers[0][j]]));
  for(let level=0;level<2;level++){const hi=layers[level],lo=layers[level+1];mesh(level?'ridge':'shoulder',line.flatMap((_,j)=>{const k=(j+1)%8;return j%2?[[hi[j],hi[k],lo[j]],[hi[k],lo[k],lo[j]]]:[[hi[j],hi[k],lo[k]],[hi[j],lo[k],lo[j]]];}));}
  const bottom=[offset*1.15,-1,skew*1.13];mesh('root',line.map((_,j)=>[layers[2][j],layers[2][(j+1)%8],bottom]));
 }
 return out;
}
export function drawLoomRock(add,i,l,t,w,d){
 const n=variant(i),x=l+w/2,z=t+d/2,h=Math.min(3.7,.55+(w+d)*.203+(i%4)*.18);
 const caps=[0x8c899c,0x858496,0x9e96a6,0x9592ab,0x8e8b9e],shoulders=[0x635b74,0x64617d,0x74697d,0x716883,0x676379],ridges=[0x4e4966,0x4b506c,0x635469,0x56506f,0x4e5067];
 for(const [layer,col] of [['cap',caps[n]],['shoulder',shoulders[n]],['ridge',ridges[n]],['root',0x3f3c59]])add('loom-rock-'+layer+'-'+n,col,x,0,z,w,h,d);
 for(let j=0;j<3;j++){
  const a=(i*2.39+j*2.22),rr=.48+j*.055,s=.15+j*.045;
  add('rock',j%2?0x807295:0x53516c,x+Math.cos(a)*w*rr,-h*(.43+j*.19),z+Math.sin(a)*d*rr,s*(1+j*.52),s*(1.4+j*.48),s*1.1,a,a*.3);
 }
}
