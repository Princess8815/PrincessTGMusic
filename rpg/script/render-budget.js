// Snapshot blockers once per scenery build, rather than scanning all objects and portals for each tile.
export function sceneryTileBlockers(w){
 const tiles=new Set(),add=o=>tiles.add(Math.floor(o.x)+","+Math.floor(o.y));
 for(const o of w.objects??[])if(!o.collected)add(o);
 for(const o of w.portals??[])add(o);
 return tiles;
}
// Preview only: action handlers still validate against current world state.
export function refreshFarmPreview(state,w,p,time){
 const type=p.tool?.toolType,tool=["hoe","seed_bag","watering_can"].includes(type)?type:"";
 const key=tool?[tool,p.tool.radius,p.facing,Math.floor(p.x/w.tileSize),Math.floor(p.y/w.tileSize),w.assetRevision??0].join("|"):"";
 if(state.world===w&&state.key===key&&(!key||time>=state.time&&time-state.time<.12))return false;
 state.world=w;state.key=key;state.time=time;return true;
}
// Render scheduling only: simulation, collisions, and game time are independent.
export const CHUNK_SIZE=8,SCENERY_STEP=4;
// Move work from precise collision-matched terrain into cheaper horizon ground.
// Match shortened distance with nearer fog rather than cutting off the horizon.
const OUTDOOR_DESKTOP={terrain:22,scenery:19,horizon:48,fogNear:30,fogFar:64};
const OUTDOOR_MOBILE={terrain:18,scenery:11,horizon:32,fogNear:20,fogFar:45};
export function outdoorRenderBudget(mobile=false){return mobile?OUTDOOR_MOBILE:OUTDOOR_DESKTOP;}
export function terrainWindow(x,z,r,previous){const a=Math.floor((x-r)/CHUNK_SIZE),b=Math.floor((z-r)/CHUNK_SIZE),c=Math.floor((x+r)/CHUNK_SIZE),d=Math.floor((z+r)/CHUNK_SIZE);const key=[a,b,c,d].join(",");if(previous?.key===key)return previous;const chunks=[];for(let j=b;j<=d;j++)for(let i=a;i<=c;i++)chunks.push({key:i+","+j,x:i*CHUNK_SIZE,z:j*CHUNK_SIZE});return {key,chunks,wanted:new Set(chunks.map(c=>c.key)),x0:a*CHUNK_SIZE,z0:b*CHUNK_SIZE,x1:(c+1)*CHUNK_SIZE-1,z1:(d+1)*CHUNK_SIZE-1};}
// Long-distance moves may need a complete warm start. Ordinary boundary
// crossings already have ground underfoot; fill only a short slice of the edge.
export function terrainStreamBudget(pending,centralReady,{prewarming=false,mobile=false,flying=false}={}){
 if(prewarming)return Math.min(3,pending);
 if(!centralReady)return mobile&&!flying?Math.min(4,pending):pending;
 return Math.min(mobile||flying?2:3,pending);
}
export function minimapTileBounds(x,y,yaw,halfTiles){
 const reach=halfTiles*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw)));
 return [Math.floor(x-reach-.03),Math.floor(y-reach-.03),Math.floor(x+reach),Math.floor(y+reach)];
}
export function nearSceneryAnchor(x,z,step=SCENERY_STEP){return [Math.floor(x/step)*step+step/2,Math.floor(z/step)*step+step/2];}
// The gate's collision tiles change, but its scenery and moving panel do not.
const gateRenderCache=new WeakMap();
export function renderTiles(w){
 if(!w.deepMineFloor||!w.tiles)return w.tiles;
 const old=gateRenderCache.get(w);
 const tiles=[...w.tiles];for(const row of [w.deepGateY,w.deepArena?.exitGateY])if(Number.isInteger(row)&&tiles[row])tiles[row]=tiles[row].slice(0,11)+":::"+tiles[row].slice(14);
 const stable=old?.tiles?.length===tiles.length&&old.tiles.every((v,i)=>v===tiles[i])?old.tiles:tiles;
 gateRenderCache.set(w,{source:w.tiles,tiles:stable});return stable;
}
export function sceneState(w,p,x,z,r){
 const near=(a,b)=>Math.abs(a-x)<=r+8&&Math.abs(b-z)<=r+8;
 const records=a=>(a??[]).filter(o=>near(o.x,o.y)).map(o=>[o.id,o.type,o.x,o.y,o.width,o.height,o.w,o.h,o.collected,o.target,o.rotation,o.building?.used,o.building?.kind,o.furniture?.kind,o.furniture?.rotation,o.fixture?.kind]);
 const depleted=map=>[...(map??[])].filter(([k,n])=>n===0&&near(...k.split(",").map(Number))).map(([k])=>k).sort();
 const plots=Object.entries(w.farmPlots??{}).filter(([k])=>near(...k.split(",").map(Number))).map(([k,o])=>[k,o.crop,o.growth,(o.wetUntilMs===undefined?o.watered===w.currentFarmDay:o.wetUntilMs>(w.farmWallMs??Date.now())),o.dead]);
 const rows=(renderTiles(w)??[]).slice(Math.max(0,z-r-8),Math.max(0,z+r+9)).map(row=>row.slice(Math.max(0,x-r-8),Math.max(0,x+r+9)));
 return JSON.stringify([w.assetRevision??0,p.tvDisplayRevision??0,p.devEditing===true,p.paidMembership,p.completedQuests?.includes("fishermens_lost_rod"),rows,records(w.buildings),records(w.estateObjects),records(w.modularConstructionSites),records(w.expansionSites),records(w.furniture),records((w.objects??[]).filter(o=>!o.monsterLoot&&o.type!=="npc"&&o.type!=="service")),records(w.portals),depleted(w.streamRockDamage),depleted(w.streamTreeDamage),plots,w.farmTerrain?.size,w.combatTerrain?.size]);
}
export function terrainState(w,p){return JSON.stringify([w.railTerrainRevision??0,[...(w.customMines?.values()??[])].map(m=>[m.uid,m.x,m.y,m.w,m.h,m.bottom,m.rotation,m.wall?.cut]),(w.portals??[]).filter(o=>o.target==="slime-dungeon"||o.devShaft).map(o=>[o.target,o.x,o.y,o.devRotation]),p.paidMembership,p.completedQuests?.includes("fishermens_lost_rod"),w.farmTerrain?.size,w.combatTerrain?.size,w.id!=="outside"?renderTiles(w):null]);}
export function graphicsScale(mode,dpr,adaptive=1){const cap=mode==="high"?1.5:mode==="low"?.75:mode==="balanced"?1:adaptive;return Math.min(dpr||1,cap);}
export function observeFrame(state,time,mode){const dt=time-(state.last??time);state.last=time;if(dt<=0||dt>2){state.start=time;state.frames=0;return false;}state.start??=time;state.frames=(state.frames??0)+1;const elapsed=time-state.start;if(elapsed<1.5)return false;state.fps=Math.round(state.frames/elapsed);state.frames=0;state.start=time;if(mode==="auto"){const old=state.scale??1;state.scale=state.fps<28?Math.max(.65,old-.15):state.fps>53?Math.min(1,old+.05):old;}return true;}

