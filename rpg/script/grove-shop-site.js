// Roadside collectible storefront. Merchant interaction is on the grass
// in front of the door; the building itself is solid, not a portal.
export function groveShopSite(o){
 return {x:o.x+1,z:o.y-1.15,width:1.9,depth:1.8};
}
export function groveShopBlocked(w,x,z,r=0){
 if(w.id!=="outside")return false;
 const o=w.objects?.find(o=>o.id==="gilded-grove-merchant"&&!o.collected);
 if(!o)return false;
 const s=groveShopSite(o);
 return Math.abs(x-s.x)<s.width/2+r&&Math.abs(z-s.z)<s.depth/2+r;
}
export function clearGroveShopSite(w){
 const o=w.objects?.find(o=>o.id==="gilded-grove-merchant");
 if(!o)return;
 // Preserve the road and water. Clear only natural resources from the
 // storefront footprint and its immediate entrance apron.
 for(let z=o.y-3;z<=o.y;z++)for(let x=o.x;x<=o.x+1;x++){
  const key=x+","+z,row=w.tiles?.[z],t=row?.[x];
  if(!w.treeByTile?.[t]&&!w.rockByTile?.[t])continue;
  w.tiles[z]=row.slice(0,x)+"G"+row.slice(x+1);
  w.trees?.delete(key);w.rocks?.delete(key);
  w.resourceOriginal?.trees?.delete(key);w.resourceOriginal?.rocks?.delete(key);
  const old=w.resourceOriginal?.tiles?.[z];
  if(old&&(w.treeByTile?.[old[x]]||w.rockByTile?.[old[x]]))w.resourceOriginal.tiles[z]=old.slice(0,x)+"G"+old.slice(x+1);
 }
}
export function groveShopFoundation(o,ground){
 const s=groveShopSite(o),corners=[];
 for(const dx of [-s.width/2,s.width/2])for(const dz of [-s.depth/2,s.depth/2]){
  const x=s.x+dx,z=s.z+dz;corners.push({x,z,y:ground(x,z)});
 }
 return {...s,base:Math.max(...corners.map(c=>c.y),ground(s.x,s.z)),corners};
}
export function groveShopMembershipAllowed(player){return player?.paidMembership===true;}
