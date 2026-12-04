// A tree needs a real patch of dry, reasonably level soil supporting its
// entire root footprint. Use the final terrain, not the tile's biome label.
export function treePlacementAllowed(w,x,z,ground){
 if(w.id!=="outside")return true;
 const cx=x+.5,cz=z+.5,key=x+","+z;
 if(w.farmTerrain?.has(key)||w.combatTerrain?.has(key))return false;
 if((w.assetTerrainBuildings??w.buildings)?.some(b=>cx>=b.x-.35&&cx<=b.x+(b.width??1)+.35&&cz>=b.y-.35&&cz<=b.y+(b.height??1)+.35))return false;
 for(const l of w.escapeLadders??[]){
  const dx=l.landingX-l.x,dz=l.landingZ-l.z,len=dx*dx+dz*dz;
  const u=Math.max(0,Math.min(1,((cx-l.x)*dx+(cz-l.z)*dz)/(len||1)));
  if(Math.hypot(cx-l.x-dx*u,cz-l.z-dz*u)<1.05)return false;
 }
 const h=ground(cx,cz);
 if(!Number.isFinite(h))return false;
 const water=w.waterModel?.sample(cx,cz);
 if(water?.edge>=-.12)return false;
 // Eight root probes catch cliff edges as well as steep slopes through
 // the trunk; the wider probes prevent trees hanging over a precipice.
 for(let i=0;i<8;i++){
  const angle=i*Math.PI/4,dx=Math.cos(angle),dz=Math.sin(angle);
  for(const r of [.32,.65]){
   const a=cx+dx*r,b=cz+dz*r,y=ground(a,b),s=w.waterModel?.sample(a,b);
   if(!Number.isFinite(y)||Math.abs(y-h)>r*.65||s?.edge>=0)return false;
  }
 }
 return true;
}
// Remove invalid authored trees from both the live map and regeneration
// snapshot, so their invisible collision and woodcutting targets disappear.
export function pruneUnsafeTrees(w,ground){
 if(w.id!=="outside"||!w.trees)return 0;
 const removed=[];
 for(const [key,t] of w.trees){
  if(t.type==="stick")continue;
  if(!treePlacementAllowed(w,t.x,t.y,ground))removed.push([key,t]);
 }
 const rows=new Map();
 for(const [key,t] of removed){
  if(!rows.has(t.y))rows.set(t.y,w.tiles[t.y].split(""));
  const row=rows.get(t.y);
  if(w.treeByTile?.[row[t.x]])row[t.x]="G";
  w.trees.delete(key);w.resourceOriginal?.trees?.delete(key);
 }
 for(const [z,row] of rows){
  w.tiles[z]=row.join("");
  if(w.resourceOriginal?.tiles?.[z]){
   const old=w.resourceOriginal.tiles[z].split("");
   for(const [,t] of removed)if(t.y===z&&w.treeByTile?.[old[t.x]])old[t.x]="G";
   w.resourceOriginal.tiles[z]=old.join("");
  }
 }
 return removed.length;
}
