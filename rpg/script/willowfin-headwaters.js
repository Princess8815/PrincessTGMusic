// A fixed, gently meandering headwater through the former north fields.
// Coordinates are global outdoor tiles; nothing depends on streamed chunks.
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
export const SPRING={x:47.5,z:9.3,rx:1.8,rz:1.12};
const bends=[[9.3,47.5,1.0],[10.5,48.5,1.15],[13,48.5,1.15],[15.7,50.3,1.2],[17.2,49.9,1.35],[19,47.5,1.35],[21,47.5,1.35],[23.5,44.5,1.5],[28,44.5,1.5],[38,44.5,1.5]];
function profile(z){
 for(let i=1;i<bends.length;i++){
  const [az,ax,aw]=bends[i-1],[bz,bx,bw]=bends[i];
  if(z<=bz){const t=clamp((z-az)/(bz-az)),q=smooth(t);return {x:mix(ax,bx,q),width:mix(aw,bw,q),dx:(bx-ax)*6*t*(1-t)/(bz-az)};}
 }
 return {x:44.5,width:1.5,dx:0};
}
export function headwaterContour(x,z){
 if(x<40||x>54||z<5||z>38)return -Infinity;
 const p=profile(z),river=z>=SPRING.z?Math.min(p.width-Math.abs(x-p.x),38-z):-Infinity;
 const pool=(1-Math.hypot((x-SPRING.x)/SPRING.rx,(z-SPRING.z)/SPRING.rz))*1.75;
 return Math.max(river,pool);
}
// Keep original road tiles as bridges where the river intersects them. Never
// modify a service, entrance, building or player-owned parcel.
export function installWillowfinHeadwaters(w){
 const updates=[],rows=w.tiles.map(r=>r.split(""));
 const blocked=(x,z)=>{const pad=z>=23&&x>=43&&x<=45?0:1;return w.buildings?.some(b=>x>=b.x-pad&&x<b.x+(b.width??1)+pad&&z>=b.y-pad&&z<b.y+(b.height??1)+pad)||[...(w.portals??[]),...(w.objects??[]),...(w.enemySpawns??[])].some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===z)||w.farmTerrain?.has(x+","+z)||w.combatTerrain?.has(x+","+z);};
 for(let z=6;z<=30;z++)for(let x=43;x<=52;x++){
  if(headwaterContour(x+.5,z+.5)<0)continue;
  const t=rows[z]?.[x];
  if(!t||(!["G","L","T","O","S","R","@","%","W","P","B"].includes(t)&&!w.treeByTile?.[t]&&!w.rockByTile?.[t])||blocked(x,z))return false;
  updates.push([x,z,t==="P"||t==="B"?"B":"W"]);
 }
 for(const [x,z,t] of updates){rows[z][x]=t;const k=x+","+z;w.trees?.delete(k);w.rocks?.delete(k);w.resourceOriginal?.trees?.delete(k);w.resourceOriginal?.rocks?.delete(k);}
 w.tiles=rows.map(r=>r.join(""));w.willowfinHeadwaters=true;return true;
}
export function willowfinHeadwaterWater(centerHeight){
 let datum;
 const slope=.032;
 const level=z=>{
  // Use bank heights at every road crossing so the new water never meets
  // the walkable deck. The spring rises gently above the downstream river.
  datum??=Math.min(
   ...[33,34].flatMap(j=>[centerHeight(42,j),centerHeight(46,j)]).map(h=>h-.95),
   ...[[48,11],[47,20]].flatMap(([x,j])=>[centerHeight(x-2,j),centerHeight(x+2,j)].map(h=>h-.85-slope*(34-j))),
   centerHeight(47,9)-.45-slope*(34-9)
  );
  return datum+slope*(34-Math.max(SPRING.z,z));
 };
 return (x,z,s)=>{
  const edge=headwaterContour(x,z),h=level(z);
  // Match the existing waterfall inlet at its own upstream datum. Do not
  // blend back UP to the old, higher bridge water on the downstream side.
  // Beyond the crossing keep the native shoreline and rescue ladder bank.
  if(z>=36.5){
   if(z>41.5||x<42.5||x>46.5||!s)return s;
   const q=smooth((z-36.5)/1.25),contour=mix(edge===-Infinity?s.edge:edge,s.edge,q);
   return {...s,edge:contour,height:Math.min(s.height,h),flowX:0,flowZ:1,speed:.43,headwater:true,forcedChannel:z<=37.75&&contour>=0};
  }
  if(edge<-.65)return s;
  const p=profile(z),pool=z<10.5;
  const len=Math.hypot(p.dx,1),depth=mix(.055,.68,smooth(Math.max(0,edge)/.55));
  return {...s,edge,height:h,depth,flowX:pool?0:p.dx/len,flowZ:pool?.3:1/len,speed:pool?.11:.43,stream:!pool,ocean:false,headwater:true,forcedChannel:edge>=0,bridgeCrossing:1};
 };
}
// Small stones at the spring's upstream rim, grounded to the same terrain.
export function drawWillowfinSpring(add,height){
 for(let i=0;i<9;i++){
  const a=Math.PI*(1.08+i*.105),x=SPRING.x+Math.cos(a)*1.77,z=SPRING.z+Math.sin(a)*SPRING.rz;
  const size=.26+.16*(.5+.5*Math.sin(i*3.7));
  add("rock",i%2?0x85877b:0x74796e,x,height(x,z)+size*.26,z,size*1.45,size,size*1.15,i*.71);
 }
}
