// Browser-side fail-closed guard and small account-scoped farm-only recovery history.
export function farmLoss(previous,next){
 if(!previous||!next)return [];
 const errors=[],a=previous.position??{},b=next.position??{},f=previous.features??{},g=next.features??{};
 if((a.farmEstateVersion??0)>(b.farmEstateVersion??0))errors.push("estate version");
 const land=new Set(b.farmLand??[]);if((a.farmLand??[]).some(id=>!land.has(id)))errors.push("owned parcels");
 const tiles=new Set((b.farmTiles??[]).map(v=>v.x+","+v.y));
 if(a.farmEstateVersion&&(a.farmTiles??[]).some(v=>!tiles.has(v.x+","+v.y)))errors.push("tilled plots");
 if((a.farmTiles??[]).length>(b.farmTiles??[]).length)errors.push("plot count");
 // Route 1 ride and ticket records are deliberately removed on departure or exit.
 if(Object.keys(f).some(k=>k!=="routeOneTicket"&&k!=="routeOneRide"&&!Object.hasOwn(g,k)))errors.push("feature namespace");
 const old=f.construction??{},fresh=g.construction??{},buildings=new Map((fresh.buildings??[]).map(v=>[v.id,v]));
 if((old.xp??0)>(fresh.xp??0))errors.push("construction XP");
 for(const v of old.buildings??[]){const n=buildings.get(v.id);if(!n||n.kind!==v.kind||Object.entries(v.used??{}).some(([id,count])=>(n.used?.[id]??0)<count)||(v.tier??1)>(n.tier??1)){errors.push("building progress");break;}}
 return [...new Set(errors)];
}
export function readFarmSnapshots(key){try{const v=JSON.parse(localStorage.getItem(key)??"[]");return Array.isArray(v)?v:[];}catch{return [];}}
export function archiveFarmSnapshot(key,state,revision){
 if(!key||!state)return;
 try{const p=state.position??{},data={farmEstateVersion:p.farmEstateVersion??0,farmLand:p.farmLand??[],farmTiles:p.farmTiles??[],farmPlots:p.farmPlots??{},farmLastDay:p.farmLastDay,features:state.features??{}},history=readFarmSnapshots(key);
 if(!data.farmLand.length&&!data.farmTiles.length&&!Object.keys(data.farmPlots).length&&!data.features.construction?.buildings?.length&&!Object.keys(data.features).length)return;
 if(JSON.stringify(history[0]?.data)===JSON.stringify(data))return;
 localStorage.setItem(key,JSON.stringify([{at:Date.now(),revision,data},...history].slice(0,5)));}catch(e){console.warn("Farm backup unavailable",e);}
}
