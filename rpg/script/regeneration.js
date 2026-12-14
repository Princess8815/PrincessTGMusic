import {regenerateSecretSkilling} from "./secret-skilling.js";
// Reset renewable outdoor resources at the next 6 AM; never change the farm.
export function regenerateResources(world){
 regenerateSecretSkilling(world);
 const streamed=world.streamTreeDamage; if(streamed){const drops=new Set([...streamed.keys()].map(k=>"tree-drop-"+k.replace(",","-")));world.objects=world.objects.filter(o=>!drops.has(o.id));streamed.clear();}
 const streamedRocks=world.streamRockDamage;if(streamedRocks){const drops=new Set([...streamedRocks.keys()].map(k=>"rock-drop-"+k.replace(",","-")));world.objects=world.objects.filter(o=>!drops.has(o.id));streamedRocks.clear();}
 for(const d of Object.values(world.interiors??{}))if(d.mine&&d.originalMineTiles){d.tiles=[...d.originalMineTiles];d.rocks=new Map([...d.originalMineRocks].map(([k,v])=>[k,{...v}]));d.objects=d.objects.filter(o=>!o.id.startsWith("rock-drop-"));}
 const originals=world.resourceOriginal;if(!originals)return;
 const farm=world.regions.find(r=>r.id==="farm");
 const outsideFarm=r=>!(r.x>=farm.startX&&r.x<farm.endX&&r.y>=farm.startY&&r.y<farm.endY);
 const reset=new Set();
 for(const type of ["trees","rocks"])for(const [key,original] of originals[type]){
  if(!outsideFarm(original))continue;
  const existing=world[type].get(key);
  if(existing){existing.remaining=existing.maxHardness;continue;}
  world[type].set(key,{...original});const row=world.tiles[original.y];world.tiles[original.y]=row.slice(0,original.x)+originals.tiles[original.y][original.x]+row.slice(original.x+1);
  reset.add((type==="trees"?"tree-drop-":"rock-drop-")+original.x+"-"+original.y);
 }
 world.objects=world.objects.filter(o=>!reset.has(o.id));
}
