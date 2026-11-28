import {Combat,STYLES} from "./combat.js";
import {WorkQueue} from "./work-queue.js";
import {ProductionHUD} from "./production-hud.js";
import {regenerateResources} from "./regeneration.js";
import {targetRock,mineRock,rockRestriction} from "./rock-system.js";
import {MessageCenter} from "./messages.js";
import {DialogueHUD,loadDialogues} from "./dialogue.js";
import {MapHUD} from "./maps.js";
import {defaultHours,watchBuildingHours,buildingOpen,closedMessage} from "./building-hours.js";
import { createClock,advanceClock,wakeClock,recoverStamina,bedNear,CalendarHUD } from "./calendar.js";
import { updateNpcs } from "./npcs.js";
import { ServicesHUD } from "./services.js";
import { sceneFor,portalNear,moveThroughPortal } from "./house.js";
import { loadWorld,terrainAt,nearestObject,regionAt,canOccupy } from "./world.js";
import { createPlayer,movePlayer,MOVE_KEYS } from "./player.js";
import { WorldRenderer } from "./renderer.js";
import { Inventory } from "./inventory.js";
import { ToolSlot } from "./tools.js";
import { Equipment,EquipmentHUD,equipFromInventory,unequipToInventory } from "./equipment.js";
import { VitalsHUD } from "./stats.js";
import { SaveManager } from "./save-manager.js";
import { restoreSave } from "./save-state.js";
import { RpgMembership } from "./membership.js";
import { watchGlobalXp,eventState,eventLabel,boostedXp } from "./xp-events.js";
import { SkillsHUD,awardXp } from "./skills.js";
import { targetTree,chopTree } from "./tree-system.js";