// Only adapt after measured frame windows, not one loading hitch or an inactive tab.
export function updateRenderRelief(state){
 const fps=state.fps;
 if(!Number.isFinite(fps))return;
 if(state.relief){
  state.recoverFrames=fps>=48?(state.recoverFrames??0)+1:0;
  if(state.recoverFrames>=3){state.relief=false;state.slowFrames=0;}
 }else{
  state.slowFrames=fps<22?(state.slowFrames??0)+1:0;
  if(fps<13||state.slowFrames>=2){state.relief=true;state.recoverFrames=0;}
 }
}
export function outdoorRelief(quality,state,mobile=false){
 if(quality!=="low"&&!(quality==="auto"&&state.relief))return null;
 return mobile?{terrain:14,scenery:9,fogNear:15,fogFar:38}:{terrain:16,scenery:13,fogNear:19,fogFar:44};
}
export function shouldRefreshSunShadow(state,now,x,y,z,day,dirty){
 const elapsed=now-(state.at??-Infinity);
 if(!dirty&&elapsed>=0&&(elapsed<.22||elapsed<.75&&Math.hypot(x-state.x,y-state.y,z-state.z)<.42&&Math.abs(day-state.day)<.025))return false;
 Object.assign(state,{at:now,x,y,z,day});return true;
}
