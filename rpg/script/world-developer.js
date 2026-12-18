import {DevAssetEditor} from "./dev-asset-editor.js";
import {railAt,stations} from "./railway.js";
import {openRoomDesigner} from "./dev-rooms.js";
import {configureEnemy} from "./enemy-placement.js";
import {resetNpcHomes} from "./npcs.js";
import {isSurfaceMine,dimensions,moduleAnchor,pitPoints,minePortalAllowed,freeCavePiece} from "./custom-mines.js";
import {portalNear,moveThroughPortal} from "./house.js";
import {family,opening,signText,strokeTiles} from "./landscape-assets.js";
import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {groundHeight,walkHeight} from "./landscape-3d.js";
import {resetJump} from "./player-motion.js";
import {canOccupy} from "./world.js";
import {rotateAsset,quarterTurn} from "./asset-rotation.js";
import {assetAt,pathAssetAt,pathAt,assetCatalogue,placementCheck,applyAssetEdit,mineWall,mountainRecess,publishWorldLayout,readWorldLayout,canReconnectWorldLayout,MAX_WORLD_EDITS} from "./world-assets.js?v=map-safe-1";
const button=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const MAX_FLIGHT_CLEARANCE=64;
export const flightHeight=(height,ground)=>clamp(Number.isFinite(height)?height:ground+.8,ground+.12,ground+MAX_FLIGHT_CLEARANCE);
export const flightPitch=pitch=>clamp(Number.isFinite(pitch)?pitch:-Math.PI*.40,-Math.PI/2+.001,Math.PI/2-.001);
export const flightInput=(keys,active,pad)=>Number(keys.has(" ")||!!(active&&pad?.up))-Number(keys.has("shift")||!!(active&&pad?.down));
export class WorldDeveloper{
 constructor(g){
  this.g=g;this.assetEditor=new DevAssetEditor(this);this.allowed=false;this.active=false;this.busy=false;this.fly=false;this.lastA=-Infinity;this.keys=new Set();this.index=0;this.category=0;this.browseCategories=true;this.menuLocked=false;
  this.toggle=button("Developer mode (F8)",()=>void this.switch());this.toggle.hidden=true;document.getElementById("game-options").after(this.toggle);
  this.panel=document.createElement("section");this.panel.hidden=true;this.panel.style.cssText="position:absolute;left:50%;bottom:18px;transform:translateX(-50%);width:min(94%,960px);z-index:40;background:#132e33ee;border:1px solid #d7c79b;border-radius:9px;padding:10px;color:#fff0ce;text-align:center;font:14px system-ui;box-sizing:border-box";
  this.status=document.createElement("div");this.status.setAttribute("role","status");this.status.style.marginBottom="7px";
  this.topMenu=button("↑ Back to categories (L3 / Tab)",()=>this.back());this.topMenu.style.cssText="margin:4px auto;padding:6px 12px;border:1px solid #ffd879;border-radius:5px;color:#fff0ce;background:#42665f";
  this.categoryBar=document.createElement("div");this.categoryBar.setAttribute("aria-label","Asset categories");this.categoryBar.style.cssText="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;padding:4px";
  this.assetLabel=document.createElement("div");this.assetLabel.style.cssText="font-size:12px;color:#e7d7ae;margin:3px 0";
  this.bar=document.createElement("div");this.bar.setAttribute("aria-label","Assets in selected category");this.bar.style.cssText="display:flex;gap:5px;overflow-x:auto;justify-content:flex-start;padding:4px";
  this.categoryBar.addEventListener("wheel",e=>{e.preventDefault();this.back();this.cycle(e.deltaY>0?1:-1);},{passive:false});
  this.bar.addEventListener("wheel",e=>{e.preventDefault();if(this.browseCategories)this.select();this.cycle(e.deltaY>0?1:-1);},{passive:false});
  this.actions=document.createElement("div");this.actions.style.cssText="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-top:6px";
  this.menuToggle=button("Hide & lock menu (M / D-pad down)",()=>this.toggleMenu());this.menuToggle.setAttribute("aria-pressed","false");
  this.compact=document.createElement("div");this.compact.hidden=true;this.compact.style.cssText="position:absolute;right:12px;bottom:12px;z-index:40;display:none;align-items:center;gap:8px;max-width:calc(100% - 24px);padding:5px 8px;border:1px solid #80938d;border-radius:6px;background:#132e33d9;color:#fff0ce;font:12px system-ui";
  this.compactStatus=document.createElement("span");this.compactStatus.style.cssText="max-width:min(420px,50vw);white-space:normal;overflow-wrap:anywhere";
  this.showMenu=button("Unlock menu (M / ↓)",()=>this.toggleMenu());this.showMenu.style.cssText="white-space:nowrap;padding:4px 7px";
  this.compact.append(this.compactStatus,this.showMenu);g.screen.append(this.compact);
  this.actions.append(this.menuToggle,button("Pick / cancel",()=>this.pick()),button("Place",()=>this.place()),button("Remove",()=>this.remove()),button("Undo cave edit (Z / LB + X)",()=>this.undoCave()),button("Rotate 90°",()=>this.rotate()),button("Asset settings (C)",()=>this.configure()),button("Grid room designer",()=>this.designRoom()),button("Import GLB / PNG",()=>{if(this.active&&this.allowed){this.endStroke();this.keys.clear();this.pad=null;void this.assetEditor.open();}}),button("Inspect imported asset",()=>this.assetEditor.inspect()),button("Use mine entrance / ladder (F7 / D-pad →)",()=>this.travelMine()),button("Fly",()=>this.toggleFlight()),button("↑",()=>this.nudge(2)),button("↓",()=>this.nudge(-2)),button("Categories",()=>this.back()),button("Look down",()=>this.lookDown()),button("Retry layout connection",()=>void this.retryLayout()),button("Publish layout",()=>void this.publish()),button("Discard / exit",()=>this.discard()),button("Exit",()=>void this.exit()));
  this.panel.append(this.status,this.topMenu,this.categoryBar,this.assetLabel,this.bar,this.actions);g.screen.append(this.panel);
  watchStaffRole(role=>{this.allowed=role===true;this.toggle.hidden=!this.allowed;if(!this.allowed&&this.active){this.assetEditor.closeState();if(role===false){g.confirmedReload=true;location.reload();}else{this.keys.clear();this.pad=null;}}});
  window.addEventListener("keyup",e=>{this.keys.delete(e.key.toLowerCase());if(e.key.toLowerCase()==="q")this.endStroke("keyboard");});
  const clearInput=()=>{this.keys.clear();this.pad=null;this.lastA=-Infinity;this.endStroke();const id=this.paintPointer?.id;this.paintPointer=null;this.suppressClick=false;if(id!==undefined&&g.canvas.hasPointerCapture?.(id))try{g.canvas.releasePointerCapture(id);}catch{}g.renderer.drag=null;};
  window.addEventListener("blur",clearInput);document.addEventListener("visibilitychange",clearInput);window.addEventListener("focus",()=>{if(this.active){clearInput();this.nextPreview=0;this.nextStream=0;this.repairCamera();}});
  // Do not allow an ordinary gameplay button or inventory dialog to act
  // while a developer avatar is flying through the world.
  document.addEventListener("click",e=>{if((this.active||this.busy)&&!this.panel.contains(e.target)&&!this.compact.contains(e.target)&&e.target!==this.toggle&&g.screen.contains(e.target)&&e.target.closest("button,select,input,a")){e.preventDefault();e.stopImmediatePropagation();}},true);
  g.canvas.addEventListener("pointerdown",e=>{
   if(!this.active||this.busy||e.button!==0||!this.held)return;
   e.preventDefault();e.stopImmediatePropagation();this.paintPointer={id:e.pointerId,x:e.clientX,y:e.clientY};this.suppressClick=true;
   try{g.canvas.setPointerCapture(e.pointerId);}catch{}this.beginStroke("mouse");
  },true);
  g.canvas.addEventListener("pointermove",e=>{const a=this.paintPointer;if(!this.active||a?.id!==e.pointerId)return;
   if(!e.buttons&&e.pointerType==="mouse"){this.endStroke("mouse");this.paintPointer=null;return;}
   e.preventDefault();g.renderer.yaw+=(e.clientX-a.x)*.006;g.renderer.pitch=clamp(g.renderer.pitch-(e.clientY-a.y)*.005,-Math.PI/2+.001,Math.PI/2-.001);a.x=e.clientX;a.y=e.clientY;},true);
  for(const event of ["pointerup","pointercancel","lostpointercapture"])g.canvas.addEventListener(event,e=>{if(this.paintPointer?.id!==e.pointerId)return;this.paintPointer=null;this.endStroke("mouse");},true);
  g.canvas.addEventListener("click",e=>{if(!this.active||this.busy||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();if(this.suppressClick){this.suppressClick=false;return;}if(this.held)this.place();else if(!this.browseCategories&&!this.menuLocked)this.pick();},true);
  g.canvas.addEventListener("pointerdown",e=>{if(e.button===0&&!this.held)this.suppressClick=false;},true);
  g.canvas.addEventListener("wheel",e=>{if(!this.active)return;e.preventDefault();this.cycle(e.deltaY>0?1:-1);},{passive:false});
 }
 async switch(){if(this.active)return this.exit();const g=this.g,s=g.saves;
  if(this.busy||!this.allowed||!g.active||!s?.uid||s.blocked||!g.worldLayout||(g.scene!==g.world&&!g.scene.customMineFloor&&!g.scene.devRoom)||g.paused()||g.combat.hostile()||g.player.mount||g.player.jumpActive||g.workQueue.job){g.notify("Developer mode requires safe outdoor ground or a custom mine, without active work or combat.");return;}
  this.busy=true;g.clearKeys();this.pad=null;try{
   if(!await verifyStaff()||!this.allowed||!g.active||s.auth.currentUser?.uid!==s.uid)throw Error("Staff access required");
   if(!await s.flush())throw Error("Save your character before editing");
   if(!this.allowed||g.paused()||s.blocked||(g.scene!==g.world&&!g.scene.customMineFloor)||g.combat.hostile()||g.player.mount||g.player.jumpActive||g.workQueue.job)throw Error("Return to safe outdoor ground or a custom mine");
   resetNpcHomes(g.world);for(const scene of Object.values(g.world.interiors??{}))resetNpcHomes(scene);
   this.original={mapId:g.player.mapId,x:g.player.x,y:g.player.y,facing:g.player.facing,mode:g.renderer.mode};this.pad=null;this.lastA=-Infinity;
   s.stop();g.clearKeys();g.combat.clearEncounter();g.workQueue.cancel("");g.player.furniturePreview=null;
   g.player.devEditing=true;g.player.devFlying=false;this.nextPreview=0;this.nextStream=0;g.expedition.resourceCache.clear();this.active=true;this.fly=false;this.height=walkHeight(g.scene,g.player.x/g.scene.tileSize,g.player.y/g.scene.tileSize);this.edits=[...g.worldLayout.edits];this.layoutConflict=false;this.nextLayoutRetry=0;this.dirty=false;this.changedWorld=false;this.held=null;this.category=0;this.index=0;this.browseCategories=true;
   g.renderer.setMode("first");this.setMenuLocked(false);this.toggle.textContent="Exit developer mode (F8)";
   this.hideElements=[...g.screen.querySelectorAll(".hotbar-utilities,#inventory-bar,#selected-item,#mobile-interact,#rpg-game-actions")];this.hiddenStyles=this.hideElements.map(el=>el.style.display);for(const el of this.hideElements)el.style.display="none";
   this.catalogue=assetCatalogue(g.scene,g.world);this.renderBar();void this.assetEditor.start();this.message(g.worldLayout.available?"Developer mode: no gameplay rewards or character saves.":"Shared layout unavailable: preview only. Deploy Firestore rules, then retry the layout connection.");
  }catch(e){g.notify(e.message);}finally{this.busy=false;}
 }
 setMenuLocked(locked){
  this.menuLocked=!!locked;this.panel.hidden=!this.active||this.menuLocked;this.panel.style.display=this.panel.hidden?"none":"";
  this.compact.hidden=!this.active||!this.menuLocked;this.compact.style.display=this.compact.hidden?"none":"flex";
  this.menuToggle.setAttribute("aria-pressed",String(this.menuLocked));
  this.updateCompact();
 }
 toggleMenu(){if(!this.active||this.busy)return;this.endStroke();this.setMenuLocked(!this.menuLocked);this.message(this.menuLocked?"Menu locked · placement and movement still enabled":"Menu unlocked");}
 updateCompact(reason=""){
  if(!this.menuLocked)return;const label=(this.held?.name??"No asset selected")+(this.dirty?" · Unsaved":"")+(reason?" · "+reason:"");
  if(this.compactStatus.textContent!==label)this.compactStatus.textContent=label;this.compactStatus.title=label;
 }
 message(s){this.notice=s;this.noticeUntil=performance.now()+3000;this.status.textContent=s;this.updateCompact(s);}
 categories(){return this.catalogue??=assetCatalogue(this.g.scene,this.g.world);}
 choices(){return this.categories()[this.category]?.items??[];}
 visibleIndices(){const n=this.choices().length,count=Math.min(n,10);if(!n)return [];if(n<=10)return Array.from({length:n},(_,i)=>i);const start=this.index-4;return Array.from({length:count},(_,i)=>(start+i+n)%n);}
 chooseCategory(i,open=true){if(this.busy||this.menuLocked)return;this.endStroke();const cats=this.categories();if(!cats.length)return;this.category=((i%cats.length)+cats.length)%cats.length;this.index=0;this.held=null;this.browseCategories=!open;if(open)this.select();else this.renderBar();}
 renderBar(){
  const cats=this.categories(),options=this.choices();this.index=clamp(this.index,0,Math.max(0,options.length-1));
  this.categoryBar.replaceChildren(...cats.map((o,i)=>{const selected=i===this.category,b=button(o.name+" ("+o.items.length+")",()=>this.chooseCategory(i));b.setAttribute("aria-pressed",String(selected));b.style.cssText="flex:1 0 auto;padding:7px 10px;white-space:nowrap;border:1px solid "+(selected&&this.browseCategories?"#ffd879":selected?"#88d2c3":"#80938d")+";background:"+(selected?"#42665f":"#23484c")+";color:#fff0ce;border-radius:5px";return b;}));
  const cat=cats[this.category];this.topMenu.hidden=this.browseCategories;this.bar.hidden=this.browseCategories;this.bar.style.display=this.browseCategories?"none":"flex";this.assetLabel.textContent=this.browseCategories?"CATEGORY MENU · LB / RB to browse · Y / Enter to open":(cat?.name??"Assets")+" · "+(options.length?this.index+1:0)+" / "+options.length+" · LB / RB or wheel: browse every asset";
  this.bar.replaceChildren(...this.visibleIndices().map((n,i)=>{const o=options[n],selected=n===this.index,b=button((i===9?"0":String(i+1))+" · "+o.name,()=>{this.browseCategories=false;this.index=n;this.select();});b.setAttribute("aria-pressed",String(selected&&!this.browseCategories));b.style.cssText="flex:1 1 0;min-width:68px;min-height:48px;overflow-wrap:anywhere;border:1px solid "+(selected&&!this.browseCategories?"#ffd879":"#80938d")+";background:"+(selected&&!this.browseCategories?"#646244":"#23484c")+";color:#fff0ce;border-radius:5px";return b;}));
  // Keep the active slot visible even on a narrow mobile viewport.
  const selected=this.bar.querySelector('[aria-pressed="true"]');if(selected){const left=selected.offsetLeft-this.bar.offsetLeft,right=left+selected.offsetWidth;if(left<this.bar.scrollLeft)this.bar.scrollLeft=left;else if(right>this.bar.scrollLeft+this.bar.clientWidth)this.bar.scrollLeft=right-this.bar.clientWidth;}
 }
 cycle(d){if(this.busy||this.menuLocked)return;if(this.browseCategories){this.chooseCategory(this.category+d,false);return;}const options=this.choices();if(!options.length)return;this.index=(this.index+d+options.length)%options.length;if(!this.held?.source)this.select();else this.renderBar();}
 select(){if(this.busy||this.menuLocked)return;this.endStroke();const item=this.choices()[this.index];this.browseCategories=false;if(!item){this.held=null;this.renderBar();return;}this.held={...item};this.nextPreview=0;this.renderBar();this.message("Selected "+item.name);}
 rotate(){if(!this.active||this.busy)return;this.endStroke();if(!this.held){this.message("Pick up or select an asset first.");return;}const a=this.held;if(["room-stamp","room-entry"].includes(a.kind)){this.message("Room templates use their designed orientation.");return;}if(a.kind==="landscape"&&opening(a.id)){this.message("Doors and gates inherit the direction of their host wall or fence.");return;}this.held=rotateAsset(a);if(!a.shaft&&(a.kind==="mine"||a.kind==="portal"))this.held.rotation=a.rotation==null?0:quarterTurn(a.rotation+1);this.nextPreview=0;this.message("Rotation: "+this.held.rotation*90+"°");}
 back(){if(this.busy||this.menuLocked)return;this.endStroke();this.held=null;this.browseCategories=true;this.nextPreview=0;this.renderBar();this.message("Category menu · LB / RB to browse, Y to open");}
 repairCamera(){const g=this.g,p=g.player,w=g.scene,t=w.tileSize,h=walkHeight(w,p.x/t,p.y/t);if(!Number.isFinite(g.renderer.yaw))g.renderer.yaw=0;if(!Number.isFinite(g.renderer.pitch))g.renderer.pitch=-Math.PI*.40;if(this.fly){this.height=flightHeight(this.height,h);p.jumpHeight=Math.max(0,this.height-h);g.renderer.pitch=flightPitch(g.renderer.pitch,p.jumpHeight);}else if(!Number.isFinite(p.jumpHeight))p.jumpHeight=0;}
 lookDown(){if(!this.active)return;this.repairCamera();this.g.renderer.pitch=-Math.PI*.40;this.nextPreview=0;}
 toggleFlight(){if(!this.active)return;const g=this.g,w=g.scene,p=g.player,t=w.tileSize;
  if(this.fly){const ground=walkHeight(w,p.x/t,p.y/t);if(!canOccupy(w,p.x,p.y,p.radius,{terrainSlopes:true})||w.accessTile&&!w.accessTile(Math.floor(p.x/t),Math.floor(p.y/t))){this.message("Land on open accessible ground first");return;}this.height=ground;p.jumpHeight=0;}
  else this.height=walkHeight(w,p.x/t,p.y/t)+.8;
  this.fly=!this.fly;p.devFlying=this.fly;if(this.fly)this.lookDown();this.nextPreview=0;this.message(this.fly?"Flying enabled":"Flight disabled");
 }
 nudge(d){if(this.fly){const w=this.g.scene,p=this.g.player;this.height=flightHeight(this.height+d,walkHeight(w,p.x/w.tileSize,p.y/w.tileSize));this.nextPreview=0;}}
 tapA(now){if(now-this.lastA<340){this.lastA=-Infinity;this.toggleFlight();}else this.lastA=now;}
 keyboard(e){if(!this.active||document.querySelector("dialog[open]"))return false;const k=e.key.toLowerCase();e.preventDefault();if(e.repeat)return true;
  if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," ","shift"].includes(k)){this.keys.add(k);return true;}
  if(k==="m"){this.toggleMenu();return true;}if(this.menuLocked&&["escape","tab","r","enter","[","]"].includes(k))return true;if(this.menuLocked&&/^[0-9]$/.test(k))return true;
  if(k==="f7"){this.travelMine();return true;}if(k==="f8"){void this.exit();return true;}if(k==="escape"||k==="tab"){this.back();return true;}if(k==="h"){this.lookDown();return true;}
  if(k==="g"){this.tapA(performance.now());return true;}
  if(k==="z"){this.undoCave();return true;}if(k==="e")this.pick();else if(k==="q"){this.keys.add(k);this.beginStroke("keyboard");}else if(k==="c")this.configure();else if(k==="delete")this.remove();else if(k==="r")this.back();else if(k==="t")this.rotate();else if(k==="enter")this.select();else if(k==="["||k==="]")this.cycle(k==="]"?1:-1);else if(/^[0-9]$/.test(k)){const n=(Number(k)+9)%10;if(this.browseCategories){if(n<this.categories().length)this.chooseCategory(n);}else{const i=this.visibleIndices()[n];if(i!==undefined){this.index=i;this.select();}}}
  return true;
 }
 controller(now,dt,edge,down,x,y,cx,cy){
  if(!this.active)return false;const g=this.g;
  if(document.querySelector("dialog[open]")){this.pad=null;return false;}if(this.busy){this.pad=null;return true;}
  // Consume the developer shortcut before the ordinary Menu button or asset browsing.
  if(edge(9)&&down[4]){this.pad=null;this.endStroke();void this.exit();return true;}
  if(edge(9)&&down[8]){this.pad=null;void this.publish();return true;}
  if(edge(9)){this.pad=null;if(this.menuLocked)this.toggleMenu();else this.message("LB + Menu: exit developer mode · View + Menu: publish");return true;}
  this.repairCamera();if(cx||cy)g.renderer.look(cx,cy,dt);if(edge(0))this.tapA(now);
  if(edge(13)){this.toggleMenu();}if(down[13])y=0;if(!this.menuLocked&&(edge(10)||(edge(8)&&!down[9]))){this.back();this.pad={x,y,up:false,down:false};return true;}
  if(edge(15)){this.travelMine();this.pad=null;return true;}if(down[15])x=0;if(edge(12)){this.configure();this.pad=null;return true;}if(down[12])y=0;if(edge(2)&&down[4]){this.undoCave();return true;}if(edge(4)||edge(5))this.cycle(edge(5)?1:-1);
  if(edge(11))this.rotate();if(edge(3))this.select();if(edge(2))this.remove();if(edge(7))this.pick();if(edge(6))this.beginStroke("controller");if(!down[6])this.endStroke("controller");
  this.pad={x,y,up:!!down[0]&&this.fly&&now-this.lastA>340,down:!!down[1]&&this.fly};if(edge(1)&&!this.fly)this.back();
  return true;
 }
 pathLayer(){return this.held?.kind==="path"||(!this.held&&!this.browseCategories&&this.categories()[this.category]?.name==="Paths");}
 aim(groundOnly=this.pathLayer()||this.held?.kind==="terrain"){
  const g=this.g,w=g.scene,p=g.player,t=w.tileSize,x=p.x/t,z=p.y/t,base=walkHeight(w,x,z)+(p.jumpHeight??0)+1.05,yaw=g.renderer.yaw,pitch=g.renderer.pitch;
  const dx=Math.sin(yaw)*Math.cos(pitch),dz=-Math.cos(yaw)*Math.cos(pitch),dy=Math.sin(pitch);
  let hit=null,lastTile=null,lastAsset=null,last=null,fallback=null;
  for(let d=.45;d<=(this.fly?Math.min(112,Math.max(24,(p.jumpHeight??0)*1.7+12)):24);d+=(this.fly?.3:.2)){const a=x+dx*d,b=z+dz*d,c=base+dy*d,tx=Math.floor(a),ty=Math.floor(b);if((w.customMineFloor||w.devRoom)?(tx<0||ty<0||tx>=w.width||ty>=w.height):!w.areaAt(tx,ty))break;const h=groundHeight(w,a,b),tileKey=tx+","+ty;if(tileKey!==lastTile){lastTile=tileKey;lastAsset=this.held||groundOnly?null:assetAt(w,tx,ty);}const asset=lastAsset;
   if((this.held?.kind==="building"||this.held?.outline)&&d<=8&&(!w.customMineFloor||w.tiles[ty]?.[tx]!=="#"))fallback={x:tx,y:ty};
   if(w.customMineFloor&&this.held?.kind==="room-stamp"&&w.tiles[ty]?.[tx]==="#"&&c>=h-.1&&c<=h+5){last={x:tx,y:ty};break;}
   if(w.customMineFloor&&freeCavePiece(this.held?.id)&&w.tiles[ty]?.[tx]==="#"&&c>=h-.1&&c<=h+5){last={x:tx,y:ty};break;}
   if(w.customMineFloor&&this.held?.kind==="mine-piece"&&this.held.w===5&&w.tiles[ty]?.[tx]==="#"&&c>=h-.1&&c<=h+4.9){const dest=moduleAnchor(tx,ty);if(!w.pieces.has(dest.x+","+dest.y)){last={x:tx,y:ty};break;}}
   if(asset&&!this.held&&c>=h-.15&&c<=h+(asset.kind==="building"?3.8:asset.outline?asset.outlineHeight:asset.kind==="tree"?4:asset.kind==="path"?.10:1.75)){hit=asset;last={x:tx,y:ty};break;}
   if(c<=h+.08){last={x:tx,y:ty};break;}
  }
  if(!last)last=fallback;if(!last)return {hit:null,x:null,y:null};const point=w.customMineFloor&&freeCavePiece(this.held?.id)?{x:last.x-2,y:last.y-2}:w.customMineFloor&&this.held?.kind==="mine-piece"&&this.held.w===5?moduleAnchor(last.x,last.y):this.held?.centeredObject?{x:last.x-(this.held.w-1)/2,y:last.y-(this.held.h-1)/2}:last;
  return {...point,hit:groundOnly?pathAssetAt(w,last.x,last.y):hit??(this.held?null:assetAt(w,last.x,last.y))};
 }
 pick(){if(!this.active||this.busy||!this.g.renderer.view)return;this.endStroke();if(this.held){this.held=null;this.nextPreview=0;this.message("Selection cancelled");return;}
  const a=this.aim().hit;if(!a){this.message("Aim at an existing asset to pick it up.");return;}// Picking is a world action, not a catalogue navigation action. Only explicit selection opens a category.
  this.held=a;this.nextPreview=0;this.message("Holding "+a.name+"; aim at new ground and place.");
 }
 edit(action,a,x,y){if(this.edits.length>=MAX_WORLD_EDITS){this.message("World edit limit reached");return false;}const e={uid:crypto.randomUUID(),kind:a.kind,action,id:a.id??"",source:a.source??"",x,y,rotation:a.rotation??null};if(this.g.scene.customMineFloor||this.g.scene.devRoom)e.mapId=this.g.scene.id;if(a.kind==="terrain"){e.radius=a.radius;e.strength=a.strength;if(a.id==="water")e.level=this.stroke?.level??this.waterLevel(x,y);if(a.id==="flatten")e.level=this.stroke?.level??groundHeight(this.g.scene,x+.5,y+.5,true);}if(isSurfaceMine(a)){e.w=a.w;e.h=a.h;e.name=a.mineName??a.name?.replace(/ \(\d+ × \d+\)$/,"")??"Mine";}if(a.kind==="object"&&a.id==="sign")e.text=signText(a.text);if(a.kind==="object"&&a.id==="npc")e.name=a.npcName??a.name;if(a.kind==="landscape"&&opening(a.id))e.memberOnly=a.memberOnly===true;if(a.kind==="enemy"){e.settings=a.settings??{};e.boss=a.boss===true;}if(a.kind==="room-entry")e.dungeon=a.dungeon===true;if(a.kind==="railway"){e.height=Number.isFinite(a.height)?a.height:null;e.stationName=a.stationName??"Train Station";e.fare=a.fare??5;e.route=a.route??"";e.stationSize=a.stationSize??2;e.trainCount=a.trainCount??1;}
  if(action!=="remove"&&!isSurfaceMine(a)&&!a.shaft&&(a.kind==="mine"||a.kind==="portal"&&a.id!=="slime-dungeon"))e.wall=mineWall(this.g.world,x,y,a.rotation);
  if(a.id==="fill"&&this.g.scene.customMineFloor){const p=this.g.player,t=this.g.scene.tileSize;if(Math.hypot(x+.5-p.x/t,y+.5-p.y/t)<1||this.original.mapId===this.g.scene.id&&Math.hypot(x+.5-this.original.x/t,y+.5-this.original.y/t)<1){this.message("Move clear before filling cave floor");return false;}}
  if(a.centeredObject){e.x=x+(a.w-1)/2;e.y=y+(a.h-1)/2;}
  if(!applyAssetEdit(this.g.world,e)){this.message("Asset change was rejected");return false;}
  this.edits.push(e);this.dirty=true;this.changedWorld=true;if(!["path","landscape","object"].includes(a.kind))this.g.expedition.resourceCache.clear();this.message(action==="remove"?"Removed "+a.name:"Placed "+a.name);return true;
 }
 undoCave(){if(!this.active||this.busy||!this.g.scene.customMineFloor)return;this.endStroke();const w=this.g.scene,p=this.g.player;if(this.edit("place",{kind:"mine-piece",id:"undo",name:"Undo cave sculpt"},w.spawn.x,w.spawn.y)){if(!canOccupy(w,p.x,p.y,p.radius,{terrainSlopes:true})){p.x=(w.spawn.x+.5)*w.tileSize;p.y=(w.spawn.y+.5)*w.tileSize;this.height=walkHeight(w,p.x/w.tileSize,p.y/w.tileSize);}this.nextPreview=0;}}
 designRoom(){if(!this.active||!this.allowed||this.busy)return;this.endStroke();this.keys.clear();this.pad=null;openRoomDesigner(this.g.world,room=>{if(!this.active||!this.allowed||this.edits.length>=MAX_WORLD_EDITS)return false;const e={uid:crypto.randomUUID(),kind:"room-template",action:"place",id:room.id,room};if(!applyAssetEdit(this.g.world,e)){this.message("Room template rejected");return false;}this.edits.push(e);this.dirty=true;this.changedWorld=true;this.catalogue=null;this.renderBar();this.message("Saved to Dev Rooms; publish to share the template.");return true;});}
 configure(){
  if(!this.active||this.busy)return;this.endStroke();const a=this.held??this.aim().hit;
  if(!a){this.message("Select or aim at an asset with settings.");return;}
  if(a.kind==="railway"){const h=window.prompt("Rail elevation in tiles (blank = auto-connect)",Number.isFinite(a.height)?String(a.height):"");if(h===null)return;const height=h.trim()===""?null:Number(h);if(height!==null&&(!Number.isFinite(height)||Math.abs(height)>100)){this.message("Use a height between -100 and 100.");return;}const next={...a,height};if(a.id==="rail-station"){const name=window.prompt("Station name",a.stationName??"Train Station");if(name===null)return;const fare=window.prompt("Fare in Village Coins",String(a.fare??5));if(fare===null||!Number.isSafeInteger(Number(fare))||Number(fare)<0)return;const options=stations(this.g.world).filter(s=>s.stationId!==a.stationId);const existing=(a.route??"").split(",").map(id=>options.findIndex(s=>s.stationId===id)+1).filter(n=>n>0).join(",");const order=window.prompt("Route stop numbers in order, comma separated (blank = all connected stations):\n"+options.map((s,i)=>(i+1)+". "+s.stationName).join("\n"),existing);if(order===null)return;const ids=order.trim()?order.split(",").map(n=>options[Number(n.trim())-1]?.stationId):[];if(ids.some(id=>!id)){this.message("Invalid route stop.");return;}const size=window.prompt("Station size (1–8; expand any time)",String(a.stationSize??2));if(size===null||!Number.isInteger(+size)||+size<1||+size>8)return;const count=window.prompt("Number of trains assigned to this station route (1–12)",String(a.trainCount??1));if(count===null||!Number.isInteger(+count)||+count<1||+count>12)return;Object.assign(next,{stationName:name,fare:Number(fare),route:ids.join(","),stationSize:+size,trainCount:+count});}if(a.source&&!this.edit("move",next,a.x,a.y))return;this.held=a.source?railAt(this.g.scene,a.x,a.y):next;this.nextPreview=0;this.message("Railway settings saved.");return;}
  if(a.kind==="room-entry"&&a.source&&a.dungeon){const options=[...(this.g.world.roomTemplates?.values()??[])];const answer=window.prompt("Assign this dungeon entrance to a room:\n"+options.map((r,i)=>(i+1)+". "+r.name).join("\n"),"1");if(answer===null)return;const room=options[Number(answer)-1];if(!room||!confirm("Replace the destination of this custom entrance with "+room.name+"?"))return;const e={uid:crypto.randomUUID(),kind:"room-link",action:"place",id:room.id,source:a.source,...(this.g.scene.customMineFloor?{mapId:this.g.scene.id}:{})};if(this.edits.length>=MAX_WORLD_EDITS||!applyAssetEdit(this.g.world,e))return;this.edits.push(e);this.dirty=true;this.changedWorld=true;this.held=null;this.message("Dungeon entrance reassigned.");return;}
  if(a.kind==="enemy"){this.keys.clear();this.pad=null;configureEnemy(this.g.world.monsters[a.id],{...a.settings,boss:a.boss},settings=>{if(!this.active||!this.allowed)return;const {boss,...stats}=settings,next={...a,settings:stats,boss,name:stats.name};if(a.source&&!this.edit("move",next,a.x,a.y))return;this.held=next;this.nextPreview=0;this.message("Enemy settings ready");});return;}
  if(a.kind==="terrain"){const value=window.prompt("Brush radius (1–8 tiles), strength (0.1–4). Example: 4, 1.5",a.radius+", "+a.strength);if(value===null)return;const [radius,strength]=value.split(/[,x×]/).map(Number);if(!Number.isInteger(radius)||radius<1||radius>8||!Number.isFinite(strength)||strength<.1||strength>4){this.message("Invalid brush radius or strength");return;}this.held={...a,radius,strength};this.nextPreview=0;this.message(a.name+" · radius "+radius+" · strength "+strength);return;}
  if(isSurfaceMine(a)){
   if(a.id==="custom-excavation"){const v=window.prompt("Excavation width × length (3–12 tiles each)",a.w+" x "+a.h);if(v===null)return;const match=v.match(/^\s*(\d+)\s*[x×,]\s*(\d+)\s*$/i);if(!match||!dimensions(+match[1],+match[2])){this.message("Use dimensions such as 6 x 8, between 3 and 12.");return;}a.w=+match[1];a.h=+match[2];}
   if(!a.source){const name=window.prompt("Mine name",a.mineName??"Mine");if(name===null)return;a.mineName=name.trim().slice(0,60)||"Mine";}
   this.held={...a,name:(a.mineName??a.name.replace(/ \(\d+ × \d+\)$/,""))+(a.id==="custom-excavation"?" ("+a.w+" × "+a.h+")":"")};this.nextPreview=0;this.message("Mine settings ready. LT places the preview.");return;
  }
  if(a.kind==="object"&&a.id==="sign"){const value=window.prompt("Sign text (up to 160 characters)",a.text??"Welcome");if(value===null)return;a.text=signText(value);}
  else if(a.kind==="object"&&a.id==="npc"){const name=window.prompt("Axolotl name (up to 40 characters)",a.npcName??a.name??"Villager");if(name===null)return;a.npcName=name.trim().slice(0,40)||"Villager";a.name=a.npcName;}
  else if(a.kind==="landscape"&&opening(a.id)){a.memberOnly=!a.memberOnly;}
  else{this.message("Only named assets, terrain brushes, gates and doors have settings.");return;}
  if(a.source){if(!this.edit("move",a,a.x,a.y))return;}
  if(this.held)this.held={...a};this.nextPreview=0;
  this.message(a.id==="npc"?"Axolotl name saved":a.id==="sign"?"Sign text saved":a.memberOnly?"Members-only lock enabled":"Open to all players");
 }
 waterLevel(x,y){const w=this.g.scene,s=w.waterModel?.sample(x+.5,y+.5);return s?.edge>=0?s.height:groundHeight(w,x+.5,y+.5,true)-.22;}
 beginStroke(input){
  if(!this.active||this.busy||!this.held){this.place();return;}
  if(this.held.source||["room-entry","room-stamp"].includes(this.held.kind)||isSurfaceMine(this.held)||this.held.kind==="mine-piece"&&this.held.id!=="fill"){this.place();return;}
  this.stroke={input,last:null,seen:new Set(),asset:{...this.held},count:0};this.paintStroke();
 }
 endStroke(input){if(!this.stroke||input&&this.stroke.input!==input)return;const {count,asset}=this.stroke;this.stroke=null;if(count&&asset.kind==="terrain")this.g.expedition.refreshEscapeLadders();if(count>1)this.message("Placed "+count+" assets");}
 paintStroke(q=this.aim()){
  const s=this.stroke;if(!s||!this.held||this.busy||!this.g.renderer.view)return;if(q.x===null||q.y===null){s.last=null;return;}
  const point={x:q.x,y:q.y};if(s.asset.kind==="terrain"){if(s.asset.id==="water"&&!Number.isFinite(s.level))s.level=this.waterLevel(q.x,q.y);if(s.asset.id==="flatten"&&!Number.isFinite(s.level))s.level=groundHeight(this.g.scene,q.x+.5,q.y+.5,true);const step=Math.max(1,s.asset.radius*.6);if(s.last&&Math.hypot(s.last.x-q.x,s.last.y-q.y)<step)return;if(s.last){const tiles=strokeTiles(s.last,point);for(let i=1;i<tiles.length;i++){const tile=tiles[i];if(i!==tiles.length-1&&i%Math.ceil(step)!==0)continue;if(this.placeAt(s.asset,tile.x,tile.y))s.count++;}}else if(this.placeAt(s.asset,q.x,q.y))s.count++;s.last=point;return;}for(const tile of strokeTiles(s.last,point,s.asset.kind==="landscape"&&!!family(s.asset.id)&&!opening(s.asset.id))){const k=tile.x+","+tile.y;if(s.seen.has(k))continue;s.seen.add(k);if(this.placeAt(s.asset,tile.x,tile.y))s.count++;}
  s.last=point;
 }
 placeAt(a,x,y){
  const w=this.g.scene,origin=w.id===this.original.mapId?{x:this.original.x/w.tileSize,y:this.original.y/w.tileSize}:null;const reason=placementCheck(w,a,x,y,origin);if(reason){this.message(reason);return false;}
  if(a.kind==="railway"&&!a.source&&railAt(w,x,y))return false;
  if(a.kind==="path"&&!a.source){const old=pathAt(w,x,y);if(old?.id===a.id&&(old.rotation??0)===quarterTurn(a.rotation))return false;}
  const ok=this.edit(a.source?"move":"place",a,x,y);if(ok&&a.kind==="terrain"&&!this.stroke)this.g.expedition.refreshEscapeLadders();if(ok&&a.source)this.held=null;return ok;
 }
 place(){if(!this.active||this.busy||!this.g.renderer.view)return;if(!this.held){this.message("Select an asset first.");return;}
  const a=this.held,{x,y}=this.aim();if(x===null||y===null){this.message("Aim at visible ground before placing.");return;}this.placeAt(a,x,y);
 }
 remove(){if(!this.active||this.busy||!this.g.renderer.view)return;this.endStroke();const ground=this.pathLayer(),a=this.held?.source?this.held:ground?this.aim(true).hit:(this.held?null:this.aim().hit);if(!a){this.message(ground?"Aim at an existing path to remove it.":"Cancel the selected template before removing an existing asset.");return;}if(isSurfaceMine(a)&&!window.confirm("Remove this mine, including all of its custom floors and resources?"))return;if(this.edit("remove",a,a.x,a.y)){if(!ground||this.held?.source)this.held=null;this.nextPreview=0;}}
 update(now,dt){
  const g=this.g,p=g.player,w=g.scene,t=w.tileSize;
  if(!this.allowed||g.saves.auth.currentUser?.uid!==g.saves.uid){this.keys.clear();this.pad=null;if(g.saves.auth.currentUser?.uid!==g.saves.uid){g.confirmedReload=true;location.reload();}return;}
  this.assetEditor.sync();if(document.hidden||!document.hasFocus()||document.querySelector("dialog[open]")){this.keys.clear();this.pad=null;this.endStroke();p.moving=false;return;}
  if(g.renderer.mode!=="first")g.renderer.setMode("first");
  if(!g.renderer.view){p.moving=false;this.status.textContent="Developer mode requires 3D rendering. Exit and retry your 3D camera if it fails to load.";return;}
  if(!g.worldLayout.available&&!this.busy&&!this.layoutConflict&&now>=(this.nextLayoutRetry??0)){this.nextLayoutRetry=now+15000;void this.retryLayout(true);}
  this.repairCamera();const k=this.keys,dx=Number(k.has("d")||k.has("arrowright"))-Number(k.has("a")||k.has("arrowleft"))+(g.gamepad.active?this.pad?.x??0:0),dy=Number(k.has("s")||k.has("arrowdown"))-Number(k.has("w")||k.has("arrowup"))+(g.gamepad.active?this.pad?.y??0:0),n=Math.max(1,Math.hypot(dx,dy)),yaw=g.renderer.yaw,speed=this.fly?8+Math.min(12,(p.jumpHeight??0)*.18):5;
  const a=p.x/t+(dx*Math.cos(yaw)-dy*Math.sin(yaw))*speed*dt/n,b=p.y/t+(dx*Math.sin(yaw)+dy*Math.cos(yaw))*speed*dt/n;
  if(((w.customMineFloor||w.devRoom)?a>=0&&b>=0&&a<w.width&&b<w.height:w.areaAt(Math.floor(a),Math.floor(b)))&&(this.fly||canOccupy(w,a*t,b*t,p.radius,{fromX:p.x,fromY:p.y,terrainSlopes:true}))){p.x=a*t;p.y=b*t;}
  const h=walkHeight(w,p.x/t,p.y/t);
  if(this.fly){this.height=flightHeight(this.height+flightInput(k,g.gamepad.active,this.pad)*9*dt,h);p.jumpHeight=Math.max(0,this.height-h);g.renderer.pitch=flightPitch(g.renderer.pitch,p.jumpHeight);}else{this.height=h;p.jumpHeight=0;}
  p.moving=!!(dx||dy);p.facing=Math.abs(Math.sin(yaw))>Math.abs(Math.cos(yaw))?Math.sin(yaw)>0?"right":"left":Math.cos(yaw)>0?"up":"down";p.combatTarget=null;if(now>=(this.nextStream??0)){this.nextStream=now+100;g.expedition.update(g);}
  if(now<(this.nextPreview??0))return;this.nextPreview=now+(this.held?.kind==="terrain"?140:85);
  const q=this.aim();if(this.stroke?.input==="controller"&&!g.gamepad.active)this.endStroke();if(this.stroke)this.paintStroke(q);const a2=this.held??q.hit??{name:"Ground",kind:"ground",w:1,h:1},x=this.held?q.x:q.hit?.x??q.x,y=this.held?q.y:q.hit?.y??q.y,reason=this.held&&x!==null&&y!==null?placementCheck(w,a2,x,y,w.id===this.original.mapId?{x:this.original.x/t,y:this.original.y/t}:null):"";
  const wall=!a2.shaft&&(a2.kind==="mine"||a2.kind==="portal"&&a2.id!=="slime-dungeon")&&this.held&&x!==null&&y!==null?(a2.id==="custom-hillside"?mountainRecess(w,x,y,a2.rotation):mineWall(w,x,y,a2.rotation)):null;
  p.devPreview=x===null||y===null?null:{x:wall?.cut?.x??x,y:wall?.cut?.y??y,w:wall?.cut?.w??a2.w,h:wall?.cut?.h??a2.h,assetKind:a2.kind==="object"?a2.id:null,rotation:a2.rotation??0,valid:!reason,railStation:a2.kind==="railway"&&a2.id==="rail-station"?{rotation:a2.rotation??0,stationSize:a2.stationSize??2,height:Number.isFinite(a2.height)?a2.height:null}:null,building:a2.kind==="building"||a2.outline===true,modelW:a2.modelW,modelH:a2.modelH,outlineHeight:a2.outlineHeight,overhead:w.customMineFloor&&this.fly&&p.jumpHeight>1.65,brush:a2.kind==="terrain"?a2.radius:null,minePiece:a2.kind==="mine-piece"&&a2.w===5?{id:freeCavePiece(a2.id)?a2.id.slice(5):a2.id,rotation:a2.rotation}:null,entries:a2.id==="custom-excavation"?[pitPoints({...a2,x,y}).door,pitPoints({...a2,x,y}).ladder]:wall?[{x:Math.floor(x+.5+wall.dx*wall.d),y:Math.floor(y+.5+wall.dz*wall.d)}]:(a2.entries??[]).map(e=>({x:x+e.x-(a2.x??0),y:y+e.y-(a2.y??0)}))};
  if(this.menuLocked)this.updateCompact(now>(this.noticeUntil??0)?reason:this.notice);if(now>(this.noticeUntil??0))this.status.textContent=(this.fly?"FLYING":"DEV MODE")+" · "+(w.customMineFloor?w.name+" · ":"")+a2.name+(this.pathLayer()?" [Ground layer]":"")+(a2.kind==="landscape"&&opening(a2.id)?a2.memberOnly?" [Members only]":" [Public]":"")+(x===null?" · No ground in sight":" · "+x+", "+y)+(this.fly?" · "+p.jumpHeight.toFixed(1)+" tiles above ground":"")+(reason?" · "+reason:"")+" · "+(!g.worldLayout.available?"Preview only · layout unavailable":this.dirty?"Unpublished edits":"Saved layout")+" · RT pick / LT place / X remove / Y select / R3 rotate / D-pad ↑ settings / L3 or View categories / LB RB browse / F7 or D-pad → mine travel / double A fly / LB + Menu exit / View + Menu publish";
 }
 travelMine(){
  if(!this.active||this.busy)return;this.endStroke();const g=this.g,p=g.player,w=g.scene,t=w.tileSize,allowed=q=>q.roomGridLink||q.devRoomEntry||q.devRoomExit||q.customMine||w.customMineFloor&&(q.target==="outside"||g.world.interiors[q.target]?.customMineFloor),nearby=(w.portals??[]).filter(q=>allowed(q)&&minePortalAllowed(w,p,q)).map(q=>({q,d:Math.hypot(p.x/t-q.x-.5-(q.devWall?q.devWall.dx*Math.max(0,q.devWall.d-.65):0),p.y/t-q.y-.5-(q.devWall?q.devWall.dz*Math.max(0,q.devWall.d-.65):0))})).filter(a=>a.d<=2.5).sort((a,b)=>a.d-b.d),normal=portalNear(w,p),portal=normal&&allowed(normal)?normal:nearby[0]?.q;
  if(!portal||!allowed(portal)){this.message("Move within 2.5 tiles of a mine entrance or ladder, then use F7 / D-pad right.");return;}
  const dest=moveThroughPortal(g.world,p,portal,{developer:true});if(dest===w&&!portal.arrival)return;
  resetJump(p);p.jumpHeight=0;p.devFlying=false;this.fly=false;this.height=walkHeight(dest,p.x/dest.tileSize,p.y/dest.tileSize);this.held=null;this.keys.clear();this.pad=null;this.category=0;this.index=0;this.browseCategories=true;this.catalogue=assetCatalogue(dest,g.world);this.nextPreview=0;this.nextStream=0;p.devPreview=null;g.renderer.pitch=0;g.renderer.yaw=p.facing==="up"?0:Math.PI;this.renderBar();g.expedition.update(g);this.message("Editing "+dest.name+" · F7 / D-pad right uses entrances and ladders");
 }
 async retryLayout(quiet=false){if(!this.active||this.busy)return false;const g=this.g;if(g.worldLayout.available)return true;this.busy=true;try{if(!this.allowed||g.saves.auth.currentUser?.uid!==g.saves.uid)return false;const remote=await readWorldLayout(g.saves);if(!this.active||!this.allowed||g.saves.auth.currentUser?.uid!==g.saves.uid)return false;if(!remote.available){if(!quiet)this.message("Layout still unavailable. Deploy Firestore rules and retry.");return false;}if(!canReconnectWorldLayout(g.worldLayout,remote)){this.layoutConflict=true;this.message("A saved layout exists which this session did not load. Edits kept in preview; publishing blocked to protect the saved world.");return false;}g.worldLayout=remote;this.layoutConflict=false;this.message("Layout connection restored. Your unpublished edits are retained.");return true;}catch(e){if(!quiet)this.message(e.message);return false;}finally{this.busy=false;}}
 async publish(){if(!this.active||this.busy||!this.dirty)return;if(!this.g.worldLayout.available&&!await this.retryLayout())return;this.endStroke();this.busy=true;try{
  if(!await verifyStaff()||!this.allowed)throw Error("Staff access required");
  const g=this.g,revision=await publishWorldLayout(g.saves,g.worldLayout,this.edits);
  g.worldLayout={revision,edits:[...this.edits],available:true};this.dirty=false;this.message("World layout published for new game sessions");
 }catch(e){this.message(e.message);}finally{this.busy=false;}}
 discard(){if(!this.active||this.busy)return;if(this.dirty&&!confirm("Discard all unpublished world edits?"))return;if(!this.changedWorld){void this.exit();return;}this.reloadSaved();}
 reloadSaved(){this.g.renderer.setMode(this.original.mode);this.g.confirmedReload=true;location.reload();}
 async exit(){if(!this.active||this.busy)return;this.endStroke();if(this.dirty){if(this.menuLocked)this.setMenuLocked(false);this.message("Publish changes before exiting, or use Discard / exit.");return;}
  // Published edits already exist in the active world; do not reload the page.
  // Return to the pre-editor character position rather than granting fast travel.
  const g=this.g,p=g.player;Object.assign(p,{mapId:this.original.mapId??"outside",x:this.original.x,y:this.original.y,facing:this.original.facing,devEditing:false,devFlying:false,devPreview:null,moving:false,recoveryRoute:null,recoveryProgress:null,recoveryAnchor:null});if(p.mapId!=="outside"&&!g.world.interiors[p.mapId]||!canOccupy(g.scene,p.x,p.y,p.radius,{terrainSlopes:true})){p.mapId="outside";p.x=(g.world.spawn.x+.5)*g.world.tileSize;p.y=(g.world.spawn.y+.5)*g.world.tileSize;}resetJump(p);p.jumpHeight=0;this.active=false;this.assetEditor.closeState();this.changedWorld=false;g.clearKeys();g.gamepad.suspend();g.expedition.resourceCache.clear();this.fly=false;this.keys.clear();this.pad=null;this.lastA=-Infinity;this.setMenuLocked(false);this.toggle.textContent="Developer mode (F8)";this.hideElements.forEach((el,i)=>el.style.display=this.hiddenStyles[i]);g.renderer.setMode(this.original.mode);g.expedition.update(g);g.combat.init();p.needsRecovery=!canOccupy(g.scene,p.x,p.y,p.radius,{terrainSlopes:true});g.saves.start();g.canvas.focus();g.notify("Developer mode exited. Published layout kept; character returned to entry position.");
 }
}
