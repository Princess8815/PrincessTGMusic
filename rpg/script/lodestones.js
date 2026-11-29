import {LODESTONES,areaInfo,access} from "./world-atlas.js";
export function restoreLodestones(raw){return Array.isArray(raw)?LODESTONES.filter(l=>raw.includes(l.id)).map(l=>l.id):[];}
export function nearLodestone(game){
 const p=game.player,s=game.scene;
 return s.objects.find(o=>o.type==="lodestone"&&Math.hypot(p.x-(o.x+.5)*s.tileSize,p.y-(o.y+.5)*s.tileSize)<s.tileSize*1.4);
}
export class LodestoneHUD{
 constructor(game){
  this.game=game;this.dialog=document.getElementById("lodestone-dialog");this.list=document.getElementById("lodestone-list");
  document.getElementById("lodestone-close").onclick=()=>this.dialog.close();
  this.dialog.addEventListener("close",()=>{game.clearKeys();game.canvas.focus();});
  document.getElementById("lodestone-open").onclick=()=>this.open();
 }
 async interact(o){
  const g=this.game;if(g.combat.hostile()||this.busy)return;
  const before=restoreLodestones(g.player.lodestones);
  if(!before.includes(o.lodestone)){
   this.busy=true;g.player.lodestones=[...before,o.lodestone];
   try{if(!await g.saves.save())throw Error("Save failed");g.notify(o.name+" lodestone activated!");}
   catch{g.player.lodestones=before;g.notify("Could not save lodestone activation. Try again.");return;}
   finally{this.busy=false;}
  }
  this.open();
 }
 open(){
  const g=this.game;if(!g.active||!g.player?.character?.name||!["outside","expedition"].includes(g.player.mapId)||g.combat.hostile()||g.saves?.blocked||g.saves?.bankPending||g.saves?.deathPending||this.busy||document.querySelector("dialog[open]"))return;
  this.list.replaceChildren();
  for(const l of LODESTONES){
   const active=restoreLodestones(g.player.lodestones).includes(l.id),reason=access(areaInfo(l.x,l.y),g.player),b=document.createElement("button");
   b.type="button";b.textContent=l.name+" · "+(!active?"Undiscovered":reason||"Travel");b.disabled=!active||Boolean(reason);
   b.onclick=()=>{if(g.combat.hostile()||!restoreLodestones(g.player.lodestones).includes(l.id)||access(areaInfo(l.x,l.y),g.player))return;g.workQueue.cancel("");g.combat.stop();g.expedition.teleport(g,l);g.clearKeys();this.dialog.close();g.notify("Arrived at "+l.name+".");};
   this.list.append(b);
  }
  g.clearKeys();this.dialog.showModal();
 }
}
