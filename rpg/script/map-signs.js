// Navigation remains in map labels and interaction prompts, not in-world signboards.
// Do not delete saved world edits: suppress authored and previously placed signs in play.
export const isMapSign=o=>o?.type==="sign";
export function stripWorldSignboards(world){
 for(const scene of [world,...Object.values(world.interiors??{})]){
  if(!scene?.objects?.some(isMapSign))continue;
  scene.objects=scene.objects.filter(o=>!isMapSign(o));
  scene.assetRevision=(scene.assetRevision??0)+1;
 }
 return world;
}
