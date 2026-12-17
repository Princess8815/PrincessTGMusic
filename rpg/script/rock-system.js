import {reachableResource} from "./interaction-reach.js";
import {validHardness,validTreeXp,validTreeLevel} from "./tree-system.js";
export function applyRockOverrides(defaults,overrides={}){
 return Object.fromEntries(Object.entries(defaults).map(([id,r])=>{const o=overrides[id];return [id,{...r,hardness:validHardness(o?.hardness)?o.hardness:r.hardness,miningXp:validTreeXp(o?.miningXp)?o.miningXp:r.miningXp,requiredLevel:validTreeLevel(o?.requiredLevel)?o.requiredLevel:r.requiredLevel,paidRequired:typeof o?.paidRequired==="boolean"?o.paidRequired:r.paidRequired}];}));
}
export function initializeRocks(world,types){
 world.rockTypes=types;world.rockByTile=Object.fromEntries(Object.entries(types).map(([id,r])=>[r.tile,{...r,id}]));world.rocks=new Map();
 for(let y=0;y<world.height;y++)for(let x=0;x<world.width;x++){
  const r=world.rockByTile[world.tiles[y][x]];if(r)world.rocks.set(x+","+y,{x,y,type:r.id,name:r.name,remaining:r.hardness,maxHardness:r.hardness,xp:r.miningXp,requiredLevel:r.requiredLevel,paidRequired:world.paidRequired===true||r.paidRequired,dropItem:r.dropItem});
 }if(world.mine){world.originalMineTiles=[...world.tiles];world.originalMineRocks=new Map([...world.rocks].map(([k,v])=>[k,{...v}]));}return world;
}
export function targetRock(world,p){return reachableResource(world,p,(x,y)=>world.rocks?.get(x+","+y)??world.streamRockAt?.(x,y)??null);}
export function rockRestriction(p,r){
 if(r.paidRequired&&p.paidMembership!==true)return "Paid membership required to mine this rock.";
 if((p.skills?.mining?.level??1)<r.requiredLevel)return "Mining level "+r.requiredLevel+" required.";
 return "";
}
export function removeRock(world,r,collected=false){
 world.mapResourceRevision=(world.mapResourceRevision??0)+1;
 if(r.streamed)world.streamRockDamage.set(r.x+","+r.y,0);else{const row=world.tiles[r.y];world.tiles[r.y]=row.slice(0,r.x)+(world.regions?.some(a=>a.id==="mines"&&r.x>=a.startX&&r.x<a.endX&&r.y>=a.startY&&r.y<a.endY)?":":"G")+row.slice(r.x+1);world.rocks.delete(r.x+","+r.y);}
 world.objects.push({id:"rock-drop-"+r.x+"-"+r.y,type:"pickup",item:r.dropItem,quantity:1,x:r.x,y:r.y,collected});
}
export function mineRock(world,p,r,{collect}={}){
 if(!r||(!r.streamed&&world.rocks.get(r.x+","+r.y)!==r))return {ok:false,reason:"No rock in reach."};
 const restriction=rockRestriction(p,r);if(restriction)return {ok:false,reason:restriction};
 const tool=p.equipment?.item("pickaxe")??(p.tool?.toolType==="pickaxe"?p.tool:null);if(tool?.toolType!=="pickaxe"||!Number.isInteger(tool.strength)||tool.strength<1)return {ok:false,reason:"Equip a pickaxe first."};
 if(!world.dungeon&&p.stats.stamina<=0)return {ok:false,reason:"Not enough stamina."};
 if(!world.dungeon)p.stats.stamina=Math.max(0,p.stats.stamina-1);r.remaining=Math.max(0,r.remaining-tool.strength);
 if(r.streamed)world.streamRockDamage.set(r.x+","+r.y,r.remaining);
 if(r.remaining>0)return {ok:true,mined:false,remaining:r.remaining,max:r.maxHardness};
 const collected=typeof collect==="function"&&collect(r.dropItem,1)===true;removeRock(world,r,collected);return {ok:true,mined:true,item:r.dropItem,xp:r.xp,collected};
}
