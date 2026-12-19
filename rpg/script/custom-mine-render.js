import {roomCode,ROOM_WALLS} from "./room-terrain.js";
import {pitAt,pitPoints,pitLadderGeometry,cutFloor,pitRimPoint} from "./custom-mines.js";
export function cutExcavations(data,mines){
 const pits=[...mines];if(!pits.length)return data;
 const {positions,indices}=data,out=[];
 for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,x=(positions[a]+positions[b]+positions[c])/3,z=(positions[a+2]+positions[b+2]+positions[c+2])/3;if(!pits.some(m=>x>m.x&&x<m.x+m.w&&z>m.y&&z<m.y+m.h))out.push(indices[i],indices[i+1],indices[i+2]);}
 const warped=positions.slice();
 for(let i=0;i<warped.length;i+=3){const x=warped[i],z=warped[i+2];for(const m of pits){if(m.id!=="custom-excavation"||x<m.x||z<m.y||x>m.x+m.w||z>m.y+m.h)continue;if(x!==m.x&&x!==m.x+m.w&&z!==m.y&&z!==m.y+m.h)continue;const [a,b]=pitRimPoint(m,x,z);warped[i]=a;warped[i+2]=b;break;}}
 return {...data,positions:warped,indices:out};
}
// Exact vertical rock faces: no terrain triangles cross the edge of the excavation.
export function excavationMesh(m,height,x0,z0,x1,z1){
 const data={positions:[],colors:[],uv:[],indices:[]},floor=[.30,.26,.21],wall=[.32,.31,.28];
 const quad=(a,b,c,d,color,flip=false)=>{const n=data.positions.length/3;for(const p of [a,b,c,d]){data.positions.push(...p);data.colors.push(...color);data.uv.push(p[0]*.7,p[2]*.7+p[1]*.7);}data.indices.push(...(flip?[n,n+2,n+1,n+1,n+2,n+3]:[n,n+1,n+2,n+1,n+3,n+2]));};
 const y=m.bottom;
 for(let z=Math.max(m.y,z0);z<Math.min(m.y+m.h,z1+1);z++)for(let x=Math.max(m.x,x0);x<Math.min(m.x+m.w,x1+1);x++){
  const variation=.92+.10*(((x*37+z*23)%7+7)%7)/7,n=4;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=x+i/n,b=z+j/n,d=a+1/n,e=b+1/n,point=(u,v)=>{const [a,b]=pitRimPoint(m,u,v);return [a,cutFloor(m,u,v),b];};quad(point(a,b),point(a,e),point(d,b),point(d,e),floor.map(v=>v*variation));}
  for(const [side,edge] of [[0,z===m.y],[1,x===m.x+m.w-1],[2,z===m.y+m.h-1],[3,x===m.x]])if(edge&&side!==m.openSide){
   for(let k=0;k<4;k++){
    const t=k/4,u=(k+1)/4;
    const [a,b]=side===0?[[x+t,z],[x+u,z]]:side===1?[[x+1,z+t],[x+1,z+u]]:side===2?[[x+u,z+1],[x+t,z+1]]:[[x,z+u],[x,z+t]];
    const ha=height(...a),hb=height(...b),aa=pitRimPoint(m,...a),bb=pitRimPoint(m,...b),lowerA=cutFloor(m,...a),lowerB=cutFloor(m,...b);
    // Rock strata bulge inward slightly beneath the irregular rim; keep the door and ladder clear.
    const q=m.id==="custom-excavation"?pitPoints(m):null,cx=(aa[0]+bb[0])/2,cz=(aa[1]+bb[1])/2;
    const normal=[[0,1],[-1,0],[0,-1],[1,0]][side],bulge=(raw,p)=>{const [x,z]=raw,edge=side%2?z-m.y:x-m.x,length=side%2?m.h:m.w,corner=Math.min(1,Math.max(0,Math.min(edge,length-edge)*4)),clear=q?Math.min(1,Math.max(0,(Math.min(...[q.door,q.ladder].map(d=>Math.hypot(x-d.x-.5,z-d.y-.5)))-.85)*4)):1;return corner*clear*(.045+.035*Math.sin(p[0]*9+p[1]*5));};
    let prevA=[aa[0],lowerA,aa[1]],prevB=[bb[0],lowerB,bb[1]];
    for(let l=1;l<=4;l++){const t=l/4,f=Math.sin(Math.PI*t),pa=[aa[0]+normal[0]*bulge(a,aa)*f,lowerA+(ha-lowerA)*t,aa[1]+normal[1]*bulge(a,aa)*f],pb=[bb[0]+normal[0]*bulge(b,bb)*f,lowerB+(hb-lowerB)*t,bb[1]+normal[1]*bulge(b,bb)*f],shade=.80+.18*t+.10*Math.sin(cx*5+cz*7+l*1.5);quad(prevA,prevB,pa,pb,wall.map(v=>v*shade));prevA=pa;prevB=pb;}
   }
  }
 }
 return data;
}
export function drawExcavation(add,m,height){
 const q=pitPoints(m),[dx,dz]=q.dir,sideX=-dz,sideZ=dx,wood=0x775239,base=m.bottom;
 const box=(color,x,y,z,w,h,d)=>add("box",color,x,y,z,dx?d:w,h,dx?w:d);
 // Ladder against the opposite wall from the mine door, extending above the rim.
 const {x:lx,z:lz}=pitLadderGeometry(m),top=height(q.rim.x+.5,q.rim.y+.5)+.35;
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

// Continuous cave roof and rock faces share boundary vertices across chunks.
const caveNoise=(x,z)=>.55*Math.sin(x*1.83+z*.73)+.28*Math.sin(x*3.71-z*2.41)+.17*Math.sin(x*7.3+z*5.1);
export const caveRoofHeight=(x,z)=>4.6+.28*caveNoise(x,z);
export function caveShellMesh(w,height,x0,z0,x1,z1){
 const mesh=()=>({positions:[],colors:[],uv:[],indices:[]}),walls=mesh(),ceiling=mesh();
 const quad=(data,a,b,c,d,col,flip=false)=>{const n=data.positions.length/3;for(const p of [a,b,c,d]){data.positions.push(...p);data.colors.push(...col);data.uv.push(p[0]*.65+p[1]*.47,p[2]*.65+p[1]*.41);}data.indices.push(...(flip?[n,n+2,n+1,n+1,n+2,n+3]:[n,n+1,n+2,n+1,n+3,n+2]));};
 const open=(x,z)=>!!w.tiles[z]?.[x]&&(w.tiles[z][x]!=="#"||!!w.deepMineFloor&&(z===w.deepGateY||z===w.deepArena?.exitGateY)&&Math.abs(x-12)<=1);
 for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){if(!open(x,z))continue;
  const roof=(a,b)=>[a,height(a,b)+caveRoofHeight(a,b),b];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const a=x+i/4,b=z+j/4,d=a+.25,e=b+.25,v=.72+.18*caveNoise(a,b);quad(ceiling,roof(a,b),roof(a,e),roof(d,b),roof(d,e),[.25*v,.235*v,.21*v],true);}
  for(const [side,dx,dz] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]]){
   if(open(x+dx,z+dz))continue;const material=ROOM_WALLS[roomCode(w,x+dx,z+dz)];
   const point=(t,h)=>{const a=side===0?x+t:side===1?x+1:side===2?x+1-t:x,b=side===0?z:side===1?z+t:side===2?z+1:z+1-t,offset=Math.sin(h*Math.PI)*Math.sin(Math.PI*t)*(.07+.06*caveNoise(a+h*2,b-h*2));return [a+dx*offset,height(a,b)+caveRoofHeight(a,b)*h,b+dz*offset];};
   for(let i=0;i<4;i++)for(let j=0;j<5;j++){const t=i/4,u=(i+1)/4,h=j/5,k=(j+1)/5,v=.73+.15*caveNoise(x+i*.25,z+j*.31)+.06*Math.sin(j*2.3+x*.7);quad(walls,point(t,h),point(u,h),point(t,k),point(u,k),material?[(material.color>>16&255)/255*v,(material.color>>8&255)/255*v,(material.color&255)/255*v]:[.32*v,.30*v,.265*v]);}
  }
 }
 return {walls,ceiling};
}
export function drawCaveExit(add,p,height){
 const {dx,dz}=p.caveExit??{dx:0,dz:1},x=p.x+.5+dx*.49,z=p.y+.5+dz*.49,y=height(p.x+.5,p.y+.5),sx=-dz,sz=dx;
 const box=(col,a,h,width,tall,depth)=>add("box",col,x+sx*a-dx*.015,y+h,z+sz*a-dz*.015,dx?depth:width,tall,dx?width:depth);
 box(0x101311,0,.86,.78,1.72,.14);
 for(const s of [-1,1])box(0x68503b,s*.45,.89,.16,1.78,.23);
 box(0x6d5640,0,1.80,1.05,.19,.25);
 // Irregular stones frame the recess without standing out into the corridor.
 for(const s of [-1,1])for(let i=0;i<3;i++)add("rock",i%2?0x777064:0x57524a,x+sx*s*(.53+.025*i),y+.25+i*.55,z+sz*s*(.53+.025*i),dx?.23:.22,.48,dx?.22:.23,i*.7);
}
