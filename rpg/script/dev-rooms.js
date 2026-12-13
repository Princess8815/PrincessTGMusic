import {ROOM_WALLS,ROOM_WATER,roomCodeValid,roomDry,roomWet,roomWall,runtimeRoomTile,waterEscapes,installRoomTerrain} from "./room-terrain.js";
import {spawnSettings,configureEnemy} from "./enemy-placement.js";
export const ROOM_LIMIT=60;
const key=(x,y)=>x+","+y;
const pos=(p,w,h)=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<w&&p.y<h;
const open=(r,p)=>pos(p,r.width,r.height)&&roomDry(r.tiles[p.y][p.x]);
const linkCode={down:"v",up:"^",door:"+"},linkKind=p=>p.kind??"down",opposite={down:"up",up:"down",door:"door"};
const same=(a,b)=>a?.x===b?.x&&a?.y===b?.y;
export function setRoomTile(r,x,y,t){r.tiles[y]=r.tiles[y].slice(0,x)+t+r.tiles[y].slice(x+1);}
export function fillRoomWalls(r,wall="#",arrivals=[]){
 if(!roomWall(wall))throw Error("Invalid wall material");
 const keep=[r.spawn,r.exit,...r.enemies,...r.props,...(r.stairs??[]),...arrivals];
 for(let y=1;y<r.height-1;y++)for(let x=1;x<r.width-1;x++)if(r.tiles[y][x]==="."&&!keep.some(p=>p.x===x&&p.y===y))setRoomTile(r,x,y,wall);

 return r;
}
export function reservedLinkArrivals(templates,targetId,sourceId,sourcePoint){
 const target=templates.get(targetId);if(!target)return [];
 return [...templates.values()].flatMap(r=>(r.stairs??[]).filter(p=>p.target===targetId&&!(r.id===sourceId&&same(p,sourcePoint))).map(p=>p.arrival??target.exit));
}
export function availableArrival(r,p,reserved=[]){
 return open(r,p)&&p.x>0&&p.y>0&&p.x<r.width-1&&p.y<r.height-1&&![r.spawn,r.exit,...r.enemies,...r.props,...(r.stairs??[]),...reserved].some(a=>same(a,p));
}
export function defaultLinkArrival(r,p,reserved=[]){
 if(availableArrival(r,p,reserved))return {x:p.x,y:p.y};
 const choices=[];for(let y=1;y<r.height-1;y++)for(let x=1;x<r.width-1;x++)if(availableArrival(r,{x,y},reserved))choices.push({x,y});
 return choices.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)-Math.abs(b.x-p.x)-Math.abs(b.y-p.y)||a.y-b.y||a.x-b.x)[0]??null;
}

