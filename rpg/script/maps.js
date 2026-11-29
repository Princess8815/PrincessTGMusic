// Maps read the actual current tile data, including trees removed by the player.
import {regionAtTile} from "./geography.js";
import {QUEST_COLORS,questMarkers} from './quest-log.js';
const COLORS={G:"#8bb678",P:"#dbbe88",W:"#528ba8",B:"#ae8c59",T:"#3e7351",O:"#536e3d",H:"#ad7977",R:"#89958d",F:"#c68f83",L:"#68985c",S:"#9a805b","#":"#785c4b",".":"#d6b68d",b:"#d483a2",J:"#777f87",D:"#e8d6a0"};
export function mapBounds(world,scene,player,mode){
 if(mode==="world")return {world,x:0,y:0,width:world.width,height:world.height};
 if(scene!==world)return {world:scene,x:0,y:0,width:scene.width,height:scene.height};
 const y=player.y/world.tileSize,x=player.x/world.tileSize,region=world.regions.find(r=>y>=r.startY&&y<r.endY&&x>=(r.startX??0)&&x<(r.endX??world.width))??world.regions[0];
 return {world,x:region.startX??0,y:region.startY,width:(region.endX??world.width)-(region.startX??0),height:region.endY-region.startY};
}
export class MapHUD{
 constructor(game){
  this.game=game;this.mode="area";this.dialog=document.getElementById("map-dialog");
  this.canvas=document.getElementById("rpg-map-canvas");this.title=document.getElementById("rpg-map-title");this.legend=document.getElementById("rpg-map-caption");
  this.area=document.getElementById("rpg-area-map");this.world=document.getElementById("rpg-world-map");
  this.area.addEventListener("click",()=>this.setMode("area"));this.world.addEventListener("click",()=>this.setMode("world"));
  document.getElementById("close-map").addEventListener("click",()=>this.dialog.close());
  this.dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});
  window.addEventListener("resize",()=>{if(this.dialog.open)this.draw();});
 }
 toggle(){
  if(!this.game.active||!this.game.world||document.querySelector("dialog[open]:not(#map-dialog)"))return;
  this.game.clearKeys();if(this.dialog.open)this.dialog.close();else{this.mode="area";this.dialog.showModal();this.draw();}
 }
 close(){if(this.dialog.open)this.dialog.close();}
 setMode(mode){this.mode=mode;this.draw();}
 draw(){
  const g=this.game,b=mapBounds(g.world,g.scene,g.player,this.mode),w=b.world,overview=this.mode==="world";
  const ctx=this.canvas.getContext("2d"),size=overview?Math.min(7,Math.max(3,Math.floor(400/b.height))):Math.min(24,Math.max(6,Math.floor(660/Math.max(b.width,b.height))));
  const width=b.width*size,height=b.height*size;
  this.canvas.width=width;this.canvas.height=height;
  this.area.setAttribute("aria-pressed",String(!overview));this.world.setAttribute("aria-pressed",String(overview));
  this.title.textContent=overview?"World map":w===g.world?(w.regions.find(r=>r.startY===b.y&&(r.startX??0)===b.x)?.name??w.name):w.name;
  this.canvas.setAttribute("aria-label",this.title.textContent+" showing terrain, boundaries and player position");
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++){
   const tile=w.tiles[b.y+y]?.[b.x+x];ctx.fillStyle=w.rockByTile?.[tile]?.color??(w.treeByTile?.[tile]?"#426e4b":COLORS[tile]??"#8bb678");ctx.fillRect(x*size,y*size,size,size);
   if(!overview){ctx.strokeStyle="#273c3430";ctx.lineWidth=.5;ctx.strokeRect(x*size+.25,y*size+.25,size-.5,size-.5);}
  }
  const label=(name,x,y)=>{
   ctx.font="bold "+(overview?10:Math.max(10,Math.min(14,size*.8)))+"px system-ui";
   ctx.textAlign="center";ctx.textBaseline="middle";
   const tw=ctx.measureText(name).width+8;ctx.fillStyle="#102b30e8";ctx.fillRect(x-tw/2,y-8,tw,16);ctx.fillStyle="#fff2d0";ctx.fillText(name,x,y);
  };
  for(const building of w.buildings??[]){
   if(building.y>=b.y+b.height||building.y+building.height<=b.y||building.x>=b.x+b.width||building.x+building.width<=b.x)continue;
   ctx.fillStyle=({shop:"#d3a05e",blacksmith:"#6c8792",forge:"#ae6650",bank:"#8da587"})[building.type]??"#b97278";
   ctx.fillRect((building.x-b.x)*size,(building.y-b.y)*size,building.width*size,building.height*size);
   if(!overview)label(building.label,(building.x+building.width/2-b.x)*size,(building.y+building.height/2-b.y)*size);
  }
  if(!overview)for(const o of w.objects??[]){
   if(o.collected||o.y<b.y||o.y>=b.y+b.height||o.x<b.x||o.x>=b.x+b.width)continue;
   ctx.fillStyle=o.type==="npc"?"#f4d393":o.type==="sign"?"#795c3d":"#f7eee0";
   ctx.beginPath();ctx.arc((o.x+.5-b.x)*size,(o.y+.5-b.y)*size,Math.max(2,size*.14),0,Math.PI*2);ctx.fill();
  }
  if(!overview)for(const e of w.enemies??[]){if(e.hp<=0||e.x/w.tileSize<b.x||e.x/w.tileSize>=b.x+b.width||e.y/w.tileSize<b.y||e.y/w.tileSize>=b.y+b.height)continue;ctx.fillStyle="#dc6271";ctx.beginPath();ctx.arc((e.x/w.tileSize-b.x)*size,(e.y/w.tileSize-b.y)*size,Math.max(2,size*.2),0,Math.PI*2);ctx.fill();}
  if(overview){
   for(const region of w.regions){
    ctx.strokeStyle="#fff1cc";ctx.lineWidth=1.5;ctx.strokeRect((region.startX??0)*size+.75,region.startY*size+.75,((region.endX??w.width)-(region.startX??0))*size-1.5,(region.endY-region.startY)*size-1.5);
    label(region.name+(region.paidRequired?" (Members)":""),((region.startX??0)+(region.endX??w.width))*size/2,(region.startY+region.endY)*size/2);const gRegion=regionAtTile(w,region.startX,region.startY);label(gRegion.name,((region.startX??0)+(region.endX??w.width))*size/2,(region.startY+region.endY)*size/2+17);
   }
  }else{ctx.strokeStyle="#fff1cc";ctx.lineWidth=2;ctx.strokeRect(1,1,width-2,height-2);}
  const pos=overview&&g.player.mapId!=="outside"?g.world.returnPoints[g.player.mapId]:null;
  const px=((pos?pos.x+.5:g.player.x/w.tileSize)-b.x)*size,py=((pos?pos.y+.5:g.player.y/w.tileSize)-b.y)*size;
  ctx.beginPath();ctx.arc(px,py,overview?4:Math.max(4,size*.25),0,Math.PI*2);ctx.fillStyle="#ff8eb8";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke();
  const markers=questMarkers(g,b);
  for(const q of markers){const x=q.x*size,y=q.y*size,r=overview?7:Math.max(8,Math.min(13,size*.43));ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle="#102b30";ctx.fill();ctx.lineWidth=1.8;ctx.strokeStyle=QUEST_COLORS[q.status];ctx.stroke();ctx.font="bold "+Math.round(r*1.5)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=QUEST_COLORS[q.status];ctx.fillText("!",x,y+.5);ctx.restore();}
  this.canvas.setAttribute("aria-label",this.title.textContent+" showing terrain, player position"+(markers.length?", quest starts: "+markers.map(q=>q.name+" ("+q.status+")").join(", "):""));
  this.legend.textContent=overview?"All outdoor regions • pale lines mark borders • pink dot: "+(pos?"current building entrance":"you"):"Current area • pink: you · green: trees · blue: water · tan: path · gold dots: NPCs";
  if(markers.length)this.legend.textContent+=" · ! Quest start (red: unstarted, yellow: started)";
 }
}
