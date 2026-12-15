import {consoleConfirm,chooseWillowfinOpening} from "./console-keyboard.js?v=willowfin-chooser-1";
import {renderDevStats} from "./dev-stats.js";
import {setTestStamina,startTestFlight,stopTestFlight} from "./admin-test-flight.js";
import {canOccupy} from "./world.js";
import {verifyStaff,watchStaffRole} from "../../script/staff-auth.js";
import {SKILLS,xpForLevel,levelForXp} from "./skills.js";
import {TEST_MODE_KEY,TEST_REENTER_KEY} from "./save-manager.js";

const $=id=>document.getElementById(id);
export class AdminTestMode{
  constructor(game){
    this.game=game;this.allowed=false;this.statsButton=$("rpg-dev-stats-open");this.statsDialog=$("rpg-dev-stats-dialog");this.statsContent=$("rpg-dev-stats-content");this.statsButton.onclick=()=>void this.openStats();$("rpg-dev-stats-close").onclick=()=>this.statsDialog.close();this.statsDialog.addEventListener("close",()=>{this.statsContent.replaceChildren();game.clearKeys();if(game.active)game.canvas.focus({preventScroll:true});});this.busy=false;this.roleRevision=0;this.checkingAccess=false;
    this.controls=$("rpg-test-controls");this.toggle=$("rpg-test-toggle");this.form=$("rpg-test-skills");this.replay=$("rpg-test-replay-willowfin");this.replay.onclick=()=>void this.chooseOpening();
    // Keep the staff entry point visible above the skill list, even in a skill guide.
    const overview=$("skills-overview");
    this.accessRow=document.createElement("div");this.accessRow.className="inventory-help";this.accessRow.hidden=true;
    this.accessRetry=document.createElement("button");this.accessRetry.type="button";this.accessRetry.className="inventory-close";this.accessRetry.textContent="Check admin test access";
    this.accessStatus=document.createElement("span");this.accessStatus.setAttribute("role","status");this.accessRow.append(this.accessRetry,this.accessStatus);
    overview.before(this.accessRow,this.controls);
    this.accessRetry.onclick=()=>void this.checkAccess(true);
    this.skill=$("rpg-test-skill");this.level=$("rpg-test-level");this.apply=$("rpg-test-apply");
    this.itemForm=$("rpg-test-items");this.itemSearch=$("rpg-test-item-search");this.item=$("rpg-test-item");this.quantity=$("rpg-test-quantity");this.give=$("rpg-test-give");
    this.itemSearch.addEventListener("input",()=>this.listItems());this.itemForm.addEventListener("submit",e=>{e.preventDefault();void this.giveItem();});
    this.staminaPanel=$("rpg-test-stamina-controls");this.staminaMax=$("rpg-test-stamina-max");this.refill=$("rpg-test-stamina-refill");this.setStamina=$("rpg-test-stamina-set");this.flightButton=$("rpg-test-flight");this.staminaAdd=$("rpg-test-stamina-add");this.staminaReset=$("rpg-test-stamina-reset");this.staminaAdd.onclick=()=>void this.changeStamina(true,Math.min(1000050,this.game.player.stats.maxStamina+100));this.staminaReset.onclick=()=>void this.changeStamina(true,50);this.refill.onclick=()=>void this.changeStamina(false);this.setStamina.onclick=()=>void this.changeStamina(true);this.flightButton.onclick=()=>void this.toggleFlight();
    this.heal=$("rpg-test-heal");this.status=$("rpg-test-status");this.banner=$("rpg-test-banner");
    for(const def of SKILLS){const option=document.createElement("option");option.value=def.id;option.textContent=def.name;this.skill.append(option);}
    this.skill.addEventListener("change",()=>this.readLevel());
    this.toggle.addEventListener("click",()=>void this.switchMode());
    this.heal.addEventListener("click",()=>void this.restoreHealth());
    this.form.addEventListener("submit",event=>{event.preventDefault();void this.setLevel();});
    watchStaffRole(role=>{
      if(role!==null)this.roleRevision++;
      this.allowed=role===true;
      if(role===true)this.accessStatus.textContent="";
      if(role===false&&game.saves?.testMode){
        game.saves.blocked=true;game.saves.stop();
        sessionStorage.removeItem(TEST_MODE_KEY);sessionStorage.removeItem(TEST_REENTER_KEY);
        location.reload();return;
      }
      this.refresh();
    });
  }
  async checkAccess(manual=false){
    const g=this.game,s=g.saves,uid=s?.auth?.currentUser?.uid;
    if(this.checkingAccess||!g.active||!uid||s.uid!==uid)return;
    this.checkingAccess=true;const revision=this.roleRevision;this.accessStatus.textContent=" Checking administrator access…";this.refresh();
    try{
      const allowed=await verifyStaff();
      if(g.saves===s&&s.auth.currentUser?.uid===uid&&s.uid===uid&&revision===this.roleRevision)this.allowed=allowed===true;
      this.accessStatus.textContent=this.allowed?"":manual?" Administrator access could not be verified. Check your sign-in and retry.":"";
    }catch(error){this.accessStatus.textContent=" Administrator verification unavailable. Retry.";}
    finally{this.checkingAccess=false;this.refresh();}
  }
  async openStats(){
    const g=this.game,s=g.saves,uid=s?.auth?.currentUser?.uid,revision=this.roleRevision;
    if(!this.allowed||!g.active||!g.world||!uid||uid!==s.uid)return;
    try{
      if(!await verifyStaff()||!this.allowed||revision!==this.roleRevision||g.saves!==s||s.auth.currentUser?.uid!==uid||!g.active){this.statsButton.hidden=true;return;}
      if(document.querySelector("dialog[open]"))return;
      g.clearKeys();g.mobile?.setMenu(false);g.desktopMouse?.release();
      renderDevStats(this.statsContent,g.world);this.statsDialog.showModal();
    }catch(e){g.notify("Unable to verify administrator access.");}
  }
  refresh(){
    const g=this.game,test=g.saves?.testMode===true;
    const signedIn=!!(g.saves?.uid&&g.saves.auth?.currentUser?.uid===g.saves.uid);
    const statsAllowed=this.allowed&&signedIn&&g.active&&!!g.world;this.statsButton.hidden=!statsAllowed;if(!statsAllowed){if(this.statsDialog.open)this.statsDialog.close();this.statsContent.replaceChildren();}
    this.accessRow.hidden=this.allowed||!g.player||!signedIn;
    this.accessRetry.disabled=this.checkingAccess||this.busy;
    this.banner.hidden=!test;
    this.controls.hidden=!this.allowed||!g.player;
    this.form.hidden=!this.allowed||!test;
    this.replay.hidden=!statsAllowed;this.replay.disabled=this.busy||!statsAllowed;
    this.itemForm.hidden=!this.allowed||!test;for(const el of [this.itemSearch,this.item,this.quantity,this.give])el.disabled=this.busy||!test||!this.allowed;
    if(test&&this.catalog!==g.world?.items){this.catalog=g.world?.items;this.listItems();}
    this.heal.hidden=!this.allowed||!test;this.heal.disabled=this.busy;this.staminaPanel.hidden=!this.allowed||!test;for(const el of [this.staminaMax,this.refill,this.setStamina,this.flightButton,this.staminaAdd,this.staminaReset])el.disabled=this.busy||!test||!this.allowed;this.staminaMax.value=String(g.player?.stats?.maxStamina??50);this.flightButton.textContent=g.player?.testFlight?"Disable flight / land":"Enable test flight";
    this.toggle.textContent=test?"Disable test mode / return to live character":"Enable admin test mode";
    this.toggle.disabled=this.busy;this.apply.disabled=this.busy;this.skill.disabled=this.busy;this.level.disabled=this.busy;
    if(test&&!this.busy)this.readLevel();
  }
  listItems(){
    const query=this.itemSearch.value.trim().toLowerCase(),selected=this.item.value;
    const entries=Object.entries(this.game.world?.items??{}).filter(([id,v])=>(id+" "+v.name).toLowerCase().includes(query)).sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name)));
    this.item.replaceChildren(...entries.map(([id,v])=>{const o=document.createElement("option");o.value=id;o.textContent=v.name+" ("+id+")";return o;}));
    if(entries.some(([id])=>id===selected))this.item.value=selected;
  }
  async giveItem(){
    const g=this.game,s=g.saves,id=this.item.value,n=this.quantity.valueAsNumber;
    if(this.busy||!s?.testMode||!this.canUse(s)||!Object.hasOwn(g.world.items,id)||!Number.isSafeInteger(n)||n<1)return;
    this.busy=true;this.refresh();
    try{
      if(!await verifyStaff()||!this.canUse(s)||!s.testMode)throw Error("Administrator test access required.");
      await s.pending;
      if(!this.canUse(s)||!s.testMode)throw Error("Test save unavailable.");
      const amount=Math.min(n,g.inventory.capacityFor(id));if(amount<=0||!g.inventory.add(id,amount))throw Error("Inventory or currency pouch full.");
      const note=amount<n?" · "+(n-amount)+" excess discarded":"";g.notify("Test item granted: "+g.world.items[id].name+" ×"+amount+note);
      const saved=await s.save();
      this.status.textContent=saved?"Granted "+amount+note+". Test progress saved.":"Item granted locally; test save failed. Use Save now to retry.";
    }catch(e){this.status.textContent=e.message||"Could not grant item.";}
    finally{this.busy=false;this.refresh();}
  }
  readLevel(){
    const skill=this.game.player?.skills[this.skill.value];if(!skill)return;
    this.level.removeAttribute("max");this.level.value=String(skill.level);
  }
  canUse(s){return this.allowed&&this.game.active&&s?.uid&&!s.blocked&&!s.resetting&&!s.deathPending&&!s.bankPending&&s.auth.currentUser?.uid===s.uid;}
  async chooseOpening(){
    const g=this.game,s=g.saves,dialog=$("skills-dialog"),revision=this.roleRevision;
    if(this.busy||!dialog?.open||!this.canUse(s))return;
    this.busy=true;this.refresh();
    let choice;try{choice=await chooseWillowfinOpening();}finally{this.busy=false;this.refresh();}
    if(!choice||!dialog.open||g.saves!==s||this.roleRevision!==revision||!this.canUse(s))return;
    await this.replayOpening(choice==="restart");
  }
  async replayOpening(restart=false){
    const g=this.game,s=g.saves,dialog=$("skills-dialog"),uid=s?.uid,revision=this.roleRevision;
    const safe=()=>this.canUse(s)&&g.saves===s&&s.uid===uid&&revision===this.roleRevision&&
     !g.scene?.dungeon&&!g.developer?.active&&!g.combat.hostile()&&!g.player.mount&&!g.player.testFlight&&!g.player.climb&&!g.player.jumpActive&&!g.railRide&&!g.doorTravel&&!g.sleeping&&!g.dying&&!g.leaving;
    if(this.busy||!dialog?.open||!safe()){this.status.textContent="Use a signed-in administrator character on safe ground.";return;}
    this.busy=true;this.refresh();
    try{
      if(!await verifyStaff()||!safe()||!dialog.open)throw Error("Administrator test access could not be verified.");
      const title=restart?"Restart the tutorial quest?":"Replay the Willowfin opening?";
      const message=restart?"This resets only First Roots in Willowfin and returns you to the farmhouse. You’ll see the intro and meet Marina again. Your character, items, farm, skills, and other quests stay as they are.":"You’ll return to the farmhouse to watch the opening and review your character. Your appearance, items, and quest progress won’t be changed.";
      if(!await consoleConfirm(title,message,{confirmLabel:restart?"Restart tutorial":"Replay opening",cancelLabel:"Cancel"}))return;
      await s.pending;
      if(!safe()||!dialog.open||!await verifyStaff()||!safe()||!dialog.open)throw Error("Administrator test session changed.");
      g.clearKeys();g.workQueue.cancel("");g.mobile?.setMenu(false);
      if(restart){
        if(!await g.tutorial.restartOpening())throw Error("Tutorial wasn’t restarted. Check that your save is available and the farmhouse has a clear floor tile.");
        if(dialog.open)dialog.close();g.tutorial.openStartup();return;
      }
      dialog.close();
      if(!g.tutorial.replayOpening())g.notify("Couldn’t restart the opening. Check that the farmhouse has a clear floor tile.");
    }catch(e){this.status.textContent=e.message||"Could not replay Willowfin.";}
    finally{this.busy=false;this.refresh();}
  }
  async switchMode(){
    const g=this.game,s=g.saves;
    if(this.busy||!this.canUse(s))return;
    if(g.scene?.dungeon||g.combat.hostile()){this.status.textContent="Leave the dungeon or escape combat before switching characters.";return;}
    if(!confirm(s.testMode?"Save test progress and return to your live character?":"Save live progress and switch to your separate test character?"))return;
    this.busy=true;this.refresh();this.status.textContent="Verifying and saving current character…";
    try{
      if(!await verifyStaff()||!this.canUse(s))throw Error("Administrator access required.");
      g.clearKeys();g.workQueue.cancel("");
      await s.pending;
      if(!this.canUse(s)||!await s.save()||!this.canUse(s))throw Error("Current character could not be saved. Switching canceled.");
      if(s.testMode)sessionStorage.removeItem(TEST_MODE_KEY);else sessionStorage.setItem(TEST_MODE_KEY,s.uid);
      try{sessionStorage.setItem(TEST_REENTER_KEY,"1");}catch(e){if(s.testMode)sessionStorage.setItem(TEST_MODE_KEY,s.uid);else sessionStorage.removeItem(TEST_MODE_KEY);throw e;}
      // Stop all subsequent writes before reload; SaveManager never changes its target in-place.
      s.blocked=true;s.stop();g.confirmedReload=true;location.reload();
    }catch(e){this.status.textContent=e.message||"Could not switch characters.";}
    finally{this.busy=false;this.refresh();}
  }
  async changeStamina(setMax,requestedMax){
    const g=this.game,s=g.saves,max=requestedMax??this.staminaMax.valueAsNumber;
    if(this.busy||!s?.testMode||!this.canUse(s))return;
    if(setMax&&(!Number.isSafeInteger(max)||max<50||max>1000050)){this.status.textContent="Enter maximum stamina between 50 and 1,000,050.";return;}
    this.busy=true;this.refresh();
    try{if(!await verifyStaff()||!this.canUse(s)||!s.testMode)throw Error("Administrator test access required.");await s.pending;if(!this.canUse(s)||!s.testMode)throw Error("Test save unavailable.");
      if(setMax)setTestStamina(g.player,max);else g.player.stats.stamina=g.player.stats.maxStamina;
      g.vitals.render(g.player.stats);g.notify("Test stamina: "+g.player.stats.stamina+" / "+g.player.stats.maxStamina);
      const saved=await s.save();this.status.textContent=saved?"Test stamina updated and saved.":"Stamina updated locally; test save failed.";
    }catch(e){this.status.textContent=e.message||"Could not update stamina.";}finally{this.busy=false;this.refresh();}
  }
  async toggleFlight(){
    const g=this.game,s=g.saves;if(this.busy||!s?.testMode||!this.canUse(s))return;
    this.busy=true;this.refresh();try{if(!await verifyStaff()||!this.canUse(s)||!s.testMode)throw Error("Administrator test access required.");
      if(g.player.testFlight){stopTestFlight(g,canOccupy);this.status.textContent="Flight disabled. Landed on safe ground.";}
      else if(startTestFlight(g,canOccupy)){this.status.textContent="Flight enabled. Move normally to fly; reopen Skills to land.";g.notify("Test flight enabled. Use normal movement; Skills → Disable flight to land.");document.querySelector("dialog[open]")?.close();}
      else this.status.textContent="Start flight on safe ground, dismounted and not jumping.";
    }catch(e){this.status.textContent=e.message||"Flight could not be changed.";}finally{this.busy=false;this.refresh();}
  }
  async restoreHealth(){
    const g=this.game,s=g.saves;
    if(this.busy||!s?.testMode||!this.canUse(s))return;
    this.busy=true;this.refresh();
    try{
      if(!await verifyStaff()||!this.canUse(s)||!s.testMode)throw Error("Administrator test access required.");
      await s.pending;
      if(!this.canUse(s)||!s.testMode)throw Error("Test save unavailable.");
      const stats=g.player.stats;stats.health=stats.maxHealth;
      g.vitals.render(stats);g.notify("Test health restored to "+stats.maxHealth+" HP.");
      const saved=await s.save();
      this.status.textContent=saved?"Full health restored. Test progress saved.":"Full health restored; test save failed.";
    }catch(e){this.status.textContent=e.message||"Could not restore health.";}
    finally{this.busy=false;this.refresh();}
  }
  async setLevel(){
    const g=this.game,s=g.saves,id=this.skill.value,level=this.level.valueAsNumber;
    if(this.busy||!s?.testMode||!this.canUse(s)||!SKILLS.some(def=>def.id===id))return;
    if(!Number.isSafeInteger(level)||level<1||level>10000){this.status.textContent="Enter a test level from 1 to 10,000 (test tool limit only).";return;}
    const skill=g.player.skills[id],xp=xpForLevel(level,skill.curve);
    if(typeof xp!=="bigint"||levelForXp(xp,skill.curve)!==level){this.status.textContent="Enter a valid level for the current XP curve.";return;}
    if(level===skill.level){this.status.textContent="Skill is already at that level.";return;}
    this.busy=true;this.refresh();
    try{
      if(!await verifyStaff()||!this.canUse(s)||!s.testMode)throw Error("Administrator test access required.");
      await s.pending;
      if(!this.canUse(s))throw Error("Test save unavailable.");
      skill.xp=xp;skill.level=level;
      if(id==="health"){const stats=g.player.stats,delta=level-stats.maxHealth;stats.maxHealth=level;stats.health=Math.max(1,Math.min(level,stats.health+delta));}
      g.skillsHUD.render();g.vitals.render(g.player.stats);g.equipmentHUD.render();
      const saved=await s.save();
      this.status.textContent=SKILLS.find(def=>def.id===id).name+" set to level "+level+(saved?". Test progress saved.":". Test save failed; use Save now to retry.");
    }catch(e){this.status.textContent=e.message||"Could not set skill level.";}
    finally{this.busy=false;this.refresh();}
  }
}