export class VillageGame {
  constructor(audio) {
    this.audio=audio;
    this.screen=document.getElementById("game-screen");
    this.canvas=document.getElementById("world-canvas");
    this.renderer=new WorldRenderer(this.canvas);
    this.keys=new Set();this.active=false;this.world=null;this.frame=null;this.loadPromise=null;
    this.prompt=document.getElementById("interaction-prompt");
    this.message=document.getElementById("game-message");
    this.loading=document.getElementById("game-loading");
    this.loadingMessage=document.getElementById("game-loading-message");
    this.retry=document.getElementById("retry-game");
    this.terrain=document.getElementById("terrain-label");
    this.location=document.getElementById("map-name");
    this.vitals=new VitalsHUD();this.calendarHUD=new CalendarHUD();
    this.buildingHours=defaultHours();watchBuildingHours(hours=>{this.buildingHours=hours;}).catch(e=>console.warn("Building hours unavailable",e));
    this.messages=new MessageCenter(this);this.dialogueHUD=new DialogueHUD(this);
    this.dialogueDefinitions=loadDialogues();
    this.mapHUD=new MapHUD(this);
    document.getElementById("open-map").addEventListener("click",()=>this.mapHUD.toggle());
    this.workQueue=new WorkQueue(this);this.combat=new Combat(this);
    this.productionHUD=new ProductionHUD(this);
    this.servicesHUD=new ServicesHUD(()=>{this.clearKeys();if(this.active)this.canvas.focus();},this.productionHUD);
    document.getElementById("open-production").addEventListener("click",()=>this.openProduction());
    document.getElementById("equip-inventory-item").addEventListener("click",()=>this.equipInspected());
    this.membership=new RpgMembership();
    this.xpEvent=null;this.eventBadge=document.getElementById("rpg-xp-event");
    watchGlobalXp(event=>{this.xpEvent=event;}).catch(error=>console.warn("XP events unavailable",error));
    this.saveOptions=document.getElementById("rpg-save-options");
    this.resetButton=document.getElementById("rpg-reset-account");
    this.resetButton.addEventListener("click",()=>void this.resetProgress());
    document.getElementById("rpg-save-now").addEventListener("click",()=>void this.saves?.save());
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&this.active){this.workQueue.cancel("Production stopped: game hidden.");void this.saves?.save();}});
    this.inventoryDialog=document.getElementById("inventory-dialog");
    this.skillsDialog=document.getElementById("skills-dialog");
    document.getElementById("open-skills").addEventListener("click",()=>this.toggleSkills());
    document.getElementById("close-skills").addEventListener("click",()=>this.skillsDialog.close());
    this.skillsDialog.addEventListener("close",()=>{this.clearKeys();if(this.active)this.canvas.focus();});
    document.getElementById("open-inventory").addEventListener("click",()=>this.toggleInventory());
    document.getElementById("close-inventory").addEventListener("click",()=>this.inventoryDialog.close());
    this.inventoryDialog.addEventListener("close",()=>{this.clearKeys();if(this.active)this.canvas.focus();});
    window.addEventListener("keydown",event=>this.keyDown(event));
    window.addEventListener("keyup",event=>this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("blur",()=>this.clearKeys());
    document.addEventListener("visibilitychange",()=>this.clearKeys());
  }
  clearKeys() { this.keys.clear(); }
  async enter() {
    if(this.entering||(this.active&&this.world)) return;
    this.entering=true;
    this.saveOptions.hidden=true;
    this.active=true;
    document.querySelector(".home").hidden=true;
    document.querySelector(".village").hidden=true;
    this.screen.hidden=false;document.body.classList.add("in-game");
    this.clearKeys();this.loading.hidden=false;this.retry.hidden=true;this.loadingMessage.textContent="Loading village…";
    try {
      if(!this.world) {
        this.loadPromise??=loadWorld();
        const [world,dialogues]=await Promise.all([this.loadPromise,this.dialogueDefinitions]);
        this.dialogues=dialogues;
        if(!this.world) {
          this.saves=new SaveManager(this);
          const saved=await this.saves.load();
          if(!this.active){this.saves.dispose();return;}
          this.world=world;this.player=createPlayer(world);this.player.mapId="outside";this.clock=createClock();
          Object.defineProperty(this.player,"paidMembership",{get:()=>this.membership.paid});
          this.skillsHUD=new SkillsHUD(this.player.skills);
          this.inventory=new Inventory(document.getElementById("inventory-bar"),document.getElementById("selected-item"),world.items,()=>{
            this.audio.playEffect("select");if(!this.inventoryDialog.open)this.canvas.focus();
          });
          this.player.equipment=new Equipment(world.items);
          this.tools=new ToolSlot(this.player.equipment,tool=>{
            this.player.tool=tool;
            this.equipmentHUD?.render();
          },()=>{
            this.audio.playEffect("select");if(!this.inventoryDialog.open)this.canvas.focus();
          });
          this.equipmentHUD=new EquipmentHUD(this.player.equipment,this.tools,this.inventory.tooltip,slot=>this.unequipGear(slot),this.inventory.contextMenu);
          restoreSave(this,saved);this.combat.init();
          document.getElementById("map-name").textContent=this.scene.name;
        }
      }
      if(!this.active) return;
      this.vitals.render(this.player.stats);this.calendarHUD.render(this.clock);
      this.saveOptions.hidden=false;this.saves.start();
      this.loading.hidden=true;this.canvas.focus();
      this.notify(this.player.mapId==="outside"?"North: your farm. South: shops. West: mines.":"Press E at the doorway to leave "+this.scene.name+".");
      this.lastTime=performance.now();
      if(this.frame===null) this.frame=requestAnimationFrame(time=>this.tick(time));
    } catch(error) {
      this.loadPromise=null;this.saves?.dispose();this.world=null;
      console.error("Could not load RPG map or save",error);
      if(this.active) {this.loadingMessage.textContent="Could not load village or saved progress. Try again.";this.retry.hidden=false;}
    }finally{this.entering=false;}
  }
  leave() {
    if(this.saves?.resetting)return;
    this.combat.stop();
    this.workQueue.cancel("");
    if(this.world){void this.saves?.save();this.saves?.stop();}
    this.saveOptions.hidden=true;
    this.active=false;this.clearKeys();this.servicesHUD.close();this.mapHUD.close();this.messages.close();this.dialogueHUD.close();
    if(this.inventoryDialog.open)this.inventoryDialog.close();
    if(this.skillsDialog.open)this.skillsDialog.close();
    if(this.frame!==null) cancelAnimationFrame(this.frame);
    this.frame=null;this.screen.hidden=true;document.body.classList.remove("in-game");
    document.querySelector(".home").hidden=false;document.querySelector(".village").hidden=false;
    document.getElementById("play-button").focus();
  }
  async resetProgress(){
    if(!this.active||!this.saves||this.saves.resetting)return;
    if(!confirm("Reset all Axolotl RPG progress? Skills, inventory, tools and world progress will be reset. Your website account and collectibles will not change. This cannot be undone."))return;
    this.clearKeys();this.resetButton.disabled=true;
    const ok=await this.saves.reset();
    if(ok)location.reload();else this.resetButton.disabled=false;
  }
  gainXp(id,base){return awardXp(this.player.skills,id,boostedXp(base,this.xpEvent));}
  paused() { return document.hidden||Boolean(document.querySelector("dialog[open]")); }
  openProduction(){if(!this.active||!this.world||document.querySelector("dialog[open]"))return;this.clearKeys();this.productionHUD.feedback="";this.servicesHUD.open({name:"Crafting and Fletching",heading:"Production recipes",empty:"No recipes."},"portable");}
  equipmentFeedback(text){
    document.getElementById("equipment-feedback").textContent=text;this.notify(text);
  }
  equipInspected(){
    if(!this.inventoryDialog.open)return;
    const result=equipFromInventory(this.player.equipment,this.inventory,this.inventory.inspected,this.player.skills);
    if(!result.ok){this.equipmentFeedback(result.reason);return;}
    const previous=this.tools.currentType;this.equipmentHUD.selectedSlot=result.slot;
    this.tools.refresh(previous??result.slot);this.equipmentHUD.render();this.equipmentFeedback("Equipped "+result.name+".");
  }
  unequipGear(slot){
    if(!this.inventoryDialog.open)return;
    const result=unequipToInventory(this.player.equipment,this.inventory,slot);
    if(!result.ok){this.equipmentFeedback(result.reason);return;}
    this.tools.refresh();this.equipmentHUD.render();this.equipmentFeedback("Unequipped "+result.name+".");
  }
  toggleInventory(){
    if(!this.active||!this.inventory||document.querySelector("dialog[open]:not(#inventory-dialog)"))return;
    this.clearKeys();
    if(this.inventoryDialog.open)this.inventoryDialog.close();
    else {this.equipmentHUD.render();this.inventory.open();}
    this.audio.playEffect("select");
  }
  toggleSkills(){
    if(!this.active||!this.skillsHUD||document.querySelector("dialog[open]:not(#skills-dialog)"))return;
    this.clearKeys();
    if(this.skillsDialog.open)this.skillsDialog.close();
    else {this.skillsHUD.render();this.skillsDialog.showModal();}
    this.audio.playEffect("select");
  }
  keyDown(event) {
    if(!this.active||!this.world||document.hidden||event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.key.toLowerCase()==="j"&&!document.querySelector("dialog[open]:not(#messages-dialog)")){event.preventDefault();if(!event.repeat)this.messages.toggle();return;}
    if(event.key.toLowerCase()==="m"&&!document.querySelector("dialog[open]:not(#map-dialog)")){event.preventDefault();if(!event.repeat)this.mapHUD.toggle();return;}
    if(event.key.toLowerCase()==="k"&&!document.querySelector("dialog[open]:not(#skills-dialog)")){
      event.preventDefault();if(!event.repeat)this.toggleSkills();return;
    }
    if(event.key.toLowerCase()==="i"&&!document.querySelector("dialog[open]:not(#inventory-dialog)")){
      event.preventDefault();if(!event.repeat)this.toggleInventory();return;
    }
    if(this.inventoryDialog.open&&event.key.toLowerCase()==="t"){event.preventDefault();if(!event.repeat)this.tools.cycle();return;}
    if(this.paused())return;
    if(event.target instanceof HTMLElement&&["INPUT","SELECT","TEXTAREA"].includes(event.target.tagName)) return;
    const key=event.key.toLowerCase();
    if(MOVE_KEYS.has(key)){event.preventDefault();this.workQueue.cancel("Production stopped: you moved.");this.combat.stop();this.keys.add(key);return;}
    if(key==="c"){event.preventDefault();if(!event.repeat)this.openProduction();return;}
    if(key==="t"){event.preventDefault();if(!event.repeat)this.tools.cycle();return;}
    if(key===" "){event.preventDefault();if(!event.repeat)this.combat.engage();return;}
    if(key==="e"){event.preventDefault();if(!event.repeat)this.interact();return;}
    if(/^[0-9]$/.test(key)){event.preventDefault();if(!event.repeat)this.inventory.select((Number(key)+9)%10);return;}
    if(key==="escape"){event.preventDefault();this.leave();}
  }
  notify(text) { this.message.textContent=text;this.messageUntil=performance.now()+3500;this.messages.add(text); }
  defeated(){
    this.clearKeys();this.workQueue.cancel("");this.combat.stop();const h=this.world.house;this.player.mapId="house";this.player.x=(h.spawn.x+.5)*h.tileSize;this.player.y=(h.spawn.y+.5)*h.tileSize;this.player.stats.health=this.player.stats.maxHealth;this.notify("You were defeated and recovered at home. Your items are safe.");void this.saves?.save();
  }
  wake(reason){
    this.combat.stop();this.workQueue.cancel("");this.clearKeys();this.servicesHUD.close();
    if(this.inventoryDialog.open)this.inventoryDialog.close();if(this.skillsDialog.open)this.skillsDialog.close();
    wakeClock(this.clock);regenerateResources(this.world);recoverStamina(this.player.stats,reason);
    const home=this.world.interiors.house,bed=home.furniture.find(b=>b.type==="bed");
    this.player.mapId="house";this.player.x=(bed.x+bed.width+.5)*home.tileSize;this.player.y=(bed.y+bed.height-1+.5)*home.tileSize;this.player.facing="down";this.player.moving=false;
    this.vitals.render(this.player.stats);this.calendarHUD.render(this.clock);this.location.textContent=home.name;
    this.notify(reason==="sleep"?"Good morning! Stamina fully restored.":reason==="exhaustion"?"You ran out of stamina and passed out. Woke at 6 AM with "+this.player.stats.stamina+" stamina.":"You passed out at 2 AM. Woke at 6 AM with "+this.player.stats.stamina+" stamina.");
    this.audio.playEffect("interact");void this.saves?.save();
  }
  get scene(){return sceneFor(this.world,this.player?.mapId);}
  interact() {
    this.workQueue.cancel("Production stopped.");
    const scene=this.scene,portal=portalNear(scene,this.player);
    if(portal){
      if(!buildingOpen(this.buildingHours,portal.target,this.clock.minutes)){this.notify(closedMessage(this.buildingHours,portal.target,this.clock.minutes));return;}
      const destination=moveThroughPortal(this.world,this.player,portal);
      this.clearKeys();this.audio.playEffect("interact");this.location.textContent=destination.name;
      this.notify(portal.target==="outside"?"Back outside.":portal.target==="house"?"Welcome home!":"Welcome to "+destination.name+".");
      return;
    }
    if(bedNear(scene,this.player)){this.wake("sleep");return;}
    if(this.combat.engage())return;
    const rock=targetRock(scene,this.player);
    if(rock){
      const result=mineRock(scene,this.player,rock);
      if(!result.ok){this.notify(result.reason);return;}
      this.audio.playEffect(result.mined?"rock-break":"mine");
      if(result.mined){
        const gain=this.gainXp("mining",result.xp);this.skillsHUD.render();
        this.notify(rock.name+" mined! "+this.world.items[result.item].name+" dropped."+(gain?" +"+gain.amount+" Mining XP":"")+(gain?.leveledUp?" · Level "+gain.level+"!":""));
        if(gain?.leveledUp)this.audio.playEffect("play");
      }else this.notify(rock.name+" · "+result.remaining+" / "+result.max+" hardness");
      this.vitals.render(this.player.stats);if(this.player.stats.stamina===0)this.wake("exhaustion");return;
    }
    const tree=targetTree(scene,this.player);
    if(tree&&tree.paidRequired&&!tree.protected&&!this.player.paidMembership){this.notify("Paid membership required to chop this tree.");return;}
    if(tree&&this.player.tool?.toolType==="hatchet"){
      const result=chopTree(scene,this.player,tree);
      if(!result.ok){this.notify(result.reason);return;}
      this.audio.playEffect(result.felled?"tree-fall":"chop");
      this.vitals.render(this.player.stats);
      if(result.felled){
        const gain=this.gainXp("woodcutting",result.xp);
        this.skillsHUD.render();
        const xpText=gain?" +"+gain.amount+" Woodcutting XP":"";
        const levelText=gain?.leveledUp?" · Level "+gain.level+"!":"";
        this.notify(tree.name+" felled! "+this.world.items[result.item].name+" dropped."+xpText+levelText);
        if(gain?.leveledUp)this.audio.playEffect("play");
      }else this.notify(tree.name+" · "+result.remaining+" / "+result.max+" hardness");
      if(this.player.stats.stamina===0)this.wake("exhaustion");
      return;
    }
    const object=nearestObject(this.scene,this.player);
    if(!object){this.notify(tree?"Equip a hatchet with T to cut this tree.":"Move closer to an object to interact.");return;}
    if(object.type==="service"){
      if(!buildingOpen(this.buildingHours,scene.id,this.clock.minutes)){this.notify(closedMessage(this.buildingHours,scene.id,this.clock.minutes));return;}
      this.clearKeys();if((this.productionHUD.feedback="",this.servicesHUD.open(this.world.services[object.service],object.service)))this.audio.playEffect("open");return;
    }
    if(object.type==="npc"){
      this.clearKeys();if(this.dialogueHUD.open(object,this.dialogues?.[object.id]))this.audio.playEffect("interact");return;
    }
    if(object.type==="sign"){this.notify(object.text);this.audio.playEffect("interact");return;}
    if(this.inventory.add(object.item,object.quantity)){
      object.collected=true;
      this.notify("Collected "+this.world.items[object.item].name+" ×"+object.quantity);
      this.audio.playEffect("pickup");
    }else this.notify("Your inventory is full.");
  }
  tick(now) {
    this.frame=null;
    if(!this.active||!this.world) return;
    const elapsed=Math.max(0,(now-this.lastTime)/1000);this.lastTime=now;
    const dt=Math.min(.05,elapsed);
    if(!this.paused()&&advanceClock(this.clock,elapsed))this.wake("late");
    let scene=this.scene;
    if(!this.paused()){movePlayer(this.player,scene,this.keys,dt);updateNpcs(scene,this.player,dt,canOccupy);this.combat.tick(dt,canOccupy);scene=this.scene;}
    else {this.clearKeys();this.player.moving=false;}
    this.workQueue.tick(now);
    this.renderer.draw(scene,this.player,now/1000);
    this.vitals.render(this.player.stats);this.calendarHUD.render(this.clock);
    const region=regionAt(scene,this.player.y,this.player.x);
    if(this.location.textContent!==region)this.location.textContent=region;
    const terrain=terrainAt(scene,this.player.x,this.player.y).name;
    if(this.terrain.textContent!==terrain)this.terrain.textContent=terrain;
    const object=nearestObject(this.scene,this.player);
    const tree=targetTree(scene,this.player),rock=targetRock(scene,this.player),portal=portalNear(scene,this.player);
    const bed=bedNear(scene,this.player);
    const enemy=this.combat.nearest();this.prompt.hidden=!object&&!tree&&!rock&&!portal&&!bed&&!enemy;
    if(portal)this.prompt.textContent=buildingOpen(this.buildingHours,portal.target,this.clock.minutes)?"E · "+portal.label:closedMessage(this.buildingHours,portal.target,this.clock.minutes);
    else if(bed)this.prompt.textContent="E · Sleep until 6 AM";
    else if(enemy)this.prompt.textContent=this.combat.target?"E · Stop combat":"E / Space · Fight Slime (Lv 1)";
    else if(rock)this.prompt.textContent=rockRestriction(this.player,rock)||(this.player.tool?.toolType==="pickaxe"?"E · Mine "+rock.name+" ("+rock.remaining+"/"+rock.maxHardness+")":"T · Equip pickaxe");
    else if(tree&&tree.paidRequired&&!tree.protected&&!this.player.paidMembership)this.prompt.textContent="Paid membership required to chop this tree.";
    else if(tree&&this.player.tool?.toolType==="hatchet")this.prompt.textContent=tree.protected?"Protected boundary tree":this.player.skills.woodcutting.level<tree.requiredLevel?"Woodcutting level "+tree.requiredLevel+" required":"E · Chop "+tree.name+" ("+tree.remaining+"/"+tree.maxHardness+")";
    else if(object?.type==="service"&&!buildingOpen(this.buildingHours,scene.id,this.clock.minutes))this.prompt.textContent=closedMessage(this.buildingHours,scene.id,this.clock.minutes);
    else if(object)this.prompt.textContent="E · "+(object.type==="service"?object.label:object.type==="sign"?"Read sign":object.type==="npc"?"Talk to "+(object.name||"villager"):object.type==="chest"?"Open chest":"Collect "+this.world.items[object.item].name);
    else if(tree)this.prompt.textContent="T · Equip hatchet";
    const event=eventState(this.xpEvent);
    this.eventBadge.hidden=!event.active;
    if(event.active){const label=eventLabel(this.xpEvent);if(this.eventBadge.textContent!==label)this.eventBadge.textContent=label;}
    if(now>this.messageUntil)this.message.textContent="";
    this.frame=requestAnimationFrame(time=>this.tick(time));
  }
}
