import {themeParkTrailPath} from "./theme-park-world.js?v=boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1-axolotl-slidewheel-1";
import {groundLootOffset} from "./ground-loot-3d.js?v=inventory-art-1";
import {drawSpell2D} from "./spell-visuals.js?v=air-detail-1-manual-aim-1";
import {drawFungus} from "./deep-mine-fungi.js";
import {regionalCityPath} from "./regional-cities.js";
import {batTrailPath} from "./mountain-bat-cave.js";
import {itemArtUrl} from "./item-art.js";
import {drawSkyVillager2D} from "./willowfin-sky-models.js";
import {drawWillowfinSister2D} from "./willowfin-sister-models.js";
import {starlightPosterPose,paintStarlightPoster,loadStarlightPosterLogo} from "./starlight-poster.js?v=starlight-poster-times-1";
import {CELLAR_COLORS} from "./cellar-maze.js";
import {isWeaponSheathed,visibleHeldItem} from "./archery.js";
import {drawPlant2D} from "./plant-visuals.js";
import {family,opening,closedBarrier,barrierSegments} from "./landscape-assets.js";
import {fireStrength} from "./campfire.js";
import {drawEstateObject,FURNITURE} from "./construction.js";
import {drawDeepCreature2D} from "./deep-mine-models.js";
import {BLAST_HALF_WIDTH,WAVE_HALF_WIDTH} from "./bat-sonic.js";
import {levelColor,playerCombatLevel} from "./monster-config.js";
import { centerOf } from "./world.js?v=midway-in-world-1-ride-queues-1-axolotl-slidewheel-1";
import {drawFarmTile,farmTargets} from "./farming.js?v=central-crops-farm-assets-1";
import {SLAM_RADIUS,slamPose} from "./boss-slam.js";
import {wateringCanSource} from "./watering-can-art.js";
const COLORS={"?":"#bca678","^":"#777f87","|":"#987f6b","!":"#a27842","@":"#e8c993","~":"#dceaf0","%":"#718953",G:"#8fb875",P:"#d9bf8c",W:"#518fa5",B:"#b99463",T:"#80aa70",O:"#80aa70",H:"#a1bd80",R:"#8fb875",F:"#b2c792",L:"#8ab06e",S:"#8fb875"};
function noise(x,y,seed=0) { const n=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453; return n-Math.floor(n); }
function ellipse(c,x,y,rx,ry,color) { c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill(); }
function line(c,x,y,x2,y2,color,width=2) { c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke(); }
function round(c,x,y,w,h,r,color) { c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill(); }

