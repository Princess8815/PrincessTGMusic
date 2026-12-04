// Fixed one-way escape ladders. Coordinates are continuous global tiles.
export const ESCAPE_LADDERS=[Object.freeze({id:"willowfin-falls-west",x:41.65,z:39.0,topX:38.5,topZ:40.5,label:"Climb escape ladder"})];
const dryTile=(w,x,z)=>!["W","B","|","!","?","#","H","F","J","b",null,undefined].includes(w.visualTile?.(Math.floor(x),Math.floor(z))??w.tiles?.[Math.floor(z)]?.[Math.floor(x)]);
function dry(w,x,z){
 if(!dryTile(w,x,z))return false;
 const s=w.waterModel?.sample(x,z);return !(s?.edge>=0);
}
export function ladderNear(w,p,access=()=>true){
 if(w.id!=="outside"||p.mount||p.jumpActive)return null;
 const x=p.x/w.tileSize,z=p.y/w.tileSize;
 for(const l of ESCAPE_LADDERS){
  if(Math.hypot(x-l.x,z-l.z)>1.65)continue;
  // Reach only the bottom of the ladder from its own dry bank.
  let clear=true;
  for(let i=0;i<=10;i++){const a=x+(l.x-x)*i/10,b=z+(l.z-z)*i/10;
   if(!dry(w,a,b)||!access(a*w.tileSize,b*w.tileSize)){clear=false;break;}
  }
  if(clear)return l;
 }
 return null;
}
export function ladderDestination(w,p,l,occupy,access,height,grade){
 if(ladderNear(w,p,access)!==l)return null;
 const t=w.tileSize,x=l.topX*t,y=l.topZ*t;
 if(!dry(w,l.topX,l.topZ)||!occupy(x,y)||!access(x,y)||grade(l.topX,l.topZ)>.65)return null;
 // Verify the actual span never crosses water or a restricted boundary.
 for(let i=0;i<=24;i++){const a=l.x+(l.topX-l.x)*i/24,b=l.z+(l.topZ-l.z)*i/24;
  if(!dry(w,a,b)||!access(a*t,b*t))return null;
 }
 // Existing dry road must have an onward walkable exit.
 if(![-.5,.5].some(d=>dry(w,l.topX+d,l.topZ)&&occupy(x+d*t,y)&&access(x+d*t,y)&&Math.abs(height(l.topX+d,l.topZ)-height(l.topX,l.topZ))<=.36))return null;
 return {x,y};
}
export function drawEscapeLadder(add,l,height){
 const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
 const nx=-uz,nz=ux,yaw=Math.atan2(ux,uz);
 const count=Math.max(10,Math.ceil(len/.23));
 const foot=height(l.x,l.z)+.14,top=height(l.topX,l.topZ)+.11;
 const point=t=>{const x=l.x+dx*t,z=l.z+dz*t;return {x,z,y:Math.max(foot+(top-foot)*t,height(x,z)+.12)};};
 for(let i=0;i<count;i++){
  const a=point(i/count),b=point((i+1)/count),run=len/count,rise=b.y-a.y;
  // Match XYZ Euler order: Rx * Ry maps local Z onto the rail vector.
  const ry=Math.atan2(b.x-a.x,Math.hypot(b.z-a.z,rise)),rx=Math.atan2(-rise,b.z-a.z);
  for(const s of [-1,1])add("box",0x765032,(a.x+b.x)/2+nx*s*.32,(a.y+b.y)/2,(a.z+b.z)/2+nz*s*.32,.10,.12,Math.hypot(run,rise)+.025,ry,0,rx);
  add("box",i%2?0xc09a60:0xb58a50,a.x,a.y+.04,a.z,.73,.085,.12,yaw);
 }
 for(const s of [-1,1])add("box",0x765032,l.topX+nx*s*.32,top+.34,l.topZ+nz*s*.32,.09,.68,.09);
 // Small golden marker at the foot, visible against shaded rock.
 add("box",0xa47a3c,l.x,foot+.30,l.z,.80,.17,.10,yaw);
}
