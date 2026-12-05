import {pitAt,pitPoints,cutFloor} from "./custom-mines.js";
export function cutExcavations(data,mines){
 const pits=[...mines];if(!pits.length)return data;
 const {positions,indices}=data,out=[];
 for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,x=(positions[a]+positions[b]+positions[c])/3,z=(positions[a+2]+positions[b+2]+positions[c+2])/3;if(!pits.some(m=>x>m.x&&x<m.x+m.w&&z>m.y&&z<m.y+m.h))out.push(indices[i],indices[i+1],indices[i+2]);}
 return {...data,indices:out};
}
// Exact vertical rock faces: no terrain triangles cross the edge of the excavation.
export function excavationMesh(m,height,x0,z0,x1,z1){
 const data={positions:[],colors:[],uv:[],indices:[]},floor=[.30,.26,.21],wall=[.32,.31,.28];
 const quad=(a,b,c,d,color,flip=false)=>{const n=data.positions.length/3;for(const p of [a,b,c,d]){data.positions.push(...p);data.colors.push(...color);data.uv.push(p[0]*.7,p[2]*.7+p[1]*.7);}data.indices.push(...(flip?[n,n+2,n+1,n+1,n+2,n+3]:[n,n+1,n+2,n+1,n+3,n+2]));};
 const y=m.bottom;
 for(let z=Math.max(m.y,z0);z<Math.min(m.y+m.h,z1+1);z++)for(let x=Math.max(m.x,x0);x<Math.min(m.x+m.w,x1+1);x++){
  const variation=.92+.10*(((x*37+z*23)%7+7)%7)/7,n=m.front?4:1;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=x+i/n,b=z+j/n,d=a+1/n,e=b+1/n,point=(u,v)=>[u,cutFloor(m,u,v),v];quad(point(a,b),point(a,e),point(d,b),point(d,e),floor.map(v=>v*variation));}
  for(const [side,edge] of [[0,z===m.y],[1,x===m.x+m.w-1],[2,z===m.y+m.h-1],[3,x===m.x]])if(edge&&side!==m.openSide){
   for(let k=0;k<4;k++){
    const t=k/4,u=(k+1)/4;
    const [a,b]=side===0?[[x+t,z],[x+u,z]]:side===1?[[x+1,z+t],[x+1,z+u]]:side===2?[[x+u,z+1],[x+t,z+1]]:[[x,z+u],[x,z+t]];
    const ha=height(...a),hb=height(...b);quad([a[0],cutFloor(m,...a),a[1]],[b[0],cutFloor(m,...b),b[1]],[a[0],ha,a[1]],[b[0],hb,b[1]],wall);
   }
  }
 }
 return data;
}
export function drawExcavation(add,m,height){
 const q=pitPoints(m),[dx,dz]=q.dir,sideX=-dz,sideZ=dx,wood=0x775239,base=m.bottom;
 const box=(color,x,y,z,w,h,d)=>add("box",color,x,y,z,dx?d:w,h,dx?w:d);
 // Ladder against the opposite wall from the mine door, extending above the rim.
 const lx=q.ladder.x+.5-dx*.40,lz=q.ladder.y+.5-dz*.40,top=height(q.rim.x+.5,q.rim.y+.5)+.35;
 for(const s of [-1,1])box(wood,lx+sideX*s*.19,(base+top)/2,lz+sideZ*s*.19,.075,top-base,.085);
 for(let y=base+.18;y<top;y+=.23)box(0xc39a63,lx,y,lz,.44,.055,.09);
 // Vertical door sits on the actual cut face, with a timber lintel and stone jambs.
 const x=q.door.x+.5+dx*.46,z=q.door.y+.5+dz*.46;
 box(0x171a18,x,base+.82,z,.76,1.64,.045);
 for(const s of [-1,1])box(wood,x+sideX*s*.43,base+.85,z+sideZ*s*.43,.13,1.70,.18);
 box(wood,x,base+1.72,z,1.0,.18,.22);
 box(0x858076,x-dx*.12,base+.045,z-dz*.12,.94,.09,.25);
}
export function drawMountainMine(add,p,height){
 const {dx,dz,d}=p.devWall,x=p.x+.5+dx*d,z=p.y+.5+dz*d,sx=-dz,sz=dx,y=p.devWall.cut?.bottom??height(x-dx*.22,z-dz*.22),wood=0x674b35;
 const box=(color,a,b,h,w,tall,depth)=>add("box",color,x+dx*a+sx*b,y+h,z+dz*a+sz*b,dx?depth:w,tall,dx?w:depth);
 // Thin upright face at the natural rock wall, rather than a freestanding cave mound.
 box(0x151916,-.07,0,.76,.93,1.52,.10);
 for(const s of [-1,1])box(wood,-.10,s*.53,.80,.17,1.60,.21);
 box(wood,-.10,0,1.62,1.25,.20,.23);
 box(0x8d867a,-.16,0,.035,1.02,.07,.36);
}