export class WorldRenderer {
  constructor(canvas) { this.canvas=canvas; this.ctx=canvas.getContext("2d"); this.toolImages=new Map(); this.treeImages=new Map();this.rockImages=new Map();this.groundCache=new Map();this.lightCanvas=document.createElement("canvas"); }
  resize() {
    const rect=this.canvas.getBoundingClientRect();
    const dpr=Math.min(devicePixelRatio||1,document.body.classList.contains("touch-rpg")?1.5:2);
    const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
    if (this.canvas.width!==w||this.canvas.height!==h) {this.canvas.width=w;this.canvas.height=h;}
    this.width=rect.width;this.height=rect.height;this.dpr=dpr;
  }
  draw(world,player,time,weather=null,combatTime=0) {
    this.resize();
    const c=this.ctx,t=world.tileSize,w=this.width,h=this.height;
    const mapW=world.width*t,mapH=world.height*t;
    // Keep the player in view; center a map smaller than the viewport.
    const cameraX=player.x-w/2;
    const cameraY=player.y-h/2;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);
    c.fillStyle=world.id!=="outside"?"#292b32":"#355f55";c.fillRect(0,0,w,h);
    if(world.balconyView)this.drawBalconyVista(c,world,player,w,h,time);
    c.save();c.translate(-cameraX,-cameraY);
    const x0=world.visualTile?Math.floor(cameraX/t)-1:Math.max(0,Math.floor(cameraX/t)-1),x1=world.visualTile?Math.ceil((cameraX+w)/t)+1:Math.min(world.width-1,Math.ceil((cameraX+w)/t)+1);
    const y0=world.visualTile?Math.floor(cameraY/t)-1:Math.max(0,Math.floor(cameraY/t)-1),y1=world.visualTile?Math.ceil((cameraY+h)/t)+1:Math.min(world.height-1,Math.ceil((cameraY+h)/t)+1);
    const foreground=[];
    const visible=(x,y,pad=t*3)=>x>=cameraX-pad&&x<=cameraX+w+pad&&y>=cameraY-pad&&y<=cameraY+h+pad;
    const visibleRect=o=>o.x*t<=cameraX+w+3*t&&(o.x+(o.width??1))*t>=cameraX-3*t&&o.y*t<=cameraY+h+3*t&&(o.y+(o.height??1))*t>=cameraY-3*t;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const tile=world.visualTile?.(x,y)??world.tiles[y]?.[x]; const groundTile=world.id==="outside"&&world.rockByTile?.[tile]?world.streamGroundTile?.(x,y)??"G":tile;this.cachedGround(c,world,x,y,t,groundTile,time);const decor=world.sharedLandscape?.get(x+","+y);if(decor)foreground.push({y:(y+.5)*t,draw:()=>this.drawSharedLandscape(c,world,decor,t,player)});const path=world.assetPaths?.get(x+","+y)??themeParkTrailPath(world,x,y)??batTrailPath(world,x,y)??regionalCityPath(world,x,y);if(path){const colors={dirt:"#a28054",gravel:"#aaa69b",cobble:"#777e80",brick:"#a66b50",sand:"#d5b78a",wood:"#98734d"};c.fillStyle=colors[path.id]??colors.dirt;c.fillRect(x*t,y*t,t,t);}drawFarmTile(c,world,x,y,t);      const tree=world.treeByTile?.[tile];
      const rock=world.rockByTile?.[tile];
      if(rock)foreground.push({y:(y+.8)*t,draw:()=>this.drawRock(c,rock,x*t,y*t,t,x,y)});
      else if(tree)foreground.push({y:(y+.8)*t,draw:()=>this.drawTree(c,tree,x*t,y*t,t,x,y)});
      else if (["H","R","S"].includes(tile)) foreground.push({y:(y+.8)*t,draw:()=>this.drawObstacle(c,x*t,y*t,t,tile,x,y)});
    }
    for(const item of (world.outdoorBoardwalk??world).parkDecor??[]){
      const x=item.x*t,y=item.z*t,n=item.length*t/2;
      if(["path-rail","law-border","basin-edge","park-curb"].includes(item.kind)&&visible(x,y,n+t)){
        const a=item.rotation??0,dx=Math.cos(a)*n,dy=Math.sin(a)*n;
        line(c,x-dx,y-dy,x+dx,y+dy,(item.kind==="basin-edge"||item.kind==="park-curb")?"#cfc3a4":item.kind==="law-border"?"#4d7951":"#355d5c",Math.max(2,t*.13));
      }else if(item.kind==="law-fountain"&&visible(x,y)){
        const R=item.radius*t;
        ellipse(c,x,y,R,R,"#dbd1b8");
        ellipse(c,x,y,R*.91,R*.91,"#428b86");
        for(let i=0;i<3;i++){
          const wave=(time*.45+i/3)%1;
          c.beginPath();c.arc(x,y,R*(.35+wave*.51),0,Math.PI*2);c.strokeStyle="rgba(197,242,231,"+(1-wave)*.6+")";c.lineWidth=1.2;c.stroke();
        }
        ellipse(c,x,y,t*.48,t*.48,"#e8dac2");
        ellipse(c,x,y,t*.36,t*.36,"#78bfb4");
        for(let i=0;i<4;i++){
          const a=time*.8+i*1.61,rr=R*(.49+i*.068);
          ellipse(c,x+Math.cos(a)*rr,y+Math.sin(a)*rr,t*.052,t*.10,i%2?"#f3cf8a":"#d87b60");
        }
      }else if(item.kind==="law-willow"&&visible(x,y)){
        foreground.push({y:y+t*.28,draw:()=>{
          ellipse(c,x,y,t*.30,t*.39,"#695343");
          ellipse(c,x,y-t*.66,t*1.36,t*1.06,"#285c48");
          ellipse(c,x+t*.26,y-t*.93,t*.92,t*.62,"#63945e");
        }});
      }else if(item.kind==="law-flowers"&&visible(x,y)){
        ellipse(c,x,y,t*item.radius,t*item.radius*.76,"#4a754e");
        const colors=["#eea6c8","#c9aff7","#f3c484","#bfebe0"];
        for(let i=0;i<5;i++){
          const a=i*2.4+item.seed,d=t*item.radius*.72;
          ellipse(c,x+Math.cos(a)*d,y+Math.sin(a)*d*.79,t*.073,t*.064,colors[item.seed%4]);
        }
      }else if(item.kind==="law-lantern"&&visible(x,y)){
        ellipse(c,x,y,t*.13,t*.13,"#596c60");
        ellipse(c,x,y-t*.20,t*.11,t*.13,"#ffe4a3");
      }else if(item.kind==="flower-bed"&&visible(x,y)){
        ellipse(c,x,y,t*.88,t*.54,"#655442");
        for(let j=0;j<7;j++)ellipse(c,x+Math.sin(j*2.399)*t*.55,y+Math.cos(j*2.399)*t*.36,t*.095,t*.09,"#"+item.color.toString(16).padStart(6,"0"));
      }else if(item.kind==="garden-arch"&&visible(x,y)){
        const a=item.rotation??0;
        for(const sign of [-1,1])ellipse(c,x+sign*Math.cos(a)*t*item.width/2,y+sign*Math.sin(a)*t*item.width/2,t*.22,t*.22,"#486c5e");
      }
    }
    if(["hoe","seed_bag","watering_can"].includes(player.tool?.toolType)){c.save();c.strokeStyle="#77f48b";c.fillStyle="#79ec8a25";c.lineWidth=2;for(const p of farmTargets(world,player)){c.fillRect(p.x*t+2,p.y*t+2,t-4,t-4);c.strokeRect(p.x*t+2,p.y*t+2,t-4,t-4);}c.restore();}
    const poster=starlightPosterPose(world);if(poster&&visible(poster.x*t,poster.z*t)){if(!this.starlightPosterCanvas){this.starlightPosterCanvas=paintStarlightPoster(document.createElement("canvas"));loadStarlightPosterLogo(this.starlightPosterCanvas);}c.save();c.translate(poster.x*t,poster.z*t);c.rotate(-poster.yaw);c.drawImage(this.starlightPosterCanvas,-t*.34,-t*.24,t*.68,t*.48);c.restore();}
    for(const o of world.estateObjects??[]){if(!visibleRect({...o,width:o.w,height:o.h}))continue;if(o.indoor&&o.building)continue;if(o.walkable){drawEstateObject(c,o,t,b=>this.drawFarmhouse(c,b,t));continue;}foreground.push({y:(o.y+o.h)*t,draw:()=>drawEstateObject(c,o,t,b=>this.drawFarmhouse(c,b,t))});}
    for(const furniture of world.furniture||[]){
      if(!visibleRect(furniture))continue;
      foreground.push({y:(furniture.y+furniture.height)*t,draw:()=>furniture.type==="bed"?this.drawBed(c,furniture,t):this.drawStation(c,furniture,t)});
    }
    for(const building of world.buildings||[]) {
      if(!visibleRect(building))continue;
      foreground.push({y:(building.y+building.height)*t,draw:()=>this.drawFarmhouse(c,building,t)});
    }
    const lootPileSizes=new Map();
    for(const object of world.objects) {
      if(object.collected||object.type==="service") continue;
      let p=centerOf(world,object);if(!visible(p.x,p.y))continue;
      if(object.monsterLoot&&!object.arrowRecovery){const key=Math.floor(p.x/t*2)+":"+Math.floor(p.y/t*2),index=lootPileSizes.get(key)??0;lootPileSizes.set(key,index+1);const spread=groundLootOffset(index);p={x:p.x+spread.x*t,y:p.y+spread.z*t};}
      foreground.push({y:p.y+10,draw:()=>object.type==="park-game"?this.drawMidwayBooth(c,object,p,t,player.parkMidwayView?.boothId===object.id?player.parkMidwayView:null):this.drawObject(c,world,object,p,time)});
    }
    const sonicLane=(x,y,a,len,fire,locked,progress)=>{
      if(!(len>0))return;
      c.save();c.translate(x,y);c.rotate(a);const half=t*BLAST_HALF_WIDTH;
      c.fillStyle=fire?"#6cc5db":locked?"#ffc063":"#e5a64a";c.globalAlpha=fire?.19*(1-progress):locked?.23:.15;
      c.fillRect(0,-half,len,half*2);c.strokeStyle=fire?"#9fdde7":"#ffca75";c.lineWidth=2;
      c.globalAlpha=fire?.55*(1-progress):locked?.86:.62;
      c.setLineDash(!fire&&!locked?[8,6]:[]);c.strokeRect(0,-half,len,half*2);c.restore();
    };
    for(const e of world.enemies??[]){const q=e.sonicCast;if(!q||e.hp<=0)continue;sonicLane(e.x,e.y,q.angle,q.length,false,combatTime>=q.lockAt,0);}
    for(const h of world.sonicEffects??[]){
      if(h.kind==="blast"){sonicLane(h.x,h.y,h.angle,h.length,true,true,Math.min(1,(combatTime-h.start)/Math.max(1,h.until-h.start)));continue;}
      if(h.kind!=="wave"||!(h.length>0))continue;
      c.save();c.translate(h.x,h.y);c.rotate(h.angle);c.strokeStyle="#91d9e5";c.globalAlpha=.68;c.lineWidth=2;
      for(let i=0;i<2;i++){c.beginPath();c.ellipse(h.travel-i*t*.13,0,t*.20,t*(WAVE_HALF_WIDTH-i*.08),0,-Math.PI/2,Math.PI/2);c.stroke();}
      c.restore();
    }
    for(const enemy of world.enemies??[])if(enemy.hp>0&&enemy.boss&&visible(enemy.jump?.x??enemy.impact?.x??enemy.x,enemy.jump?.y??enemy.impact?.y??enemy.y,t*4))this.drawSlamGround(c,enemy,combatTime);
    for(const enemy of world.enemies??[])if(enemy.hp>0||enemy.deathAnim&&time-enemy.deathAnim.start<1.2){
      const pose=enemy.jump?slamPose(enemy.jump,combatTime):null;
      if(!visible(pose?.x??enemy.x,pose?.y??enemy.y,t*4))continue;
      foreground.push({y:pose?pose.y+8:enemy.y+8,draw:()=>{if(enemy.hp<=0){const age=time-enemy.deathAnim.start,q=Math.max(0,Math.min(1,age/.32));c.save();c.globalAlpha=1-Math.max(0,(age-.85)/.35);c.translate(enemy.x,enemy.y);c.rotate(q*Math.PI/2);c.scale(1,1-q*.25);c.translate(-enemy.x,-enemy.y);this.drawMonster(c,enemy,time,{...player,showMonsterNames:false});c.restore();return;}if(enemy.boss)this.drawBoss(c,enemy,time,player,combatTime,pose);else this.drawMonster(c,enemy,time,player,true,combatTime);}});
    }
    foreground.push({y:player.y+9,draw:()=>{if(player.deathAnim){const q=Math.min(1,Math.max(0,(time-player.deathAnim.start)/.85));c.save();c.translate(player.x,player.y);c.rotate(q*Math.PI/2);c.globalAlpha=1-q*.35;this.drawAxolotl(c,0,0,player.facing,0,false,null,player.character);c.restore();return;}const a=player.attackAnim,progress=a?(time-a.start)/.38:2,active=!isWeaponSheathed(player)&&progress>=0&&progress<1,lunge=active&&!a.ranged?Math.sin(progress*Math.PI)*9:0;if(player.mount){c.save();c.font="38px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("🐎",player.x,player.y+12);c.restore();}this.drawAxolotl(c,player.x+(active?Math.cos(a.angle)*lunge:0),player.y+(active?Math.sin(a.angle)*lunge:0)-(player.mount?15:0)-(player.jumpHeight??0)*world.tileSize,player.facing,player.working?Math.sin(time*10)*1.8:player.moving?Math.sin(player.walkTime*15)*2:0,false,player.working||active?null:visibleHeldItem(player,player.fishingTool??player.tool),player.character,player.waterSupply?.[player.equipment?.get("watering_can")?.id]??0);if(player.working)this.drawWorking(c,player,time);if(active&&!a.magic)this.drawAttack(c,player,a,progress,world.tileSize);if(player.damageFlash>time){c.strokeStyle="#ff8b80";c.lineWidth=2;c.beginPath();c.arc(player.x,player.y,18,0,Math.PI*2);c.stroke();}if(player.hitDisplay&&time-player.hitDisplay.start<.75){c.font="bold 13px system-ui";c.textAlign="center";c.fillStyle="#ffb7a5";c.fillText(player.hitDisplay.hit?"-"+player.hitDisplay.hit+(player.hitDisplay.unblockable?"!":""):"Blocked",player.x,player.y-35-(time-player.hitDisplay.start)*20);}}});
    if(world.id==="mining-dungeon")for(const h of world.mineHazards??[]){if(h.kind==="pool"){ellipse(c,h.x,h.y,35,25,"#75c53c88");ellipse(c,h.x,h.y,25,16,"#3b782b88");}else if(h.kind==="shot"){ellipse(c,h.x,h.y,12,12,"#b989f8");ellipse(c,h.x,h.y,6,6,"#fff1ff");}else if(h.kind==="fall"){const q=Math.max(0,Math.min(1,(combatTime-h.start)/1600));ellipse(c,h.x,h.y,26,15,"#e58b5355");ellipse(c,h.x,h.y-100*(1-q),13,12,"#777e87");c.strokeStyle="#ffad61";c.lineWidth=3;c.beginPath();c.arc(h.x,h.y,25,0,Math.PI*2);c.stroke();}else if(h.kind==="shield-rock"){ellipse(c,h.x,h.y,20,15,"#666c76");ellipse(c,h.x-5,h.y-5,12,8,"#b1a396");c.fillStyle="#fff1cf";c.font="12px system-ui";c.textAlign="center";c.fillText("E · Mine "+h.hp,h.x,h.y-23);c.fillStyle="#23262b";c.fillRect(h.x-17,h.y-17,34,4);c.fillStyle="#edba71";c.fillRect(h.x-17,h.y-17,34*Math.min(1,h.hp/3),4);}}
    foreground.sort((a,b)=>a.y-b.y).forEach(entry=>entry.draw());
    drawSpell2D(c,world,player.attackAnim,time,world.tileSize);
    for(const a of player.arrowProjectiles??[]){if(a.scene!==world)continue;line(c,a.x-a.dx*15,a.y-a.dy*15-13,a.x,a.y-13,"#f0d59c",2);}

    const preview=player.furniturePreview;if(preview){c.save();c.fillStyle=preview.valid?"#83ef9260":"#ff767660";c.strokeStyle=preview.valid?"#aaffb1":"#ff7777";c.lineWidth=3;c.fillRect(preview.x*t,preview.y*t,preview.w*t,preview.h*t);c.strokeRect(preview.x*t+1,preview.y*t+1,preview.w*t-2,preview.h*t-2);c.restore();}
    c.restore();this.drawLighting(c,world,player,w,h,time,weather,cameraX,cameraY);if(weather)this.drawWeather(c,w,h,time,weather);c.save();c.translate(-cameraX,-cameraY);
    for(const site of [...(world.modularConstructionSites??[]),...(world.estateObjects??[]).filter(o=>o.indoor&&o.building)]){if(!visibleRect({...site,width:site.w,height:site.h}))continue;drawEstateObject(c,site,t,b=>this.drawFarmhouse(c,b,t));}
    for(const m of world.customMines?.values()??[]){if(m.id!=="custom-excavation")continue;c.fillStyle="#4e4539";c.fillRect(m.x*t,m.y*t,m.w*t,m.h*t);c.strokeStyle="#25241f";c.lineWidth=3;c.strokeRect(m.x*t,m.y*t,m.w*t,m.h*t);}
    for(const portal of world.portals??[]){if(portal.estatePortal)continue;const p=centerOf(world,portal);if(!visible(p.x,p.y))continue;if(portal.secretSkilling){for(const dir of [-1,1]){ellipse(c,p.x+dir*t*.39,p.y,t*.20,t*.24,"#53665a");ellipse(c,p.x+dir*t*.42,p.y-t*.14,t*.18,t*.18,"#457d4d");}continue;}if(portal.target==="slime-dungeon"){ellipse(c,p.x,p.y,t*.57,t*.44,"#916b49");ellipse(c,p.x,p.y,t*.40,t*.30,"#523a27");ellipse(c,p.x,p.y,t*.23,t*.18,"#211a14");if(!player.slimeBurrowDiscovered)continue;}if(portal.devShaft){c.fillStyle="#765039";c.fillRect(p.x-t*.38,p.y-t*.38,t*.76,t*.76);c.fillStyle="#211e19";c.fillRect(p.x-t*.25,p.y-t*.25,t*.5,t*.5);c.save();c.translate(p.x,p.y);c.rotate((portal.devRotation??0)*Math.PI/2);for(const s of [-1,1])line(c,s*t*.14,-t*.22,s*t*.14,t*.22,"#bd925f",2);for(let i=-2;i<=2;i++)line(c,-t*.14,i*t*.075,t*.14,i*t*.075,"#bd925f",2);c.restore();}this.drawPortalMarker(c,world,portal,p,time);}
    // Unfinished house additions are previews outside the solid expansion wall, not walkable rooms.
    for(const site of world.expansionSites??[]){if(!visibleRect({...site,width:site.w,height:site.h}))continue;c.save();c.globalAlpha=.88;drawEstateObject(c,site,t,b=>this.drawFarmhouse(c,b,t));c.restore();const x=site.x*t,y=5*t;c.save();c.strokeStyle="#f8d080";c.lineWidth=3;c.setLineDash([5,4]);c.strokeRect(x+3,y-t+3,t-6,2*t-6);c.setLineDash([]);c.fillStyle="#2b2921e8";c.fillRect(x-96,y-12,96,24);c.fillStyle="#fff0c4";c.font="bold 11px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("Build here →",x-48,y);c.restore();}
    c.restore();
    if(!player.devEditing)this.drawCriticalVitals(c,w,h,player.stats,time,world.dungeon);
  }
  drawLighting(c,world,player,w,h,time,weather,cameraX,cameraY){
    const outdoor=world.id==="outside"||world.secretSkilling||!!world.balconyView,underground=!!(world.mine||world.dungeon),hour=((weather?.minutes??720)%1440)/60;
    const daylight=Math.max(0,Math.min(1,(Math.sin((hour-6)*Math.PI/12)+.12)/.62));
    const dusk=Math.max(0,1-Math.abs(hour-6)/2,1-Math.abs(hour-18)/2);
    const ambient=outdoor?.59*(1-daylight)+dusk*.09:underground?.57:.14;
    if(ambient<.015)return;
    const t=world.tileSize,scale=.5,canvas=this.lightCanvas,W=Math.max(1,Math.ceil(w*scale)),H=Math.max(1,Math.ceil(h*scale));
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    const g=canvas.getContext("2d");g.setTransform(scale,0,0,scale,0,0);g.globalCompositeOperation="source-over";g.clearRect(0,0,w,h);
    g.fillStyle=outdoor?(dusk>.45?"rgba(75,39,58,"+ambient+")":"rgba(13,26,62,"+ambient+")"):underground?"rgba(12,21,34,"+ambient+")":"rgba(57,37,25,"+ambient+")";g.fillRect(0,0,w,h);
    const lights=[];const add=(x,y,r,power,color)=>{x-=cameraX;y-=cameraY;if(x+r<0||y+r<0||x-r>w||y-r>h)return;lights.push({x,y,r,power,color});};
    add(player.x,player.y,underground?t*2.6:t*1.7,underground?.84:.42,"#e3eaff");
    for(const o of world.estateObjects??[]){const d=FURNITURE[o.furniture?.kind];if(!d||!/lamp|lantern/i.test(d.name))continue;add((o.x+o.w/2)*t,(o.y+o.h/2)*t,t*3.6,.92,"#ffd48b");}
    for(const o of world.objects??[]){if(o.collected)continue;if(o.type==="mine-entrance"){add((o.x+.5)*t,(o.y-.15)*t,t*2.6,.88,"#ffd08a");}else if(/fire|torch|lantern|campfire/i.test(o.type??""))add((o.x+.5)*t,(o.y+.5)*t,t*3.8*(1+.035*Math.sin(time*7+o.x)),.95,"#ffbd6b");else if(o.type==="lodestone")add((o.x+.5)*t,(o.y+.5)*t,t*2.2,.64,"#8ed9ff");}
    if(outdoor&&!world.balconyView)for(const b of world.buildings??[]){const x=(b.x+b.width/2)*t,y=(b.y+b.height-.7)*t;add(x,y,t*2.7,.68,"#ffdb9b");for(const q of (Array.isArray(b.estateExterior?.balconies)?b.estateExterior.balconies:[]))if(q.lit)add(x,y-(q.floor-1)*t*.94,t*2.4,.86,"#ffd18a");}
    g.globalCompositeOperation="destination-out";
    for(const l of lights.slice(0,64)){const grad=g.createRadialGradient(l.x,l.y,0,l.x,l.y,l.r);grad.addColorStop(0,"rgba(0,0,0,"+l.power+")");grad.addColorStop(.35,"rgba(0,0,0,"+l.power*.7+")");grad.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=grad;g.fillRect(l.x-l.r,l.y-l.r,l.r*2,l.r*2);}
    g.globalCompositeOperation="source-over";c.save();c.drawImage(canvas,0,0,w,h);c.globalCompositeOperation="screen";
    for(const l of lights.slice(0,64)){const radius=l.r*.72,grad=c.createRadialGradient(l.x,l.y,0,l.x,l.y,radius);grad.addColorStop(0,l.color+"28");grad.addColorStop(1,l.color+"00");c.globalAlpha=Math.min(1,ambient*1.6)*l.power;c.fillStyle=grad;c.fillRect(l.x-radius,l.y-radius,radius*2,radius*2);}
    c.restore();
  }
  drawCriticalVitals(c,w,h,stats,time,dungeon=false){
    if(!stats||w<=0||h<=0)return;
    const lowHealth=stats.maxHealth>0&&stats.health/stats.maxHealth<.1;
    const lowStamina=!dungeon&&stats.maxStamina>0&&stats.stamina/stats.maxStamina<.1;
    if(!lowHealth&&!lowStamina)return;
    const rgb=lowHealth?"255,36,48":"255,215,32";
    const depth=Math.min(100,w*.18,h*.18),alpha=.54+.09*Math.sin(time*2.5);
    c.save();
    for(const [x0,y0,x1,y1,x,y,ww,hh] of [[0,0,depth,0,0,0,depth,h],[w,0,w-depth,0,w-depth,0,depth,h],[0,0,0,depth,0,0,w,depth],[0,h,0,h-depth,0,h-depth,w,depth]]){
      const gradient=c.createLinearGradient(x0,y0,x1,y1);
      gradient.addColorStop(0,"rgba("+rgb+","+alpha+")");
      gradient.addColorStop(.35,"rgba("+rgb+","+(alpha*.52)+")");
      gradient.addColorStop(1,"rgba("+rgb+",0)");
      c.fillStyle=gradient;c.fillRect(x,y,ww,hh);
    }
    c.restore();
  }
  drawWeather(c,w,h,time,weather){
    const condition=weather.condition,hour=(weather.minutes%1440)/60,night=hour<5||hour>=20;
    c.save();
    if(["Cloudy","Rain","Storm","Snow"].includes(condition)){c.fillStyle=condition==="Storm"?"#25364859":"#64768d26";c.fillRect(0,0,w,h);}
    const density=Math.min(250,Math.max(35,Math.floor(w*h/4500)));
    if(condition==="Rain"||condition==="Storm"){c.strokeStyle=condition==="Storm"?"#c5d6efaa":"#c5dcf078";c.lineWidth=1.3;const speed=condition==="Storm"?620:420,wind=weather.wind*2;c.beginPath();for(let i=0;i<density*(condition==="Storm"?2:1);i++){const x=((noise(i,4)*w+time*wind)%w+w)%w,y=(noise(i,9)*h+time*speed)%h;c.moveTo(x,y);c.lineTo(x+wind/9,y+15);}c.stroke();if(condition==="Storm"&&Math.sin(time*1.37)> .998){c.fillStyle="#e8efff69";c.fillRect(0,0,w,h);}}
    if(condition==="Snow"){c.fillStyle="#f2f8ffcd";for(let i=0;i<density;i++){const x=((noise(i,3)*w+time*weather.wind*.6+Math.sin(time+i)*10)%w+w)%w,y=(noise(i,7)*h+time*(18+noise(i,8)*22))%h;c.beginPath();c.arc(x,y,1+noise(i,5)*1.6,0,Math.PI*2);c.fill();}}
    if(condition==="Fog"){c.fillStyle="#d8e6e34b";c.fillRect(0,0,w,h);for(let i=0;i<4;i++){const x=((time*12+i*w*.4)%(w+350))-175,gradient=c.createRadialGradient(x,h*(.2+i*.18),5,x,h*(.2+i*.18),Math.max(120,w*.45));gradient.addColorStop(0,"#e2ede773");gradient.addColorStop(1,"#e2ede700");c.fillStyle=gradient;c.fillRect(0,0,w,h);}}
    c.restore();
  }
  drawAttack(c,p,a,q,tileSize=32){
    if(a.projectile)return;
    if(a.ranged){const x=p.x+(a.x-p.x)*q,y=p.y+(a.y-p.y)*q;line(c,x-Math.cos(a.angle)*15,y-Math.sin(a.angle)*15,x,y,"#f0d59c",3);return;}
    const sweep=Math.max(0,Math.min(1,(q-.18)/.65)),angle=a.angle+.70-1.4*sweep,grip=tileSize*(p.mount?.37:.28),reach=(a.length??.88)*tileSize*Math.cos(a.aim?.pitch??0),x=p.x+Math.cos(angle)*grip,y=p.y+Math.sin(angle)*grip;
    line(c,x,y,x+Math.cos(angle)*reach,y+Math.sin(angle)*reach,"#e2edf0",5);line(c,x-3,y-3,x+3,y+3,"#b69562",5);
    c.strokeStyle="#fff0a7";c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,grip+reach,angle-.7,angle+.15);c.stroke();
  }
  drawSlamGround(c,e,combatTime){
    c.save();
    if(e.jump){
      const j=e.jump,p=slamPose(j,combatTime);
      ellipse(c,j.x,j.y,SLAM_RADIUS,SLAM_RADIUS,"#842e291f");
      c.strokeStyle="#ff9d79";c.lineWidth=2;c.setLineDash([6,5]);
      c.beginPath();c.arc(j.x,j.y,SLAM_RADIUS,0,Math.PI*2);c.stroke();c.setLineDash([]);
      ellipse(c,j.x,j.y,p.shadowRadius,p.shadowRadius,"rgba(19,12,23,"+(.28+.53*p.progress)+")");
      c.strokeStyle=p.progress>.75?"#ffce91":"#e97d66";c.lineWidth=2.5;
      c.beginPath();c.arc(j.x,j.y,p.shadowRadius,0,Math.PI*2);c.stroke();
      c.font="bold 11px system-ui";c.textAlign="center";c.fillStyle="#ffddae";
      c.strokeStyle="#291c28";c.lineWidth=3;c.strokeText("DODGE",j.x,j.y+4);c.fillText("DODGE",j.x,j.y+4);
    }
    if(e.impact&&combatTime<e.impact.end){
      const i=e.impact,q=Math.max(0,(combatTime-i.start)/(i.end-i.start));
      c.globalAlpha=1-q;
      ellipse(c,i.x,i.y,SLAM_RADIUS,SLAM_RADIUS,"#f49a6144");
      c.strokeStyle="#ffe3ac";c.lineWidth=4*(1-q)+1;
      c.beginPath();c.arc(i.x,i.y,SLAM_RADIUS*(.45+.65*q),0,Math.PI*2);c.stroke();
      for(let n=0;n<12;n++){
        const angle=n*Math.PI/6,dist=12+q*62;
        ellipse(c,i.x+Math.cos(angle)*dist,i.y+Math.sin(angle)*dist,3*(1-q)+1,2*(1-q)+1,"#e9c69a");
      }
    }
    c.restore();
  }
  drawBoss(c,e,time,player,combatTime,pose){
    let x=e.x,y=e.y,height=0,sx=1,sy=1;
    if(pose){({x,y,height,sx,sy}=pose);}
    else if(e.impact&&combatTime<e.impact.end){
      const q=Math.max(0,(combatTime-e.impact.start)/(e.impact.end-e.impact.start)),squash=Math.max(0,1-q*3);
      sx+=.34*squash;sy-=.34*squash;
    }
    c.save();c.translate(x,y-height);c.scale(1.8*sx,1.8*sy);c.translate(-e.x,-e.y);
    this.drawMonster(c,e,time,player,!pose,combatTime);
    c.restore();
  }
  drawMonster(c,e,time,player,groundShadow=true,combatTime=0){
    const a=e.attackAnim,q=a?(time-a.start)/.32:2,lunge=q>=0&&q<1?Math.sin(q*Math.PI)*10:0,x=e.x+(a?Math.cos(a.angle)*lunge:0),y=e.y+(a?Math.sin(a.angle)*lunge:0),bob=Math.sin(time*4+e.homeX)*2,hit=e.hitUntil>time;
    if(groundShadow)ellipse(c,x,y+9,17,5,"#213b3555");if(player.combatTarget===e&&e.hp>0){c.save();c.strokeStyle="#ffe28b";c.lineWidth=2.5;c.beginPath();c.ellipse(x,y+10,23,11,0,0,Math.PI*2);c.stroke();c.restore();}c.fillStyle=hit&&e.hit&&Math.floor(time*20)%2?"#ffe5dc":e.def.color;
    if(e.dummy){round(c,x-19,y+11,38,7,3,"#72523a");round(c,x-3,y-9,6,26,2,"#805a3b");round(c,x-23,y-10,46,5,2,"#ab8055");round(c,x-12,y-15,24,24,5,"#d9b570");ellipse(c,x,y-24,10,10,"#e0bf83");c.strokeStyle="#915849";c.lineWidth=3;c.beginPath();c.arc(x,y-3,7,0,Math.PI*2);c.stroke();if(player.showMonsterNames!==false){c.font="bold 11px system-ui";c.textAlign="center";c.fillStyle="#ffe098";c.fillText("Training Dummy",x,y-39);}return;}
    if(drawDeepCreature2D(c,e,x,y,time,combatTime)){}else if(e.def.appearance==="knight"){c.save();c.translate(x,y);round(c,-15,-20,30,32,5,e.def.color);round(c,-12,-34,24,21,5,e.def.color);line(c,-9,-26,9,-26,"#303942",4);for(const dx of [-9,9])round(c,dx-5,11,10,12,3,"#4b535a");round(c,-25,-7,14,22,5,e.def.color);line(c,17,8,28,-23,"#d4dfe2",5);line(c,12,2,24,7,"#72543a",4);c.restore();}else if(e.def.appearance==="mole"){c.save();c.translate(x,y);const q=e.burrow?Math.max(0,Math.min(1,(combatTime-e.burrow.start)/1400)):0;c.scale(1,Math.max(.1,1-q));ellipse(c,-2,0,22,17,e.def.color);ellipse(c,11,-8,15,13,"#a78c7b");ellipse(c,22,-4,8,5,"#eab0ac");for(const dx of [-14,14]){ellipse(c,dx,12,10,6,"#d5b3a0");for(let i=0;i<3;i++)line(c,dx-5+i*5,13,dx-5+i*5,21,"#f0d7b7",2);}ellipse(c,13,-11,2,2,"#302a2b");c.restore();if(e.burrow){for(let i=0;i<12;i++){const a=i*Math.PI/6+time*5,r=12+q*26;ellipse(c,x+Math.cos(a)*r,y+Math.sin(a)*r,3,2,"#9a754f");}c.fillStyle="#ffe0a1";c.font="bold 12px system-ui";c.textAlign="center";c.fillText("DIGGING",x,y-39);}}else if(e.def.appearance==="cow"){c.save();c.translate(x,y);if(Math.cos(e.facingAngle??0)<0)c.scale(-1,1);for(const dx of [-12,6]){round(c,dx-3,6,6,13,2,"#624b40");round(c,dx+3,5,5,10,2,"#ded4c3");}ellipse(c,-4,-2,20,13,"#eee4d4");ellipse(c,-12,-4,8,8,"#57443b");ellipse(c,5,2,6,7,"#57443b");ellipse(c,16,-8,11,10,"#eee4d4");ellipse(c,21,-2,9,5,"#e6b4a9");ellipse(c,18,-11,2,2,"#29251f");line(c,11,-15,8,-21,"#bca47b",3);line(c,20,-16,23,-21,"#bca47b",3);line(c,-22,-6,-27,4,"#57443b",3);c.restore();}else if(e.def.appearance==="chicken"){c.save();c.translate(x,y);if(Math.cos(e.facingAngle??0)<0)c.scale(-1,1);ellipse(c,-4,0,13,10,"#f5e8d3");ellipse(c,-6,0,7,5,"#ddc7ac");ellipse(c,8,-8,7,8,"#fff3dd");ellipse(c,10,-9,1.7,1.7,"#382c26");ellipse(c,6,-16,4,2.5,"#b74f43");line(c,14,-7,19,-5,"#dfa34a",3);for(const a of [-5,3]){line(c,a,8,a,13,"#c99953",2);line(c,a,13,a+4,13,"#c99953",2);}c.restore();}else if(e.def.appearance==="golem"){const glow=e.shield||e.cast||e.reflecting===true;c.save();c.translate(x,y);if(glow){c.shadowBlur=18;c.shadowColor=e.reflectUntil?"#ffd36b":"#d7e6ff";}const raised=e.cast?.kind==="slam";round(c,-18,-24,36,43,8,e.def.color);round(c,-12,-35,24,20,5,"#68737c");for(const s of [-1,1]){round(c,s*23-8,raised?-43:-21,16,28,5,e.def.color);round(c,s*10-7,15,14,12,4,"#424a53");ellipse(c,s*5,-27,3,2,"#f3df99");}line(c,-12,-4,4,5,"#424a53",2);c.restore();}else if(e.def.appearance==="abyssal"){c.save();c.translate(x,y);c.scale(1.6,1.6);if(e.cast){c.shadowBlur=20;c.shadowColor="#bd76ff";}this.drawAxolotl(c,0,0,"down",bob,false,null,{skin:"#51436f",gills:"#a477dc",eyes:"#f0d2ff"});c.restore();}else if(e.def.appearance==="rat"){
      c.save();c.translate(x,y);c.rotate(e.facingAngle??0);if(e.boss)c.scale(1.35,1.35);
      const stride=Math.sin(time*15+e.homeX)*3,fur=hit&&e.hit?"#c7a6a0":e.def.color;
      c.strokeStyle="#ba8f89";c.lineWidth=3;c.lineCap="round";c.beginPath();c.moveTo(-13,2);c.bezierCurveTo(-25,12,-33,-12+stride,-40,-3);c.stroke();
      for(const side of [-1,1]){ellipse(c,-9+stride,side*9,6,3,"#b08b84");ellipse(c,9-stride,side*8,5,2.8,"#ba928a");}
      ellipse(c,-5,0,15,10,"#4f4543");ellipse(c,-5,-1,14,9,fur);ellipse(c,-8,-3,8,4,"#c1b0a144");
      for(const side of [-1,1]){ellipse(c,5,side*7,5.5,5.5,"#6b5552");ellipse(c,5,side*7,3.5,3.5,"#d5a4a4");}
      c.fillStyle=fur;c.beginPath();c.moveTo(3,-8);c.quadraticCurveTo(14,-9,20,-2);c.quadraticCurveTo(24,0,20,2);c.quadraticCurveTo(14,9,3,8);c.closePath();c.fill();
      for(const side of [-1,1]){ellipse(c,12,side*4,2.2,2.1,"#201a1b");ellipse(c,12.6,side*4-.6,.65,.65,"#fff");for(let k=0;k<3;k++)line(c,18,side*2,23+k*2,side*(5+k*3),"#d9c6b5",.7);}
      ellipse(c,21,0,2.6,2.3,"#ba858a");
      if(e.boss){c.fillStyle="#e5b74f";c.beginPath();c.moveTo(-1,-6);c.lineTo(0,-12);c.lineTo(4,-8);c.lineTo(8,-13);c.lineTo(11,-6);c.closePath();c.fill();ellipse(c,5,-7,2,2,"#963d60");}
      c.restore();
    }else if(e.def.appearance==="bat"){
      const flap=Math.sin(time*(e.alert?19:13)+e.homeX)*5,bodyY=y-8+bob;
      c.save();c.translate(x,bodyY);c.fillStyle="#654953";
      for(const side of [-1,1]){c.save();c.scale(side,1);c.beginPath();c.moveTo(3,-3);c.quadraticCurveTo(10,-12-flap,24,-7-flap);c.lineTo(21,4-flap);c.quadraticCurveTo(17,-1-flap,13,5-flap*.5);c.quadraticCurveTo(9,1,3,6);c.fill();c.restore();}
      ellipse(c,0,1,7,8,e.def.color);ellipse(c,0,-5,6.5,5.7,e.def.color);
      for(const side of [-1,1]){line(c,side*4,-7,side*6,-13,"#8a6b78",3);ellipse(c,side*2.5,-4,1.1,1.2,"#ffdc91");}
      c.restore();
    }else if(e.def.appearance==="beetle"){c.beginPath();c.ellipse(x,y-1,17,13,0,0,Math.PI*2);c.fill();line(c,x,y-14,x,y+12,"#243f3b",2);for(const d of [-1,1])for(let i=0;i<3;i++)line(c,x+d*10,y-7+i*7,x+d*22,y-11+i*9,"#273d35",3);}
    else if(e.def.appearance==="spirit"){c.beginPath();c.arc(x,y-4+bob,15,Math.PI,0);c.lineTo(x+15,y+10);c.quadraticCurveTo(x+7,y+4,x,y+12);c.quadraticCurveTo(x-7,y+4,x-15,y+10);c.closePath();c.fill();}
    else {c.beginPath();c.moveTo(x-18,y+6);c.bezierCurveTo(x-21,y-19+bob,x+21,y-19+bob,x+18,y+6);c.quadraticCurveTo(x,y+15,x-18,y+6);c.fill();}
    if(!e.modelId&&!["rat","golem","abyssal","chicken","cow","knight","mole","bat"].includes(e.def.appearance)){ellipse(c,x-7,y-8+bob,6,3,"#ffffff55");ellipse(c,x-6,y,2.5,3,"#163b32");ellipse(c,x+7,y,2.5,3,"#163b32");}
    if(e.hp<e.maxHp||e.alert){round(c,x-18,y-29,36,5,2,"#243f3b");round(c,x-18,y-29,36*e.hp/e.maxHp,5,2,"#c9ec8e");}
    c.font="bold 11px system-ui";c.textAlign="center";if(player.showMonsterNames!==false){c.fillStyle=levelColor(e.level,player.combatLevel??playerCombatLevel(player));c.strokeStyle="#173a3e";c.lineWidth=3;c.strokeText(e.def.name+" · "+e.level,x,y-35);c.fillText(e.def.name+" · "+e.level,x,y-35);}
    if(hit){c.font="bold 13px system-ui";c.fillStyle=e.hit?"#ffb7a5":"#dce9ce";c.fillText(e.hit?"-"+e.hit:"Miss",x,y-47);}
  }
  drawRock(c,rock,x,y,t,tx,ty){
    let img=this.rockImages.get(rock.id);
    if(!img){img=new Image();img.src=new URL("../"+rock.iconAsset,import.meta.url).href;this.rockImages.set(rock.id,img);}
    if(img.complete&&img.naturalWidth)c.drawImage(img,x-2,y-6,t+4,t+4);
    else this.drawObstacle(c,x,y,t,"R",tx,ty);
  }
  drawTree(c,tree,x,y,t,tx,ty){
    if(tree.tile==="S"){this.drawObstacle(c,x,y,t,"S",tx,ty);return;}
    let img=this.treeImages.get(tree.id);
    if(!img){img=new Image();img.src=new URL("../"+tree.iconAsset,import.meta.url).href;this.treeImages.set(tree.id,img);}
    if(img.complete&&img.naturalWidth)c.drawImage(img,x-t*.19,y-t*.48,t*1.38,t*1.48);
    else this.drawObstacle(c,x,y,t,tree.tile==="O"?"O":"T",tx,ty);
  }
  cachedGround(c,world,x,y,t,tile,time){
    if(world.id!=="outside"&&world.id!=="expedition"){this.drawGround(c,world,x,y,t,tile,time);return;}
    const get=(a,b)=>{const v=world.visualTile?.(a,b)??world.tiles[b]?.[a];return world.id==="outside"&&world.rockByTile?.[v]?world.streamGroundTile?.(a,b)??"G":v;};
    const key=[world.id,x,y,t,tile,get(x-1,y),get(x+1,y),get(x,y-1),get(x,y+1)].join(":");
    let image=this.groundCache.get(key);
    if(!image){image=document.createElement("canvas");image.width=image.height=t;const g=image.getContext("2d");g.translate(-x*t,-y*t);this.drawGround(g,world,x,y,t,tile,0);if(this.groundCache.size>=4096)this.groundCache.clear();this.groundCache.set(key,image);}
    c.drawImage(image,x*t,y*t,t,t);
    if(tile==="W"){c.save();c.beginPath();c.rect(x*t,y*t,t,t);c.clip();for(let k=0;k<2;k++){const ox=((noise(x,y,k+7)*t+time*(5+k*2))%t+t)%t,yy=y*t+t*(.3+k*.4);c.strokeStyle="#b6e1df77";c.lineWidth=1;c.beginPath();c.moveTo(x*t+ox-8,yy);c.quadraticCurveTo(x*t+ox,yy-2,x*t+ox+9,yy);c.stroke();}c.restore();}
  }
  drawGround(c,world,x,y,t,tile,time) {
    const px=x*t,py=y*t;
    if(world.hedgeMaze||world.combatGround){c.fillStyle=world.hedgeMaze?(tile==="#"?"#32603c":"#9ab77c"):(tile==="#"?"#716f70":"#b99e78");c.fillRect(px,py,t+.5,t+.5);if(tile==="#"){if(world.hedgeMaze){for(let k=0;k<9;k++)ellipse(c,px+noise(x,y,k+3)*t,py+noise(x,y,k+21)*t,9,7,k%3===0?"#6b9952":"#3d7544");line(c,px+2,py+t-4,px+t-2,py+t-4,"#244d30",4);}else{for(let k=0;k<3;k++){line(c,px,py+k*t/3,px+t,py+k*t/3,"#48474a",2);line(c,px+(k%2+.5)*t/2,py+k*t/3,px+(k%2+.5)*t/2,py+(k+1)*t/3,"#48474a",2);}}}else for(let k=0;k<6;k++)ellipse(c,px+noise(x,y,k+9)*t,py+noise(x,y,k+19)*t,1.5,1,"#657d4b66");return;}
    if(["♠","♣","♥","♦"].includes(tile)){
      c.fillStyle="#835d40";c.fillRect(px,py,t+.5,t+.5);
      for(let k=0;k<3;k++){const cx=px+(k+.5)*t/3,cy=py+t*.52;line(c,cx,py+3,cx,py+t-3,"#644831",2);ellipse(c,cx-4,cy-7,5,9,"#548b3d");ellipse(c,cx+4,cy-8,5,8,"#70aa48");ellipse(c,cx,cy+4,tile==="♦"?7:4,tile==="♣"?8:5,{"♠":"#e8d7b6","♣":"#ed9240","♥":"#db5144","♦":"#e5a03d"}[tile]);}return;
    }
    if(world.id==="slime-dungeon"){const n=noise(x,y,1);c.fillStyle=tile==="#"?(n>.5?"#34464a":"#3c5050"):(n>.5?"#68786a":"#707e70");c.fillRect(px,py,t+.5,t+.5);if(tile==="#"){c.fillStyle="#273a3d";c.beginPath();c.moveTo(px,py+t*.2);c.lineTo(px+t*.4,py+t*.06);c.lineTo(px+t,py+t*.35);c.lineTo(px+t*.8,py+t*.8);c.lineTo(px+t*.15,py+t*.93);c.closePath();c.fill();line(c,px+t*.15,py+t*.3,px+t*.65,py+t*.18,"#526863",2);}else if(n>.65){ellipse(c,px+t*.35,py+t*.6,12,6,"#426b5155");ellipse(c,px+t*.4,py+t*.55,5,2,"#a5cf8b44");}return;}
    if(world.id==="rat-cellar"){c.fillStyle=tile==="#"?"#51473d":(x+y)%2?"#86725c":"#907a62";c.fillRect(px,py,t+.5,t+.5);if(tile==="#"){c.strokeStyle="#322c28";c.lineWidth=1.4;for(let k=0;k<3;k++){const yy=py+k*t/3;c.beginPath();c.moveTo(px,yy);c.lineTo(px+t,yy);c.stroke();c.beginPath();c.moveTo(px+(k%2?.3:.7)*t,yy);c.lineTo(px+(k%2?.3:.7)*t,yy+t/3);c.stroke();}if((x*7+y*11)%5===0){c.strokeStyle="#211e1b";c.lineWidth=2;c.beginPath();c.moveTo(px+t*.2,py);c.lineTo(px+t*.45,py+t*.3);c.lineTo(px+t*.35,py+t*.5);c.lineTo(px+t*.62,py+t);c.stroke();}}else if((x*13+y*7)%6===0){ellipse(c,px+t*.4,py+t*.65,9,4,"#5d514344");}return;}
    if(world.dungeon){c.fillStyle=tile==="#"?"#51473d":(x+y)%2?"#86725c":"#907a62";c.fillRect(px,py,t+.5,t+.5);return;}
    if(world.balconyView){this.drawBalconyTile(c,world,px,py,t,tile,x,y);return;}
    if(!world.mine&&!world.batCave&&!world.secretSkilling&&world.id!=="outside"&&world.id!=="expedition"){this.drawHouseTile(c,px,py,t,tile,x,y);return;}
    const mine=world.mine||world.batCave||world.id==="outside"&&(tile===":"||tile==="="||world.rockByTile?.[tile]&&(x>=0&&x<24&&y>=22&&y<46||world.mineSites?.some(m=>Math.abs(m.x-x)<=3&&Math.abs(m.y-y)<=3)));
    if(mine&&tile==="#"){c.fillStyle="#343138";c.fillRect(px,py,t+.5,t+.5);line(c,px+2,py+t-5,px+t-2,py+t-5,"#605852",4);return;}
    if(mine){c.fillStyle=noise(x,y,1)>.5?"#726b61":"#797164";c.fillRect(px,py,t+.5,t+.5);for(let i=0;i<5;i++)ellipse(c,px+noise(x,y,i+2)*t,py+noise(x,y,i+8)*t,3,1.5,"#514c45");if(tile==="="){const horizontal=(world.visualTile?.(x-1,y)??world.tiles[y]?.[x-1])==="="||(world.visualTile?.(x+1,y)??world.tiles[y]?.[x+1])==="=";c.save();c.translate(px+t/2,py+t/2);if(!horizontal)c.rotate(Math.PI/2);for(let k=-20;k<24;k+=12)line(c,k,-13,k,13,"#493b30",5);for(const k of [-9,9])line(c,-t/2,k,t/2,k,"#a6a49e",3);c.restore();}return;}
    c.fillStyle=COLORS[tile]||COLORS.G;c.fillRect(px,py,t+.5,t+.5);
    if(["G","L","%","P","@","~","W"].includes(tile)){
      // Continuous terrain variation sampled in world coordinates, cached with ground.
      for(let yy=0;yy<t;yy+=6)for(let xx=0;xx<t;xx+=6){const gx=x+xx/t,gy=y+yy/t,n=Math.sin(gx*2.7+Math.sin(gy*1.8))+Math.cos(gy*3.3-gx*.9)+.45*Math.sin(gx*19+gy*15);const a=Math.min(.12,Math.abs(n)*.045);c.fillStyle=n>0?"rgba(255,244,198,"+a+")":"rgba(29,52,43,"+a+")";c.fillRect(px+xx,py+yy,Math.min(6,t-xx),Math.min(6,t-yy));}
    }
    const ground=(a,b)=>{const v=world.visualTile?.(a,b)??world.tiles[b]?.[a];return world.id==="outside"&&world.rockByTile?.[v]?world.streamGroundTile?.(a,b)??"G":v;};
    // Feather terrain transitions into neighbouring tiles with a wavy, translucent edge.
    const base=COLORS[tile]||COLORS.G;
    if(!["B","F","H","|","?","!"].includes(tile))for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const n=ground(x+dx,y+dy);if(!n||n===tile||!["W","G","L","P","@","~","%","^"].includes(n))continue;
      const color=COLORS[n]||COLORS.G;if(color===base)continue;
      const edgeX=px+(dx>0?t:0),edgeY=py+(dy>0?t:0),depth=8+noise(x,y,84)*6;
      const grad=c.createLinearGradient(edgeX,edgeY,edgeX-dx*depth,edgeY-dy*depth);grad.addColorStop(0,color+"b0");grad.addColorStop(1,color+"00");c.fillStyle=grad;
      if(dx)c.fillRect(dx>0?px+t-depth:px,py,depth,t);else c.fillRect(px,dy>0?py+t-depth:py,t,depth);
    }
    if(tile==="^"){
      // Sample the same global field across tiles. No repeated peak sprites.
      const height=(a,b)=>world.elevationAt?.(a,b)??3;
      const h00=height(x,y),h10=height(x+1,y),h01=height(x,y+1),h11=height(x+1,y+1);
      const dx=(h10+h11-h00-h01)/2,dy=(h01+h11-h00-h10)/2;
      const get=(a,b)=>ground(a,b);
      const rock=(a,b)=>get(a,b)==="^"?1:0;
      for(let yy=0;yy<t;yy+=3)for(let xx=0;xx<t;xx+=3){
       const u=(xx+1.5)/t,v=(yy+1.5)/t,h=(h00*(1-u)+h10*u)*(1-v)+(h01*(1-u)+h11*u)*v;
       const gx=x+u,gy=y+v,texture=4*Math.sin(gx*11+gy*7)+3*Math.sin(gx*23-gy*16)+5*Math.sin(gx*3+gy*5);
       const light=Math.max(-24,Math.min(24,-dx*22-dy*30))+texture;
       let blend=1;for(const [dist,a,b] of [[u,x-1,y],[1-u,x+1,y],[v,x,y-1],[1-v,x,y+1]])if(!rock(a,b))blend=Math.min(blend,Math.min(1,dist*3));
       const snow=Math.max(0,Math.min(1,(h-10)/3));const r=(115+snow*89)*blend+125*(1-blend)+light,g=(121+snow*91)*blend+159*(1-blend)+light,b=(116+snow*100)*blend+102*(1-blend)+light;
       c.fillStyle="rgb("+Math.round(r)+","+Math.round(g)+","+Math.round(b)+")";c.fillRect(px+xx,py+yy,Math.min(3,t-xx),Math.min(3,t-yy));
      }
      return;
    }
    if(tile==="|"){
      const raw=world.fenceGround?.(x,y),under=["G","L","P","@","~","%","^","W","B"].includes(raw)?raw:"G";this.drawGround(c,world,x,y,t,under,time);
      const connected=(a,b)=>["|","!","?"].includes(ground(a,b));
      // Each post has a stable world-space position; adjacent tiles share the
      // exact midpoint of the same rail. No gaps at cached tile boundaries.
      const post=(a,b)=>{
        const gate=ground(a,b)!=="|";
        const h=world.elevationAt?.(a,b)??0;
        const ox=gate?0:t*(.19*Math.sin(a*.43+b*.31)+.07*Math.sin(a*.87-b*.49));
        const oy=gate?0:t*(.19*Math.cos(a*.32-b*.39)+.07*Math.sin(b*.81+a*.29));
        return {x:(a+.5)*t+ox,y:(b+.5)*t+oy-Math.min(t*.075,Math.max(0,h)*.22)};
      };
      const q=post(x,y),cx=q.x,cy=q.y;
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(connected(x+dx,y+dy)){
        const n=post(x+dx,y+dy);
        // Draw the full segment, clipped by the cached tile canvas. Both
        // neighbors draw the same geometry, including through corners.
        for(const [offset,color,width] of [[8,"#70553b",5],[-7,"#b69a6e",5],[-8.5,"#d1b389",1.3]]){
          line(c,cx,cy+offset,n.x,n.y+offset,color,width);
        }
      }
      const lean=(noise(x,y,76)-.5)*.15;
      c.save();c.translate(cx,cy);c.rotate(lean);
      round(c,-4,-15,8,34,2,"#76573d");round(c,-5,-17,10,6,2,"#cfb082");
      line(c,-2,-9,-2,14,"#9a7951",1);c.restore();return;
    }
    if(tile==="!"||tile==="?"){
      this.drawGround(c,world,x,y,t,"P",time);
      const vertical=["!","?"].includes(ground(x,y-1))||["!","?"].includes(ground(x,y+1));
      c.save();c.translate(px+t/2,py+t/2);if(vertical)c.rotate(Math.PI/2);
      for(const a of [-t*.43,t*.43]){round(c,a-4,-11,8,22,3,"#635345");round(c,a-5,-14,10,6,2,"#d4bc8f");}
      if(tile==="!"){line(c,-t*.42,-7,t*.42,-7,"#8d6847",5);line(c,-t*.42,5,t*.42,5,"#8d6847",5);for(let k=-3;k<=3;k++)line(c,k*t/8,-11,k*t/8,10,"#bfa371",3);}
      else {line(c,-t*.42,-7,-t*.25,-17,"#a88b5d",4);line(c,t*.42,-7,t*.25,-17,"#a88b5d",4);}
      c.restore();return;
    }
    // Terrain lighting follows continuous height rather than tile borders.
    if(world.elevationAt&&["G","L","P","@","~","%"].includes(tile)){
      const h=world.elevationAt(x,y),north=world.elevationAt(x,y-1),west=world.elevationAt(x-1,y);
      const shade=Math.max(-.25,Math.min(.25,((h-north)+(h-west))*.17));
      if(shade){c.fillStyle=shade>0?"rgba(255,248,207,"+shade+")":"rgba(35,55,43,"+(-shade)+")";c.fillRect(px,py,t,t);}
    }
    if(tile==="W") {
      for(let i=0;i<3;i++){const ox=(noise(x,y,i)*25+time*8)%30;line(c,px+ox,py+9+i*13,px+ox+12,py+9+i*13,"#8cc3c8",1.4);}
      for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]) {
        const n=world.visualTile?.(x+dx,y+dy)??world.tiles[y+dy]?.[x+dx];
        if(n&&n!=="W"&&n!=="B"){c.fillStyle="#79b6b233";ellipse(c,px+t/2+dx*t*.36,py+t/2+dy*t*.36,dx?4:15,dy?4:15,"#a3d2bc66");}
      }
    } else if(tile==="B") {
      for(let i=0;i<6;i++){c.fillStyle=i%2?"#cba478":"#b99463";c.fillRect(px+i*8,py,7,t);line(c,px+i*8,py+4,px+i*8,py+t-4,"#886744",1);}
      line(c,px,py+3,px+t,py+3,"#775e40",3);line(c,px,py+t-3,px+t,py+t-3,"#775e40",3);
    } else if(tile==="L") {
      for(let i=0;i<12;i++) {
        const a=px+4+noise(x,y,i+7)*40,b=py+9+noise(x,y,i+29)*35;
        line(c,a,b,a-4,b-9,"#4f8a50",2);line(c,a,b,a+4,b-12,"#5e9854",2);line(c,a,b,a+1,b-15,"#a8ce77",1.5);
      }
    } else if(tile==="P") {
      for(let i=0;i<5;i++){ellipse(c,px+noise(x,y,i+1)*t,py+noise(x,y,i+12)*t,1.6,1,"#c0a479");}
    } else if(tile==="@"){
      for(let i=0;i<12;i++){const a=px+noise(x,y,i+21)*t,b=py+noise(x,y,i+45)*t;ellipse(c,a,b,1.4,.7,i%2?"#ac905b66":"#fff0be88");}
      if(noise(x,y,86)>.65){c.strokeStyle="#b99b6888";c.beginPath();c.moveTo(px+4,py+t*.65);c.quadraticCurveTo(px+t*.5,py+t*.4,px+t-4,py+t*.65);c.stroke();}
    } else if(tile==="~"){
      for(let i=0;i<9;i++){const a=px+noise(x,y,i+9)*t,b=py+noise(x,y,i+17)*t;ellipse(c,a,b,2.6,1.4,i%2?"#ffffff99":"#a6c0d255");}
    } else if(tile==="%"){
      for(let i=0;i<9;i++){const a=px+noise(x,y,i+7)*t,b=py+noise(x,y,i+29)*t;ellipse(c,a,b,3.5,1.9,"#526e4055");line(c,a,b,a-2,b-5,"#9eb270",1.2);}
    } else {
      for(let i=0;i<8;i++){let a=px+4+noise(x,y,i+3)*40,b=py+4+noise(x,y,i+18)*40;line(c,a,b,a+2,b-4,"#719d65",1.3);if(i%3===0){line(c,a,b,a-3,b-6,"#5d8b52",1);line(c,a,b,a+4,b-7,"#aecb83",1);}}
      if(noise(x,y,42)>.68){ellipse(c,px+15,py+31,3,3,"#f7da88");ellipse(c,px+15,py+31,1.2,1.2,"#dc9a59");}
    }
  }
  drawBalconyVista(c,scene,player,w,h,time){
    const farm=scene.balconyView,t=farm.tileSize,scale=scene.estateFloor===3?.55:.72,origin=scene.balconyOrigin;
    c.save();c.translate(w/2,h*.56);c.scale(scale,scale);c.translate(-origin.x*t,-(origin.y+5)*t);
    const rx=Math.ceil(w/(2*t*scale))+2,ry=Math.ceil(h/(2*t*scale))+3,cx=Math.floor(origin.x),cy=Math.floor(origin.y+5);
    for(let yy=cy-ry;yy<=cy+ry;yy++)for(let xx=cx-rx;xx<=cx+rx;xx++){
      const tile=farm.visualTile?.(xx,yy)??farm.tiles[yy]?.[xx]??"G",ground=farm.rockByTile?.[tile]?farm.streamGroundTile?.(xx,yy)??"G":tile;
      this.cachedGround(c,farm,xx,yy,t,ground,time);drawFarmTile(c,farm,xx,yy,t);
      const tree=farm.treeByTile?.[tile],rock=farm.rockByTile?.[tile];if(tree)this.drawTree(c,tree,xx*t,yy*t,t,xx,yy);else if(rock)this.drawRock(c,rock,xx*t,yy*t,t,xx,yy);
    }
    for(const o of farm.estateObjects??[]){if(Math.abs(o.x-cx)>rx+8||Math.abs(o.y-cy)>ry+8)continue;drawEstateObject(c,o,t,b=>this.drawFarmhouse(c,b,t));}
    for(const b of farm.buildings??[]){if(b.id==="player-house"||Math.abs(b.x-cx)>rx+8||Math.abs(b.y-cy)>ry+8)continue;this.drawFarmhouse(c,b,t);}
    c.restore();c.fillStyle="#17364a20";c.fillRect(0,0,w,h);
  }
  drawBalconyTile(c,scene,x,y,t,tile,tx,ty){
    if(ty===0){this.drawHouseTile(c,x,y,t,tile,tx,ty);return;}
    c.fillStyle=(tx+ty)%2?"#b68d61":"#c49b6e";c.fillRect(x,y,t+.5,t+.5);
    for(let k=1;k<4;k++)line(c,x+2,y+k*t/4,x+t-2,y+k*t/4,"#886749",1);
    if(tile==="#"){const side=tx===0||tx===scene.width-1,xx=tx===0?x+5:x+t-5,yy=y+t-6;for(let k=0;k<3;k++){if(side)round(c,xx-3,y+k*t/3,6,12,2,"#e8c69b");else round(c,x+k*t/3+4,yy-23,7,25,2,"#e8c69b");}if(side)line(c,xx,y,xx,y+t,scene.estateFloor===3?"#c4b2cc":"#f0d2a7",scene.estateFloor===3?4:7);else line(c,x,yy-23,x+t,yy-23,scene.estateFloor===3?"#c4b2cc":"#f0d2a7",scene.estateFloor===3?4:7);}
  }
  drawHouseTile(c,x,y,t,tile,tx,ty){
    // Warm plank floor with a visible 10x10 grid, solid outer walls and a door.
    if(tile==="#"){
      c.fillStyle="#80634f";c.fillRect(x,y,t+.5,t+.5);
      c.fillStyle="#b99473";c.fillRect(x+2,y+2,t-4,t-9);
      line(c,x+2,y+t-8,x+t-2,y+t-8,"#654c40",3);
      line(c,x+t*.5,y+3,x+t*.5,y+t-9,"#9b775d",1);
      if(ty===0&&(tx===3||tx===7)){
        round(c,x+6,y+6,t-12,t-15,3,"#634d42");
        round(c,x+9,y+9,t-18,t-21,2,"#b7dce0");
        line(c,x+t/2,y+9,x+t/2,y+t-12,"#8b6a53",2);
      }
      return;
    }
    c.fillStyle=(tx+ty)%2?"#c9a77d":"#d2b289";c.fillRect(x,y,t+.5,t+.5);
    for(let k=1;k<4;k++)line(c,x+1,y+k*t/4,x+t-1,y+k*t/4,"#b99570",.8);
    c.strokeStyle="#98765766";c.lineWidth=1;c.strokeRect(x+.5,y+.5,t-1,t-1);
    if(tile==="D"){
      round(c,x+2,y+2,t-4,t-4,3,"#725849");
      round(c,x+6,y+5,t-12,t-10,3,"#a8bfa4");
      line(c,x+8,y+t-8,x+t-8,y+t-8,"#ead6aa",2);
      c.fillStyle="#f3e2bc";c.font="bold 18px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillText("↓",x+t/2,y+t/2);
    }
  }
  drawBed(c,b,t){
    const x=b.x*t,y=b.y*t,w=b.width*t,h=b.height*t;
    // Furniture footprint is exactly one tile wide by two tiles tall.
    round(c,x+3,y+3,w-6,h-5,5,"#815f4b");
    round(c,x+5,y+9,w-10,h-15,5,"#f5e7d3");
    round(c,x+9,y+13,w-18,19,5,"#fff6ed");
    round(c,x+6,y+36,w-12,h-42,5,"#d483a2");
    round(c,x+6,y+36,w-12,9,3,"#f3b5c8");
    for(let i=0;i<3;i++)line(c,x+10,y+52+i*12,x+w-10,y+52+i*12,"#ba6b8b",1);
    round(c,x+3,y+2,w-6,8,3,"#9a7659");
    round(c,x+3,y+h-7,w-6,5,2,"#9a7659");
  }
  drawObstacle(c,x,y,t,tile,tx,ty) {
    const mx=x+t/2,my=y+t/2;
    if(tile==="T"){
      ellipse(c,mx,my+15,23,12,"#456d514d");round(c,mx-5,my,10,22,3,"#84664a");
      ellipse(c,mx,my-6,24,25,"#376d55");ellipse(c,mx-8,my-12,15,17,"#4c9165");ellipse(c,mx+7,my-14,15,16,"#72a76a");ellipse(c,mx-3,my-18,11,10,"#92bc78");
    }else if(tile==="O"){
      // Oak: wider crown, thicker trunk, warmer leaf highlights.
      ellipse(c,mx,my+15,25,13,"#456d514d");
      round(c,mx-7,my-1,14,23,4,"#77543b");
      line(c,mx-3,my+7,mx-11,my-4,"#77543b",5);
      line(c,mx+4,my+5,mx+12,my-5,"#77543b",5);
      ellipse(c,mx,my-6,27,23,"#526f38");
      ellipse(c,mx-12,my-7,16,16,"#668a43");
      ellipse(c,mx+12,my-9,16,18,"#77994b");
      ellipse(c,mx-3,my-17,18,16,"#8da85a");
      ellipse(c,mx+7,my-23,9,7,"#a9ba68");
      for(let i=0;i<4;i++){
        const a=mx-14+noise(tx,ty,i+51)*28,b=my-14+noise(tx,ty,i+61)*17;
        ellipse(c,a,b,2.6,3.3,"#a88a4e");
      }
    }else if(tile==="S"){
      ellipse(c,mx,my+5,17,7,"#456d5140");
      line(c,mx-14,my+8,mx+11,my-9,"#694d35",5);
      line(c,mx-4,my+1,mx-12,my-8,"#805e3c",3);
      line(c,mx+2,my-3,mx+12,my+4,"#805e3c",3);
      line(c,mx-12,my+7,mx+10,my-8,"#bd9561",1.5);
      line(c,mx-8,my-13,mx+12,my-5,"#8b6641",4);
    }else if(tile==="R"){
      ellipse(c,mx,my+12,19,8,"#456d514d");ellipse(c,mx,my,17,14,"#647d7d");ellipse(c,mx-4,my-4,12,8,"#a0b1a5");line(c,mx-9,my+2,mx+3,my-2,"#778e87");
    }else{
      // Cottage footprint is a connected 3×2 tile block, drawn as one house.
      // Draw only its top-left anchor (map coordinates identify adjacent H tiles).
      // Each H tile has its own roof section so larger buildings remain data-driven.
      c.fillStyle="#e6c99c";c.fillRect(x+1,y+10,t-2,t-7);
      c.fillStyle="#9d6170";c.fillRect(x,y-5,t,t-6);
      for(let i=0;i<4;i++)line(c,x+2,y+i*10-2,x+t-2,y+i*10-2,"#bd7e84",2);
      if(tx%3===2){round(c,x+16,y+27,16,19,4,"#53746b");ellipse(c,x+27,y+39,2,2,"#f8d48e");}
      else {round(c,x+13,y+23,18,12,3,"#f5dc99");line(c,x+22,y+23,x+22,y+35,"#936b55");}
    }
  }
  drawStation(c,b,t){
    const x=b.x*t,y=b.y*t,w=b.width*t,h=b.height*t;
    if(b.type==="anvil"){
      c.save();c.translate(x+w/2,y+h/2);
      ellipse(c,0,18,39,7,"#27393655");
      round(c,-25,-2,50,23,4,"#5e4335");round(c,-22,-5,44,22,4,"#9d7351");
      for(let i=-15;i<20;i+=12)line(c,i,0,i,15,"#75503b",1.5);
      round(c,-26,7,52,5,2,"#3d4548");
      c.fillStyle="#424b52";c.beginPath();c.moveTo(-25,5);c.lineTo(-14,-8);c.lineTo(-14,-13);c.lineTo(14,-13);c.lineTo(14,-8);c.lineTo(25,5);c.closePath();c.fill();
      c.fillStyle="#657580";c.beginPath();c.moveTo(-42,-18);c.lineTo(-21,-23);c.lineTo(31,-23);c.lineTo(34,-13);c.lineTo(12,-8);c.lineTo(-15,-8);c.lineTo(-31,-13);c.closePath();c.fill();
      c.fillStyle="#b4c1c6";c.beginPath();c.moveTo(-42,-18);c.lineTo(-21,-25);c.lineTo(31,-25);c.lineTo(34,-20);c.lineTo(-20,-18);c.closePath();c.fill();
      line(c,-20,-18,30,-18,"#d7e1e0",1.5);round(c,18,-23,5,3,1,"#343d46");
      c.restore();return;
    }
    if(b.type==="furnace"){
      round(c,x+4,y+3,w-8,h-5,8,"#544b4e");
      for(let k=0;k<4;k++)line(c,x+8,y+17+k*17,x+w-8,y+17+k*17,"#89746b",2);
      round(c,x+20,y+35,w-40,h-43,8,"#252730");
      ellipse(c,x+w/2,y+h-20,20,12,"#ba4e30");
      ellipse(c,x+w/2,y+h-25,13,17,"#f69a41");ellipse(c,x+w/2+3,y+h-20,8,10,"#ffe19b");
      round(c,x+w/2-11,y+5,22,22,3,"#393a3c");return;
    }
    const bank=b.type==="bank-counter";
    round(c,x+2,y+5,w-4,h-7,5,bank?"#74674f":"#8d6749");
    round(c,x+2,y+3,w-4,20,4,bank?"#d0b56e":"#d5ad79");
    for(let k=1;k<3;k++)line(c,x+k*w/3,y+25,x+k*w/3,y+h-5,"#604a39",2);
    if(bank){round(c,x+w/2-16,y+6,32,14,3,"#50656a");ellipse(c,x+w/2,y+13,4,4,"#e8d28c");}
    else{round(c,x+10,y+6,20,12,3,"#9c6654");round(c,x+w-29,y+6,19,12,3,"#648b75");}
  }
  drawFarmhouse(c,b,t) {
    const x=b.x*t,y=b.y*t,w=b.width*t,h=b.height*t;
    const mid=x+w/2,base=y+h;
    if(b.estateExterior?.floors>1){this.drawEstateHouse(c,b,t);return;}
    const palette={barn:["#713c32","#af5945"],coop:["#94704a","#c49a62"],townhall:["#4a627b","#7194b1"],shop:["#a47747","#d3a05e"],blacksmith:["#414f5e","#6c8792"],forge:["#774238","#ae6650"],bank:["#526757","#8da587"],sawmill:["#654326","#b88650"],ikea:["#2458a1","#f0ce44"],stable:["#705442","#a17c52"]}[b.type]??["#7e5360","#b97278"];
    // A single building covers its full collision footprint; the doorway leads to the separate house interior.
    ellipse(c,mid,base-4,w*.52,16,"#345b4e55");
    round(c,x+8,y+35,w-16,h-40,8,"#e8c8a0");
    c.fillStyle="#a47e55";c.fillRect(x+12,base-13,w-24,7);
    c.fillStyle=palette[0];c.beginPath();c.moveTo(x-5,y+52);c.lineTo(x+20,y+3);c.lineTo(mid,y-24);c.lineTo(x+w-20,y+3);c.lineTo(x+w+5,y+52);c.closePath();c.fill();
    c.fillStyle=palette[1];c.beginPath();c.moveTo(x+4,y+42);c.lineTo(x+25,y+5);c.lineTo(mid,y-20);c.lineTo(x+w-25,y+5);c.lineTo(x+w-4,y+42);c.closePath();c.fill();
    for(let i=0;i<4;i++)line(c,x+20+i*5,y+12+i*9,x+w-20-i*5,y+12+i*9,"#995c68",2);
    round(c,x+w-61,y-10,22,37,3,"#a78067");round(c,x+w-65,y-14,30,9,3,"#775c54");
    for(const wx of [x+40,x+w-78]) {
      round(c,wx,y+70,38,31,4,"#896850");round(c,wx+4,y+74,30,23,3,"#f6e0a5");
      line(c,wx+19,y+74,wx+19,y+97,"#96734e");line(c,wx+4,y+85,wx+34,y+85,"#96734e");
      round(c,wx-3,y+101,44,7,3,"#99714b");
      for(let i=0;i<5;i++)ellipse(c,wx+4+i*8,y+101,4,4,i%2?"#ed9fa9":"#f2d384");
    }
    round(c,mid-21,base-54,42,49,7,"#496f66");
    round(c,mid-16,base-49,32,43,5,"#5a8674");
    ellipse(c,mid+11,base-24,3,3,"#f6d47c");
    round(c,mid-29,base-5,58,10,3,"#baa18a");
    // Door nameplate aligns with the exterior portal.
    round(c,mid-60,y+52,120,17,4,"#8c674e");c.font="bold 10px system-ui";c.textAlign="center";c.textBaseline="middle";c.fillStyle="#fff0cf";c.fillText(b.label,mid,y+60.5);
  }
  drawEstateHouse(c,b,t){
    const x=b.x*t,y=b.y*t,w=b.width*t,h=b.height*t,base=y+h,mid=x+w/2,levels=Math.min(3,b.estateExterior.floors),story=t*.94;
    const balconies=Array.isArray(b.estateExterior.balconies)?b.estateExterior.balconies:[];
    ellipse(c,mid,base,w*.54,15,"#345b4e55");
    const window=(xx,yy,ww,hh)=>{round(c,xx-3,yy-3,ww+6,hh+6,4,"#795a48");round(c,xx,yy,ww,hh,2,"#b6dbe2");line(c,xx+ww/2,yy,xx+ww/2,yy+hh,"#997558",2);line(c,xx,yy+hh/2,xx+ww,yy+hh/2,"#997558",2);round(c,xx-5,yy+hh+2,ww+10,5,2,"#99714b");};
    for(let floor=1;floor<=levels;floor++){
      const inset=(floor-1)*t*.48,xx=x+inset+7,ww=w-2*inset-14,yy=base-(floor-1)*story-(floor===1?t*1.65:t*.94),hh=floor===1?t*1.65:story;
      const grad=c.createLinearGradient(xx,yy,xx+ww,yy+hh);grad.addColorStop(0,"#f0d5ad");grad.addColorStop(1,"#c49a71");round(c,xx,yy,ww,hh+3,5,grad);
      for(let k=1;k<4;k++)line(c,xx+4,yy+hh*k/4,xx+ww-4,yy+hh*k/4,"#b58e6955",1);
      round(c,xx-3,yy+hh-7,ww+6,9,3,"#99714f");if(floor===1){window(xx+ww*.15,yy+18,t*.55,t*.48);window(xx+ww*.72,yy+18,t*.55,t*.48);round(c,mid-t*.34,base-t*.9,t*.68,t*.82,5,"#426a64");round(c,mid-t*.26,base-t*.81,t*.52,t*.69,4,"#6b9a86");ellipse(c,mid+t*.16,base-t*.4,3,3,"#f4d69a");}else{
       const attached=balconies.filter(q=>q.floor===floor);
       window(xx+ww*.13,yy+10,t*.52,t*.46);window(xx+ww*.73,yy+10,t*.52,t*.46);
       const total=attached.reduce((n,q)=>n+(q.sections??1),0),gap=attached.length>1?5:0,available=ww-12-gap*Math.max(0,attached.length-1);let offset=xx+6;
       for(const q of attached){const deckW=Math.min(available*(q.sections??1)/Math.max(1,total),t*(1.8+.7*((q.sections??1)-1))),dx=attached.length===1?mid-deckW/2:offset,dy=yy+hh-8,center=dx+deckW/2;offset+=deckW+gap;
        const upper=floor===3,rail=upper?"#c4b2cc":"#e4bc88",trim=upper?"#75617c":"#76543e";
        round(c,center-t*.25,yy+5,t*.5,hh-10,4,"#745b49");round(c,center-t*.18,yy+10,t*.36,hh-18,3,"#b5d8d8");
        ellipse(c,center,dy+story*.48,deckW*.49,6,"#332a3833");
        for(const px of [dx+8,dx+deckW-8])line(c,px,dy+10,px+(px<center?10:-10),dy+story*.48,trim,upper?3:6);
        round(c,dx-4,dy-4,deckW+8,upper?11:15,3,trim);round(c,dx,dy-7,deckW,10,2,"#bc9267");
        for(let k=0;k<=deckW;k+=upper?9:13){line(c,dx+k,dy-29,dx+k,dy-5,rail,upper?2:4);if(upper)ellipse(c,dx+k,dy-17,3,3,"#e4d5b2");}
        line(c,dx-2,dy-29,dx+deckW+2,dy-29,rail,upper?4:6);
        if(!upper)for(const fx of [dx+9,dx+deckW-19]){round(c,fx,dy-13,10,7,2,"#986548");for(let j=0;j<3;j++)ellipse(c,fx+2+j*3,dy-15,2,3,j%2?"#e9a7b9":"#83af72");}
        if(q.lit){for(const lx of [dx+5,dx+deckW-5]){const glow=c.createRadialGradient(lx,dy-31,1,lx,dy-31,18);glow.addColorStop(0,"#ffe4a7aa");glow.addColorStop(1,"#ffe4a700");c.fillStyle=glow;c.fillRect(lx-18,dy-49,36,36);round(c,lx-3,dy-36,6,10,2,"#ffe0a0");}}
       }
      }
    }
    const inset=(levels-1)*t*.48,rx=x+inset, rw=w-2*inset,ry=base-(levels-1)*story-t*1.65;
    c.beginPath();c.moveTo(rx-8,ry+9);c.lineTo(mid,ry-t*.85);c.lineTo(rx+rw+8,ry+9);c.closePath();c.fillStyle="#534954";c.fill();
    c.beginPath();c.moveTo(rx+4,ry+3);c.lineTo(mid,ry-t*.72);c.lineTo(rx+rw-4,ry+3);c.closePath();c.fillStyle="#85717e";c.fill();
    for(let i=1;i<5;i++){const f=i/5,yy=ry-t*.72*(1-f);line(c,mid-rw*.48*f,yy,mid+rw*.48*f,yy,"#655765",2);}
    round(c,rx+rw*.75,ry-t*.62,17,28,2,"#a0806c");round(c,rx+rw*.75-3,ry-t*.65,23,6,2,"#675550");
  }
  drawMineShaft(c,x,y,t,time){
    c.save();c.translate(x,y);c.scale(t/48,t/48);
    const poly=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();};
    ellipse(c,0,-4,56,16,"#263c344d");
    poly([[-56,-9],[-49,-42],[-34,-55],[-17,-89],[7,-72],[23,-80],[48,-44],[56,-9]],"#4a5254");
    poly([[-56,-9],[-49,-42],[-34,-55],[-17,-89],[-4,-50],[-22,-15]],"#89918b");
    poly([[-17,-89],[7,-72],[23,-80],[48,-44],[23,-47],[-4,-50]],"#a0a49a");
    poly([[23,-80],[48,-44],[56,-9],[28,-12],[12,-46]],"#626a68");
    poly([[-49,-42],[-34,-55],[-28,-32],[-51,-20]],"#707b75");
    poly([[30,-35],[48,-44],[41,-21],[55,-9],[29,-12]],"#79847c");
    for(const [a,b,dx,dy] of [[-34,-43,10,14],[-17,-67,7,13],[22,-59,10,10],[35,-31,9,13],[-40,-18,10,-6]])line(c,a,b,a+dx,b+dy,"#454e50",2);
    round(c,-28,-45,56,49,10,"#343b3d");round(c,-21,-39,42,43,7,"#161c25");
    const depth=c.createLinearGradient(0,-38,0,7);depth.addColorStop(0,"#11161d");depth.addColorStop(1,"#37333a");round(c,-18,-36,36,40,5,depth);
    for(const dx of [-24,24]){line(c,dx,4,dx,-41,"#553c2c",9);line(c,dx-2,2,dx-2,-39,"#b98b59",3);}
    line(c,-29,-42,29,-42,"#553c2c",10);line(c,-27,-44,27,-44,"#c69965",4);
    for(let i=0;i<5;i++){const yy=-12+i*5,ww=9+i*1.8;line(c,-ww,yy,ww,yy,"#9b7450",3);}
    line(c,-7,-15,-18,11,"#a0a6a6",2);line(c,7,-15,18,11,"#a0a6a6",2);
    for(const dx of [-34,34]){round(c,dx-3,-29,6,12,2,"#553e2b");const glow=c.createRadialGradient(dx,-31,1,dx,-31,15);glow.addColorStop(0,"#ffd78eaa");glow.addColorStop(1,"#ffd78e00");c.fillStyle=glow;c.fillRect(dx-15,-46,30,30);ellipse(c,dx,-31,3,5+Math.sin(time*6+dx)*.7,"#ffdc94");}
    c.restore();
  }
  drawPortalMarker(c,world,portal,p,time){
    if(portal.deepGate)return;const label=portal.label??"Exit",down=/down|enter/i.test(label),up=/up/i.test(label),color=up?"#ffd47c":down?"#86ceff":"#a1f0a6";
    c.save();c.translate(p.x,p.y);c.strokeStyle=color;c.lineWidth=2.5;c.globalAlpha=.8+.2*Math.sin(time*3);c.beginPath();c.ellipse(0,8,19,10,0,0,Math.PI*2);c.stroke();c.globalAlpha=1;
    c.textAlign="center";c.textBaseline="middle";c.fillStyle=color;c.font="bold 17px system-ui";c.fillText(up?"↑":down?"↓":"↗",0,-7);c.restore();
  }
  drawSharedLandscape(c,w,o,t,p){
   const x=(o.x+.5)*t,y=(o.y+.5)*t;
   if(family(o.id)){
    const col=o.host?.id.includes("iron")||o.id.includes("iron")?"#424b50":family(o.id)==="wall"?"#8c9292":"#956c43";
    c.fillStyle=col;
    if(!opening(o.id)||closedBarrier(o,p)){for(const [a,b,d,e] of barrierSegments(w,o))c.fillRect(a*t,b*t,(d-a)*t,(e-b)*t);}
    else {for(const s of [-1,1])c.fillRect(x+(o.rotation%2?0:s*t*.44)-2,y+(o.rotation%2?s*t*.44:0)-2,4,4);}
    if(o.memberOnly){c.fillStyle="#f4d477";c.fillRect(x-3,y-3,6,6);}
   }else drawPlant2D(c,o.id,1,x,y,t);
  }
  drawMidwayBooth(c,o,p,t,view) {
    const s=view?.round,live=s&&!s.done,color="#"+(o.color??0x6b9b93).toString(16).padStart(6,"0");
    c.save();c.translate(p.x,p.y);
    round(c,-1.19*t,-.54*t,2.38*t,1.08*t,.13*t,"#3c2b29");
    round(c,-1.1*t,-.47*t,2.2*t,.80*t,.11*t,color);
    c.fillStyle="#fbe5a9";c.font="bold "+Math.max(10,t*.23)+"px system-ui";c.textAlign="center";c.fillText(o.label,0,-.65*t);
    if(o.gameId==="lanterns"){
      for(let i=0;i<5;i++){
        const x=(i-2)*.42*t,on=live&&s.target===i;
        ellipse(c,x,-.16*t,.16*t,.16*t,on?"#ffda63":"#495568");
        c.fillStyle=on?"#302818":"#eee9e9";c.fillText(String(i+1),x,-.08*t);
      }
      if(s)line(c,((s.selected-2)*.42-.15)*t,.13*t,((s.selected-2)*.42+.15)*t,.13*t,"#f9dda3",2);
    }else if(o.gameId==="water-race"){
      for(let i=0;i<2;i++){
        const y=(i?0.14:-.23)*t,x=(-.88+(i?s?.rival??0:s?.progress??0)*.016)*t;
        round(c,-.97*t,y,.1+1.94*t,.22*t,.09*t,"#245d80");ellipse(c,x,y+.11*t,.13*t,.087*t,i?"#e280a8":"#95eff5");
      }
      if(live){
        line(c,(s.aim-.5)*1.86*t,.61*t,(s.aim-.5)*1.86*t,-.38*t,"#90e4ff",2);
        ellipse(c,(view.jetTarget-.5)*1.86*t,-.44*t,.09*t,.065*t,"#ffe479");
      }
    }else{
      for(let i=0;i<5;i++)ellipse(c,(i-2)*.38*t,-.22*t,.075*t,.13*t,i%2?"#fcdd91":"#80debc");
      if(live&&view.track){
        const q=view.track,pos=s.phase?q.power:q.aim,target=s.phase?q.powerTarget:q.aimTarget;
        line(c,-.96*t,.20*t,.96*t,.2*t,"#392b26",4);
        ellipse(c,(target-.5)*1.92*t,.2*t,.13*t,.055*t,"#a8803e");
        ellipse(c,(pos-.5)*1.92*t,.2*t,.055*t,.07*t,"#fff0d1");
      }
      if(s?.lastThrow&&s.now-s.lastThrow.at<560){
        const q=Math.max(0,(s.now-s.lastThrow.at)/560),x=(s.lastThrow.aim-.5)*1.65*t,y=(.45-.67*q)*t;
        c.strokeStyle=s.lastThrow.points?"#ffcf73":"#d7a3b3";c.lineWidth=2;c.beginPath();c.ellipse(x,y,.10*t,.065*t,0,0,6.283);c.stroke();
      }
    }
    c.restore();
  }
  drawObject(c,world,o,p,time) {
    if(o.type==="exchange-counter"||o.type==="city-bank"){const {x,y}=p;const color=o.type==="exchange-counter"?"#d7b761":"#8dc3b0";round(c,x-85,y-35,170,65,8,"#8b8579");round(c,x-79,y-30,158,48,6,"#d2c6ae");for(const dx of [-58,0,58]){round(c,x+dx-21,y-32,42,23,4,"#36565c");ellipse(c,x+dx,y-20,9,8,color);}round(c,x-85,y+8,170,18,4,"#76664d");round(c,x-78,y-57,156,21,5,"#273f42");c.font="bold 12px system-ui";c.textAlign="center";c.fillStyle=color;c.fillText(o.name,x,y-42);return;}
    if(o.type==="quest-marker")return;
    if(o.type==="mole-cave"){const {x,y}=p;c.save();c.translate(x,y);const poly=(pts,color)=>{c.fillStyle=color;c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();};poly([[-61,7],[-53,-34],[-35,-63],[-18,-81],[1,-67],[24,-88],[51,-51],[63,7]],"#656e70");poly([[-53,-34],[-35,-63],[-18,-81],[-9,-40],[-34,5],[-61,7]],"#929a93");poly([[24,-88],[51,-51],[63,7],[35,4],[12,-44]],"#4e575a");c.fillStyle="#1b2025";c.beginPath();c.moveTo(-29,7);c.quadraticCurveTo(-35,-30,-9,-39);c.quadraticCurveTo(19,-50,31,-15);c.lineTo(29,7);c.closePath();c.fill();ellipse(c,0,5,29,8,"#292728");for(const dx of [-39,38]){ellipse(c,dx,1,12,7,"#85877d");line(c,dx-6,-3,dx+5,-7,"#b2b1a0",2);}for(let k=0;k<5;k++)ellipse(c,-17+k*8,13+(k%2)*4,4,2,"#a68d64");c.restore();return;}
    if(o.type==="knight-academy"){const {x,y}=p;c.save();c.translate(x,y);round(c,-86,-88,172,92,5,"#777e83");round(c,-78,-79,156,75,4,"#adb1ae");for(let i=0;i<5;i++)line(c,-77,-73+i*15,77,-73+i*15,"#858d90",2);for(const dx of [-69,69]){round(c,dx-19,-112,38,116,3,"#7d858a");for(let k=0;k<3;k++)round(c,dx-19+k*13,-122,11,15,1,"#9da4a6");round(c,dx-5,-88,10,24,2,"#384650");}round(c,-23,-48,46,52,8,"#3c444a");round(c,-18,-43,36,47,6,"#644d3d");for(const dx of [-43,43]){line(c,dx,-78,dx,-31,"#5b483a",3);c.fillStyle=dx<0?"#b56a46":"#527eae";c.beginPath();c.moveTo(dx-11,-75);c.lineTo(dx+11,-75);c.lineTo(dx+11,-44);c.lineTo(dx,-36);c.lineTo(dx-11,-44);c.closePath();c.fill();line(c,dx-6,-65,dx+6,-51,"#e2d5b1",2);line(c,dx+6,-65,dx-6,-51,"#e2d5b1",2);}round(c,-46,-103,92,21,3,"#414d57");c.fillStyle="#f7e2b4";c.font="bold 11px system-ui";c.textAlign="center";c.fillText("ACADEMY",0,-89);c.restore();return;}
    if(o.type==="knight-gate"||o.type==="hedge-gate"){const {x,y}=p,green=o.type==="hedge-gate";round(c,x-30,y-36,16,48,4,green?"#417a46":"#797c80");round(c,x+14,y-36,16,48,4,green?"#417a46":"#797c80");round(c,x-30,y-43,60,12,4,green?"#65964c":"#a6a5a4");return;}
    if(o.type==="mine-entrance"){this.drawMineShaft(c,p.x,p.y,world.tileSize,time);return;}
    if(o.type==="deep-supply-barrel"){round(c,p.x-12,p.y-13,24,28,5,"#825c40");line(c,p.x-12,p.y-6,p.x+12,p.y-6,"#c0aa78",3);line(c,p.x-12,p.y+8,p.x+12,p.y+8,"#c0aa78",3);return;}
    if(o.type==="deep-treasure"){round(c,p.x-15,p.y-10,30,23,4,"#805133");line(c,p.x-15,p.y-3,p.x+15,p.y-3,"#d5b875",3);round(c,p.x-3,p.y-5,6,9,1,"#f2d183");return;}
    if(o.type==="deep-healing-well"){ellipse(c,p.x,p.y,22,20,"#8e9d9f");ellipse(c,p.x,p.y,17,15,o.used||o.sealed?"#48565b":"#56c9cf");return;}
    if(o.type==="deep-mushroom"){const t=world.tileSize;drawFungus((type,color,x,y,z,w,h,d)=>{ellipse(c,p.x+x*t,p.y+z*t-y*t*.60,Math.max(1,w*t/2),Math.max(1,(h*.6+d*.4)*t/2),"#"+color.toString(16).padStart(6,"0"));},o.fungus,0,0,0);return;}
    if(o.type==="deep-wood"){line(c,p.x,p.y+12,p.x,p.y-21,"#65526c",9);line(c,p.x,p.y-9,p.x-11,p.y-20,"#85718e",5);line(c,p.x,p.y-9,p.x+11,p.y-20,"#85718e",5);ellipse(c,p.x,p.y-21,10,8,"#90bdb8");return;}
    if(o.type==="deep-fishing"){ellipse(c,p.x,p.y,22,19,"#86778f");ellipse(c,p.x,p.y,17,14,o.remaining?"#357f98":"#505d65");if(o.remaining)line(c,p.x-6,p.y,p.x+6,p.y-3,"#9be5e1",3);return;}
    if(o.type==="deep-floor-key"){c.strokeStyle="#e8bf6c";c.lineWidth=3;c.beginPath();c.arc(p.x-5,p.y,4,0,Math.PI*2);c.stroke();line(c,p.x-1,p.y,p.x+9,p.y,"#e8bf6c",3);line(c,p.x+7,p.y,p.x+7,p.y+4,"#e8bf6c",3);return;}
    if(o.type==="deep-clue-note"){round(c,p.x-9,p.y-6,18,12,2,"#e4d1a1");for(let i=0;i<3;i++)line(c,p.x-6,p.y-3+i*3,p.x+6,p.y-3+i*3,"#716044",1);return;}
    if(o.type==="deep-clue-wall"){for(let i=0;i<5;i++)line(c,p.x-10+i*5,p.y-8,p.x-7+i*5,p.y+3,"#b5a58b",2);return;}
    if(o.type==="mine-decor"){const {x,y}=p;if(o.style===0){line(c,x-16,y+14,x-16,y-25,"#503a28",7);line(c,x+16,y+14,x+16,y-25,"#503a28",7);line(c,x-20,y-25,x+20,y-25,"#876245",8);ellipse(c,x+10,y-18,5,7,"#ffc867");}else if(o.style===1){round(c,x-14,y-11,28,24,3,"#856247");line(c,x-12,y-9,x+12,y+10,"#b58b5f",3);line(c,x+12,y-9,x-12,y+10,"#b58b5f",3);}else{round(c,x-16,y-9,32,19,4,"#4e5357");for(const dx of [-10,10])ellipse(c,x+dx,y+12,5,5,"#292d30");}return;}
    if(o.type==="burrow-decor"){const {x,y}=p;if(o.style===0){ellipse(c,x,y+5,18,9,"#325d4d");ellipse(c,x-3,y+3,12,5,"#75aa68");ellipse(c,x+5,y,4,2,"#b6d29c");}else if(o.style===1){for(let i=0;i<4;i++){const xx=x-12+i*8,yy=y+5-Math.abs(i-1)*3;line(c,xx,yy,xx,yy-11,"#c2bf9d",3);ellipse(c,xx,yy-11,6,4,"#99bc8d");}}else if(o.style===2){for(let i=0;i<3;i++){const xx=x-9+i*8,h=12+i*4;c.fillStyle="#759f9f";c.beginPath();c.moveTo(xx-4,y+8);c.lineTo(xx-4,y-h/2);c.lineTo(xx,y-h);c.lineTo(xx+5,y-h/2);c.lineTo(xx+5,y+8);c.closePath();c.fill();line(c,xx,y-h+3,xx,y+5,"#bad6d0",1);}}else{for(let i=0;i<5;i++)ellipse(c,x-14+i*7,y+Math.sin(i*2)*6,5,3,"#3f5150");}return;}
    if(o.type==="cellar-debris"){const {x,y}=p;ellipse(c,x,y+10,18,6,"#322a2455");if(o.style===0){c.save();c.translate(x,y);c.rotate(-.45);round(c,-13,-12,25,24,5,"#80583a");for(let i=-8;i<12;i+=6)line(c,i,-10,i+1,10,"#4d3628",1.5);line(c,-12,-6,11,-6,"#65605a",3);line(c,-12,6,11,6,"#65605a",3);c.fillStyle="#382d25";c.beginPath();c.moveTo(5,-12);c.lineTo(13,-12);c.lineTo(11,2);c.lineTo(2,-4);c.fill();c.restore();}else if(o.style===1){for(let i=0;i<5;i++)line(c,x-12+i*4,y+7-i*3,x+3+i*3,y-9+i*4,"#785235",5);}else{for(let i=0;i<5;i++)ellipse(c,x-12+i*6,y+Math.sin(i*3)*8,4+i%2,3,"#514e45");}return;}
    if(o.type==="cellar-clue"){c.save();c.translate(p.x,p.y);c.rotate(.2);round(c,-5,-4,10,8,1,"#c7ad79");for(const dy of [-2,0,2])line(c,-3,dy,3,dy,"#806849",1);c.restore();return;}
    if(o.type==="cellar-sconce"){ellipse(c,p.x,p.y-9,13,9,"#eec17938");ellipse(c,p.x,p.y-9,4,5,"#ffe1a0");return;}
    if(["rat-door","rat-key","rat-puzzle","cellar-stairs"].includes(o.type)){if(o.collected)return;const mark=CELLAR_COLORS[o.key],color=mark?"#"+mark.mark.toString(16):"#ffe1a0";if(o.type==="rat-door"){const width=o.axis==="x"?12:32,height=o.axis==="x"?32:12;round(c,p.x-width/2,p.y-height/2,width,height,3,mark?"#"+mark.paint.toString(16):"#436567");}c.font="bold 19px system-ui";c.textAlign="center";c.fillStyle=color;c.fillText(o.type==="rat-door"?(mark?.icon??"⚡"):o.type==="rat-key"?(mark?.icon??"⚿"):o.type==="rat-puzzle"?"?":"↓",p.x,p.y+6);return;}
    if(o.type==="lodestone"){ellipse(c,p.x,p.y+12,21,8,"#283e48");round(c,p.x-18,p.y+4,36,9,4,"#7d8999");c.fillStyle="#7e76b8";c.beginPath();c.moveTo(p.x,p.y-31);c.lineTo(p.x+12,p.y-12);c.lineTo(p.x+8,p.y+4);c.lineTo(p.x-8,p.y+4);c.lineTo(p.x-12,p.y-12);c.closePath();c.fill();c.strokeStyle="#e6d5ff";c.lineWidth=2;c.stroke();ellipse(c,p.x,p.y-10,4,4,"#fff2b0");return;}
    if(o.campfireAsh){ellipse(c,p.x,p.y+3,13,6,"#514e49");for(let i=0;i<8;i++)ellipse(c,p.x+Math.cos(i*2.4)*9,p.y+3+Math.sin(i*2.4)*4,3,2,i%2?"#9b9890":"#69665e");return;}
    if(o.type==="fire"){const x=p.x,y=p.y,s=fireStrength(o,time*1000);if(!s)return;for(let i=0;i<10;i++){const a=i*Math.PI/5;ellipse(c,x+Math.cos(a)*17,y+Math.sin(a)*9+4,4,3,i%2?"#77766d":"#959085");}line(c,x-13,y+7,x+13,y-2,"#785137",6);line(c,x+13,y+7,x-13,y-2,"#513426",6);for(let i=0;i<4;i++){const a=x+(i-1.5)*5,h=(18+9*Math.sin(time*11+i*2.1))*s;c.fillStyle=["#e9470a","#ff9428","#ffc340","#fff0a0"][i];c.beginPath();c.moveTo(a-6,y+1);c.quadraticCurveTo(a-10,y-h*.5,a+Math.sin(time*7+i)*4,y-h);c.quadraticCurveTo(a+10,y-h*.35,a+5,y+1);c.closePath();c.fill();}for(let i=0;i<3;i++){const q=(time*.35+i/3)%1;c.save();c.globalAlpha=.22*Math.sin(Math.PI*q)*s;ellipse(c,x+q*9+Math.sin(q*5)*4,y-16-q*40,4+q*7,3+q*6,"#77746b");c.restore();}return;}
    const {x,y}=p;
    if(o.type==="wardrobe"){round(c,x-20,y-32,40,48,4,"#5a4235");round(c,x-17,y-28,34,38,3,"#b98a58");round(c,x-15,y-25,13,32,2,"#966d46");round(c,x+2,y-25,13,32,2,"#966d46");ellipse(c,x-4,y-8,2,2,"#f0ca7b");ellipse(c,x+4,y-8,2,2,"#f0ca7b");round(c,x-18,y+10,36,5,2,"#795437");return;}
    if(o.type==="dirt"){if(o.id==="slime-burrow-dirt")return;ellipse(c,x,y,23,17,"#916b49");ellipse(c,x,y+2,14,9,"#5a4534");return;}
    ellipse(c,x,y+9,13,5,"#365b4d55");
    if(o.type==="npc"){this.drawAxolotl(c,x,y,o.facing||"down",Math.sin(time*2)*.6,true,null,o);return;}
    if(o.deathGrave){round(c,x-12,y-3,24,5,2,"#545867");round(c,x-9,y-24,18,23,5,"#9a9baa");return;}
    if(o.type==="collectible-shop"){round(c,x-23,y-25,46,35,5,"#705133");round(c,x-25,y-27,50,12,4,"#d6a94b");this.drawAxolotl(c,x,y-3,"down",0,true,null,{skin:"#f8d778",gills:"#b78532",belly:"#fff1b4",head:"Crown"});c.font="bold 10px system-ui";c.textAlign="center";c.fillStyle="#fff1cf";c.strokeStyle="#173a3e";c.lineWidth=3;c.strokeText("Collectibles",x,y-37);c.fillText("Collectibles",x,y-37);return;}
    if(o.type==="reward-chest"){round(c,x-18,y-14,36,27,4,"#75523e");round(c,x-18,y-14,36,11,4,"#e4b568");round(c,x-4,y-4,8,10,2,"#ffe098");line(c,x-11,y-12,x-11,y+11,"#cfab68",2);line(c,x+11,y-12,x+11,y+11,"#cfab68",2);c.font="bold 10px system-ui";c.textAlign="center";c.fillStyle="#fff1cf";c.strokeStyle="#173a3e";c.lineWidth=3;c.strokeText("Reward Chest",x,y-21);c.fillText("Reward Chest",x,y-21);return;}
    if(o.type==="chest"){round(c,x-16,y-12,32,24,4,"#946641");round(c,x-16,y-12,32,10,4,"#d9a866");round(c,x-3,y-4,6,10,2,"#f9da86");return;}
    const bob=Math.sin(time*3+o.x)*2;
    const item=world.items[o.item],image=this.itemImage(item);if(image?.complete&&image.naturalWidth)c.drawImage(image,x-14,y-18+bob,28,28);else{c.font="23px system-ui, sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillText(item?.icon||"?",x,y-4+bob);}
    ellipse(c,x+13,y-15+bob,2,2,"#fff1ab");
    if(o.monsterLoot){c.font="bold 10px system-ui";c.fillStyle="#ffe098";c.fillText("Loot ×"+o.quantity,x,y+14);}
  }
  drawWorking(c,p,time){
    const building=p.working==="construction",swing=building?Math.sin(time*Math.PI*2/.75):Math.sin(time*8),forge=p.working==="forge";
    c.save();c.translate(p.x+16,p.y-6);c.rotate(-.65+swing*.8);
    line(c,0,13,0,-14,"#9b7451",4);
    if(forge){line(c,-4,-12,0,-18,"#c0c8cc",3);line(c,4,-12,0,-18,"#c0c8cc",3);}
    else{round(c,-10,-19,20,9,2,"#8596a1");line(c,-8,-18,8,-18,"#d9e1e5",2);}
    c.restore();
    for(let k=0;k<4;k++){const phase=(time*2+k*.25)%1;ellipse(c,p.x+18+Math.sin(k*2.2)*phase*19,p.y-13-phase*22,1.8*(1-phase)+.5,2,forge?"#ffb45e":building?"#d8b584":"#ffe396");}
  }
  itemImage(item){if(!item?.iconAsset)return null;let image=this.toolImages.get(item.iconAsset);if(!image){image=new Image();image.src=itemArtUrl(item,import.meta.url);this.toolImages.set(item.iconAsset,image);}return image;}
  drawAxolotl(c,x,y,facing,bob,npc,tool=null,appearance=null,water=0){
    const a=appearance??{},skin=a.skin||(npc?"#82c4a8":"#e991b4"),gills=a.gills||(npc?"#3b9184":"#c8588a"),belly=a.belly||(npc?"#d8efc7":"#ffe0e4"),eye=a.eyeColor||"#263344",accent=a.accessoryColor||"#e6b859",outline="#36404c";
    const oval=(x,y,rx,ry,fill)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=outline;c.lineWidth=1.2;c.stroke();};
    const path=(fill,draw)=>{c.beginPath();draw();c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=outline;c.lineWidth=1.2;c.stroke();};
    ellipse(c,x,y+11,18,6,"#253d4055");c.save();c.translate(x,y+bob);c.rotate(({down:0,left:Math.PI/2,up:Math.PI,right:-Math.PI/2})[facing]||0);c.lineJoin="round";c.lineCap="round";
    if(npc&&(drawSkyVillager2D(c,a)||drawWillowfinSister2D(c,a))){c.restore();return;}
    const bend=a.tail==="Straight"?0:a.tail==="Fan"?4:10;
    path(gills,()=>{c.moveTo(-5,-5);c.quadraticCurveTo(-9-bend,-20,bend-3,-32);c.quadraticCurveTo(10+bend,-24,8,-5);});
    path(skin,()=>{c.moveTo(-4,-5);c.quadraticCurveTo(-7-bend*.5,-19,bend-3,-28);c.quadraticCurveTo(5+bend*.4,-19,5,-5);});
    for(const side of [-1,1])for(const yy of [-9,3]){oval(side*10,yy,5,4,skin);oval(side*14,yy+2,4,3,skin);}
    oval(0,-4,12,16,skin);ellipse(c,0,-3,7,11,belly);
    if(a.pattern==="Spots"||a.pattern==="Freckles")for(const [xx,yy] of [[-7,-10],[6,-8],[-5,-16],[5,1],[-9,5]])ellipse(c,xx,yy,a.pattern==="Spots"?2:1,1.4,gills);
    if(a.pattern==="Stripes")for(const yy of [-14,-9,-4])line(c,-8,yy,8,yy,gills,2);
    for(const side of [-1,1])for(let i=0;i<3;i++){
      c.save();c.translate(side*12,0+i*5);c.rotate(side*(.65-i*.28));const len=a.gillStyle==="Long"?11:8;
      oval(side*(len*.6),0,len,3.7,gills);
      if(a.gillStyle!=="Rounded")for(let j=1;j<=3;j++)line(c,side*j*2.4,0,side*(j*2.4+2),-3.5,belly,1);
      c.restore();
    }
    oval(0,8,16,12,skin);ellipse(c,-3,4,10,5,belly);ellipse(c,0,14,9,4,belly);
    for(const side of [-1,1]){const xx=side*7;if(a.eyes==="Sleepy"){line(c,xx-3,8,xx+3,8,eye,2.5);}else{ellipse(c,xx,8,3.2,4,eye);ellipse(c,xx-1,6.5,1.2,1.3,"#fff");if(a.eyes==="Sparkle")ellipse(c,xx+1,9,1,1,"#fff");}if(a.blush!==false)ellipse(c,side*11,12,3,1.7,gills);}
    c.strokeStyle=outline;c.lineWidth=1.1;c.beginPath();c.arc(0,10,3.5,.1,Math.PI-.1);c.stroke();
    if(a.neck==="Scarf"){round(c,-12,-2,24,5,2,accent);round(c,6,-4,5,13,2,accent);}else if(a.neck==="Necklace"){c.strokeStyle=accent;c.lineWidth=2;c.beginPath();c.arc(0,-1,9,0,Math.PI);c.stroke();oval(0,7,3,3,accent);}else if(a.neck==="Bow tie"){path(accent,()=>{c.moveTo(-8,-5);c.lineTo(0,-1);c.lineTo(8,-5);c.lineTo(8,4);c.lineTo(0,0);c.lineTo(-8,4);});}
    if(a.head==="Bow"){path(accent,()=>{c.moveTo(4,-2);c.lineTo(-1,-10);c.lineTo(9,-8);c.lineTo(17,-12);c.lineTo(18,-2);c.lineTo(9,-4);});oval(9,-5,3,3,accent);}else if(a.head==="Flower"){for(let i=0;i<5;i++)ellipse(c,10+Math.cos(i*1.256)*4,-3+Math.sin(i*1.256)*4,3,3,accent);oval(10,-3,2.5,2.5,belly);}else if(a.head==="Beanie"){path(accent,()=>{c.moveTo(-14,1);c.quadraticCurveTo(-12,-16,0,-15);c.quadraticCurveTo(12,-16,14,1);});round(c,-15,-3,30,5,2,accent);}else if(a.head==="Crown"){path(accent,()=>{c.moveTo(-10,-3);c.lineTo(-13,-13);c.lineTo(-5,-9);c.lineTo(0,-17);c.lineTo(5,-9);c.lineTo(13,-13);c.lineTo(10,-3);});}
    if(a.face&&a.face!=="None"){c.strokeStyle=outline;c.lineWidth=1.5;for(const side of [-1,1]){c.beginPath();if(a.face==="Round glasses")c.arc(side*7,8,5.2,0,Math.PI*2);else c.roundRect(side*7-5,3,10,10,2);c.stroke();}line(c,-2,8,2,8,outline,1.5);}
    let image;if(tool?.toolType==="watering_can"){const src=wateringCanSource(tool,water);image=this.toolImages.get(src);if(!image){image=new Image();image.src=src;this.toolImages.set(src,image);}}else image=this.itemImage(tool);if(image?.complete&&image.naturalWidth)c.drawImage(image,13,-8,26,26);c.restore();
  }
}
