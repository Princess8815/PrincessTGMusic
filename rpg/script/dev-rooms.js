import {ROOM_WALLS,ROOM_WATER,roomCodeValid,roomDry,roomWet,roomWall,runtimeRoomTile,waterEscapes,installRoomTerrain} from "./room-terrain.js";
import {spawnSettings,configureEnemy} from "./enemy-placement.js";
export const ROOM_LIMIT=60;
const key=(x,y)=>x+","+y;
const pos=(p,w,h)=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<w&&p.y<h;
const open=(r,p)=>pos(p,r.width,r.height)&&roomDry(r.tiles[p.y][p.x]);
export function validateRoom(r,monsters){
 if(!r||!/^[-a-z0-9]{1,80}$/.test(r.id)||typeof r.name!=="string"||!r.name.trim()||r.name.length>60||![r.width,r.height].every(n=>Number.isInteger(n)&&n>=5&&n<=ROOM_LIMIT)||!Array.isArray(r.tiles)||r.tiles.length!==r.height||r.tiles.some(t=>typeof t!=="string"||t.length!==r.width||[...t].some(c=>!roomCodeValid(c))))return "Invalid room dimensions or tiles";
 if(!open(r,r.spawn)||!open(r,r.exit)||key(r.spawn.x,r.spawn.y)===key(r.exit.x,r.exit.y))return "Mark distinct spawn and exit floor tiles";
 const seen=new Set([key(r.spawn.x,r.spawn.y)]),q=[r.spawn];
 for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy},k=key(p.x,p.y);if(open(r,p)&&!seen.has(k)){seen.add(k);q.push(p);}}
 if(seen.size!==r.tiles.reduce((n,t)=>n+[...t].filter(roomDry).length,0))return "Connect all floor tiles to spawn";
 if(waterEscapes((x,z)=>r.tiles[z]?.[x],r.width,r.height).missing)return "Every water level needs a reachable dry bank for an escape ladder";
 for(let x=0;x<r.width;x++)if(!roomWall(r.tiles[0][x])||!roomWall(r.tiles[r.height-1][x]))return "Keep the perimeter enclosed";
 for(let z=0;z<r.height;z++)if(!roomWall(r.tiles[z][0])||!roomWall(r.tiles[z][r.width-1]))return "Keep the perimeter enclosed";
 if(r.stairs!==undefined&&(!Array.isArray(r.stairs)||r.stairs.length>8||r.stairs.some(p=>!open(r,p)||r.tiles[p.y][p.x]!=="v"||typeof p.target!=="string"||p.target===r.id)||new Set(r.stairs.map(p=>key(p.x,p.y))).size!==r.stairs.length))return "Invalid stair destination";
 if(r.tiles.reduce((n,t)=>n+[...t].filter(c=>c==="v").length,0)!==(r.stairs?.length??0))return "Assign a destination to every stair";
 if(!Array.isArray(r.enemies)||r.enemies.length>100||!Array.isArray(r.props)||r.props.length>150)return "Too many room assets";
 const cells=new Set([key(r.spawn.x,r.spawn.y),key(r.exit.x,r.exit.y)]);for(const p of r.stairs??[]){const k=key(p.x,p.y);if(cells.has(k))return "Stairs cannot cover spawn or exit";cells.add(k);}
 for(const e of [...r.enemies,...r.props]){const k=key(e.x,e.y);if(!open(r,e)||cells.has(k))return "Assets must occupy distinct floor tiles";cells.add(k);if(e.monster?!spawnSettings(monsters[e.monster],e.settings):!["sign","mine-lantern","mine-cart","npc"].includes(e.type))return "Invalid room asset";}
 return "";
}
export function defaultRoom(w=15,h=15,id="room-"+crypto.randomUUID()){return {id,name:"New room",width:w,height:h,tiles:Array.from({length:h},(_,y)=>y===0||y===h-1?"#".repeat(w):"#"+".".repeat(w-2)+"#"),spawn:{x:Math.floor(w/2),y:h-2},exit:{x:Math.floor(w/2),y:h-3},enemies:[],props:[],stairs:[]};}
export function roomScene(root,r,id,source,arrival,dungeon){
 const scene={id,name:r.name,devRoom:true,roomTemplate:r.id,dungeon:!!dungeon,elevation:0,width:r.width,height:r.height,tileSize:root.tileSize,tiles:r.tiles.map(row=>[...row].map(runtimeRoomTile).join("")),roomTerrain:new Map(r.tiles.flatMap((row,z)=>[...row].map((t,x)=>[key(x,z),t]))),spawn:{...r.spawn},portals:[{...r.exit,target:source,arrival:{...arrival},label:"Exit "+r.name,devRoomExit:true}],objects:r.props.map((p,i)=>({...p,id:id+"-prop-"+i,collected:false,text:p.text??r.name,name:p.type==="npc"?"Room attendant":p.type,skin:"#d8b98c",gills:"#b97554"})),enemySpawns:r.enemies.map((e,i)=>({...structuredClone(e),id:id+"-enemy-"+i})),regions:[{id,name:r.name,startX:0,startY:0,endX:r.width,endY:r.height}],items:root.items,monsters:root.monsters,buildings:[],furniture:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},assetRevision:0};installRoomTerrain(scene);return scene;
}
export function roomCatalogue(root,scene){
 return {name:"Dev Rooms",items:[...(root.roomTemplates?.values()??[])].flatMap(r=>scene.customMineFloor?[{kind:"room-stamp",id:r.id,name:r.name+" · stamp floor",w:r.width,h:r.height,room:r,rotation:0,entries:[r.spawn]},{kind:"room-entry",id:r.id,name:r.name+" · dungeon entrance",w:1,h:1,dungeon:true,rotation:0,entries:[]}]:[{kind:"room-entry",id:r.id,name:r.name+" · room",w:3,h:3,dungeon:false,rotation:0,entries:[{x:1,y:3}]},{kind:"room-entry",id:r.id,name:r.name+" · dungeon entrance",w:1,h:1,dungeon:true,rotation:0,entries:[]}])};
}
export function roomAssetAt(scene,x,y){
 const p=scene.portals?.find(p=>p.devRoomEntry&&(p.x===x&&p.y===y||p.roomBuilding&&x>=p.roomBuilding.x&&x<p.roomBuilding.x+3&&y>=p.roomBuilding.y&&y<p.roomBuilding.y+3));
 if(!p)return null;const b=p.roomBuilding;return {kind:"room-entry",id:p.templateId,name:p.label,source:p.assetId,x:b?.x??p.x,y:b?.y??p.y,w:b?3:1,h:b?3:1,dungeon:p.roomDungeon,rotation:0,entries:b?[{x:b.x+1,y:b.y+3}]:[]};
}
function validStairs(root,r){return (r.stairs??[]).every(p=>{const target=root.roomTemplates?.get(p.target);return target&&!(target.stairs?.length);});}
function installRoomStairs(root,scene,r){for(const [i,p] of (r.stairs??[]).entries()){const template=root.roomTemplates.get(p.target),id=scene.id+"-lower-"+i,child=roomScene(root,template,id,scene.id,{x:p.x,y:p.y},false);child.name=template.name+" · Lower floor";child.paidRequired=scene.paidRequired;child.roomLower=true;child.portals[0].roomStair="up";scene.portals.push({x:p.x,y:p.y,target:id,label:"Descend stairs",roomStair:"down",arrival:child.spawn,paidRequired:scene.paidRequired});root.interiors[id]=child;root.returnPoints[id]={x:p.x,y:p.y};}}
function removeRoomStairs(root,scene){for(const p of scene?.portals??[])if(p.roomStair==="down"){delete root.interiors[p.target];delete root.returnPoints[p.target];}}
export function applyRoomTemplate(root,e){
 if(e.room?.id!==e.id||validateRoom(e.room,root.monsters)||!validStairs(root,e.room)||e.room.stairs?.length&&[...(root.roomTemplates?.values()??[])].some(r=>r.stairs?.some(p=>p.target===e.id)))return false;if(Object.values(root.interiors??{}).some(scene=>scene.devRoom&&scene.dungeon&&scene.roomTemplate===e.id)&&!e.room.enemies.some(a=>a.boss===true))return false;
 root.roomTemplates??=new Map();if(!root.roomTemplates.has(e.id)&&root.roomTemplates.size>=40)return false;
 root.roomTemplates.set(e.id,structuredClone(e.room));
 for(const scene of Object.values(root.interiors??{}))if(scene.devRoom&&scene.roomTemplate===e.id){const door=scene.portals.find(p=>p.devRoomExit);if(!door)continue;removeRoomStairs(root,scene);const next=roomScene(root,e.room,scene.id,door.target,door.arrival,scene.dungeon);next.paidRequired=scene.paidRequired;next.roomLower=scene.roomLower;if(scene.roomLower)next.portals[0].roomStair="up";root.interiors[scene.id]=next;installRoomStairs(root,next,e.room);}return true;
}
export function applyRoomEntrance(root,scene,e,check){
 const template=root.roomTemplates?.get(e.id),old=scene.portals.find(p=>p.devRoomEntry&&p.assetId===e.source);
 if(e.action==="remove"){if(!old)return false;scene.portals=scene.portals.filter(p=>p!==old);if(old.roomBuilding)scene.buildings=scene.buildings.filter(b=>b.id!==old.roomBuilding.id);removeRoomStairs(root,root.interiors[old.target]);delete root.interiors[old.target];delete root.returnPoints[old.target];scene.assetRevision=(scene.assetRevision??0)+1;return true;}
 if(!template||!["place","move"].includes(e.action)||e.action==="move"&&!old)return false;
 const dungeon=e.dungeon===true||scene.customMineFloor===true,w=dungeon?1:3;if(dungeon&&!template.enemies.some(a=>a.boss===true))return false;
 if(check(scene,{...e,kind:"room-entry",w,h:w,dungeon},e.x,e.y))return false;
 const id=old?.target??"dev-room-"+e.uid,b=dungeon?null:{id:"room-building-"+e.uid,type:"townhall",label:template.name,x:e.x,y:e.y,width:3,height:3,rotation:0},at={x:e.x+(b?1:0),y:e.y+(b?3:0)};
 if(old){scene.portals=scene.portals.filter(p=>p!==old);if(old.roomBuilding)scene.buildings=scene.buildings.filter(a=>a.id!==old.roomBuilding.id);}
 const p={...at,target:id,assetId:old?.assetId??"room-entry:"+e.uid,label:"Enter "+template.name,templateId:e.id,devRoomEntry:true,roomDungeon:dungeon,paidRequired:scene.paidRequired===true||scene.areaAt?.(at.x,at.y)?.memberOnly===true,...(b?{roomBuilding:{id:b.id,x:b.x,y:b.y},devBuilding:"building:"+b.id}:{})};
 if(b)scene.buildings.push(b);scene.portals.push(p);root.interiors[id]=roomScene(root,template,id,scene.id,at,dungeon);root.interiors[id].paidRequired=p.paidRequired;removeRoomStairs(root,{portals:[...Object.keys(root.interiors).filter(k=>k.startsWith(id+"-lower-")).map(target=>({roomStair:"down",target}))]});installRoomStairs(root,root.interiors[id],template);root.returnPoints[id]=at;scene.assetRevision=(scene.assetRevision??0)+1;return true;
}
export function linkRoomEntrance(root,scene,e){
 const p=scene.portals.find(p=>p.devRoomEntry&&p.assetId===e.source),r=root.roomTemplates?.get(e.id);if(!p||!p.roomDungeon||!r||!r.enemies.some(a=>a.boss===true))return false;
 p.templateId=e.id;p.label="Enter "+r.name;removeRoomStairs(root,root.interiors[p.target]);root.interiors[p.target]=roomScene(root,r,p.target,scene.id,{x:p.x,y:p.y},true);root.interiors[p.target].paidRequired=p.paidRequired;installRoomStairs(root,root.interiors[p.target],r);scene.assetRevision=(scene.assetRevision??0)+1;return true;
}
export function openRoomDesigner(root,save){
 const d=document.createElement("dialog"),tools=document.createElement("div"),canvas=document.createElement("canvas"),status=document.createElement("p");d.append(tools,canvas,status);document.body.append(d);d.style.cssText="width:min(95vw,1050px);max-height:90vh;overflow:auto;background:#203c41;color:#fff2cc";tools.style.cssText="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:10px";canvas.style.cssText="width:min(100%,780px);height:auto;display:block;touch-action:none;image-rendering:pixelated";
 let r=defaultRoom(),brush="wall:#",enemyId=Object.keys(root.monsters)[0],enemySettings={},enemyBoss=false,prop="sign",painting=false;
 const select=rows=>{const el=document.createElement("select");for(const [v,label] of rows){const o=document.createElement("option");o.value=v;o.textContent=label;el.append(o);}tools.append(el);return el;};
 const button=(name,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=name;b.onclick=fn;tools.append(b);return b;};
 const input=(name,type,value,min,max)=>{const l=document.createElement("label"),el=document.createElement("input");l.textContent=name+" ";el.type=type;el.value=value;if(min!==undefined)el.min=min;if(max!==undefined)el.max=max;l.append(el);tools.append(l);return el;};
 const saved=select([["","New template"],...[...(root.roomTemplates?.values()??[])].map(r=>[r.id,r.name])]),name=input("Name","text",r.name),width=input("Width","number",15,5,ROOM_LIMIT),height=input("Height","number",15,5,ROOM_LIMIT);name.maxLength=60;
 const tool=select([...Object.entries(ROOM_WALLS).map(([id,v])=>["wall:"+id,v.name+" wall"]),...Object.entries(ROOM_WATER).map(([id,v])=>["water:"+id,v.name]),["floor","Floor"],["stairs","Stairs down"],["spawn","Spawn"],["exit","Exit"],["enemy","Enemy"],["prop","Prop"],["erase","Erase object"]]);tool.onchange=()=>brush=tool.value;const lower=select([["","Stairs destination (saved room)"],...[...(root.roomTemplates?.values()??[])].filter(r=>!r.stairs?.length).map(r=>[r.id,r.name])]);
 const enemies=select(Object.entries(root.monsters).map(([id,m])=>[id,m.name]));enemies.onchange=()=>{enemyId=enemies.value;enemySettings={};enemyBoss=false;};
 button("Enemy stats / mechanics",()=>configureEnemy(root.monsters[enemyId],{...enemySettings,boss:enemyBoss},v=>{const {boss,...settings}=v;enemyBoss=boss;enemySettings=settings;}));
 const props=select([["sign","Sign"],["npc","NPC"],["mine-lantern","Lantern"],["mine-cart","Mine cart"]]);props.onchange=()=>prop=props.value;
 const ctx=canvas.getContext("2d"),cell=16;
 function draw(){canvas.width=r.width*cell;canvas.height=r.height*cell;for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++){const t=r.tiles[y][x],style=ROOM_WALLS[t]??ROOM_WATER[t];ctx.fillStyle=style?"#"+style.color.toString(16).padStart(6,"0"):"#c2b89a";ctx.fillRect(x*cell,y*cell,cell-1,cell-1);}const mark=(p,c,l)=>{ctx.fillStyle=c;ctx.fillRect(p.x*cell+1,p.y*cell+1,cell-3,cell-3);ctx.fillStyle="#172327";ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillText(l,p.x*cell+cell/2,p.y*cell+12);};for(const p of r.stairs??[])mark(p,"#c3b6ec","↓");mark(r.spawn,"#94df8c","S");mark(r.exit,"#f8d477","X");for(const e of r.enemies)mark(e,e.boss?"#df8ce2":"#e58b84",e.boss?"B":"E");for(const p of r.props)mark(p,"#9ad8ee","P");status.textContent=r.width+" × "+r.height+" · "+r.enemies.length+" enemies · "+(validateRoom(r,root.monsters)||"Ready to save");}
 function load(v){r=structuredClone(v);r.stairs??=[];name.value=r.name;width.value=r.width;height.value=r.height;draw();}
 saved.onchange=()=>load(saved.value?root.roomTemplates.get(saved.value):defaultRoom());
 button("New / resize",()=>{const w=width.valueAsNumber,h=height.valueAsNumber;if(!Number.isInteger(w)||!Number.isInteger(h)||w<5||h<5||w>ROOM_LIMIT||h>ROOM_LIMIT)return;if(confirm("Create a blank grid? Unsaved changes will be replaced."))load({...defaultRoom(w,h),name:name.value.trim()||"New room"});});
 function paint(e){const b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*r.width),y=Math.floor((e.clientY-b.top)/b.height*r.height);if(!pos({x,y},r.width,r.height))return;const p={x,y},k=key(x,y),same=q=>key(q.x,q.y)===k;const clear=()=>{r.enemies=r.enemies.filter(q=>!same(q));r.props=r.props.filter(q=>!same(q));r.stairs=(r.stairs??[]).filter(q=>!same(q));if(r.tiles[y][x]==="v")r.tiles[y]=r.tiles[y].slice(0,x)+"."+r.tiles[y].slice(x+1);};const tile=t=>{r.tiles[y]=r.tiles[y].slice(0,x)+t+r.tiles[y].slice(x+1);};
 if(brush.startsWith("wall:")||brush.startsWith("water:")){if(same(r.spawn)||same(r.exit))return;clear();tile(brush.split(":")[1]);}else if(brush==="floor"){if(r.tiles[y][x]==="v")clear();tile(".");}else if(brush==="stairs"){if(same(r.spawn)||same(r.exit)||!lower.value||lower.value===r.id||r.stairs.length>=8)return;clear();tile("v");r.stairs.push({...p,target:lower.value});}else if(brush==="erase")clear();else if(brush==="spawn"||brush==="exit"){if(same(brush==="spawn"?r.exit:r.spawn))return;clear();tile(".");r[brush]=p;}else if(!same(r.spawn)&&!same(r.exit)){clear();tile(".");if(brush==="enemy"&&r.enemies.length<100)r.enemies.push({...p,monster:enemyId,settings:structuredClone(enemySettings),boss:enemyBoss});else if(brush==="prop"&&r.props.length<150)r.props.push({...p,type:prop});}draw();}
 canvas.addEventListener("pointerdown",e=>{painting=true;canvas.setPointerCapture(e.pointerId);paint(e);});canvas.addEventListener("pointermove",e=>{if(painting)paint(e);});for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>painting=false);
 button("Save to Dev Rooms",()=>{r.name=name.value.trim();const problem=validateRoom(r,root.monsters);if(problem){status.textContent=problem;return;}if(save(structuredClone(r)))d.close();});button("Close",()=>d.close());d.addEventListener("close",()=>d.remove(),{once:true});d.showModal();draw();
}
