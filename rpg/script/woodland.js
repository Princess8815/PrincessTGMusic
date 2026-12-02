// Stable, coordinate-seeded woodland distribution. No random rerolls on revisits.
export function treeNoise(x,y,s=0){let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s+1,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export function woodlandSpecies(x,y,terrain,nearWater,distance,forest=false){
 if(!["G","L","%"].includes(terrain))return null;
 const density=forest?.19:terrain==="%"?.065:.045;
 const patch=(Math.sin(x*.14+y*.09)+Math.cos(y*.16-x*.07))*.022;
 if(treeNoise(x,y,1)>density+patch)return null;
 const v=treeNoise(x,y,2);
 if(nearWater&&v<.65)return "willow";
 return v<.65?"regular":"oak";
}
export function scatterHomeTrees(world){
 const reserved=[...world.objects,...world.portals,...world.enemySpawns,world.spawn];
 const farm=world.regions.find(r=>r.id==="farm");
 const rows=world.tiles.map(r=>r.split(""));
 // Normalize authored trees too, including admin placements and old map tiles.
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){
  const t=world.treeByTile[rows[y][x]];if(!t||["regular","oak","stick"].includes(t.id))continue;
  const water=[-2,-1,1,2].some(d=>rows[y+d]?.[x]==="W"||rows[y]?.[x+d]==="W");
  if(t.id!=="willow"||!water)rows[y][x]=treeNoise(x,y,3)<.65?"T":"O";
 }
 for(let y=1;y<world.height-1;y++)for(let x=1;x<world.width-1;x++){
  if(world.cloverFarm&&x>=world.cloverFarm.x&&x<world.cloverFarm.x+world.cloverFarm.width&&y>=world.cloverFarm.y&&y<world.cloverFarm.y+world.cloverFarm.height)continue;
  if(farm&&x>=farm.startX&&x<farm.endX&&y>=farm.startY&&y<farm.endY)continue;
  if(!["G","L","%"].includes(rows[y][x]))continue;
  if(reserved.some(o=>Math.abs(o.x-x)<=1&&Math.abs(o.y-y)<=1))continue;
  if(world.buildings.some(o=>x>=o.x-1&&x<=o.x+o.width&&y>=o.y-1&&y<=o.y+o.height))continue;
  if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>["P","B","?","!","|"].includes(rows[y+dy]?.[x+dx])))continue;
  const region=world.regions.find(r=>x>=r.startX&&x<r.endX&&y>=r.startY&&y<r.endY);
  if(region&&[region.startX,region.endX-1].includes(x)||region&&[region.startY,region.endY-1].includes(y))continue;
  if(region?.id==="mines")continue;
  if(region?.id==="village"&&x>=world.legacyOffsetX+3&&x<=world.legacyOffsetX+7&&y>=farm.endY+3&&y<=farm.endY+7)continue;
  const water=[-2,-1,0,1,2].some(d=>rows[y+d]?.[x]==="W"||rows[y]?.[x+d]==="W");
  const id=woodlandSpecies(x,y,rows[y][x],water,region?.id==="fernwood"?5:region?.id==="moonmere"?4:1,region?.id==="fernwood");
  if(id&&world.treeTypes[id])rows[y][x]=world.treeTypes[id].tile;
 }
 world.tiles=rows.map(r=>r.join(""));
}
