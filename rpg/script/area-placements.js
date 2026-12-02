export const MAX_PLACEMENTS=150;
export function areasOf(world){return [...world.regions.map(r=>({id:r.id,name:r.name,scene:world,x:r.startX??0,y:r.startY,width:r.endX-(r.startX??0),height:r.endY-r.startY,outside:true})),...Object.values(world.interiors??{}).map(s=>({id:s.id,name:s.name,scene:s,x:0,y:0,width:s.width,height:s.height,outside:false}))];}
export function placementReason(world,area,p,entries=[]){
 if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x>=area.width||p.y>=area.height)return "Outside area.";
 if(!["enemy","item","chest","tree","rock"].includes(p.kind))return "Invalid placement type.";
 const resource=p.kind==="tree"||p.kind==="rock",s=area.scene,x=p.x+area.x,y=p.y+area.y,tile=s.tiles[y]?.[x];
 if(resource&&!area.outside)return "Trees and rocks belong outdoors.";
 if(!(area.outside?["G","L"].includes(tile):tile==="."))return "Choose an open "+(resource?"grass":"ground")+" tile.";
 if(resource&&(p.x===0||p.y===0||p.x===area.width-1||p.y===area.height-1))return "Keep region borders open.";
 if(s.spawn&&s.spawn.x===x&&s.spawn.y===y)return "Protected spawn.";
 if((s.portals??[]).some(o=>Math.abs(o.x-x)<=1&&Math.abs(o.y-y)<=1))return "Keep entrances clear.";
 if((s.furniture??[]).some(o=>x>=o.x&&x<o.x+o.width&&y>=o.y&&y<o.y+o.height))return "Furniture occupies this tile.";
 if((s.objects??[]).some(o=>Math.floor(o.x)===x&&Math.floor(o.y)===y))return "Existing object occupies this tile.";
 if((s.enemySpawns??[]).some(o=>o.x===x&&o.y===y))return "Existing enemy occupies this tile.";
 if(entries.some(o=>o.x===p.x&&o.y===p.y))return "Placement already exists.";
 const catalogue=p.kind==="enemy"?world.monsters:["item","chest"].includes(p.kind)?world.items:p.kind==="tree"?world.treeTypes:world.rockTypes;
 if(typeof p.id!=="string"||!Object.hasOwn(catalogue??{},p.id))return "Unknown type.";
 if(p.kind==="tree"&&!["regular","oak","willow","stick"].includes(p.id))return "This tree is not currently available on the map.";
 if(p.kind==="tree"&&p.id==="willow"&&![-2,-1,1,2].some(d=>s.tiles[y+d]?.[x]==="W"||s.tiles[y]?.[x+d]==="W"))return "Willows must grow within two tiles of water.";
 if(["item","chest"].includes(p.kind)&&(!Number.isInteger(p.quantity)||p.quantity<1||p.quantity>99))return "Quantity must be 1–99.";
 return "";
}
export function applyPlacements(world,documents){
 for(const a of areasOf(world)){const entries=documents[a.id]?.placements;if(!Array.isArray(entries))continue;
  const accepted=[];for(const p of entries.slice(0,MAX_PLACEMENTS)){
   if(placementReason(world,a,p,accepted))continue;accepted.push(p);const x=p.x+a.x,y=p.y+a.y,s=a.scene,id="placed-"+a.id+"-"+p.x+"-"+p.y+"-"+p.id;
   if(p.kind==="enemy"){s.enemySpawns??=[];s.enemySpawns.push({id,monster:p.id,x,y});}
   else if(["item","chest"].includes(p.kind))s.objects.push({id,type:p.kind==="chest"?"chest":"pickup",item:p.id,quantity:p.quantity,x,y,collected:false});
   else {const type=(p.kind==="tree"?world.treeTypes:world.rockTypes)[p.id],row=s.tiles[y];s.tiles[y]=row.slice(0,x)+type.tile+row.slice(x+1);}
  }
 }
}
