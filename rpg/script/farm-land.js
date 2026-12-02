// Account-owned farm estate. Coordinates are world atlas areas, not individual tiles.
export const FARM_X=49,FARM_Z=51,MAX_FARM_PLOTS=5000;
export const farmKey=(x,z)=>x+","+z;
export const STARTER=farmKey(FARM_X,FARM_Z);
export function estateArea(x,z){return Number.isInteger(x)&&Number.isInteger(z)&&x>=47&&x<=51&&z>=51&&z<=58;}
export function ownedLand(w,x,z){return estateArea(x,z)&&(farmKey(x,z)===STARTER||w.farmLand?.includes(farmKey(x,z)));}
export function landPrice(w){return Math.ceil(100*1.5**(w.farmLand?.length??0));}
export function landState(w,x,z){
 if(!estateArea(x,z))return null;if(ownedLand(w,x,z))return "owned";
 return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>ownedLand(w,x+dx,z+dz))?"available":"locked";
}
export function restoreLand(w,raw){w.farmLand=[];if(!Array.isArray(raw))return;for(const id of raw){if(typeof id!=="string")continue;const [x,z]=id.split(",").map(Number);if(id===farmKey(x,z)&&estateArea(x,z)&&id!==STARTER&&!w.farmLand.includes(id))w.farmLand.push(id);}}
export function estateTile(x,y){return x>=0&&y>=0;}
// Starter parcel local origin (24 tiles per atlas area south of legacy Willowfin).
export function relocateFarm(w,x,y){
 const old=w.regions.find(r=>r.id==="farm");w.oldFarm={...old};old.id="north-fields";old.name="North Willowfin Fields";
 w.regions.push({id:"farm",name:"Willowfin Farm",startX:x,endX:x+24,startY:y,endY:y+24});
 w.geography.areas["north-fields"]={...w.geography.areas.farm};
 w.farmOrigin={x,y};w.farmLand=[];w.farmTerrain=new Map();
 const put=(a,b,t)=>w.farmTerrain.set(farmKey(x+a,y+b),t);
 // Remove the old farmhouse, leaving the original north road and open land.
 const rows=w.tiles.map(r=>r.split(""));
 for(let yy=old.startY;yy<old.endY;yy++)for(let xx=old.startX;xx<old.endX;xx++)if(rows[yy][xx]==="F")rows[yy][xx]="G";
 w.tiles=rows.map(r=>r.join(""));
 w.buildings=w.buildings.filter(b=>b.id!=="player-house");w.portals=w.portals.filter(p=>p.target!=="house");
 for(let b=0;b<24;b++)for(let a=0;a<24;a++)put(a,b,"G");
 for(let b=3;b<6;b++)for(let a=8;a<14;a++)put(a,b,"F");
 for(let b=2;b<6;b++)for(let a=18;a<22;a++)put(a,b,"W");
 for(let b=6;b<24;b++)put(11,b,"P");
 for(let b=0;b<3;b++)put(11,b,"P");
 // A western road around the house keeps north/south travel connected.
 for(let b=2;b<7;b++)put(7,b,"P");for(let a=7;a<=11;a++){put(a,2,"P");put(a,6,"P");}
 w.buildings.push({id:"player-house",type:"farmhouse",label:"Your House",x:x+8,y:y+3,width:6,height:3});
 w.houseReturn={x:x+10.5,y:y+6};w.returnPoints.house=w.houseReturn;
 w.portals.push({id:"house-entry",target:"house",...w.houseReturn,label:"Enter house"});
 const chest=w.objects.find(o=>o.id==="home-reward-chest");if(chest){chest.x=x+14;chest.y=y+6;}
}
export function describeLand(w,x,z){const s=landState(w,x,z);return s==="owned"?"Owned farmland":s==="available"?"For sale · "+landPrice(w).toLocaleString()+" village coins":s==="locked"?"Farm expansion · Buy adjoining land first":"";}
export function landColor(s){return s==="owned"?"#58ac67":s==="available"?"#f4c658":"#b78c50";}
export function selectLand(hud,x,z){
 const g=hud.game,w=g.world,s=landState(w,x,z);hud.landButton.hidden=true;if(!s)return false;
 hud.selection.textContent="Farm parcel "+x+","+z+" · "+describeLand(w,x,z)+" · "+(w.farmLand.length+1)+" owned areas";
 if(s==="available"){hud.landButton.hidden=false;hud.landButton.disabled=false;hud.landButton.textContent="Buy for "+landPrice(w).toLocaleString()+" village coins";hud.landButton.onclick=async()=>{
  if(landState(w,x,z)!=="available"||g.inventory.isBusy?.()||!g.saves||g.saves.pending&&g.saves.blocked)return;
  const price=landPrice(w);if(g.inventory.count("coin")<price){g.notify("Not enough village coins.");hud.selection.textContent="Not enough village coins · Need "+price.toLocaleString();return;}
  if(!confirm("Buy farm parcel "+x+","+z+" for "+price.toLocaleString()+" village coins?"))return;
  hud.landButton.disabled=true;
  // Wait for old autosaves before changing the shared account state.
  if(!await g.saves.flush()||g.inventory.isBusy?.()||landState(w,x,z)!=="available"||price!==landPrice(w)||g.inventory.count("coin")<price){hud.landButton.disabled=false;g.notify("Could not purchase land. Try again.");return;}
  if(!g.inventory.exchange([{id:"coin",quantity:price}],[])){hud.landButton.disabled=false;return;}
  w.farmLand.push(farmKey(x,z));
  if(!await g.saves.flush()){w.farmLand.pop();g.inventory.add("coin",price);g.notify("Land purchase could not be saved; purchase cancelled. Reload if saving is blocked.");}
  else g.notify("Purchased farmland "+x+","+z+".");
  hud.draw();selectLand(hud,x,z);
 };}
 return true;
}