export function validateRoom(r,monsters){
 if(!r||!/^[-a-z0-9]{1,80}$/.test(r.id)||typeof r.name!=="string"||!r.name.trim()||r.name.length>60||![r.width,r.height].every(n=>Number.isInteger(n)&&n>=5&&n<=ROOM_LIMIT)||!Array.isArray(r.tiles)||r.tiles.length!==r.height||r.tiles.some(t=>typeof t!=="string"||t.length!==r.width||[...t].some(c=>!roomCodeValid(c))))return "Invalid room dimensions or tiles";
 if(!open(r,r.spawn)||!open(r,r.exit)||key(r.spawn.x,r.spawn.y)===key(r.exit.x,r.exit.y))return "Mark distinct spawn and exit floor tiles";
 const blocked=new Set((Array.isArray(r.props)?r.props:[]).map(p=>key(p.x,p.y)));const seen=new Set([key(r.spawn.x,r.spawn.y)]),q=[r.spawn];
 for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy},k=key(p.x,p.y);if(open(r,p)&&!blocked.has(k)&&!seen.has(k)){seen.add(k);q.push(p);}}
 if(seen.size!==r.tiles.reduce((n,t)=>n+[...t].filter(roomDry).length,0)-blocked.size)return "Connect all floor tiles to spawn";
 if(waterEscapes((x,z)=>blocked.has(key(x,z))?"#":r.tiles[z]?.[x],r.width,r.height).missing)return "Every water level needs a reachable dry bank for an escape ladder";
 for(let x=0;x<r.width;x++)if(!roomWall(r.tiles[0][x])||!roomWall(r.tiles[r.height-1][x]))return "Keep the perimeter enclosed";
 for(let z=0;z<r.height;z++)if(!roomWall(r.tiles[z][0])||!roomWall(r.tiles[z][r.width-1]))return "Keep the perimeter enclosed";
 if(r.stairs!==undefined&&(!Array.isArray(r.stairs)||r.stairs.length>8||r.stairs.some(p=>!open(r,p)||r.tiles[p.y][p.x]!==linkCode[linkKind(p)]||(p.target!==null&&typeof p.target!=="string")||p.target===r.id||p.target===null&&p.arrival!==undefined||!Object.hasOwn(linkCode,linkKind(p))||p.arrival!==undefined&&(!p.arrival||!Number.isInteger(p.arrival.x)||!Number.isInteger(p.arrival.y)))||new Set(r.stairs.map(p=>key(p.x,p.y))).size!==r.stairs.length))return "Invalid grid link";
 if(r.tiles.reduce((n,t)=>n+[...t].filter(c=>Object.values(linkCode).includes(c)).length,0)!==(r.stairs?.length??0))return "Assign a destination to every stair or door";
 if(!Array.isArray(r.enemies)||r.enemies.length>100||!Array.isArray(r.props)||r.props.length>150)return "Too many room assets";
 const cells=new Set([key(r.spawn.x,r.spawn.y),key(r.exit.x,r.exit.y)]);for(const p of r.stairs??[]){const k=key(p.x,p.y);if(cells.has(k))return "Stairs cannot cover spawn or exit";cells.add(k);}
 for(const e of [...r.enemies,...r.props]){const k=key(e.x,e.y);if(!open(r,e)||cells.has(k))return "Assets must occupy distinct floor tiles";cells.add(k);if(e.monster?!spawnSettings(monsters[e.monster],e.settings):!["sign","mine-lantern","mine-cart","npc"].includes(e.type))return "Invalid room asset";}
 return "";
}
export function defaultRoom(w=15,h=15,id="room-"+crypto.randomUUID()){return {id,name:"New room",width:w,height:h,tiles:Array.from({length:h},(_,y)=>y===0||y===h-1?"#".repeat(w):"#"+".".repeat(w-2)+"#"),spawn:{x:Math.floor(w/2),y:h-2},exit:{x:Math.floor(w/2),y:h-3},enemies:[],props:[],stairs:[]};}
export function roomScene(root,r,id,source,arrival,dungeon){
 const scene={id,name:r.name,devRoom:true,roomTemplate:r.id,dungeon:!!dungeon,elevation:0,width:r.width,height:r.height,tileSize:root.tileSize,tiles:r.tiles.map(row=>[...row].map(runtimeRoomTile).join("")),roomTerrain:new Map(r.tiles.flatMap((row,z)=>[...row].map((t,x)=>[key(x,z),(r.stairs??[]).some(p=>p.target===null&&p.x===x&&p.y===z)?".":t]))),spawn:{...r.spawn},portals:[{...r.exit,target:source,arrival:{...arrival},label:"Exit "+r.name,devRoomExit:true}],objects:r.props.map((p,i)=>({...p,id:id+"-prop-"+i,collected:false,text:p.text??r.name,name:p.type==="npc"?"Room attendant":p.type,skin:"#d8b98c",gills:"#b97554"})),enemySpawns:r.enemies.map((e,i)=>({...structuredClone(e),id:id+"-enemy-"+i})),regions:[{id,name:r.name,startX:0,startY:0,endX:r.width,endY:r.height}],items:root.items,monsters:root.monsters,buildings:[],furniture:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},assetRevision:0};installRoomTerrain(scene);return scene;
}
export function roomCatalogue(root,scene){
 return {name:"Dev Rooms",items:[...(root.roomTemplates?.values()??[])].flatMap(r=>scene.customMineFloor?[{kind:"room-stamp",id:r.id,name:r.name+" · stamp floor",w:r.width,h:r.height,room:r,rotation:0,entries:[r.spawn]},{kind:"room-entry",id:r.id,name:r.name+" · dungeon entrance",w:1,h:1,dungeon:true,rotation:0,entries:[]}]:[{kind:"room-entry",id:r.id,name:r.name+" · room",w:3,h:3,dungeon:false,rotation:0,entries:[{x:1,y:3}]},{kind:"room-entry",id:r.id,name:r.name+" · dungeon entrance",w:1,h:1,dungeon:true,rotation:0,entries:[]}])};
}
export function roomAssetAt(scene,x,y){
 const p=scene.portals?.find(p=>p.devRoomEntry&&(p.x===x&&p.y===y||p.roomBuilding&&x>=p.roomBuilding.x&&x<p.roomBuilding.x+3&&y>=p.roomBuilding.y&&y<p.roomBuilding.y+3));
 if(!p)return null;const b=p.roomBuilding;return {kind:"room-entry",id:p.templateId,name:p.label,source:p.assetId,x:b?.x??p.x,y:b?.y??p.y,w:b?3:1,h:b?3:1,dungeon:p.roomDungeon,rotation:0,entries:b?[{x:b.x+1,y:b.y+3}]:[]};
}
// A placed room owns an instance of its reachable grid graph. Every authored
// link creates a reciprocal portal. Cycles are finite because each grid is
// instantiated at most once per entrance. Legacy links retain their old exits.
export function roomGraph(templates,entry){
 const rooms=new Map(),edges=[],occupied=new Map(),queue=[entry];
 const reserve=(id,p)=>{const k=id+":"+key(p.x,p.y);if(occupied.has(k))return false;occupied.set(k,true);return true;};
 for(let i=0;i<queue.length;i++){
  const id=queue[i];if(rooms.has(id))continue;
  const r=templates.get(id);if(!r)return {reason:"Linked grid not found: "+id};
  rooms.set(id,r);if(rooms.size>40)return {reason:"Too many linked grids"};
  for(const p of r.stairs??[]){if(!reserve(id,p))return {reason:"Two links occupy the same tile"};if(p.target===null)continue;queue.push(p.target);edges.push({from:id,to:p.target,p,kind:linkKind(p)});}
 }
 for(const edge of edges){const r=rooms.get(edge.to),p=edge.p,legacy=p.arrival===undefined;
  const arrival=legacy?{...r.exit}:p.arrival;
  if(!legacy&&!availableArrival(r,arrival))return {reason:"Arrival in "+r.name+" must be a free floor tile"};
  if(!reserve(edge.to,arrival))return {reason:"Two grid links share an arrival in "+r.name};
  // Legacy exits can only be used for the original one-way child entrance.
  if(legacy&&edge.to===entry)return {reason:"Legacy stair cannot overwrite the entrance exit"};
  edge.arrival={...arrival};edge.forward=legacy?{...r.spawn}:{...arrival};edge.legacy=legacy;
 }
 return {rooms,edges};
}
export function roomDungeonRoot(root,scene){return root.interiors?.[scene?.roomDungeonRoot]??scene;}
export function roomDungeonScenes(root,scene){const base=roomDungeonRoot(root,scene);return [base,...Object.values(root.interiors??{}).filter(s=>s.roomDungeonRoot===base.id)];}
function hasRoomBoss(root,r){const graph=roomGraph(root.roomTemplates,r.id);return !graph.reason&&[...graph.rooms.values()].some(a=>a.enemies.some(e=>e.boss===true));}
const childId=(id,template)=>id+"-grid-"+template;
function removeRoomStairs(root,scene){if(!scene)return;for(const [id,s] of Object.entries(root.interiors??{}))if(s.roomGraphRoot===scene.id||id.startsWith(scene.id+"-lower-")){delete root.interiors[id];delete root.returnPoints[id];}}
function installRoomStairs(root,scene,r){
 const graph=roomGraph(root.roomTemplates,r.id);if(graph.reason)return false;
 const byId=new Map([[r.id,scene]]);scene.roomGraphRoot=null;
 for(const [template,room] of graph.rooms){if(template===r.id)continue;
  const legacy=graph.edges.find(e=>e.from===r.id&&e.to===template&&e.legacy),id=legacy?scene.id+"-lower-"+r.stairs.indexOf(legacy.p):childId(scene.id,template),child=roomScene(root,room,id,scene.id,scene.spawn,scene.dungeon);
  child.roomGraphRoot=scene.id;child.roomDungeonRoot=scene.dungeon?scene.id:null;child.roomLower=true;child.paidRequired=scene.paidRequired;child.portals=[];byId.set(template,child);root.interiors[id]=child;
  root.returnPoints[id]={...scene.spawn};
 }
 function addPortal(s,at,target,arrival,kind){
  const label=kind==="down"?"Descend stairs":kind==="up"?"Ascend stairs":"Enter "+target.name;
  s.portals.push({x:at.x,y:at.y,target:target.id,arrival:{x:arrival.x,y:arrival.y},label,roomGridLink:true,...(kind==="door"?{roomDoor:true}:{roomStair:kind}),paidRequired:s.paidRequired});
  if(kind==="down")s.roomTerrain.set(key(at.x,at.y),"v");
 }
 for(const edge of graph.edges){const a=byId.get(edge.from),b=byId.get(edge.to);addPortal(a,edge.p,b,edge.forward,edge.kind);addPortal(b,edge.arrival,a,edge.p,opposite[edge.kind]);}
 return true;
}
export function applyRoomTemplate(root,e){
 if(e.room?.id!==e.id||validateRoom(e.room,root.monsters))return false;
 root.roomTemplates??=new Map();if(!root.roomTemplates.has(e.id)&&root.roomTemplates.size>=40)return false;
 const next=new Map(root.roomTemplates);next.set(e.id,structuredClone(e.room));
 // Validate all graph roots, including incoming links affected by this edit.
 for(const id of next.keys())if(roomGraph(next,id).reason)return false;
 const bases=Object.values(root.interiors??{}).filter(s=>s.devRoom&&!s.roomGraphRoot&&!s.roomLower);
 for(const base of bases){const graph=roomGraph(next,base.roomTemplate);if(graph.reason||base.dungeon&&![...graph.rooms.values()].some(r=>r.enemies.some(a=>a.boss===true)))return false;}
 root.roomTemplates=next;
 for(const base of bases){const door=base.portals.find(p=>p.devRoomExit);if(!door)continue;const graph=roomGraph(next,base.roomTemplate);if(!graph.rooms.has(e.id))continue;
  removeRoomStairs(root,base);const room=next.get(base.roomTemplate),scene=roomScene(root,room,base.id,door.target,door.arrival,base.dungeon);scene.paidRequired=base.paidRequired;scene.assetRevision=(base.assetRevision??0)+1;root.interiors[base.id]=scene;installRoomStairs(root,scene,room);
 }
 return true;
}
export function applyRoomEntrance(root,scene,e,check){
 const template=root.roomTemplates?.get(e.id),old=scene.portals.find(p=>p.devRoomEntry&&p.assetId===e.source);
 if(e.action==="remove"){if(!old)return false;scene.portals=scene.portals.filter(p=>p!==old);if(old.roomBuilding)scene.buildings=scene.buildings.filter(b=>b.id!==old.roomBuilding.id);removeRoomStairs(root,root.interiors[old.target]);delete root.interiors[old.target];delete root.returnPoints[old.target];scene.assetRevision=(scene.assetRevision??0)+1;return true;}
 if(!template||!["place","move"].includes(e.action)||e.action==="move"&&!old)return false;
 const dungeon=e.dungeon===true||scene.customMineFloor===true,w=dungeon?1:3;if(roomGraph(root.roomTemplates,template.id).reason||dungeon&&!hasRoomBoss(root,template))return false;
 if(check(scene,{...e,kind:"room-entry",w,h:w,dungeon},e.x,e.y))return false;
 const id=old?.target??"dev-room-"+e.uid,b=dungeon?null:{id:"room-building-"+e.uid,type:"townhall",label:template.name,x:e.x,y:e.y,width:3,height:3,rotation:0},at={x:e.x+(b?1:0),y:e.y+(b?3:0)};
 if(old){scene.portals=scene.portals.filter(p=>p!==old);if(old.roomBuilding)scene.buildings=scene.buildings.filter(a=>a.id!==old.roomBuilding.id);}
 const p={...at,target:id,assetId:old?.assetId??"room-entry:"+e.uid,label:"Enter "+template.name,templateId:e.id,devRoomEntry:true,roomDungeon:dungeon,paidRequired:scene.paidRequired===true||scene.areaAt?.(at.x,at.y)?.memberOnly===true,...(b?{roomBuilding:{id:b.id,x:b.x,y:b.y},devBuilding:"building:"+b.id}:{})};
 if(b)scene.buildings.push(b);scene.portals.push(p);root.interiors[id]=roomScene(root,template,id,scene.id,at,dungeon);root.interiors[id].paidRequired=p.paidRequired;removeRoomStairs(root,{id});installRoomStairs(root,root.interiors[id],template);root.returnPoints[id]=at;scene.assetRevision=(scene.assetRevision??0)+1;return true;
}
export function linkRoomEntrance(root,scene,e){
 const p=scene.portals.find(p=>p.devRoomEntry&&p.assetId===e.source),r=root.roomTemplates?.get(e.id);if(!p||!p.roomDungeon||!r||!hasRoomBoss(root,r))return false;
 p.templateId=e.id;p.label="Enter "+r.name;removeRoomStairs(root,root.interiors[p.target]);root.interiors[p.target]=roomScene(root,r,p.target,scene.id,{x:p.x,y:p.y},true);root.interiors[p.target].paidRequired=p.paidRequired;installRoomStairs(root,root.interiors[p.target],r);scene.assetRevision=(scene.assetRevision??0)+1;return true;
}
export function openRoomDesigner(root,save){
 const d=document.createElement("dialog"),tools=document.createElement("div"),canvas=document.createElement("canvas"),status=document.createElement("p");d.append(tools,canvas,status);document.body.append(d);d.style.cssText="width:min(95vw,1050px);max-height:90vh;overflow:auto;background:#203c41;color:#fff2cc";tools.style.cssText="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:10px";canvas.style.cssText="width:min(100%,780px);height:auto;display:block;touch-action:none;image-rendering:pixelated";
 let r=defaultRoom(),brush="wall:#",enemyId=Object.keys(root.monsters)[0],enemySettings={},enemyBoss=false,prop="sign",painting=false,linkPanel=null;
 const closeLinkPanel=()=>{linkPanel?.remove();linkPanel=null;};
 function showLinkPanel(){closeLinkPanel();const panel=document.createElement("section");panel.style.cssText="border:1px solid #94df8c;padding:12px;margin:8px 0;background:#28494e;color:#fff2cc;max-width:100%;overflow:auto";d.insertBefore(panel,canvas);linkPanel=panel;return panel;}
 const revealPanel=panel=>panel.scrollIntoView?.({block:"nearest"});
 const select=rows=>{const el=document.createElement("select");for(const [v,label] of rows){const o=document.createElement("option");o.value=v;o.textContent=label;el.append(o);}tools.append(el);return el;};
 const button=(name,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.onclick=fn;tools.append(b);return b;};
 const input=(name,type,value,min,max)=>{const l=document.createElement("label"),el=document.createElement("input");l.textContent=name+" ";el.type=type;el.value=value;if(min!==undefined)el.min=min;if(max!==undefined)el.max=max;l.append(el);tools.append(l);return el;};
 const saved=select([["","New template"],...[...(root.roomTemplates?.values()??[])].map(r=>[r.id,r.name])]),name=input("Name","text",r.name),width=input("Width","number",15,5,ROOM_LIMIT),height=input("Height","number",15,5,ROOM_LIMIT);name.maxLength=60;
 const tool=select([...Object.entries(ROOM_WALLS).map(([id,v])=>["wall:"+id,v.name+" wall"]),...Object.entries(ROOM_WATER).map(([id,v])=>["water:"+id,v.name]),["floor","Floor"],["erase-wall","Erase wall (floor)"],["path","Paint path"],["stairs-down","Stairs down"],["stairs-up","Stairs up"],["door","Linked door"],["edit-link","Edit grid link"],["spawn","Spawn"],["exit","Exit"],["enemy","Enemy"],["prop","Prop"],["erase","Erase object"]]);tool.onchange=()=>brush=tool.value;
 const incoming=()=>[...(root.roomTemplates?.values()??[])].filter(a=>a.id!==r.id).flatMap(a=>(a.stairs??[]).filter(p=>p.target===r.id).map(p=>({...p.arrival??r.exit,kind:opposite[linkKind(p)],source:a.name,sourceId:a.id,sourcePoint:{x:p.x,y:p.y}})));
 const fillWall=select(Object.entries(ROOM_WALLS).map(([id,v])=>[id,v.name+" fill"]));
 button("Auto-fill non-path walls",()=>{if(!r.tiles.some(row=>row.includes("p"))){status.textContent="Paint a path first.";return;}if(confirm("Fill empty, unmarked floor tiles with "+ROOM_WALLS[fillWall.value].name+"? Existing walls, water, paths, stairs, doors and objects will stay unchanged.")){fillRoomWalls(r,fillWall.value,incoming());draw();}});
 button("Clear path marks",()=>{r.tiles=r.tiles.map(row=>row.replaceAll("p","."));draw();});
 function linkDialog(p,kind,existing){
  const choices=[...(root.roomTemplates?.values()??[])].filter(a=>a.id!==r.id);
  const modal=showLinkPanel();
  if(!choices.length){const note=document.createElement("p"),close=document.createElement("button");note.textContent="Stair / door at "+p.x+", "+p.y+" is placed. Save this grid, create and save another grid, then select this passage again to link it.";close.type="button";close.textContent="Close";close.onclick=closeLinkPanel;modal.append(note,close);revealPanel(modal);return;}
  const heading=document.createElement("h3"),target=document.createElement("select"),map=document.createElement("canvas"),note=document.createElement("p"),ok=document.createElement("button"),close=document.createElement("button"),reset=document.createElement("button");
  heading.textContent="Link "+kind+" at "+p.x+", "+p.y;map.style.cssText="width:min(100%,650px);height:auto;display:block;touch-action:none;image-rendering:pixelated";
  for(const a of choices){const o=document.createElement("option");o.value=a.id;o.textContent=a.name;target.append(o);}
  if(existing&&choices.some(a=>a.id===existing.target))target.value=existing.target;
  const reserved=()=>{const templates=new Map(root.roomTemplates??[]);templates.set(r.id,r);return reservedLinkArrivals(templates,target.value,r.id,p);};
  let reservedTiles=reserved();const free=(grid,at)=>availableArrival(grid,at,reservedTiles);
  let destination=choices.find(a=>a.id===target.value),arrival=existing?.arrival&&existing.target===target.value&&free(destination,existing.arrival)?{...existing.arrival}:defaultLinkArrival(destination,p,reserved());
  const c=map.getContext("2d"),size=14;
  function redraw(){map.width=destination.width*size;map.height=destination.height*size;for(let y=0;y<destination.height;y++)for(let x=0;x<destination.width;x++){const t=destination.tiles[y][x],style=ROOM_WALLS[t]??ROOM_WATER[t];c.fillStyle=style?"#"+style.color.toString(16).padStart(6,"0"):free(destination,{x,y})?"#c2b89a":"#776d59";c.fillRect(x*size,y*size,size-1,size-1);}if(arrival){c.fillStyle="#94df8c";c.fillRect(arrival.x*size,arrival.y*size,size-1,size-1);c.fillStyle="#203c41";c.font="bold 12px sans-serif";c.fillText(kind==="down"?"↑":kind==="up"?"↓":"D",arrival.x*size+2,arrival.y*size+11);}note.textContent=arrival?"Arrival / return "+opposite[kind]+" at "+arrival.x+", "+arrival.y+". Click another free floor tile to move it.":"No free arrival tile on this grid.";ok.disabled=!arrival;}
  target.onchange=()=>{destination=choices.find(a=>a.id===target.value);reservedTiles=reserved();arrival=defaultLinkArrival(destination,p,reservedTiles);redraw();};
  map.onclick=e=>{const b=map.getBoundingClientRect(),a={x:Math.floor((e.clientX-b.left)/b.width*destination.width),y:Math.floor((e.clientY-b.top)/b.height*destination.height)};if(free(destination,a)){arrival=a;redraw();}else note.textContent="Choose a free floor tile, not a wall, water or a reserved stair/arrival.";};
  reset.textContent="Match source coordinates";reset.onclick=()=>{arrival=defaultLinkArrival(destination,p,reserved());redraw();};close.textContent="Cancel";close.onclick=closeLinkPanel;ok.textContent="Link grids";
  ok.onclick=()=>{if(!arrival)return;const next=structuredClone(r);next.stairs=(next.stairs??[]).filter(q=>!same(q,p));next.enemies=next.enemies.filter(q=>!same(q,p));next.props=next.props.filter(q=>!same(q,p));setRoomTile(next,p.x,p.y,linkCode[kind]);next.stairs.push({...p,kind,target:destination.id,arrival:{...arrival}});const templates=new Map(root.roomTemplates??[]);templates.set(next.id,next);const graph=roomGraph(templates,next.id);if(graph.reason){note.textContent=graph.reason;return;}r=next;closeLinkPanel();draw();status.textContent="Linked "+kind+" to "+destination.name+" at "+arrival.x+", "+arrival.y+". Save the grid to keep this link.";};
  for(const b of [reset,ok,close])b.type="button";modal.append(heading,target,reset,map,note,ok,close);redraw();revealPanel(modal);
 }

 const enemies=select(Object.entries(root.monsters).map(([id,m])=>[id,m.name]));enemies.onchange=()=>{enemyId=enemies.value;enemySettings={};enemyBoss=false;};
 button("Enemy stats / mechanics",()=>configureEnemy(root.monsters[enemyId],{...enemySettings,boss:enemyBoss},v=>{const {boss,...settings}=v;enemyBoss=boss;enemySettings=settings;}));
 const props=select([["sign","Sign"],["npc","NPC"],["mine-lantern","Lantern"],["mine-cart","Mine cart"]]);props.onchange=()=>prop=props.value;
 const ctx=canvas.getContext("2d"),cell=16;
 function draw(){canvas.width=r.width*cell;canvas.height=r.height*cell;for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++){const t=r.tiles[y][x],style=ROOM_WALLS[t]??ROOM_WATER[t];ctx.fillStyle=style?"#"+style.color.toString(16).padStart(6,"0"):t==="p"?"#9bc99b":"#c2b89a";ctx.fillRect(x*cell,y*cell,cell-1,cell-1);}const mark=(p,c,l)=>{ctx.fillStyle=c;ctx.fillRect(p.x*cell+1,p.y*cell+1,cell-3,cell-3);ctx.fillStyle="#172327";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillText(l,p.x*cell+cell/2,p.y*cell+12);};for(const p of incoming())mark(p,"#83d3e6",p.kind==="up"?"↑":p.kind==="door"?"D":"↓");for(const p of r.stairs??[])mark(p,p.target===null?"#f5a95e":"#c3b6ec",linkKind(p)==="up"?"↑":linkKind(p)==="door"?"D":"↓");mark(r.spawn,"#94df8c","S");mark(r.exit,"#f8d477","X");for(const e of r.enemies)mark(e,e.boss?"#df8ce2":"#e58b84",e.boss?"B":"E");for(const p of r.props)mark(p,"#9ad8ee","P");status.textContent=r.width+" × "+r.height+" · "+r.enemies.length+" enemies · "+(validateRoom(r,root.monsters)||"Ready to save")+(r.stairs.some(p=>p.target===null)?" · Orange stairs/doors are unlinked; use Edit grid link.":"");}
 function load(v){closeLinkPanel();r=structuredClone(v);r.stairs??=[];name.value=r.name;width.value=r.width;height.value=r.height;draw();}
 saved.onchange=()=>load(saved.value?root.roomTemplates.get(saved.value):defaultRoom());
 button("New / resize",()=>{const w=width.valueAsNumber,h=height.valueAsNumber;if(!Number.isInteger(w)||!Number.isInteger(h)||w<5||h<5||w>ROOM_LIMIT||h>ROOM_LIMIT)return;if(confirm("Create a blank grid? Unsaved changes will be replaced."))load({...defaultRoom(w,h),name:name.value.trim()||"New room"});});
 function paint(e,selectPassage=false){const b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*r.width),y=Math.floor((e.clientY-b.top)/b.height*r.height);if(!pos({x,y},r.width,r.height))return;const p={x,y},k=key(x,y),same=q=>key(q.x,q.y)===k;const clear=()=>{r.enemies=r.enemies.filter(q=>!same(q));r.props=r.props.filter(q=>!same(q));r.stairs=(r.stairs??[]).filter(q=>!same(q));if(Object.values(linkCode).includes(r.tiles[y][x]))r.tiles[y]=r.tiles[y].slice(0,x)+"."+r.tiles[y].slice(x+1);};const tile=t=>{r.tiles[y]=r.tiles[y].slice(0,x)+t+r.tiles[y].slice(x+1);};
 const placed=(r.stairs??[]).find(same),returnLink=incoming().find(same);
 if(returnLink){painting=false;if(selectPassage){const panel=showLinkPanel(),note=document.createElement("p"),go=document.createElement("button"),close=document.createElement("button");note.textContent="Return "+returnLink.kind+" to "+returnLink.source+" ("+returnLink.sourcePoint.x+", "+returnLink.sourcePoint.y+"). Edit the original passage to change this return point.";go.type=close.type="button";go.textContent="Open source grid";go.onclick=()=>{if(confirm("Open source grid? Unsaved changes to this grid will be discarded.")){saved.value=returnLink.sourceId;load(root.roomTemplates.get(returnLink.sourceId));linkDialog(returnLink.sourcePoint,linkKind(r.stairs.find(q=>q.x===returnLink.sourcePoint.x&&q.y===returnLink.sourcePoint.y)),r.stairs.find(q=>q.x===returnLink.sourcePoint.x&&q.y===returnLink.sourcePoint.y));}};close.textContent="Close";close.onclick=closeLinkPanel;panel.append(note,go,close);revealPanel(panel);}return;}
 if(placed&&brush!=="erase"){painting=false;if(selectPassage)linkDialog(p,linkKind(placed),placed);return;}
 if(selectPassage)closeLinkPanel();
 if(brush.startsWith("wall:")||brush.startsWith("water:")){if(same(r.spawn)||same(r.exit))return;clear();tile(brush.split(":")[1]);}else if(brush==="erase-wall"){if(roomWall(r.tiles[y][x]))tile(".");else return;}else if(brush==="floor"||brush==="path"){if(Object.values(linkCode).includes(r.tiles[y][x]))return;tile(brush==="path"?"p":".");}else if(["stairs-down","stairs-up","door","edit-link"].includes(brush)){painting=false;if(same(r.spawn)||same(r.exit)||incoming().some(same)||x===0||y===0||x===r.width-1||y===r.height-1){status.textContent="Choose an interior tile away from spawn, exit and return passages.";return;}const existing=r.stairs.find(q=>same(q));if(brush==="edit-link"){if(existing)linkDialog(p,linkKind(existing),existing);else status.textContent="Place a stair or door first, then select it to link.";return;}if(!existing&&r.stairs.length>=8){status.textContent="This grid has reached its 8-link limit.";return;}const kind=brush==="door"?"door":brush==="stairs-up"?"up":"down";if(existing){linkDialog(p,kind,existing);return;}clear();tile(linkCode[kind]);r.stairs.push({...p,kind,target:null});draw();status.textContent="Placed "+kind+". Click it again or use Edit grid link to choose its destination.";return;}else if(brush==="erase")clear();else if(brush==="spawn"||brush==="exit"){if(same(brush==="spawn"?r.exit:r.spawn))return;clear();tile(".");r[brush]=p;}else if(!same(r.spawn)&&!same(r.exit)){clear();tile(".");if(brush==="enemy"&&r.enemies.length<100)r.enemies.push({...p,monster:enemyId,settings:structuredClone(enemySettings),boss:enemyBoss});else if(brush==="prop"&&r.props.length<150)r.props.push({...p,type:prop});}draw();}
 canvas.addEventListener("pointerdown",e=>{if(e.button!==0)return;painting=true;paint(e,true);if(painting)canvas.setPointerCapture(e.pointerId);else e.preventDefault();});canvas.addEventListener("pointermove",e=>{if(painting)paint(e);});for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>painting=false);
 function saveGrid(close){r.name=name.value.trim();const problem=validateRoom(r,root.monsters);if(problem){status.textContent=problem;return;}const templates=new Map(root.roomTemplates??[]);templates.set(r.id,r);for(const id of templates.keys()){const graph=roomGraph(templates,id);if(graph.reason){status.textContent=graph.reason;return;}}if(save(structuredClone(r))){if(close)d.close();else{saved.replaceChildren();for(const [id,label] of [["","New template"],...[...root.roomTemplates.values()].map(a=>[a.id,a.name])]){const o=document.createElement("option");o.value=id;o.textContent=label;saved.append(o);}saved.value=r.id;draw();status.textContent="Saved to Dev Rooms. Continue editing or select another grid."+(r.stairs.some(p=>p.target===null)?" Unlinked stairs are inactive until linked.":"");}}else status.textContent="Room rejected. Check existing links and dungeon bosses.";}
 button("Save grid / keep editing",()=>saveGrid(false));button("Save to Dev Rooms",()=>saveGrid(true));button("Close",()=>d.close());d.addEventListener("close",()=>d.remove(),{once:true});d.showModal();draw();
}
