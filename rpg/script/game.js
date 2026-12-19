import {nearestSeat,sitOnChair,standFromChair,syncChairSeat} from "./chair-seating.js?v=chairs-1-clear-aisle-1-boarding-solid-1-vestibule-scale-1";
import {syncBoardwalkRailVisit} from "./theme-park-world.js?v=rail-pass-1-boardwalk-access-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";
import {installIdleLogout} from "./idle-logout.js?v=3";
import {nearestTalkTarget} from "./interaction-reach.js";
import {tickRailImpact} from "./rail-impact.js?v=fleet-1-coach-1-full-size-1-level-boarding-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {terminalServiceNear} from "./terminal-one-services.js?v=route-tickets-1-walk-on-1-full-size-1-level-boarding-1-persist-fare-1-east-loop-1-forecourt-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import {checkTrialHubLanding} from "./essence-trial-world.js";
import {ejectFromSecretSkilling} from "./secret-skilling.js";
import {airCanLand,airFallDepth,checkAirLanding} from "./air-sanctuary.js";
import {altarLocatorRequirement} from "./arcane-catalog.js";
import {stripWorldSignboards} from "./map-signs.js";
import {interactPark,parkPrompt,parkRideLocked,updatePark} from "./theme-park-runtime.js?v=midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-axolotl-slidewheel-1";
import {mountCombatShortcutEditor} from "./combat-shortcut-editor.js?v=bar-items-1-ten-bar-slots-1";
import {CombatLoadouts} from "./combat-loadouts.js?v=combat-input-2-spell-grid-1-bar-items-1-bottom-combat-1-ten-bar-slots-1-manual-aim-1";
import {arcaneFocusNear,useArcaneLocator} from "./arcane-altars.js";
import {openArcaneCrafting} from "./arcane-crafting.js";
import {itemMembershipRestriction} from "./arcane-catalog.js";
import {normalizeCharacterMode,characterMode,modeXpMultiplier,canCharacterFastTravel,canUsePurchasedStarCoins,characterSkillUnlocked,skillUnlockMessage,initializeAdventurousCharacter} from "./character-modes.js";
import {setSelectedSlot} from "./character-slots.js";
import {attachEasyDeathEscrow} from "./easy-death-client.js";
import {claimMoonlightPrizes} from "./moonlight-claw.js";
import {isWeaponSheathed} from "./archery.js";
import {tickLightNpc} from "./light-chase.js";
import {tickPusherWorld} from "./coin-pusher.js";
import {bowlingCheckIn,bowlingRack,bowlingThrow,bowlingDrop,bowlingBar,tickHallBowling,endHallBowling} from "./bowling-hall.js";
import {openArcade,arcadePrizes} from "./village-arcade.js";
import {rangeMaster,depositChest,tickRange,endRange} from "./archery-range.js?v=early-tutorial-progress";
import {achievementEvent,checkAchievements,renderAchievements} from "./achievements.js?v=route-circuit-1-axolotl-slidewheel-1";
import {StarlightRecorder} from "../../scripts/starlight-recorder.js";
import {syncTestFlight,moveTestFlight,stopTestFlight} from "./admin-test-flight.js";
import {roomDungeonScenes} from "./dev-rooms.js";
import {beginClimb,tickClimb,climbNearby,cancelClimb,isClimbPortal,interactClimb,finishShaftDrop} from "./ladder-motion.js";
import {nearbyOpening,toggleOpening,closedBarrier} from "./landscape-assets.js";
import {WorldDeveloper} from "./world-developer.js";
import {prepareWorldAssets,applyAssetEdit,readWorldLayout,ensureWillowfinTutorialSites} from "./world-assets.js?v=map-safe-1-forecourt-1-vestibule-scale-1-extra-trains-1";
import {requestJump,JUMP_COST,WATER_MESSAGE,resetJump} from "./player-motion.js";
import {walkHeight,slopeAt} from "./landscape-3d.js?v=station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1-normal-grade-1";
import {skillGuide} from "./skill-guide.js?v=smithing-item-art-staff-strike-1";
import {updateConstructionPanel} from "./construction-materials-3d.js";
import {HEDGE_MAZE,resetMoleRun} from "./combat-grounds.js";
import {createEnemies as createGroundEnemies} from "./combat.js?v=swing-cooldown-1-spell-grid-1-ten-bar-slots-1-manual-aim-1";
import {upgradeCost,initLivestock,advanceLivestock,advanceSeedMakers,syncMount,dismount,openLivestock,interactFarmService,nearbyFarmService} from "./livestock.js";
import {FurnitureRadio} from "./furniture-radio.js?v=asset-preview-1-year-voice-1-rail-metal-1-live-radio-1-rail-spatial-fade-1";
import {FURNITURE,nearbyComputer,nearbyRadio,PLANS,initConstruction,tickConstruction,interactConstruction,effectiveLevel,constructionPrompt,nearbyConstructionReadout,migrateFurnitureStock,furniturePreview,rotateFurnitureHotbar,placeFurnitureHotbar,useConstructionHammer,hammerPrompt,nearbyRotatableFurniture,stepOutOfPlacedFurniture} from "./construction.js";
import {milkCow,nearbyMilkCow} from "./clover-farm.js";
import {tileCoordinates} from "./tile-coordinates.js";
import {openExchange} from "./grand-exchange.js";
import {eatDungeonFish,renderDeepSupplies,consumeDeepItem} from "./deep-mine-content.js";
import {rollShards,renderShardHUD} from "./stamina-shards.js";
import {openCarpenter} from "./village-life.js";
import {deepRockClue,renderDeepClueHUD} from "./deep-mine-clues.js";
import {isDeepFloor,interactDeepPortal,interactDeepObject,tickDeepMine,tickDeepBoss,tickDeepGateSequence,resetDeepMine,leaveDeepMine,walkDeepExit,nearbyDeepObject,deepObjectPrompt} from "./deep-mine.js";
import {isEssenceMining,clearEssenceRun,abandonEssenceMine,updateEssenceMine,checkEssenceLanding,essenceTimeLabel,essenceTarget,interactEssenceMine,strikePermanentRuneOre} from "./essence-mine.js";
import {libraryShelfNear,openLibraryBook} from "./willowfin-library-books.js";
import {awakenEssenceRock,openEssenceQuest,isEssenceQuestObject,syncRuneFocus,resetEssenceQuestAfterDefeat} from "./essence-quest.js?v=one-point-1";
import {enterEssenceTrials,leaveEssenceTrials,exitDefeatedEssence,travelEssenceTrial,interactEssenceTrial,essenceTrialTarget,essenceTrialObjective,tickEssenceTrialPuzzles,tickLoomFairy,completeTrialAsAdmin} from "./essence-trials.js";
import {MINE,openMiningEntrance,resetMiningDungeon,miningRockNear,mineShieldRock} from "./mining-dungeon.js";
import {CELLAR,HALL,ratTalk,resetRatCellar,openCellarEntrance,ratObjectNear,interactRatObject,openCombatLamp,LAMP} from "./mayor-quest.js?v=rat-cellar-clues-1-quest-complete-1";
import {LodestoneHUD,nearLodestone} from "./lodestones.js?v=grove-visibility-1";
import {ExpeditionWindow,areaAtGlobal} from "./expedition.js?v=grove-visibility-1-rail-pass-1-rail-tree-setback-1-boardwalk-access-1-boardwalk-guards-1-boardwalk-paving-1";
import {Wardrobe,restoreCharacter,wardrobeNear} from "./character.js?v=character-slots-modes";
import {QuestLog} from "./quest-log.js?v=coralie-catch-scene-quest-complete-1-rail-pass-1";
import {MobileControls} from "./mobile-controls.js?v=coralie-cabbage-menu-return-1";
import {DesktopMouse,resumeScreenshotGameplay,installMenuMovementResume} from "./desktop-mouse.js?v=menu-return-1";
import {actionPresentation,updateActionIndicator} from "./action-indicator.js";
import {wateringCanSource} from "./watering-can-art.js";
import {Guides} from "./guides.js?v=central-1";
import {fullyRested,restTransition} from "./day-transition.js?v=central-1";
import {slimeBurrowPrompt} from "./dungeon-approach.js";
import {DUNGEON_ID,questState,resetDungeon,openSlimeEntrance,collectDungeonLoot,dungeonCapacity,exitDungeon,fisherTalk,claimDungeonRewards} from "./fisher-quest.js?v=one-point-1";
import {WeatherHUD,weatherForPlayer,watersCrops} from "./weather.js?v=central-1";
import {nearbyWater} from "./geography.js";
import {LifeSkills,riverNear,nearbyFire} from "./life-skills.js?v=central-crops-1-reward-art-1";
import {autoPickup} from "./pickups.js";
import {playerCombatLevel} from "./monster-config.js";
import {Controls,keyLabel} from "./controls.js";
import {interactTextileWorkshop,nearbyTextileWorkshop} from "./textile-workshops.js";
import {prepareModeDeath,syncDeathGraves,reclaimDeathLoot,isHardcoreRetired,graveTier,GRAVE_TIERS,upgradeRecoveryGrave} from "./death-modes.js";
import {eatFood,regenHealth,deathPenalty,firstFoodSlot,isEdibleFood} from "./food.js";
import {Combat,STYLES} from "./combat.js?v=combat-input-2-spell-grid-1-ten-bar-slots-1-manual-aim-1";
import {WorkQueue} from "./work-queue.js?v=central-crops-1";
import {ProductionHUD} from "./production-hud.js?v=central-crops-1";
import {regenerateResources} from "./regeneration.js";
import {targetRock,mineRock,rockRestriction} from "./rock-system.js";
import {MessageCenter} from "./messages.js";
import {DialogueHUD,loadDialogues} from "./dialogue.js?v=model-head-2";
import {MapHUD} from "./maps.js?v=coralie-catch-scene-boardwalk-paving-1";
import {nearbyMonster,syncWeaponZone,weaponZone} from "./weapon-zones.js?v=map-safe-1-combat-input-2";
import {defaultHours,watchBuildingHours,buildingOpen,closedMessage} from "./building-hours.js";
import { createClock,advanceActivityClock,recoverStamina,bedNear,CalendarHUD } from "./calendar.js?v=central-1";
import {worldMinute,syncCentralClock} from "./central-world-clock.js?v=central-1";
import { updateNpcs } from "./npcs.js";
import { ServicesHUD } from "./services.js";
import {installTerminalOne} from "./terminal-one-route.js?v=fleet-1-coach-1-graded-ribbon-1-station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-rail-tree-setback-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {interactRail,tickRail,nearbyStation,tryWalkOnTrain,walkOnHint} from "./railway-travel.js?v=fleet-1-rail-pass-1-coach-1-route-circuit-1-chairs-1-walk-on-1-full-size-1-level-boarding-1-clear-aisle-1-offline-ride-1-ticket-departure-1-persist-fare-1-east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import { sceneFor,portalNear,moveThroughPortal,walkedEstatePortal,estatePortalArrival,portalMembershipAllowed,isTravelDoor,walkedTravelDoor,planDoorPassage,doorLocal,travelDoorFrame,DOOR_SWING_MS,TRAVEL_DOOR_SWING_MS } from "./house.js";
import { loadWorld,terrainAt,nearestObject,regionAt,canOccupy } from "./world.js?v=reward-art-1-catalog-art-2-pc-art-3-rail-pass-1-clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";
import { createPlayer,movePlayer,MOVE_KEYS,recoverTerrainPlayer } from "./player.js?v=clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import {ladderNear,ladderDestination,ladderDescending} from "./escape-ladders.js";
import { WorldView,cameraFacing } from "./world-view-3d.js?v=release-main-sync-1-farm-assets-1-tv-power-1-fps-1-render-relief-1-world-picture-3-tv-session-1-handoff-1-acted-scenes-grove-visibility-1-spell-grid-1-ten-bar-slots-1-loot-art-1-dispatch-2-fleet-1-coach-1-graded-ribbon-1-station-sweep-1-chairs-1-walk-on-1-full-size-1-level-boarding-1-clear-aisle-1-window-projection-1-offline-ride-1-ticket-departure-1-persist-fare-1-east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";
import {GamepadControls} from "./gamepad-controls.js?v=idle-1-tv-power-1-grove-visibility-1-full-wheel-1-menu-return-1-spell-grid-1-bar-items-1-bottom-combat-1-wheel-relative-1-chat-return-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import { Inventory } from "./inventory.js?v=bar-items-1-ten-bar-slots-1";
import {openRewardChest} from "./reward-chest.js?v=reward-art-1";
import {areaAccess,ejectFromPaidArea} from "./expansion-areas.js";
import {openGroveShop} from "./grove-shop.js";
import {nearbyTV,openTelevisionOnDemand} from "./tv-interaction.js?v=tv-handoff-1-acted-scenes";
import {stopTVSession} from "./tv-sets.js?v=session-power-1";
import {openComputerBench,openComputerDesktop,openComputerStore} from "./computer-desktop.js";
import {advanceFarm,interactFarm,chooseFarmSeed,clearFarmSeedUnlessBag,farmPrompt,farmDay,readyFarmPlot,priorityFarmPlot,priorityWateringCan,inFarmableArea,farmOnlyItem} from "./farming.js?v=central-crops-farm-assets-1";
import {openJobs} from "./village-jobs.js";
import {currentDungeonTime,formatClearTime,dungeonRecord} from "./dungeon-timing.js";
import {enterDungeonRun,payDungeonEntry} from "./dungeon-tutorial.js";
import {inventoryPrice} from "./inventory-capacity.js";
import { ToolSlot } from "./tools.js";
import {itemRequirement} from "./item-requirements.js";
import { Equipment,EquipmentHUD,equipFromInventory,unequipToInventory } from "./equipment.js";
import { VitalsHUD } from "./stats.js";
import { SaveManager } from "./save-manager.js?v=dungeon-checkpoint-1-cutoff-2-offline-ride-1-ticket-departure-1-persist-fare-1-east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1";
import { restoreSave } from "./save-state.js?v=farm-assets-1-spell-grid-1-bar-items-1-ten-bar-slots-1-rail-pass-1-offline-ride-1-ticket-departure-1-persist-fare-1-east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1-rail-tree-setback-1-all-coach-doors-1-boardwalk-access-1-boardwalk-reload-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1";
import { RpgMembership } from "./membership.js";
import { watchGlobalXp,eventState,eventLabel,boostedXp } from "./xp-events.js";
import { SkillsHUD,awardXp,SKILLS } from "./skills.js?v=character-slots-modes";
import { AdminTestMode } from "./admin-test.js?v=willowfin-replay-start-1";
import { targetTree,chopTree } from "./tree-system.js";

import {WillowfinTutorial} from "./willowfin-tutorial.js?v=willowfin-voice-guide-1-close-talk-1-reward-art-1-full-wheel-1-spell-grid-1-bottom-combat-1-ten-bar-slots-1-quest-complete-1";

export class VillageGame {
  constructor(audio) {
    this.audio=audio;
    this.screen=document.getElementById("game-screen");
    this.radio=new FurnitureRadio(this);
    this.canvas=document.getElementById("world-canvas");
    this.mountButton=document.createElement("button");this.mountButton.type="button";this.mountButton.hidden=true;this.mountButton.style.cssText="position:absolute;right:12px;bottom:195px;z-index:16;padding:10px";this.mountButton.onclick=()=>dismount(this);this.screen.append(this.mountButton);
    this.renderer=new WorldView(this.canvas);this.renderer.worldSource=()=>this.world;
    this.recorder=new StarlightRecorder({canvas:()=>this.renderer.view?.shown?this.renderer.view.dom:this.canvas,audio:this.audio,screen:this.screen,active:()=>this.active&&!this.loading?.hidden?false:!!this.active,name:"axolotl-rpg",notify:m=>this.notify(m),beforeOpen:()=>{this.clearKeys();this.mobile?.setMenu(false);this.desktopMouse?.release();},onClose:()=>{this.clearKeys();this.canvas.focus({preventScroll:true});},onScreenshot:()=>this.resumeAfterScreenshot()});this.recorder.menuButton=document.getElementById("rpg-game-recorder");this.recorder.menuButton.onclick=()=>this.recorder.open();
    this.keys=new Set();this.heldKeys=new Map();this.controls=new Controls(()=>{this.clearKeys();this.renderBindings();});this.active=false;this.world=null;this.frame=null;this.loadPromise=null;
    this.prompt=document.getElementById("interaction-prompt");
    this.message=document.getElementById("game-message");
    this.loading=document.getElementById("game-loading");
    this.loadingMessage=document.getElementById("game-loading-message");
    this.retry=document.getElementById("retry-game");
    this.terrain=document.getElementById("terrain-label");
    this.coordinates=document.getElementById("rpg-coordinates");
    this.tileCoordinateHud=document.getElementById("rpg-tile-coordinates");
    this.location=document.getElementById("map-name");
    this.vitals=new VitalsHUD();this.calendarHUD=new CalendarHUD();this.worldMinute=()=>worldMinute(this);this.nextClockSync=0;
    this.buildingHours=defaultHours();watchBuildingHours(hours=>{this.buildingHours=hours;}).catch(e=>console.warn("Building hours unavailable",e));
    this.messages=new MessageCenter(this);this.dialogueHUD=new DialogueHUD(this);
    this.dialogueDefinitions=loadDialogues();
    this.mapHUD=new MapHUD(this);this.weatherHUD=new WeatherHUD(this);
    document.getElementById("open-map").addEventListener("click",()=>this.mapHUD.toggle());
    this.canOccupy=canOccupy;this.workQueue=new WorkQueue(this);this.combat=new Combat(this);
    const achievements=document.getElementById("achievements-dialog");document.getElementById("open-achievements").onclick=()=>{if(!this.active||document.querySelector("dialog[open]"))return;this.clearKeys();this.mobile?.setMenu(false);this.desktopMouse?.release();checkAchievements(this);const progress=document.getElementById("achievement-content");renderAchievements(progress,this);achievements.showModal();progress.scrollTop=0;};document.getElementById("close-achievements").onclick=()=>achievements.close();achievements.addEventListener("close",()=>{this.clearKeys();this.canvas.focus({preventScroll:true});});
    this.monsterNames=document.getElementById("monster-nameplates");try{this.monsterNames.checked=localStorage.getItem("rpg-monster-nameplates")!=="false";}catch{}this.monsterNames.addEventListener("change",()=>{if(this.player)this.player.showMonsterNames=this.monsterNames.checked;try{localStorage.setItem("rpg-monster-nameplates",String(this.monsterNames.checked));}catch{}});
    this.productionHUD=new ProductionHUD(this);this.questLog=new QuestLog(this);this.wardrobe=new Wardrobe(this);this.lodestones=new LodestoneHUD(this);document.getElementById("dungeon-discard").onclick=()=>{if(!this.world||!this.player||!this.scene.dungeon||!this.dungeonLoot?.length)return;if(confirm("Discard all collected dungeon loot?")){this.dungeonLoot=[];this.notify("Dungeon loot discarded.");}};this.life=new LifeSkills(this);document.getElementById("deep-eat-fish").onclick=()=>{if(this.player)eatDungeonFish(this);};
    this.servicesHUD=new ServicesHUD(()=>{this.clearKeys();if(this.active)this.canvas.focus();},this.productionHUD);
    document.getElementById("open-production").addEventListener("click",()=>this.openProduction());
    document.getElementById("equip-inventory-item").addEventListener("click",()=>this.equipInspected());
    this.membership=new RpgMembership();
    this.xpEvent=null;this.eventBadge=document.getElementById("rpg-xp-event");
    watchGlobalXp(event=>{this.xpEvent=event;}).catch(error=>console.warn("XP events unavailable",error));
    document.getElementById("rpg-teleport-home").addEventListener("click",async()=>{if(!this.active||this.paused()||!this.saves)return;if(this.player.mount){this.notify("Dismount before teleporting.");return;}const b=document.getElementById("rpg-teleport-home");b.disabled=true;try{const result=await this.saves.teleportHome();if(result)this.notify(result);}finally{b.disabled=false;}});
    this.saveOptions=document.getElementById("rpg-save-options");
    document.getElementById("rpg-grave-upgrade").addEventListener("click",()=>{
      if(!this.active||!this.player)return;
      if((this.featureState.characterMode?.difficulty??"normal")!=="normal"){this.notify("Recovery grave upgrades are for Normal difficulty.");return;}
      const current=GRAVE_TIERS[graveTier(this)],next=GRAVE_TIERS[graveTier(this)+1];
      if(!next){this.notify("Recovery grave: 24 hours (maximum).");return;}
      if(!confirm("Recovery grave lasts "+current.label+". Upgrade to "+next.label+" for "+next.cost.toLocaleString()+" Village Coins?"))return;
      const error=upgradeRecoveryGrave(this);this.notify(error||"Recovery grave upgraded to "+next.label+".");
    });
    this.resetButton=document.getElementById("rpg-reset-account");
    this.resetButton.addEventListener("click",()=>void this.resetProgress());
    document.getElementById("rpg-save-now").addEventListener("click",()=>void this.saves?.flush());
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&this.active)this.workQueue.cancel("Production stopped: game hidden.");});
    window.addEventListener("beforeunload",event=>{if(!this.confirmedReload&&this.active&&this.saves?.hasUnsavedProgress()){event.preventDefault();event.returnValue="";}});
    this.inventoryDialog=document.getElementById("inventory-dialog");
    this.skillsDialog=document.getElementById("skills-dialog");
    this.adminTest=new AdminTestMode(this);this.developer=new WorldDeveloper(this);
    document.getElementById("open-skills").addEventListener("click",()=>this.toggleSkills());
    document.getElementById("close-skills").addEventListener("click",()=>this.skillsDialog.close());
    this.skillsDialog.addEventListener("cancel",e=>{if(this.skillsHUD?.guide?.close()){e.preventDefault();}});
    this.skillsDialog.addEventListener("close",()=>{this.clearKeys();if(this.active)this.canvas.focus();});
    document.getElementById("open-inventory").addEventListener("click",()=>this.toggleInventory());
    document.getElementById("close-inventory").addEventListener("click",()=>this.inventoryDialog.close());
    this.inventoryDialog.addEventListener("close",()=>{this.clearKeys();if(this.active)this.canvas.focus();});
    document.addEventListener("keydown",event=>{if(event.key!=="PrintScreen")this.controls.handleCapture(event);},true);
    window.addEventListener("keydown",event=>this.keyDown(event));
    window.addEventListener("keyup",event=>{if(this.themeParkGame){this.themeParkGame.keyUp(event);return;}if(this.controls.action(event.key.toLowerCase())==="interact")this.combat.releaseBow("keyboard");this.heldKeys.delete(event.key.toLowerCase());this.keys=new Set(this.heldKeys.values());});
    this.renderBindings();
    document.getElementById("rpg-jump").addEventListener("click",()=>this.jump());document.getElementById("rpg-recover").addEventListener("click",()=>this.recoverTerrain(false));
    document.getElementById("quick-food").addEventListener("click",()=>{if(this.active&&this.world&&!this.paused())this.quickEat();});
    window.addEventListener("keyup",e=>{if(e.key==="PrintScreen")this.resumeAfterScreenshot();});
    window.addEventListener("blur",()=>this.clearKeys());
    document.addEventListener("visibilitychange",()=>this.clearKeys());
    this.mobile=new MobileControls(this);this.desktopMouse=new DesktopMouse(this);this.renderer.editorMouse=()=>this.developer?.active&&!this.developer?.busy;this.guidesSeen=[];this.guides=new Guides(this);this.gamepad=new GamepadControls(this);this.idleLogout=installIdleLogout(this);installMenuMovementResume(this);this.tutorial=new WillowfinTutorial(this);
  }
  resumeAfterScreenshot(){resumeScreenshotGameplay(this);}
  clearKeys() { this.combat?.cancelBowDraw();this.keys.clear();this.heldKeys.clear();this.mobile?.stop();if(this.player)this.player.sprinting=false; }
  renderBindings(){
    const k=this.controls.keys,label=id=>keyLabel(k[id]);
    for(const [id,name,action] of [["open-inventory","Inventory","inventory"],["open-skills","Skills","skills"],["open-map","Map","map"],["open-production","Craft","craft"],["close-inventory","Close","inventory"],["close-skills","Close","skills"],["close-map","Close","map"],["close-messages","Close","messages"]])document.getElementById(id).textContent=name+" ("+label(action)+")";
    const messages=document.getElementById("open-messages");if(messages.firstChild)messages.firstChild.textContent="Messages ("+label("messages")+") ";
    document.querySelector(".game-controls").textContent=[label("up")+"/"+label("left")+"/"+label("down")+"/"+label("right")+" move","Tab menu","Enter cursor / camera","F10 fullscreen","Left click ("+label("interact")+") interact/fight",label("tool")+" tool",label("eat")+" quick eat","Right click ("+label("use")+") use selected item",label("jump")+" jump",label("sprint")+" sprint",label("sheath")+" sheath / unsheathe",label("recover")+" recover"].join(" · ");
    document.getElementById("rpg-jump").textContent="Jump ("+label("jump")+")";document.getElementById("rpg-recover").textContent="Recover ("+label("recover")+")";document.querySelector("#tool-slot .slot-number").textContent=label("tool");this.inventory?.render();this.renderFood();
  }
  renderFood(){
    const button=document.getElementById("quick-food");if(!button)return;
    const configured=this.combatLoadouts?.active?this.combatLoadouts.settings().manualFood:null;const index=configured?this.combatLoadouts.foodIndex(configured):firstFoodSlot(this.inventory,this.world?.items,this.player?.skills),id=this.inventory?.slots[index]?.id,item=this.world?.items[id],count=item?this.inventory.count(id):0;
    const key=this.gamepad?.active?"D-pad →":keyLabel(this.controls.keys.eat),text=(item?item.icon+" "+count:"Food")+" ("+key+")";
    if(button.textContent!==text)button.textContent=text;button.title=item?item.name+" · "+count+" available":"No edible food in inventory";
    const mobile=document.getElementById("mobile-food");if(mobile){const label=item?item.name+" · "+count:"Food";if(mobile.textContent!==label)mobile.textContent=label;}
  }
  eat(index){if(this.developer?.active||this.saves?.deathPending||this.saves?.blocked||this.player.mount)return;const id=this.inventory.slots[index]?.id;const blocked=itemRequirement(this.world.items[id],this.player.skills);if(blocked){this.notify(blocked,true);return;}if(this.world.items[id]?.consumableCollectible){this.redeemRpgCollectible(index,id);return;}if(this.world.items[id]?.deepConsumable){consumeDeepItem(this,id,index);this.renderFood();return;}const result=eatFood(this,index);this.renderFood();this.equipmentFeedback(result.ok?"Ate "+result.name+" · "+(result.healOverTime?"+"+result.rate+" HP/sec for "+result.healOverTime+"s":"+"+result.healed+" HP")+" · +"+result.restored+" SP":result.reason);}
  redeemRpgCollectible(index,id){
    if(id!=="abyssal_axolotl_token"||this.saves?.blocked||this.inventory.isBusy?.()||this.combat.hostile())return;
    const key="abyssal_king_collectible",p=this.player;p.completedQuests??=[];
    if(p.completedQuests.includes(key)){this.notify("The Abyssal King trophy is already in your RPG collection.");return;}
    if(!this.inventory.isUnlocked(index)||this.inventory.slots[index]?.id!==id)return;
    if(!confirm("Redeem this token for your RPG character's Abyssal King trophy? This does not claim a website-wide collectible."))return;
    if(!this.inventory.consumeSlot(index,id,false))return;
    p.completedQuests.push(key);this.audio.playEffect("quest-complete");this.notify("Abyssal King trophy unlocked in your RPG collection!");this.renderQuest();this.renderFood();void this.saves?.save();
  }
  quickEat(){if(this.developer?.active)return;if(this.player.mount){this.notify("Dismount to eat.");return;}if(this.combatLoadouts?.active&&this.combatLoadouts.eatManual())return;const index=firstFoodSlot(this.inventory,this.world?.items,this.player?.skills);if(index<0){this.flashHotbar("No edible food in inventory");return;}this.eat(index);}
  flashHotbar(text){
    const el=document.getElementById("rpg-hotbar-flash");if(!el)return;
    clearTimeout(this.hotbarFlashTimer);el.textContent=text;el.hidden=false;
    this.hotbarFlashTimer=setTimeout(()=>{el.hidden=true;},1800);
  }
  cycleCombatXP(){
    if(!this.player||this.paused()||this.developer?.active)return;
    const i=STYLES.indexOf(this.player.combatStyle),next=STYLES[(i+1)%STYLES.length];
    this.player.combatStyle=next;this.combat.style.value=next;
    this.flashHotbar("Combat XP: "+next[0].toUpperCase()+next.slice(1));this.audio.playEffect("select");
  }
  cycleHotbar(){
    if(this.paused()||this.developer?.active||!this.inventory)return;
    if(!this.inventory.cycleHotbar()){this.flashHotbar(this.inventory.unlockedSlots<=10?"Unlock another inventory row first":"Hotbar unavailable");return;}
    this.flashHotbar("Hotbar switched");this.audio.playEffect("select");
  }
  renderCharacter(){const p=this.player,c=p.character;document.getElementById("rpg-character-name").textContent=c.name?c.name+" · "+c.pronouns:"Unnamed adventurer";const canvas=document.getElementById("equipment-character-portrait"),ctx=canvas.getContext("2d");ctx.clearRect(0,0,160,160);ctx.save();ctx.translate(80,88);ctx.scale(2.2,2.2);this.renderer.drawAxolotl(ctx,0,0,"down",0,false,null,c);ctx.restore();}
  renderQuest(){this.questLog.render();}
  collectSeawater(index=this.inventory.selected){
    if(this.inventory.slots[index]?.id!=="bucket"||this.scene.id!=="outside")return false;
    this.player.fishingFacingYaw=this.renderer.firstPersonActive?this.renderer.yaw:null;
    const water=nearbyWater(this.scene,this.player);if(water?.type!=="Ocean")return false;
    if(this.combat.hostile()||this.player.mount||this.inventory.isBusy?.()){this.notify("Cannot collect seawater right now.");return true;}
    if(!this.inventory.exchange([{id:"bucket",quantity:1}],[{id:"bucket_of_seawater",quantity:1}])){this.notify("Make room for the bucket of seawater.");return true;}
    this.audio.playEffect("pickup");this.notify("Collected seawater. Evaporate it at a campfire to make salt.");return true;
  }
  useHotbar(){if(parkRideLocked(this)||this.themeParkGame)return;if(this.combatLoadouts?.active){if(!this.paused())this.combatLoadouts.useSelectedHotbar();return;}if(this.hallBowling?.holding){bowlingThrow(this);return;}if(this.developer?.active){this.developer.place();return;}if(this.developer?.busy||this.player?.climb)return;if(!this.player.mount&&chooseFarmSeed(this))return;if(this.player.mount){this.notify("Dismount to use items.");return;}const index=this.inventory.selected,s=this.inventory.slots[index],item=s&&this.world.items[s.id];const blocked=itemMembershipRestriction(item,this.player)||itemRequirement(item,this.player.skills);if(blocked){this.notify(blocked,true);return;}if(useArcaneLocator(this,s?.id))return;if(placeFurnitureHotbar(this)||useConstructionHammer(this))return;if(this.collectSeawater(index)||milkCow(this,index))return;else if(s?.id===LAMP)openCombatLamp(this,index);else if(item?.consumableCollectible)this.eat(index);else if(isEdibleFood(item)||item?.deepConsumable)this.eat(index);else if(this.life.light(index))return;else if(item?.equipmentSlot)this.equipIndex(index);else this.notify("No usable item selected.");}
  async enter() {
    if(this.reloadAfterIdle){this.confirmedReload=true;location.reload();return;}
    if(this.sessionTakenOver||this.saves?.blocked){this.confirmedReload=true;location.reload();return;}
    if(this.entering||(this.active&&this.world)) return;
    this.entering=true;
    this.recorder.cancelStart();this.recorder.stop();if(this.recorder.dialog.open)this.recorder.dialog.close();
    this.saveOptions.hidden=true;
    this.radio.reset();this.active=true;
    document.querySelector(".home").hidden=true;
    document.querySelector(".village").hidden=true;
    this.screen.hidden=false;document.body.classList.add("in-game");
    this.clearKeys();this.loading.hidden=false;this.retry.hidden=true;this.loadingMessage.textContent="Loading village…";
    try {
      this.mobile.sync();
      // Allow the loading screen to paint before world construction.
      await new Promise(resolve=>setTimeout(resolve,0));
      if(!this.world) {
        this.loadPromise??=loadWorld();
        const [world,dialogues]=await Promise.all([this.loadPromise,this.dialogueDefinitions]);
        this.dialogues=dialogues;
        if(!this.world) {
          this.loadingMessage.textContent="Loading character save…";
          this.saves=new SaveManager(this);
          const saved=await this.saves.load();
          if(!this.active){this.saves.dispose();return;}
          this.world=world;this.expedition=new ExpeditionWindow(world);this.player=createPlayer(world);this.player.mapId="outside";this.clock=createClock();void syncCentralClock();
          Object.defineProperties(this.player,{paidMembership:{get:()=>this.membership.paid},membershipTier:{get:()=>this.membership.tier}});
          this.skillsHUD=new SkillsHUD(this.player.skills,()=>[{id:"construction",name:"Construction",icon:"🔨",skill:{xp:this.featureState?.construction?.xpExact??this.featureState?.construction?.xp??0},locked:!this.player.paidMembership}],(id,level)=>skillGuide(this,id,{plans:PLANS,upgradeCost,level}),this);
          this.inventory=new Inventory(document.getElementById("inventory-bar"),document.getElementById("selected-item"),world.items,()=>{
            this.audio.playEffect("select");if(!this.inventoryDialog.open)this.canvas.focus();
          });
          this.inventory.isBusy=()=>Boolean(this.developer?.active||this.saves?.bankPending||this.saves?.deathPending||this.saves?.blocked||this.saves?.resetting);this.inventory.canUpgrade=()=>Boolean(this.saves?.uid&&(this.saves?.testMode||this.saves?.deathDebitAllowed)&&canUsePurchasedStarCoins(this));this.inventory.onFeedback=text=>this.equipmentFeedback(text);this.inventory.onUpgrade=async()=>{const cost=inventoryPrice(this.inventory.unlockedSlots);if(cost===null||!confirm("Spend "+cost.toLocaleString()+" Star Coins for 10 inventory slots?"))return;this.inventory.upgrade.disabled=true;const result=await this.saves.buyInventorySlots();this.inventory.render();this.equipmentFeedback(result);};
          this.inventory.onUse=index=>{const entry=this.inventory.slots[index],item=entry&&world.items[entry.id],blocked=itemMembershipRestriction(item,this.player)||itemRequirement(item,this.player.skills);if(blocked){this.notify(blocked,true);return;}if(useArcaneLocator(this,entry?.id))return;if(!this.collectSeawater(index)&&!milkCow(this,index))openCombatLamp(this,index);};this.inventory.onEat=index=>this.eat(index);this.inventory.hotbarLabel=index=>keyLabel(this.controls.keys["slot"+(index+1)]);
          this.player.equipment=new Equipment(world.items,()=>this.player.skills,()=>this.player);
          this.combatLoadouts=new CombatLoadouts(this);
          this.combatShortcutEditor=mountCombatShortcutEditor(this);
          this.tools=new ToolSlot(this.player.equipment,tool=>{
            clearFarmSeedUnlessBag(this.player,tool);if(tool?.toolType==="seed_bag"&&this.player.tool?.id!==tool.id)delete this.player.seedChoice;
            this.player.tool=tool?{...tool,id:this.player.equipment.get(tool.toolType??tool.equipmentSlot)?.id??tool.id}:null;
            this.equipmentHUD?.render();
          },()=>{
            this.combatLoadouts?.rememberTool(this.tools.currentType);this.audio.playEffect("select");if(!this.inventoryDialog.open)this.canvas.focus();
          });
          this.equipmentHUD=new EquipmentHUD(this.player.equipment,this.tools,this.inventory.tooltip,slot=>this.unequipGear(slot),this.inventory.contextMenu,this.inventory,index=>this.equipIndex(index));this.inventory.onTab=tab=>{if(tab==="equipment")this.equipmentHUD.render();};
          this.loadingMessage.textContent="Preparing terrain…";await new Promise(resolve=>setTimeout(resolve,0));
          prepareWorldAssets(world);this.expedition.attach(this.player,{deferLadders:true});this.loadingMessage.textContent="Loading shared world layout…";this.worldLayout=await readWorldLayout(this.saves);for(const edit of this.worldLayout.edits)applyAssetEdit(world,edit);installTerminalOne(world);stripWorldSignboards(world);ensureWillowfinTutorialSites(world);this.loadingMessage.textContent="Checking safe terrain routes…";await new Promise(resolve=>setTimeout(resolve,0));this.expedition.refreshEscapeLadders();this.expedition.relocateRailTrees();this.expedition.resourceCache.clear();restoreSave(this,saved);this.player.tvSettings=null;this.applyCharacterMode(saved);syncRuneFocus(this);if(!isWeaponSheathed(this.player))this.tools.refresh("sword");this.combatLoadoutUI?.refresh();initConstruction(this);migrateFurnitureStock(this);initLivestock(this);this.tutorial.setup();this.expedition.update(this);this.needsBasicGuide=!saved&&!this.guidesSeen.includes("basics");this.renderCharacter();this.renderQuest();this.player.showMonsterNames=this.monsterNames.checked;this.combat.init();checkAchievements(this,true);this.renderBindings();
          document.getElementById("map-name").textContent=this.scene.name;
        }
      }
      if(!this.active) return;
      this.vitals.render(this.player.stats);this.calendarHUD.render(worldMinute(this));
      if(this.modeSelectionNeedsSave){if(!await this.saves.save())throw Error("Could not save your game modes. No progress was reset.");this.modeSelectionNeedsSave=false;}
      if(this.player.characterModes?.difficulty==="hardcore"&&this.player.character.name)await this.saves.reserveLegacyHardcoreName?.(this.player.character);
      if(this.player.characterModes?.difficulty==="easy")void this.saves.syncEasyDeathGraves?.().catch(e=>console.warn("Could not refresh Easy-mode graves",e));
      this.saveOptions.hidden=false;this.saves.start();if(claimMoonlightPrizes(this))void this.saves.save();this.adminTest.refresh();void this.adminTest.checkAccess();
      this.loading.hidden=true;this.canvas.focus();this.idleLogout.start();this.tutorial.openStartup();
      this.notify(this.railRide?"Welcome back aboard the Starlight Express.":this.player.mapId==="outside"?(inFarmableArea(this.world,this.player)?"You’re at Willowfin Farm.":"Welcome back to Willowfin."):"Interact at the doorway to leave "+this.scene.name+".");
      this.lastTime=performance.now();
      if(this.frame===null) this.frame=requestAnimationFrame(time=>this.tick(time));
    } catch(error) {
      this.loadPromise=null;this.saves?.dispose();this.world=null;
      console.error("Could not load RPG map or save",error);
      if(this.active) {this.loadingMessage.textContent="Could not load RPG: "+String(error?.message??error).slice(0,220)+". Retry when connected.";this.retry.hidden=false;}
    }finally{this.entering=false;}
  }
  applyCharacterMode(saved){
    const choice=this.characterSelection,s=this.saves;
    setSelectedSlot(s.uid,s.slotId);
    this.modeSelectionNeedsSave=false;
    if(!this.featureState.characterMode&&!s.testMode&&choice?.ownerUid===s.uid&&choice.slotId===s.slotId&&choice.mode&&choice.modeSupport){
      const mode=normalizeCharacterMode(choice.mode);
      this.featureState.characterMode=mode;this.modeSelectionNeedsSave=true;
      if(mode.adventurous){
        if(!saved)initializeAdventurousCharacter(this);
        this.featureState.willowfin_first_roots={...this.featureState.willowfin_first_roots,version:2,stage:"arcadeCheckpoint",openingSeen:true,houseSpawned:!!saved,farmActionCredit:true};
      }
    }
    this.player.characterModes=characterMode(this);
    this.accountHardcoreMemorials=choice?.ownerUid===s.uid&&Array.isArray(choice.memorials)?choice.memorials:[];
    if(this.player.characterModes.difficulty==="easy")attachEasyDeathEscrow(this);
  }
  characterXp(id,base,mode){
    const boosted=boostedXp(base,this.xpEvent);
    if(!Number.isSafeInteger(boosted)||boosted<=0)return 0;
    if(Number.isInteger(mode))return boosted*mode;
    const carry=this.featureState.characterXpHalf??={};
    const tenths=boosted*(mode*2)+(carry[id]===1?1:0);
    carry[id]=tenths%2;
    return Math.floor(tenths/2);
  }
  stopTelevision(){stopTVSession(this);}
  async leave({idle=false}={}) {
    this.themeParkGame?.close();
    if(this.arcadeRun?.open)this.arcadeRun.close();
    if(this.hallBowling)endHallBowling(this);
    if(this.rangeRun)endRange(this);
    if(this.developer?.active){await this.developer.exit();return idle?"waiting":undefined;}
    if(this.leaving||this.sleeping||this.dying||this.dungeonVictoryPending)return idle?"waiting":undefined;
    if(this.adminTest?.busy||this.saves?.resetting||(!idle&&this.saves?.deathPending)||this.saves?.bankPending){if(idle)return "waiting";this.notify("Finish saving defeat recovery before leaving.");return;}
    const inDungeon=Boolean(this.world&&this.player&&this.scene?.dungeon&&!isHardcoreRetired(this.featureState));
    if(!idle&&inDungeon){if(!(isEssenceMining(this)?abandonEssenceMine(this):this.scene.essenceTrial?leaveEssenceTrials(this):exitDungeon(this)))return;}
    else if(!idle&&this.combat.hostile()){this.notify("Run away until the monster loses interest before leaving.");return;}
    this.combat.clearEncounter();
    this.workQueue.cancel("");
    if(this.world&&this.saves){
      this.leaving=true;this.clearKeys();const exit=document.getElementById("exit-game");exit.disabled=true;this.saves.stop();
      try{if(!await this.saves.flush({idleExit:idle})){this.notify(idle?"Session expired. Retry saving before leaving.":"Could not save. You are still in the game; retry before leaving.");if(!idle)this.saves.start();return;}}
      catch(error){console.error("Save before logout failed",error);this.notify("Could not save. Retry before leaving.");if(!idle)this.saves.start();return;}
      finally{this.leaving=false;exit.disabled=false;}
    }
    this.stopTelevision();
    if(idle){this.reloadAfterIdle=true;this.saves?.dispose();}
    this.saveOptions.hidden=true;
    for(const o of this.manualTravelDoors?.keys()??[])o.open=false;this.manualTravelDoors?.clear();if(this.doorTravel){this.doorTravel.portal.open=false;if(this.doorTravel.plan?.back)this.doorTravel.plan.back.open=false;this.doorTravel=null;}if(this.player)delete this.player.doorPassage;if(this.doorClosing){this.doorClosing.portal.open=false;this.doorClosing=null;}for(const o of this.autoLandscapeDoors?.keys()??[])o.open=false;this.autoLandscapeDoors?.clear();if(this.player){delete this.player.bossCinematic;delete this.player.deepGateSequence;}this.screen.classList.remove("deep-gate-sequence");this.renderBossEncounter({enemies:[]},performance.now());this.active=false;this.idleLogout.stop();this.radio.reset();this.audio.updateSoundscape(null,null,null,false,false);this.desktopMouse.cursorMode=false;this.desktopMouse.release();this.desktopMouse.syncCursor();this.clearKeys();this.servicesHUD.close();this.mapHUD.close();this.weatherHUD.close();this.questLog.close();this.wardrobe.close();this.messages.close();this.dialogueHUD.close();
    if(this.inventoryDialog.open)this.inventoryDialog.close();
    if(this.skillsDialog.open)this.skillsDialog.close();
    if(this.frame!==null) cancelAnimationFrame(this.frame);
    this.frame=null;this.screen.hidden=true;if(idle){for(const dialog of document.querySelectorAll("dialog[open]"))dialog.close();}document.body.classList.remove("in-game");
    document.querySelector(".home").hidden=false;document.querySelector(".village").hidden=false;
    this.mobile.releaseLandscape();if(this.gamepad.active)this.gamepad.focusTitle();else document.getElementById("play-button").focus();
  }
  async resetProgress(){
    if(!this.active||!this.saves||this.saves.resetting||this.saves.deathPending)return;
    if(this.featureState?.characterMode){this.notify("This character’s rules and progress cannot be reset. Use another character slot.");return;}
    if(!confirm("Reset all Axolotl RPG progress? Skills, inventory, tools and world progress will be reset. Your website account and collectibles will not change. This cannot be undone."))return;
    this.clearKeys();this.resetButton.disabled=true;
    const ok=await this.saves.reset();
    if(ok){this.confirmedReload=true;location.reload();}else this.resetButton.disabled=false;
  }
  gainXp(id,base,exact=false){
    if(!characterSkillUnlocked(this,id))return null;
    const mode=modeXpMultiplier(characterMode(this));
    const amount=exact?base:this.characterXp(id,base,mode);
    const gain=awardXp(this.player.skills,id,amount);
    if(gain)this.tutorial?.earned(id);
    if(gain?.leveledUp){
      const name=SKILLS.find(s=>s.id===id)?.name??id;
      this.notify("Level up! "+name+" reached level "+gain.level+".");
      const toast=this.message.lastElementChild;if(toast){toast.classList.add("level-up");toast.expiresAt=performance.now()+8000;}
      this.audio.playEffect("level-up");checkAchievements(this);
    }
    return gain;
  }
  paused() { return Boolean(parkRideLocked(this)||this.themeParkGame||this.arcadeRun||this.tutorial?.replaying||this.tutorial?.stage==="intro"||!this.player?.character?.name||this.mobile?.blocked||this.sleeping||this.dying||this.dungeonVictoryPending||this.player?.bossCinematic||this.player?.deepGateSequence||this.leaving||this.saves?.deathPending||this.saves?.bankPending||this.adminTest?.busy||this.saves?.blocked)||document.hidden||Boolean(document.querySelector("dialog[open]")); }
  openProduction(){if(this.developer?.active)return;if(this.player?.mount){this.notify("Dismount to craft.");return;}if(!this.active||!this.world||document.querySelector("dialog[open]"))return;this.clearKeys();this.productionHUD.feedback="";this.servicesHUD.open({name:"Crafting and Fletching",heading:"Production recipes",empty:"No recipes."},"portable");}
  equipmentFeedback(text,warning=false){
    const el=document.getElementById("equipment-feedback");el.textContent=text;el.classList.toggle("equipment-warning",warning);this.notify(text,warning);
  }
  equipInspected(){
    if(!this.inventoryDialog.open||this.saves?.deathPending)return;
    this.equipIndex(this.inventory.inspected);
  }
  equipIndex(index){
    if(this.rangeRun)return;
    if(this.inventory.isBusy?.())return;
    const result=equipFromInventory(this.player.equipment,this.inventory,index,this.player.skills);
    if(!result.ok){this.equipmentFeedback(result.reason,true);return;}
    const previous=this.tools.currentType;this.equipmentHUD.selectedSlot=result.slot;
    if(result.slot==="sword"||result.slot==="ammo"||result.removedWeapon)this.combat.cancelBowDraw();this.tools.refresh(previous??result.slot);this.equipmentHUD.render();this.equipmentFeedback("Equipped "+result.name+"."+([result.removedOffhand,result.removedWeapon].filter(Boolean).map(name=>" Unequipped "+name+".").join("")));
    return true;
  }
  unequipGear(slot){
    if(this.rangeRun)return;
    if(!this.inventoryDialog.open||this.inventory.isBusy?.()||this.saves?.deathPending)return;
    const result=unequipToInventory(this.player.equipment,this.inventory,slot);
    if(!result.ok){this.equipmentFeedback(result.reason);return;}
    if(result.slot==="sword"||result.slot==="ammo")this.combat.cancelBowDraw();
    this.tools.refresh();this.equipmentHUD.render();this.equipmentFeedback("Unequipped "+result.name+".");
  }
  toggleInventory(){if(bowlingDrop(this))return;if(this.rangeRun||this.developer?.active)return;
    if(!this.active||!this.inventory||this.saves?.deathPending||document.querySelector("dialog[open]:not(#inventory-dialog)"))return;
    this.clearKeys();
    if(this.inventoryDialog.open)this.inventoryDialog.close();
    else {this.equipmentHUD.render();renderDeepSupplies(this);this.inventory.open();}
    this.audio.playEffect("select");
  }
  toggleSkills(){if(this.developer?.active)return;
    if(!this.active||!this.skillsHUD||document.querySelector("dialog[open]:not(#skills-dialog)"))return;
    this.clearKeys();
    if(this.skillsDialog.open)this.skillsDialog.close();
    else {this.skillsHUD.render();this.adminTest.refresh();this.skillsDialog.showModal();void this.adminTest.checkAccess();}
    this.audio.playEffect("select");
  }
  recoverTerrain(auto=false){if(this.developer?.active)return false;if(!this.active||this.paused()||this.scene!==this.world||this.combat.hostile()||this.player.mount||this.player.jumpActive){if(!auto)this.notify("Recovery is unavailable while fighting, jumping, riding or indoors.");return false;}const result=recoverTerrainPlayer(this.player,this.scene,performance.now());if(result.status==="recovered"){this.clearKeys();this.workQueue.cancel("");this.expedition.update(this);this.notify("You were trapped in the terrain and have been returned to safe ground.");return true;}if(!auto)this.notify(result.status==="walkable"?"A safe walking route was found. Following it on foot.":result.status==="unavailable"?"Recovery is cooling down.":"No safe local recovery point was found.");return false;}
  showDamageFeedback(now,damage){const overlay=document.getElementById("rpg-damage-feedback");if(damage>0){this.damageFeedbackAt=now;this.damageFeedbackAmount=damage;overlay.querySelector("span").textContent="-"+damage+" HP";}const elapsed=now-(this.damageFeedbackAt??-10000);if(elapsed>=900){if(!overlay.hidden)overlay.hidden=true;return;}overlay.hidden=false;overlay.style.opacity=String(Math.max(0,1-elapsed/900));overlay.style.setProperty("--damage-rise",Math.min(38,elapsed*.04)+"px");}
  jump(){if(this.hallBowling?.holding)return false;if(this.developer?.active){this.developer.tapA(performance.now());return false;}if(!this.active||this.paused()||!this.player)return false;const p=this.player,s=this.scene;if(p.chairSeat)return standFromChair(this);if(p.testFlight||p.mount||p.jumpActive||p.sliding||p.climb||p.swimY!=null||airFallDepth(s,p)>.10)return false;if(s.airSanctuary&&!airCanLand(s,p.x/s.tileSize,p.y/s.tileSize,(p.radius??11)/s.tileSize*.81))return false;if(!s.dungeon&&!s.airSanctuary&&p.stats.stamina<JUMP_COST){this.notify("Not enough stamina to jump.");return false;}this.workQueue.cancel("Production stopped: you jumped.");const jumped=requestJump(p,s,walkHeight(s,p.x/s.tileSize,p.y/s.tileSize));if(jumped){p.airFall=null;if(!p.testFlight)this.tutorial.event("jump");}return jumped;}
  completeTrialPuzzle(){return completeTrialAsAdmin(this);}
  keyDown(event) {
    if(event.key==="PrintScreen")return;
    if(this.player?.bossCinematic||this.player?.deepGateSequence){event.preventDefault();return;}
    if(!this.active||!this.world||this.sleeping||this.leaving||(this.saves?.deathPending||this.saves?.bankPending||this.adminTest?.busy||this.saves?.blocked)||document.hidden||event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented)return;
    if(event.target instanceof HTMLElement&&["INPUT","SELECT","TEXTAREA"].includes(event.target.tagName))return;
    if(event.key==="F9"&&!document.querySelector("dialog[open]:not(#starlight-recorder-dialog)")){event.preventDefault();if(!event.repeat){if(this.recorder.busy)this.recorder.stop();else this.recorder.open();}return;}
    if(event.key==="F7"&&!this.paused()){event.preventDefault();if(!event.repeat)this.recorder.screenshot();return;}
    if(event.key==="F10"){event.preventDefault();if(!event.repeat)void this.mobile.toggleFullscreen();return;}
    if(this.developer?.busy&&!this.developer.active)return;
    if(this.developer?.keyboard(event))return;
    if(event.key==="F8"&&!event.repeat&&this.developer?.allowed){event.preventDefault();void this.developer.switch();return;}
    const key=event.key.toLowerCase(),action=this.controls.action(key);
    if(this.themeParkGame?.keyDown(event,action)){event.preventDefault();return;}
    if(this.hallBowling?.holding&&(key==="b"||key==="backspace")){event.preventDefault();if(!event.repeat)bowlingDrop(this);return;}
    if(key==="tab"&&this.life?.dialog.open){event.preventDefault();if(!event.repeat){this.life.dialog.close();this.mobile.setMenu(true);}return;}
    if(!document.querySelector("dialog[open]")&&key==="tab"){event.preventDefault();if(!event.repeat)this.mobile.setMenu(!this.mobile.menuOpen);return;}
    if(this.mobile.menuOpen){if(key==="escape"){event.preventDefault();this.mobile.setMenu(false);return;}if(["arrowup","arrowdown","arrowleft","arrowright"].includes(key)){event.preventDefault();const buttons=[...this.mobile.actions.querySelectorAll("button:not([hidden]):not(:disabled)")].filter(b=>b.getClientRects().length),index=buttons.indexOf(document.activeElement),delta=key==="arrowup"?-2:key==="arrowdown"?2:key==="arrowleft"?-1:1;if(buttons.length)buttons[(Math.max(0,index)+delta+buttons.length)%buttons.length]?.focus({preventScroll:true});}return;}
    if(key==="enter"&&!this.paused()){event.preventDefault();if(!event.repeat)this.desktopMouse.toggleCursor();return;}
    const panels={messages:["messages-dialog",()=>this.messages.toggle()],map:["map-dialog",()=>this.mapHUD.toggle()],skills:["skills-dialog",()=>this.toggleSkills()],inventory:["inventory-dialog",()=>this.toggleInventory()]};
    if(panels[action]&&!document.querySelector("dialog[open]:not(#"+panels[action][0]+")")){event.preventDefault();if(!event.repeat)panels[action][1]();return;}
    if(this.inventoryDialog.open&&action==="tool"){event.preventDefault();if(!event.repeat)this.tools.cycle();return;}
    if(this.paused())return;
    if(key==="y"&&!event.repeat&&this.completeTrialPuzzle()){event.preventDefault();return;}
    if(!event.repeat&&key!=="escape"&&key!=="printscreen")this.desktopMouse.resumeFromInput();
    if(key==="v"&&!action){event.preventDefault();if(!event.repeat)this.renderer.cycleMode();return;}
    if(this.renderer.firstPersonActive&&(action==="interact"||action==="use"))this.player.facing=cameraFacing(this.renderer.yaw);
    const move={up:"w",down:"s",left:"a",right:"d"}[action];
    if(move){event.preventDefault();this.workQueue.cancel("Production stopped: you moved.");this.heldKeys.set(key,move);this.keys=new Set(this.heldKeys.values());return;}
    if(action==="sprint"){event.preventDefault();this.heldKeys.set(key,"sprint");this.keys=new Set(this.heldKeys.values());return;}
    if(action){event.preventDefault();if(event.repeat)return;
      if(action==="recover")this.recoverTerrain(false);else if(action==="jump")this.jump();else if(action==="craft")this.openProduction();else if(action==="tool"){if(!this.useWeaponSpecial()&&!rotateFurnitureHotbar(this))this.tools.cycle();}else if(action==="eat")this.quickEat();else if(action==="use")this.useHotbar();else if(action==="interact")this.beginInteraction("keyboard");else if(action==="target")this.combat.cycleTarget();else if(action==="sheath")this.toggleWeaponSheath();else if(/^slot\d+$/.test(action)){const index=Number(action.slice(4))-1;if(!this.combatLoadouts?.selectHotbar?.(index))this.inventory.select(index);}return;
    }
    if(key==="escape"){event.preventDefault();if(this.desktopMouse?.escape())return;this.mobile.setMenu(true);}
  }
  notify(text,warning=false,duration=null) {
    if(typeof text!=="string"||!text)return;
    const warn=warning||/\b(failed|cannot|can't|denied|required|not enough|inventory full|no inventory|no room|expired|defeated|lost|unblockable|dodge|leaping|passed out|closed|refill|escape|reload|unavailable|already watered|move closer)\b/i.test(text);
    const last=this.message.lastElementChild;if(last?.textContent===text){last.expiresAt=performance.now()+(duration??4500);return;}
    const row=document.createElement("p");row.className=warn?"rpg-toast warning":"rpg-toast";row.textContent=text;row.expiresAt=performance.now()+(duration??(warn?6500:3500));this.message.append(row);
    while(this.message.children.length>3)this.message.firstElementChild.remove();this.messages.add(text);
  }
  syncContextTools(scene=this.scene){if(!this.tools||!this.player)return;const farm=inFarmableArea(scene,this.player);if(this.tools.farmContext&&!farm)this.combatLoadouts?.rememberTool(this.tools.currentType);if(this.tools.setFarmContext(farm)&&farm&&isWeaponSheathed(this.player))this.combatLoadouts?.stowWeapon();this.inventory.setFarmContext(farm);}
  renderWater(){
    const meter=document.getElementById("rpg-water-meter"),tool=this.player?.tool,active=tool?.toolType==="watering_can";meter.hidden=!active;if(!active)return;
    const value=Math.max(0,Math.min(tool.capacity,this.waterSupply?.[this.tools.currentId]??0)),bar=document.getElementById("rpg-water-level"),label=document.getElementById("rpg-water-count");
    const src=wateringCanSource(tool,value);if(this.tools.icon.getAttribute("src")!==src){this.tools.icon.src=src;this.tools.icon.hidden=false;this.tools.fallback.hidden=true;}
    bar.max=tool.capacity;bar.value=value;const text=value+"/"+tool.capacity;if(label.textContent!==text)label.textContent=text;
  }
  async sleep(reason="sleep"){
    if(this.dying||this.sleeping||this.saves?.bankPending||this.saves?.deathPending||this.saves?.resetting)return;
    if(fullyRested(this.player.stats)){this.notify("You are already fully rested.");return;}
    dismount(this);this.sleeping=true;this.clearKeys();this.workQueue.cancel("");
    // Sleep interrupts construction without discarding consumed materials or progress.
    this.constructionTask=null;if(this.player.working==="construction")this.player.working=null;
    this.regenElapsed=0;this.player.moving=false;
    if(reason==="exhaustion"){this.combat.clearEncounter();this.servicesHUD.close();this.returnToHomeBed();}
    try{if(await restTransition(this,{persist:()=>this.saves.flush(),reason})){this.notify("Fully rested. Health and stamina restored.");this.audio.playEffect("interact");}}
    finally{this.sleeping=false;this.lastTime=performance.now();if(this.active)this.canvas.focus();}
  }
  defeated(){
    if(this.player?.chairSeat){standFromChair(this,true);this.player.chairSeat=null;}
    if(this.hallBowling)endHallBowling(this);
    if(this.rangeRun)endRange(this);
    if(this.dying)return;
    const legacy=Boolean(this.saves?.uid&&!this.featureState?.characterMode);
    const outcome=this.scene?.essenceTrial?Promise.resolve({kind:"legacy",penalty:0}):legacy?Promise.resolve({kind:"legacy",penalty:deathPenalty(this.world,this.player)}):prepareModeDeath(this).catch(e=>{console.warn("Death recovery",e);return {kind:"easy-unavailable"};});
    stopTestFlight(this,canOccupy);cancelClimb(this.player);resetJump(this.player);this.dying=true;this.player.deathAnim={start:performance.now()/1000};this.player.moving=false;this.player.attackAnim=null;
    this.clearKeys();this.workQueue.cancel("");this.combat.stop();this.audio.playEffect("player-death");
    const overlay=document.getElementById("rpg-death-overlay");overlay.style.animation="";overlay.textContent="Defeated";overlay.hidden=false;this.vitals.render(this.player.stats);
    setTimeout(async()=>{
     if(!this.active)return;
     const death=await outcome;
     if(death.kind==="hardcore"){
      overlay.style.animation="none";overlay.textContent="Hardcore character fallen.";
      const trySave=async()=>{
       try{if(await this.saves.flush()){
        this.dying=false;this.combat.clearEncounter();overlay.hidden=true;
        await this.leave();return;
       }}catch(e){console.warn("Hardcore retirement",e);}
       overlay.textContent="Hardcore character fallen. Retry saving before leaving.";
       const retry=document.createElement("button");retry.type="button";retry.textContent="Retry save";retry.onclick=()=>{retry.disabled=true;void trySave();};overlay.append(retry);
      };
      this.desktopMouse.release();await trySave();return;
     }
     const msg=death.kind==="normal"&&death.record?"Recover your dropped belongings at the place you fell."
      :death.kind==="easy"&&death.amount?"Recover your dropped Star Coins at the place you fell."
      :death.kind==="easy-unavailable"?"Star Coin recovery is not connected in this build; no coins were deducted."
      :this.scene?.dungeon?"Dungeon run lost. Newly collected loot is gone; your original belongings are safe."
      :"You were defeated and woke at home. Your belongings are safe.";
     this.player.stats.health=this.player.stats.maxHealth;this.regenElapsed=0;this.eatCooldown=0;this.player.deathAnim=null;
     this.wake("death",death.penalty??0,death.kind==="legacy"?"":msg);this.dying=false;overlay.hidden=true;this.lastTime=performance.now();
     if(death.kind!=="legacy")void this.saves?.flush?.();
    },1600);
  }
  wake(reason,penalty=0,deathMessage=""){
    dismount(this);
    if(reason==="death"&&exitDefeatedEssence(this,createGroundEnemies)){
      resetEssenceQuestAfterDefeat(this);
      this.servicesHUD.close();
      if(this.inventoryDialog.open)this.inventoryDialog.close();if(this.skillsDialog.open)this.skillsDialog.close();
      this.player.stats.health=this.player.stats.maxHealth;recoverStamina(this.player.stats,reason);this.regenElapsed=0;
      this.vitals.render(this.player.stats);this.doorReentryAt=performance.now()+600;
      this.notify("Returned to Vey. Dungeon loot is lost and the three guardians have reset.");
      this.audio.playEffect("interact");void this.saves?.save?.();return;
    }
    const lostDungeon=this.scene?.dungeon===true;if(lostDungeon){if(this.scene.essenceTrial){clearEssenceRun(this);this.essenceTrialRun=null;}else if(isDeepFloor(this.scene))resetDeepMine(this);else if(this.scene.id===CELLAR)resetRatCellar(this);else if(this.scene.id===MINE)resetMiningDungeon(this);else if(this.scene.id===HEDGE_MAZE)resetMoleRun(this,createGroundEnemies);else resetDungeon(this);}
    this.combat.clearEncounter();this.workQueue.cancel("");this.clearKeys();this.servicesHUD.close();
    if(this.inventoryDialog.open)this.inventoryDialog.close();if(this.skillsDialog.open)this.skillsDialog.close();
    advanceFarm(this);advanceLivestock(this);advanceSeedMakers(this);regenerateResources(this.world);recoverStamina(this.player.stats,reason);
    this.returnToHomeBed();
    this.vitals.render(this.player.stats);this.calendarHUD.render(worldMinute(this));
    this.notify(deathMessage||(lostDungeon?"Dungeon run lost. All newly collected dungeon loot is gone; your original belongings are safe.":"You were defeated and woke at home. Your items are safe."));
    this.audio.playEffect("interact");if(reason==="death"&&!deathMessage)void this.saves?.saveDeath(penalty);
  }
  returnToHomeBed(){
    this.player.chairSeat=null;
    const home=this.world.interiors.house,bed=home.furniture.find(b=>b.type==="bed");
    this.player.mapId="house";this.player.x=(bed.x+bed.width+.5)*home.tileSize;this.player.y=(bed.y+bed.height-1+.5)*home.tileSize;this.player.facing="down";this.player.moving=false;
    this.location.textContent=home.name;
  }
  get scene(){const scene=sceneFor(this.world,this.player?.mapId);if(scene?.customMineFloor)scene.assetPlayer=this.player;return scene;}
  doorSound(portal,open){const metal=portal.metal||/iron|steel|metal/i.test(String(portal.material??"")+" "+String(portal.id??""));this.audio.playEffect((metal?"iron-":"")+"door-"+(open?"open":"close"));}
  openTravelDoor(scene,portal){
    const now=performance.now(),doors=this.manualTravelDoors??=new Map();
    if(portal.open){portal.open=false;portal.doorTransitionAt=now;doors.delete(portal);this.doorSound(portal,false);return;}
    portal.open=true;portal.doorTransitionAt=now;doors.set(portal,{scene,opened:now});
    this.doorSound(portal,true);
  }
  animateTravelDoor(scene,portal,travel){
    // A travel request is valid only after the player explicitly opened the door.
    if(this.doorTravel||!portal.open)return false;
    const now=performance.now(),p=this.player,plan=planDoorPassage(this.world,scene,portal,p,canOccupy);
    if(plan?.blocked){this.notify("The other side of this doorway is blocked.");return false;}
    this.manualTravelDoors?.delete(portal);
    if(!plan){this.doorTravel={scene,portal,travel,at:Math.max(now,(portal.doorTransitionAt??0)+TRAVEL_DOOR_SWING_MS)};return true;}
    const t=scene.tileSize,start={x:p.x,y:p.y},end={x:plan.source.x*t,y:plan.source.z*t};
    p.doorPassage={sceneId:scene.id,frame:plan.from};this.doorTravel={scene,portal,travel,plan,stage:"approach",start,end,started:now,at:now+Math.max(70,Math.hypot(end.x-start.x,end.y-start.y)/Math.max(100,p.speed)*1000)};return true;
  }
  tickLandscapeDoors(scene,moves,now){
    const p=this.player,t=scene.tileSize,x=p.x/t,z=p.y/t,doors=this.autoLandscapeDoors??=new Map();
    // Walking never opens doors or gates. Only close previously interacted-with ones.
    for(const [o,state] of doors){
      if(state.scene!==scene||!o.open){if(state.scene!==scene&&o.open){o.open=false;o.doorTransitionAt=now;}doors.delete(o);continue;}
      const d=Math.hypot(x-o.x-.5,z-o.y-.5);if(d>1.35&&now-state.opened>DOOR_SWING_MS){o.open=false;o.doorTransitionAt=now;this.doorSound(o,false);doors.delete(o);}
    }
    for(const [o,state] of this.manualTravelDoors??[]){
      if(state.scene!==scene||!o.open){if(o.open){o.open=false;o.doorTransitionAt=now;}this.manualTravelDoors.delete(o);continue;}
      if(Math.hypot(x-o.x-.5,z-o.y-.5)>2.8&&now-state.opened>TRAVEL_DOOR_SWING_MS){o.open=false;o.doorTransitionAt=now;this.manualTravelDoors.delete(o);this.doorSound(o,false);}
    }
  }
  tickTravelDoors(now){
    const task=this.doorTravel,p=this.player;
    if(task){
      const {scene,portal,travel,plan}=task,expected=task.stage==="arrival"?plan.dest:scene;
      const valid=this.active&&this.scene===expected&&!this.dying&&!this.paused()&&!this.mobile.menuOpen&&portalMembershipAllowed(this.world,p,portal)&&!this.combat.hostile();
      if(!valid){
        if(plan&&this.scene===expected){const q=task.stage==="arrival"?task.end:task.start;p.x=q.x;p.y=q.y;p.motionX=p.x;p.motionY=p.y;}
        portal.open=false;portal.doorTransitionAt=now;if(plan?.back){plan.back.open=false;plan.back.doorTransitionAt=now;}this.doorTravel=null;delete p.doorPassage;p.moving=false;this.doorSound(portal,false);
      }else if(plan){
        const progress=Math.max(0,Math.min(1,(now-task.started)/Math.max(1,task.at-task.started))),ox=p.x,oy=p.y;
        p.x=task.start.x+(task.end.x-task.start.x)*progress;p.y=task.start.y+(task.end.y-task.start.y)*progress;
        p.moving=true;p.walkTime+=(Math.hypot(p.x-ox,p.y-oy)/Math.max(1,p.speed));p.motionX=p.x;p.motionY=p.y;
        if(progress>=1&&task.stage==="approach"){
          this.doorTravel=null;this.doorTransferInProgress=true;
          try{travel();}finally{this.doorTransferInProgress=false;}
          if(this.scene===plan.dest){
            const t=plan.dest.tileSize,start={x:plan.landing.x*t,y:plan.landing.z*t},end={x:plan.arrival.x*t,y:plan.arrival.z*t};
            p.x=start.x;p.y=start.y;p.motionX=p.x;p.motionY=p.y;p.moving=true;p.doorPassage={sceneId:plan.dest.id,frame:plan.to};
            if(this.renderer.cameraAvailable){this.renderer.yaw+=plan.yawDelta;p.facing=cameraFacing(this.renderer.yaw);}else{const {ix,iz}=plan.to;p.facing=Math.abs(ix)>Math.abs(iz)?ix>0?"right":"left":iz>0?"down":"up";}
            plan.back.open=true;plan.back.doorTransitionAt=now-TRAVEL_DOOR_SWING_MS;
            this.doorTravel={...task,stage:"arrival",start,end,started:now,at:now+Math.max(80,Math.hypot(end.x-start.x,end.y-start.y)/Math.max(100,p.speed)*1000)};
            portal.open=false;portal.doorTransitionAt=now;
          }else{delete p.doorPassage;p.x=task.start.x;p.y=task.start.y;p.moving=false;portal.open=false;portal.doorTransitionAt=now;this.doorSound(portal,false);}
        }else if(progress>=1){
          this.doorTravel=null;delete p.doorPassage;if(this.doorClosing){this.doorClosing.portal.open=false;this.doorClosing.portal.doorTransitionAt=now;}this.doorClosing={portal:plan.back,scene:plan.dest,at:now+100,frame:plan.to};this.doorReentryAt=now+450;
        }
      }else if(now>=task.at){
        this.doorTravel=null;travel();const dest=this.scene,back=dest!==scene?(dest.portals??[]).find(q=>q.target===scene.id&&isTravelDoor(dest,q,this.world)):null;
        if(back){back.open=true;back.doorTransitionAt=now-TRAVEL_DOOR_SWING_MS;this.doorClosing={portal:back,scene:dest,at:now+350,frame:travelDoorFrame(dest,back)};}else this.doorSound(portal,false);
        portal.open=false;portal.doorTransitionAt=now;this.doorReentryAt=now+500;
      }
    }
    const closing=this.doorClosing;
    if(closing&&now>=closing.at){const {portal,scene,frame}=closing;
      const clear=this.scene!==scene||!frame||doorLocal(frame,p.x/scene.tileSize,p.y/scene.tileSize).depth>Math.max(.45,(p.radius??11)/scene.tileSize+.06);
      if(clear){this.doorClosing=null;portal.open=false;portal.doorTransitionAt=now;if(this.scene===scene)this.doorSound(portal,false);}
    }
  }
  walkEstateDoor(scene,oldX,oldY){
    const p=this.player,portal=walkedEstatePortal(scene,p,oldX,oldY);if(!portal||!portal.open||this.dying||this.dungeonVictoryPending||this.combat.hostile()||!portalMembershipAllowed(this.world,p,portal))return false;
    const arrival=estatePortalArrival(this.world,scene,portal,canOccupy);if(!arrival){this.notify("The next room doorway is blocked.");return false;}
    return this.animateTravelDoor(scene,portal,()=>{const facing=p.facing;this.workQueue.cancel("");this.combat.stop();const destination=moveThroughPortal(this.world,p,{...portal,arrival});p.facing=facing;this.location.textContent=destination.name;this.notify("Entered "+destination.name+".");});
  }
  escapeLadderNear(){const w=this.scene,p=this.player;return ladderNear(w,p,(x,y)=>areaAccess(w,p,x,y,p.radius)&&(!w.accessTile||w.accessTile(Math.floor(x/w.tileSize),Math.floor(y/w.tileSize),p)));}
  travelRoomStair(portal){if(this.combat.hostile()||this.dungeonVictoryPending||this.player.climb||!portalMembershipAllowed(this.world,this.player,portal)){this.notify("This passage is unavailable while fighting.");return false;}const entering=!this.scene.dungeon&&!!this.world.interiors?.[portal.target]?.dungeon;if(entering&&!payDungeonEntry(this))return false;this.workQueue.cancel("");this.combat.stop();const destination=moveThroughPortal(this.world,this.player,portal);if(entering&&destination.dungeon)enterDungeonRun(this,destination);if(!this.doorTransferInProgress)this.clearKeys();this.location.textContent=destination.name;if(!portal.roomDoor)this.audio.playEffect("interact");return true;}
  walkRoomStair(scene,oldX,oldY){if(this.player.climb||this.player.jumpActive||this.player.swimY!=null||!this.player.moving)return false;const t=scene.tileSize,p=this.player,portal=scene.portals?.find(q=>q.roomStair&&Math.hypot(p.x-(q.x+.5)*t,p.y-(q.y+.5)*t)<t*.30&&Math.hypot(oldX-(q.x+.5)*t,oldY-(q.y+.5)*t)>=t*.30);return portal?this.travelRoomStair(portal):false;}
  climbEscapeLadder(ladder){if(!beginClimb(this,new Set(),ladder))this.notify("Approach the ladder and move toward it to climb.");}

  enforceArcadeSheath(){const p=this.player;if(p&&(this.scene?.arcade||this.scene?.arcadeBar)&&!this.rangeRun&&!p.weaponSheathed){p.weaponSheathed=true;p.attackAnim=null;this.combat.stop();this.combatLoadouts?.stowWeapon();void this.saves?.save();}}
  sheatheWeapon(message="Weapon sheathed"){const p=this.player;if(!p||p.weaponSheathed)return false;p.weaponSheathed=true;p.attackAnim=null;this.combat.stop();this.combatLoadouts?.stowWeapon();if(message&&p.equipment.item("sword"))this.flashHotbar(message);void this.saves?.save();return true;}
  toggleWeaponSheath(){if(weaponZone(this.scene,this.player,this.rangeRun)?.kind==="restricted"){this.notify("Weapons must remain sheathed inside the arcade.");return false;}if(this.hallBowling?.holding||this.rangeRun)return false;const p=this.player;if(!this.active||!p||this.paused()||this.developer?.active||p.sprinting||!p.equipment.item("sword"))return false;return p.weaponSheathed?this.unsheatheWeapon():this.sheatheWeapon();}
  unsheatheWeapon(automatic=false,reason="Attacked"){
    const zone=weaponZone(this.scene,this.player,this.rangeRun),p=this.player;
    if(zone?.kind==="restricted"||automatic&&zone?.kind==="safe"&&!nearbyMonster(this.scene,p,this.canOccupy,3+(this.weaponZoneState?.key===zone.key&&this.weaponZoneState.threat?1:0))||!p?.weaponSheathed||!p.equipment.item("sword")||p.sprinting||p.climb||p.swimY!=null)return false;
    p.weaponSheathed=false;this.tools?.selectType("sword");this.combatLoadouts?.drawWeapon();this.flashHotbar(automatic?"Weapon unsheathed · "+reason:"Weapon unsheathed");void this.saves?.save();return true;
  }
  combatTeleportFarm({checkOnly=false}={}){
    const p=this.player,w=this.world,home=w?.houseReturn;
    if(!canCharacterFastTravel(this))return "Travelers cannot fast travel.";
    if(!this.active||!w||!home||!p||this.paused()||this.doorTravel||this.railRide||this.railStationReturn||p.railSeated||p.mount||p.testFlight||p.climb||p.jumpActive||p.swimY!=null||this.rangeRun||this.scene.dungeon||this.scene.arcaneTrial||this.scene.mine||this.scene.arcade||this.scene.arcadeBar||this.combat.hostile())return "Teleport requires safe ground outside combat, mines, and trials.";
    const t=w.tileSize,spot=[[0,2],[1,2],[-1,2],[0,3],[2,3],[-2,3]].map(([dx,dy])=>({x:(home.x+.5+dx)*t,y:(home.y+.5+dy)*t})).find(pos=>canOccupy(w,pos.x,pos.y,p.radius??11)&&inFarmableArea(w,pos));
    if(!spot)return "There is no clear landing spot by your farmhouse.";
    if(checkOnly)return "";
    this.combat.clearEncounter();this.workQueue.cancel("");this.clearKeys();this.servicesHUD.close();
    Object.assign(p,spot,{mapId:"outside",facing:"down",elevation:0,moving:false,attackAnim:null,recoveryRoute:null,needsRecovery:false});
    this.syncContextTools(w);this.doorReentryAt=performance.now()+600;this.audio.playEffect("interact");this.notify("Teleported to your farm.");
    void this.saves?.save();return "";
  }
  libraryShelf(){
    return libraryShelfNear(this.scene,this.player,this.renderer?.firstPersonActive?cameraFacing(this.renderer.yaw):this.player?.facing);
  }
  useWeaponSpecial(){
    if(!this.combatLoadouts?.active||this.paused())return false;
    if(this.combatLoadouts.currentStyle()==="magic"){
      if(this.combat.attackWithStaff?.())return true;
      this.flashHotbar("No cast ready. Set an auto spell or move into staff strike range.");
    }else this.flashHotbar("No weapon special assigned.");
    return true;
  }
  beginInteraction(source){
    if(this.themeParkGame){this.themeParkGame.press();return;}
    if(parkRideLocked(this))return;
    if(!this.paused()&&!this.developer?.active&&!this.arcadeRun&&!this.rangeRun&&(this.player?.chairSeat||!hammerPrompt(this))&&sitOnChair(this))return;
    if(!this.paused()&&interactPark(this))return;
    if(!this.paused()){
      const scene=this.scene,p=this.player;
      const gate=scene&&p?portalNear(scene,p):null;
      if(this.tutorial.stage==="magicReturn"&&scene&&p&&["tutorial-vey","sorcerer-vey"].includes(nearestObject(scene,p)?.id)){this.interact();return;}
      if(scene&&p&&(gate?.arcaneAltar||gate?.secretSkilling||arcaneFocusNear(scene,p))||isEssenceMining(this)||scene?.essenceTrial&&(essenceTrialTarget(this)||portalNear(scene,p))||scene&&p&&(isEssenceQuestObject(nearestObject(scene,p)?.id)||this.libraryShelf())){this.interact();return;}
    }
    if(this.combatLoadouts?.active&&!this.paused()&&this.combatLoadouts.currentStyle()==="magic"){
      if(this.combat.attackWithStaff?.())return;
    }
    this.interactionSource=source;try{this.interact();}finally{this.interactionSource=null;}}
  interact(forcedPortal=null,doorReady=false) {
    if(this.themeParkGame){this.themeParkGame.press();return;}
    if(this.arcadeRun||parkRideLocked(this))return;
    if(!forcedPortal&&!this.developer?.active&&bowlingThrow(this))return;
    if(this.rangeRun&&!forcedPortal){if(this.interactionSource)this.combat.beginBowDraw(this.interactionSource);return;}
    if(this.developer?.active){this.developer.pick();return;}if(this.developer?.busy)return;
    if(this.dying||this.dungeonVictoryPending||this.player?.bossCinematic||this.player?.deepGateSequence||this.doorTravel)return;
    if(!forcedPortal&&this.scene?.essenceTrialHub&&!this.paused()){
      awakenEssenceRock(this);
      const now=Date.now();
      if(isEssenceMining(this)&&this.essenceRun.startsAt==null&&essenceTarget(this,now)&&interactEssenceMine(this,now))return;
    }
    if(!this.player.character.name||this.player.climb)return;
    if(!forcedPortal&&this.interactionSource&&this.combat.swingMelee())return;
    if(!forcedPortal){if(interactClimb(this))return;if(this.player.mount){if(!this.combat.engage())this.notify("Dismount to interact. You can still attack while riding.");return;}if(hammerPrompt(this)&&useConstructionHammer(this))return;const lodestone=nearLodestone(this);if(lodestone){void this.lodestones.interact(lodestone);return;}}
    if(!forcedPortal&&!this.paused()){
      const shelf=this.libraryShelf();
      if(shelf&&openLibraryBook(this,shelf.book)){this.workQueue.cancel("");this.audio.playEffect("interact");return;}
    }
    if(!forcedPortal&&interactRail(this))return;
    if(!forcedPortal){
      const room=this.scene,altar=arcaneFocusNear(room,this.player);
      if(altar){
        if(altar.paidRequired&&!this.player.paidMembership){this.notify("This altar requires paid membership.",true);return;}
        this.workQueue.cancel("Production stopped.");this.clearKeys();this.mobile?.setMenu(false);this.desktopMouse?.release();
        openArcaneCrafting(this,altar.type,{atCenter:()=>this.scene===room&&arcaneFocusNear(room,this.player)?.type===altar.type});
        return;
      }
    }
    this.workQueue.cancel("Production stopped.");
    if(!forcedPortal&&!this.paused()&&openTelevisionOnDemand(this,nearbyTV(this)))return;
    const scene=this.scene;this.player.fishingFacingYaw=this.renderer.firstPersonActive?this.renderer.yaw:null;this.syncContextTools(scene);if(!forcedPortal){const shieldRock=miningRockNear(this);if(shieldRock){mineShieldRock(this,shieldRock);this.vitals.render(this.player.stats);return;}if(interactDeepObject(this))return;const opening=nearbyOpening(scene,this.player);if(opening){const before=Boolean(opening.open);this.notify(toggleOpening(scene,opening,this.player));if(before!==Boolean(opening.open)){this.doorSound(opening,opening.open);const doors=this.autoLandscapeDoors??=new Map();if(opening.open)doors.set(opening,{scene,opened:performance.now()});else doors.delete(opening);}return;}const ratObject=ratObjectNear(this);if(ratObject){interactRatObject(this,ratObject);return;}}const portal=forcedPortal??portalNear(scene,this.player);
    if(portal){
      if(interactDeepPortal(this,portal))return;
      if(this.rangeRun)endRange(this);
      if(isClimbPortal(portal)){this.climbEscapeLadder(portal);return;}
      if(!portalMembershipAllowed(this.world,this.player,portal)){this.notify(portal.minimumTier?"Moonfern Hollow needs Aqualily or Marina membership.":portal.arcaneAltar?"This altar requires paid membership.":"Paid membership required to enter.");return;}
      const missingLocator=altarLocatorRequirement(portal,this.inventory);
      if(missingLocator){this.notify(missingLocator+". Craft it with a stick and stone in Crafting.",true);return;}
      if(scene.essenceTrial){travelEssenceTrial(this,portal,()=>awakenEssenceRock(this));return;}
      if(portal.target===MINE){openMiningEntrance(this);return;}
      if(portal.target===CELLAR){openCellarEntrance(this);return;}
      if(portal.target===DUNGEON_ID){openSlimeEntrance(this);return;}
      if(!scene.dungeon&&this.combat.hostile()){this.notify("Escape the monster before entering a building.");return;}
      if(!buildingOpen(this.buildingHours,portal.target,this.clock.minutes)){this.notify(closedMessage(this.buildingHours,portal.target,this.clock.minutes));return;}
      if(!doorReady&&isTravelDoor(scene,portal,this.world)){if(forcedPortal){if(portal.open)this.animateTravelDoor(scene,portal,()=>this.interact(portal,true));}else this.openTravelDoor(scene,portal);return;}
      if(portal.roomStair||portal.roomDoor){this.travelRoomStair(portal);return;}
      if(scene.dungeon){exitDungeon(this);return;}

      if(portal.target===HEDGE_MAZE){if(!payDungeonEntry(this))return;resetMoleRun(this,createGroundEnemies);}
      const custom=this.world.interiors[portal.target];if(custom?.dungeon&&portal.target!==HEDGE_MAZE&&!payDungeonEntry(this))return;if(custom?.devRoom&&custom.dungeon){for(const floor of roomDungeonScenes(this.world,custom)){floor.enemies=createGroundEnemies(floor,this.world.monsters);floor.specialHazards=[];floor.mineHazards=[];floor.objects=floor.objects.filter(o=>!o.monsterLoot);}this.dungeonLoot=[];this.dungeonRunRewards=[];this.dungeonCleared=false;}
      const arrival=portal.estatePortal?estatePortalArrival(this.world,scene,portal,canOccupy):null;if(portal.estatePortal&&!arrival){this.notify("The next room doorway is blocked.");return;}const facing=this.player.facing;this.combat.stop();const destination=moveThroughPortal(this.world,this.player,arrival?{...portal,arrival}:portal,{inventory:this.inventory});if(portal.estatePortal)this.player.facing=facing;
      if(!this.doorTransferInProgress)this.clearKeys();if(!isTravelDoor(scene,portal,this.world))this.audio.playEffect("interact");this.location.textContent=destination.name;
      if(destination.dungeon)enterDungeonRun(this,destination);
      if(scene.id==="house"&&destination.id==="outside"&&!["marina","till","plant","water"].includes(this.tutorial.stage)&&!this.guidesSeen.includes("rain")&&watersCrops(weatherForPlayer(this.world,this.player,worldMinute(this)).condition))this.pendingRainGuide=true;
      this.notify(portal.target==="outside"?"Back outside.":portal.target==="house"?"Welcome home!":"Welcome to "+destination.name+".");
      return;
    }
    if(interactEssenceTrial(this)||interactEssenceMine(this)||interactPark(this))return;
    const npc=this.talkTarget(scene);
    if(npc&&!this.combat.hostile()){this.interactObject(npc,scene);return;}
    if(this.radio.open())return;
    if(nearbyComputer(this)&&openComputerDesktop(this))return;
    if(wardrobeNear(this)){this.wardrobe.open();return;}
    if(bedNear(scene,this.player)){if(this.combat.hostile()){this.notify("Escape combat before sleeping.");return;}void this.sleep();return;}
    if(interactTextileWorkshop(this))return;
    if(interactConstruction(this))return;
    const nearbyLoot=nearestObject({...scene,objects:scene.objects.filter(o=>o.monsterLoot&&!o.collected&&o.expiresAt>this.combat.time)},this.player,48);
    if(nearbyLoot&&(!this.combat.hostile()||!this.combat.target||nearbyLoot.arrowRecovery)){this.collectObject(nearbyLoot);return;}
    if(!this.combatLoadouts?.active&&this.inventory.slots[this.inventory.selected]?.id==="bucket"&&nearbyMilkCow(this)){milkCow(this);return;}
    if(this.combat.hostile()&&!isWeaponSheathed(this.player)){if(this.interactionSource&&this.combat.beginBowDraw(this.interactionSource))return;if(this.combat.engage())return;}
    if(interactFarmService(this))return;
    if((priorityFarmPlot(this)||priorityWateringCan(this))&&interactFarm(this))return;
    const fire=nearbyFire(scene,this.player,performance.now());if(fire){this.life.cook(fire);return;}
    if(this.life.startFishing())return;
    if(interactFarm(this))return;
    const rock=targetRock(scene,this.player);
    if(rock){
      if(!characterSkillUnlocked(this,"mining")){this.notify(skillUnlockMessage("mining"));return;}
      if(strikePermanentRuneOre(this,rock))return;
      const result=mineRock(scene,this.player,rock,{collect:scene.dungeon?(id,n)=>collectDungeonLoot(this,id,n):undefined});
      if(!result.ok){this.notify(result.reason);return;}
      this.player.gatherAnim={start:performance.now()/1000,tool:{...this.player.equipment.item("pickaxe"),id:this.player.equipment.get("pickaxe")?.id,toolType:"pickaxe"}};this.audio.playEffect(result.mined?"rock-break":"mine");
      if(result.mined){
        deepRockClue(this,rock);
        this.tutorial.mined(result.item);rollShards(this,"rock");
        const gain=this.gainXp("mining",result.xp);this.skillsHUD.render();
        this.notify(rock.name+" mined! "+this.world.items[result.item].name+(result.collected?" added to dungeon loot.":" dropped.")+(gain?" +"+gain.amount+" Mining XP":"")+(gain?.leveledUp?" · Level "+gain.level+"!":""));

      }else this.notify(rock.name+" · "+result.remaining+" / "+result.max+" hardness");
      this.vitals.render(this.player.stats);if(!scene.dungeon&&this.player.stats.stamina===0)void this.sleep("exhaustion");return;
    }
    const tree=targetTree(scene,this.player);
    if(tree&&tree.paidRequired&&!tree.protected&&!this.player.paidMembership){this.notify("Paid membership required to chop this tree.");return;}
    if(tree){
      if(!characterSkillUnlocked(this,"woodcutting")){this.notify(skillUnlockMessage("woodcutting"));return;}
      const result=chopTree(scene,this.player,tree);
      if(!result.ok){this.notify(result.reason);return;}
      this.player.gatherAnim={start:performance.now()/1000,tool:{...this.player.equipment.item("hatchet"),id:this.player.equipment.get("hatchet")?.id,toolType:"hatchet"}};this.audio.playEffect(result.felled?"tree-fall":"chop");
      this.vitals.render(this.player.stats);
      if(result.felled){
        this.tutorial.felled(result.item);rollShards(this,"tree");
        const gain=this.gainXp("woodcutting",result.xp);
        this.skillsHUD.render();
        const xpText=gain?" +"+gain.amount+" Woodcutting XP":"";
        const levelText=gain?.leveledUp?" · Level "+gain.level+"!":"";
        this.notify(tree.name+(tree.type==="stick"?" broken! ":" felled! ")+this.world.items[result.item].name+" dropped."+xpText+levelText);

      }else this.notify(tree.name+" · "+result.remaining+" / "+result.max+" hardness");
      if(this.player.stats.stamina===0)void this.sleep("exhaustion");
      return;
    }
    const object=nearestObject(this.scene,this.player);
    if(!object){if(this.interactionSource&&this.combat.beginBowDraw(this.interactionSource))return;if(this.combat.engage())return;if(isWeaponSheathed(this.player)&&this.combat.preferredTarget()){this.notify("Unsheathe your weapon first.");return;}this.notify(tree?"Equip a hatchet to cut this tree.":"Move closer to an object to interact.");return;}
    this.interactObject(object,scene);
  }
  talkTarget(scene){return nearestTalkTarget(scene,this.player,o=>areaAccess(scene,this.player,(o.x+.5)*scene.tileSize,(o.y+.5)*scene.tileSize));}
  interactObject(object,scene){
    if(!areaAccess(scene,this.player,(object.x+.5)*scene.tileSize,(object.y+.5)*scene.tileSize))return;
    if(object.type==="computer-shop-counter"){openComputerStore(this);return;}
    if(object.type==="computer-shop-bench"){openComputerBench(this);return;}
    if(object.type==="collectible-shop"){this.clearKeys();openGroveShop(this);return;}
    if(object.type==="reward-chest"){this.clearKeys();openRewardChest(this);return;}
    if(object.type==="exchange-counter"){this.clearKeys();openExchange(this);return;}
    if(this.tutorial.introduce(object))return;
    this.tutorial.meetEarly(object);
    if(object.type==="bowling-cashier"||object.id==="bowling-cashier-npc"){bowlingCheckIn(this);return;}
    if(object.type==="bowling-rack"){bowlingRack(this,object);return;}
    if(object.type==="bowling-bar"||object.id==="lounge-bartender"){bowlingBar(this);return;}
    if(object.type==="arcade-station"){openArcade(this,object.game,object);return;}
    if(object.type==="arcade-prizes"){arcadePrizes(this);return;}
    if(object.type==="range-deposit"){depositChest(this);return;}
    if(object.id==="range-master"){rangeMaster(this);return;}
    if(object.type==="city-bank"){this.clearKeys();this.servicesHUD.open(this.world.services.bank,"bank");return;}
    if(object.type==="service"){
      if(!buildingOpen(this.buildingHours,scene.id,this.clock.minutes)){this.notify(closedMessage(this.buildingHours,scene.id,this.clock.minutes));return;}
      this.clearKeys();if((this.productionHUD.feedback="",this.servicesHUD.open(this.world.services[object.service],object.service)))this.audio.playEffect("open");return;
    }
    if(object.id==="sorcerer-vey"&&this.tutorial.talk(object))return;
    if(openEssenceQuest(this,object.id,{startTrials:()=>enterEssenceTrials(this,createGroundEnemies)}))return;
    if(object.type==="npc"){
      this.clearKeys();if(this.tutorial.talk(object))return;if(object.id==="farmer-finn"){openLivestock(this);return;}if(object.id==="carpenter"){openCarpenter(this);return;}if(object.id==="mayor-maribel"){ratTalk(this,object);return;}if(object.id==="old-fin"){fisherTalk(this);return;}if(object.id==="bramble-jobs"){openJobs(this);return;}if(this.dialogueHUD.open(object,this.dialogues?.[object.id]))this.audio.playEffect("interact");return;
    }
    if(object.deathGrave&&object.deathGrave!=="memorial"){void reclaimDeathLoot(this,object).catch(()=>this.notify("Could not save grave recovery."));return;}
    if(object.type==="sign"){this.notify(object.text);this.audio.playEffect("interact");return;}
    if(object.monsterLoot&&object.expiresAt<=this.combat.time){this.notify("That loot has expired.");return;}
    if(["dirt","fire","quest-marker","cellar-stairs","rat-door","rat-key","rat-puzzle","cellar-clue","cellar-debris","burrow-decor"].includes(object.type))return;
    this.collectObject(object);
  }
  collectObject(object){
    const item=this.world.items[object.item];if(!item||!Number.isInteger(object.quantity)||object.quantity<=0)return;
    const qty=this.scene.dungeon?object.quantity:Math.min(object.quantity,this.inventory.capacityFor(object.item));
    if(!qty||!(this.scene.dungeon?collectDungeonLoot(this,object.item,qty):this.inventory.add(object.item,qty))){this.notify("No inventory space for "+item.name+".");return;}
    object.quantity-=qty;object.collected=object.quantity===0;this.tutorial.pickedUp(object.item,object.id);if(object.arrowRecovery)achievementEvent(this,"recovered",qty);
    this.notify("Collected "+item.name+" ×"+qty+(object.quantity?" · "+object.quantity+" left":""));this.audio.playEffect("pickup");
  }
  renderBossEncounter(scene,now){
    const hud=document.getElementById("rpg-boss-hud"),cinema=document.getElementById("rpg-boss-cinematic"),c=this.player?.bossCinematic,elapsed=c?now-c.start:Infinity;
    const boss=(scene.enemies??[]).find(e=>e.boss&&e.hp>0&&(scene.deepMineFloor?scene.deepBossStarted:e.alert));
    const show=!!boss&&(!c||elapsed>=4100);
    hud.hidden=!show;cinema.hidden=!c;this.screen.classList.toggle("boss-cinematic",!!c);this.screen.classList.toggle("boss-hud-active",show);
    if(c){cinema.querySelector("span").textContent=elapsed<1200?"The arena is sealed":elapsed<2400?scene.deepArena?.name??"Boss arena":elapsed<4100?"Something awakens…":boss?.def.name??scene.deepPlan?.boss?.name??"";}
    if(show){const hp=Math.max(0,boss.hp),max=Math.max(1,boss.maxHp);document.getElementById("rpg-boss-name").textContent=boss.def.name+" · Lv "+boss.level;document.getElementById("rpg-boss-hp").textContent=Math.ceil(hp)+" / "+max+" HP";const bar=document.getElementById("rpg-boss-fill");bar.style.width=(100*hp/max)+"%";hud.querySelector('[role="progressbar"]').setAttribute("aria-valuenow",String(Math.ceil(hp)));hud.querySelector('[role="progressbar"]').setAttribute("aria-valuemax",String(max));}
  }
  tick(now) {
    this.frame=null;
    if(!this.active||!this.world) return;
    if(!this.idleLogout.check())return;
    syncBoardwalkRailVisit(this);
    if(this.televisionView&&!this.recorder.busy&&this.lastTVTick!=null&&now-this.lastTVTick<78){this.frame=requestAnimationFrame(time=>this.tick(time));return;}
    this.lastTVTick=this.televisionView?now:null;
    if(now>=this.nextClockSync){this.nextClockSync=now+60000;void syncCentralClock();}
    const sharedMinute=worldMinute(this);
    tickRail(this);
    if(this.deathGraveScene!==this.scene||now-(this.lastDeathGraveSync??-Infinity)>=1000){this.deathGraveScene=this.scene;this.lastDeathGraveSync=now;syncDeathGraves(this);}
    const elapsed=Math.max(0,(now-this.lastTime)/1000);this.lastTime=now;
    const dt=Math.min(.05,elapsed);
    if(this.arcadeRun){tickPusherWorld(this,dt);this.clearKeys();this.player.moving=false;this.renderer.draw(this.scene,this.player,now/1000,weatherForPlayer(this.world,this.player,worldMinute(this)),this.combat.time);this.frame=requestAnimationFrame(time=>this.tick(time));return;}
    if(this.themeParkGame?.tick(now)){
      this.mobile.update(dt);this.desktopMouse.update();this.audio.setListener(this.scene,this.player,true);
      this.renderer.draw(this.scene,this.player,now/1000,weatherForPlayer(this.world,this.player,sharedMinute),this.combat.time);
      this.mapHUD.drawMinimap(now);this.recorder.frame();
      this.frame=requestAnimationFrame(time=>this.tick(time));return;
    }
    const riding=updatePark(this,now);
    if(riding){
      this.mobile.update(dt);this.desktopMouse.update();this.audio.setListener(this.scene,this.player,true);
      const pose=this.parkRideFrame.pose;
      if(pose&&Number.isFinite(pose.yaw))this.renderer.yaw=pose.yaw;
      const hud=document.getElementById("boardwalk-ride-hud");
      if(hud){hud.hidden=false;hud.textContent=this.parkRideFrame.label??"Starlight Boardwalk · "+(this.parkRideFrame.phase==="boarding"?"Boarding":this.parkRideFrame.phase==="unloading"?"Returning to the exit":"Enjoy the ride!");}
      this.renderer.draw(this.scene,this.player,now/1000,weatherForPlayer(this.world,this.player,worldMinute(this)),this.combat.time);
      this.recorder.frame();this.mapHUD.drawMinimap(now);
      this.frame=requestAnimationFrame(time=>this.tick(time));return;
    }
    const parkHud=document.getElementById("boardwalk-ride-hud");
    if(parkHud){const q=this.parkRideFrame;parkHud.hidden=q?.phase!=="queue";if(!parkHud.hidden)parkHud.textContent=q?.label??(Number.isFinite(q?.position)?"Starlight Boardwalk · Queue #"+(q.position+1)+" · Follow the lit marker":q?.message??"Starlight Boardwalk · In line");}
    if(this.scene?.essenceTrialHub&&!this.paused())awakenEssenceRock(this);
    updateEssenceMine(this);
    this.tickTravelDoors(now);syncTestFlight(this,canOccupy);
    tickRange(this,now);this.desktopMouse.update();this.mobile.update(dt);this.audio.setListener(this.scene,this.player,true);
    if(ejectFromSecretSkilling(this.world,this.player)){this.combat.clearEncounter();this.workQueue.cancel("");this.servicesHUD.close();this.life.dialog?.close();this.clearKeys();this.notify("Moonfern Hollow needs Aqualily or Marina membership.");}
    if(this.developer?.active||this.developer?.busy){this.player.sprinting=false;if(this.developer.active)this.developer.update(now,Math.min(.10,elapsed));const weather=weatherForPlayer(this.world,this.player,sharedMinute);this.renderer.draw(this.scene,this.player,now/1000,weather,this.combat.time);this.recorder.frame();if(now-(this.lastDevMinimap??-Infinity)>=200){this.lastDevMinimap=now;this.mapHUD.drawMinimap(now);}this.frame=requestAnimationFrame(time=>this.tick(time));return;}
    if(!this.scene?.dungeon&&!this.paused())advanceActivityClock(this.clock,elapsed);
    if(ejectFromPaidArea(this.world,this.player)){this.combat.clearEncounter();this.workQueue.cancel("");this.servicesHUD.close();this.notify("Paid membership required to enter this territory.");}
    if(this.scene?.deepMineFloor>50&&!this.player.paidMembership&&!this.deepRun?.testing)leaveDeepMine(this,false);
    syncChairSeat(this);
    if(!this.player.chairSeat&&!this.paused()&&!this.doorTravel&&stepOutOfPlacedFurniture(this,(scene,x,y,r)=>canOccupy(scene,x,y,r,{terrainSlopes:true})))this.notify("Moved clear of the furniture.");
    let scene=this.scene;const gateSequence=tickDeepGateSequence(this,now,dt);this.screen.classList.toggle("deep-gate-sequence",gateSequence);syncWeaponZone(this);this.enforceArcadeSheath();if(this.player.bossCinematic?.sceneId!==scene.id)delete this.player.bossCinematic;tickDeepBoss(this,now);this.syncContextTools(scene);const healthBefore=this.player.stats.health;let damage=0;
    if(!this.paused()&&!this.mobile.menuOpen&&!this.doorTravel){const oldX=this.player.x,oldY=this.player.y;if(this.combat.hostile())this.player.recoveryRoute=null;const moves=this.rangeRun||this.player.chairSeat||this.player.railSeated||airFallDepth(scene,this.player)>.15?new Set():this.gamepad.movement(this.mobile.movement(this.keys));this.tickLandscapeDoors(scene,moves,now);const approachingDoor=!this.player.chairSeat&&!this.player.testFlight&&!this.player.climb&&!this.player.jumpActive&&!this.dying&&now>=(this.doorReentryAt??0)&&now>=(this.doorAttemptAt??0)?walkedTravelDoor(scene,this.player,oldX,oldY,this.world,moves,now):null;if(approachingDoor){this.doorAttemptAt=now+450;this.interact(approachingDoor);}const wasSprinting=this.player.sprinting;
      if(!this.player.chairSeat&&!this.rangeRun&&!this.doorTravel&&!tickLoomFairy(this,dt)&&!moveTestFlight(this,moves,dt,canOccupy)&&!tickClimb(this,moves,dt))movePlayer(this.player,scene,moves,dt);
      else this.player.sprinting=false;
      if(tryWalkOnTrain(this,oldX,oldY))scene=this.scene;
      if(isEssenceMining(this)&&this.essenceRun.startsAt!=null)checkEssenceLanding(this);else checkTrialHubLanding(this);checkAirLanding(this,dt);
      if(this.player.sprinting&&!wasSprinting){this.player.attackAnim=null;this.combat.stop();}
      if(this.player.shaftLanding){const landing=this.player.shaftLanding;this.player.shaftLanding=null;finishShaftDrop(this,landing);}
      scene=this.scene;const rescued=!this.doorTravel&&this.player.needsRecovery&&this.recoverTerrain(true);if(rescued)scene=this.scene;
      if(this.player.landingImpact){const hit=this.player.landingImpact;this.player.landingImpact=null;this.player.waterLanding=false;this.regenElapsed=0;this.player.damageFlash=now/1000+.35;this.player.hitDisplay={hit:hit.damage,start:now/1000};this.audio.playEffect("hurt");this.vitals.render(this.player.stats);this.notify(hit.waterRescue&&!hit.fall?WATER_MESSAGE:(hit.waterRescue?"Hard landing in water.":"Hard landing.")+" (-"+hit.damage+" HP)",true);if(this.player.stats.health<=0)this.defeated();}
      if(this.renderer.firstPersonActive&&!this.player.climb&&!this.player.chairSeat)this.player.facing=cameraFacing(this.renderer.yaw);if(!this.player.chairSeat&&!this.player.testFlight&&!this.player.climb&&!rescued&&!this.player.jumpActive&&!this.dying){if(now>=(this.doorReentryAt??0)){if(!this.doorTravel&&!approachingDoor){const door=walkedTravelDoor(scene,this.player,oldX,oldY,this.world,moves,now);if(door&&now>=(this.doorAttemptAt??0)){this.doorAttemptAt=now+450;this.interact(door);}else if(!door&&!this.walkRoomStair(scene,oldX,oldY))this.walkEstateDoor(scene,oldX,oldY);}}}scene=this.scene;if(this.player.moving&&!this.player.climb&&this.player.swimY==null&&!this.player.jumpActive&&now-(this.lastFootstep??-1000)>(this.player.sprinting?215:340)){this.lastFootstep=now;this.audio.playEffect("step");}this.expedition?.update(this);scene=this.scene;syncWeaponZone(this);tickDeepBoss(this,now);if(!this.player.bossCinematic){updateNpcs(scene,this.player,dt,canOccupy);const hpBeforeCombat=this.player.stats.health,hitBeforeCombat=this.player.hitDisplay;this.combat.tick(dt,canOccupy);tickEssenceTrialPuzzles(this,dt);this.combatLoadouts?.tickFood();if(this.player.weaponSheathed&&!this.player.sprinting&&this.combat.hostile()&&(this.player.stats.health<hpBeforeCombat||this.player.hitDisplay!==hitBeforeCombat))this.unsheatheWeapon(true);}if(!this.dying){tickDeepMine(this,now);if(!this.paused()&&scene===this.scene)walkDeepExit(this,oldX,oldY);}damage=Math.max(0,healthBefore-this.player.stats.health);regenHealth(this,dt);scene=this.scene;if(!this.paused()&&this.combat.time>=(this.nextPickup??0)){this.nextPickup=this.combat.time+150;autoPickup(this);claimDungeonRewards(this);}}
    else {this.player.sprinting=false;if(!this.doorTravel&&!gateSequence){this.clearKeys();this.player.moving=false;}}

    tickRailImpact(this,now);
    tickHallBowling(this,dt);tickPusherWorld(this,dt);tickLightNpc(this,dt);this.enforceArcadeSheath();this.life.tick(now);this.tutorial.tick(dt);
    this.radio.tick(now);
    this.showDamageFeedback(now,damage);
    advanceFarm(this,undefined,sharedMinute);advanceLivestock(this);advanceSeedMakers(this);this.world.currentFarmDay=farmDay(this.clock.minutes);
    this.syncContextTools(this.scene);this.workQueue.tick(now);tickConstruction(this,now);syncMount(this);const combatBar=this.combatLoadouts?.active;this.player.furniturePreview=combatBar?null:furniturePreview(this);this.player.estateHammer=!combatBar&&this.inventory.slots[this.inventory.selected]?.id==="construction_hammer";const selectedSupplyId=combatBar?null:this.inventory.slots[this.inventory.selected]?.id;this.player.selectedSupply=selectedSupplyId&&!isEdibleFood(this.world.items[selectedSupplyId])&&(this.tools.farmContext||!farmOnlyItem(this.world.items[selectedSupplyId],selectedSupplyId))?{...this.world.items[selectedSupplyId],id:selectedSupplyId}:null;
    const weather=weatherForPlayer(this.world,this.player,sharedMinute);this.audio.updateSoundscape(scene,this.player,{...weather,minutes:sharedMinute},this.combat.hostile()||!!this.player.bossCinematic,true);this.renderBossEncounter(scene,now);
    // A full-screen world atlas covers the 3D view. Keep simulation and recording independent.
    const tvView=this.televisionView;
    if(tvView&&!this.recorder.busy){
      if(tvView.shouldDraw())this.renderer.draw(scene,this.player,now/1000,{...weather,minutes:sharedMinute},this.combat.time);
      this.frame=requestAnimationFrame(time=>this.tick(time));return;
    }
    const atlasOpen=this.mapHUD.dialog.open&&this.mapHUD.mode==="world"&&!this.recorder.busy;
    const skipWorldFrame=atlasOpen&&this.lastAtlasScene===scene&&now-(this.lastAtlasFrame??-Infinity)<90;
    if(skipWorldFrame||!this.mobile.shouldRender(now,scene)){this.frame=requestAnimationFrame(time=>this.tick(time));return;}
    if(atlasOpen){this.lastAtlasScene=scene;this.lastAtlasFrame=now;}else this.lastAtlasScene=null;
    this.player.combatTarget=this.combat.target;this.renderer.draw(scene,this.player,now/1000,{...weather,minutes:sharedMinute},this.combat.time);this.recorder.frame();this.mapHUD.drawMinimap(now);
    // HUD and interaction hints need not run at the GPU frame rate. Simulation stays above this gate.
    if(this.lastHUDScene===scene&&now-(this.lastHUDFrame??-Infinity)<85){this.frame=requestAnimationFrame(time=>this.tick(time));return;}this.lastHUDScene=scene;this.lastHUDFrame=now;this.weatherHUD.update(weather,scene.id!=="outside");
    const panel=document.getElementById("dungeon-loot-panel");panel.hidden=!scene.dungeon;this.screen.classList.toggle("in-dungeon",Boolean(scene.dungeon));this.screen.classList.toggle("in-deep-mine",Boolean(scene.deepMineFloor));this.screen.classList.toggle("dungeon-dev-editing",Boolean(this.developer?.active));
    const bag=document.getElementById("dungeon-loot"),discard=document.getElementById("dungeon-discard");discard.hidden=!scene.dungeon||!this.dungeonLoot?.length;
    if(scene.dungeon){const mining=isEssenceMining(this),loot=this.dungeonLoot??[],s=loot.length?loot.map(d=>this.world.items[d.id].name+" ×"+d.quantity).join("\n"):"No loot collected yet.";const bagText=mining?essenceTrialObjective(this)+(this.essenceRun.startsAt==null?"":"\n"+s):scene.essenceTrial?essenceTrialObjective(this):s;if(bag.textContent!==bagText)bag.textContent=bagText;
      const timer=document.getElementById("dungeon-run-time"),best=document.getElementById("dungeon-best-time"),elapsed=mining?essenceTimeLabel(this.essenceRun):scene.essenceTrial?"Untimed":formatClearTime(currentDungeonTime(this,scene.id,now)??0),record=formatClearTime(dungeonRecord(this,scene.id));const timerLabel=mining?"Mining · ":scene.essenceTrial?"Trials · ":"Time ";if(timer.previousSibling?.nodeValue!==timerLabel)timer.previousSibling.nodeValue=timerLabel;best.parentElement.hidden=!!scene.essenceTrial;if(timer.textContent!==elapsed)timer.textContent=elapsed;if(best.textContent!==record)best.textContent=record; }
    this.vitals.render(this.player.stats);renderShardHUD(this,now);renderDeepClueHUD(this);renderDeepSupplies(this);this.calendarHUD.render(sharedMinute);this.renderFood();this.combatLoadouts?.render();const levelText="Combat level: "+playerCombatLevel(this.player),levelEl=document.getElementById("player-combat-level");if(levelEl.textContent!==levelText)levelEl.textContent=levelText;
    const zone=this.weaponZoneState,zoneBadge=document.getElementById("rpg-weapon-zone");if(zoneBadge){const safe=zone?.kind==="safe"&&!zone.threat||zone?.kind==="restricted";zoneBadge.hidden=!safe;}
    const region=scene.deepMineFloor?scene.name:regionAt(scene,this.player.y,this.player.x);
    if(this.location.textContent!==region)this.location.textContent=region;
    const terrain=terrainAt(scene,this.player.x,this.player.y).name;
    if(this.terrain.textContent!==terrain)this.terrain.textContent=terrain;
    const a=this.player.mapId==="outside"?areaAtGlobal(this.player.x/scene.tileSize,this.player.y/scene.tileSize):null;
    this.player.elevation=scene.elevationAt?.(Math.floor(this.player.x/scene.tileSize),Math.floor(this.player.y/scene.tileSize))??scene.elevation??0;
    const coords=`X: ${a?.x??Math.floor(this.player.x/scene.tileSize)} · Y: ${Math.round(this.player.elevation*10)/10} · Z: ${a?.y??Math.floor(this.player.y/scene.tileSize)}`+(a?"":" (local)");
    const tile=tileCoordinates(Math.floor(this.player.x/scene.tileSize),Math.floor(this.player.y/scene.tileSize),this.player.mapId);
    const tileText=tile?"Tile X: "+tile.tileX+" · Tile Z: "+tile.tileZ:"Tile X: -- · Tile Z: --";
    if(this.coordinates.textContent!==coords)this.coordinates.textContent=coords;
    if(this.tileCoordinateHud&&this.tileCoordinateHud.textContent!==tileText)this.tileCoordinateHud.textContent=tileText;
    this.player.fishingFacingYaw=this.renderer.firstPersonActive?this.renderer.yaw:null;
    const object=nearestObject(this.scene,this.player),opening=nearbyOpening(scene,this.player),deepObject=nearbyDeepObject(this),shelf=this.libraryShelf(),cellarLock=ratObjectNear(this),npc=!this.combat.hostile()?this.talkTarget(scene):null;
    const shieldRock=miningRockNear(this),tree=targetTree(scene,this.player),rock=targetRock(scene,this.player),portal=portalNear(scene,this.player),missingLocator=altarLocatorRequirement(portal,this.inventory);
    const bed=bedNear(scene,this.player);
    const milk=!this.combatLoadouts?.active&&this.inventory.slots[this.inventory.selected]?.id==="bucket"&&nearbyMilkCow(this),enemy=isWeaponSheathed(this.player)||this.combatLoadouts?.active&&this.combatLoadouts.currentStyle()==="magic"?null:this.combat.preferredTarget(),farm=farmPrompt(this);const fishing=!priorityWateringCan(this)&&this.player.completedQuests?.includes("fishermens_lost_rod")&&riverNear(scene,this.player),fire=nearbyFire(scene,this.player,performance.now());const lodestone=nearLodestone(this),buildPrompt=constructionPrompt(this),farmService=nearbyFarmService(this);this.prompt.hidden=!npc&&!cellarLock&&!shelf&&!deepObject&&!opening&&!farmService&&!buildPrompt&&!shieldRock&&!lodestone&&!object&&!tree&&!rock&&!portal&&!bed&&!enemy&&!fishing&&!fire&&!farm&&!milk;
    const chair=this.player.chairSeat??(!hammerPrompt(this)&&nearestSeat(this)),seatKey={xbox:"RT",playstation:"R2",touch:"Interact"}[this.mobile?.inputKind]??keyLabel(this.controls.keys.interact);
    if(chair){this.prompt.hidden=false;this.prompt.textContent=seatKey+" · "+(this.player.chairSeat?"Stand up":"Sit");}
    else if(deepObject)this.prompt.textContent="E · "+deepObjectPrompt(deepObject);
    else if(cellarLock){const input=this.mobile?.inputKind,key=input==="xbox"?"RT":input==="playstation"?"R2":input==="touch"?"Interact":keyLabel(this.controls.keys.interact);this.prompt.textContent=key+" · "+(cellarLock.type==="rat-key"?"Pick up "+cellarLock.key+" key":cellarLock.type==="cellar-clue"?"Inspect cellar clue":cellarLock.puzzle?"Inspect pipe lock":"Try "+cellarLock.key+" door");}
    else if(this.combat.drawnMelee()){const input=this.mobile?.inputKind,key=input==="xbox"?"RT":input==="playstation"?"R2":input==="touch"?"Interact":keyLabel(this.controls.keys.interact);this.prompt.hidden=false;this.prompt.textContent=key+" · Swing · Sheathe to interact";}
    else if(opening){const input=this.mobile?.inputKind,key=input==="xbox"?"RT":input==="playstation"?"R2":input==="touch"?"Interact":"E";this.prompt.textContent=opening.memberOnly&&!this.player.paidMembership?"Members only · "+(opening.id.endsWith("-gate")?"Gate":"Door"):key+" · "+(closedBarrier(opening,this.player)?"Open ":"Close ")+(opening.id.endsWith("-gate")?"gate":"door");}
    else if(shelf){const key={xbox:"RT",playstation:"R2",touch:"Interact"}[this.mobile?.inputKind]??"E";this.prompt.textContent=key+" · Browse bookshelf";}
    else if(scene.essenceTrial&&!portal){const mining=isEssenceMining(this),target=essenceTrialTarget(this)?.label??(mining?essenceTarget(this)?.label:null);const interactKey={xbox:"RT",playstation:"R2",touch:"Interact"}[this.mobile?.inputKind]??"E";if(target||mining){this.prompt.hidden=!target;this.prompt.textContent=target?interactKey+" · "+target:"";}else if(enemy){this.prompt.hidden=false;this.prompt.textContent=interactKey+" · Fight "+enemy.def.name+" (Lv "+enemy.level+")";}else this.prompt.hidden=true;}
    else if(shieldRock)this.prompt.textContent="E · Break shield rock ("+shieldRock.hp+" HP)";
    else if(lodestone)this.prompt.textContent="E · "+(this.player.lodestones?.includes(lodestone.lodestone)?"Travel":"Activate")+" "+lodestone.name+" lodestone";
    else if(portal?.target===DUNGEON_ID){if(this.fisherQuest.stage<3||this.combat.hostile())this.prompt.hidden=true;else this.prompt.textContent="E · "+slimeBurrowPrompt(this.player);}
    else if(portal?.secretSkilling){const key={xbox:"RT",playstation:"R2",touch:"Interact"}[this.mobile?.inputKind]??"E";this.prompt.textContent=portalMembershipAllowed(this.world,this.player,portal)?key+" · "+portal.label:"Aqualily+ · Part the ferns";}
    else if(portal&&!portalMembershipAllowed(this.world,this.player,portal))this.prompt.textContent=portal.arcaneAltar?"Members only · Altar":"Members only · Mine";
    else if(missingLocator)this.prompt.textContent=missingLocator;
    else if(portal?.deepGate){this.prompt.textContent=scene.deepKeyFound?"E · Solve the seal puzzle":"E · Locked · Find the floor key";this.prompt.hidden=false;}
    else if(portal&&isTravelDoor(scene,portal,this.world)){const input=this.mobile?.inputKind,key=input==="xbox"?"RT":input==="playstation"?"R2":input==="touch"?"Interact":"E";this.prompt.textContent=buildingOpen(this.buildingHours,portal.target,this.clock.minutes)?(portal.open?"Walk through · "+portal.label:key+" · Open door"):closedMessage(this.buildingHours,portal.target,this.clock.minutes);this.prompt.hidden=false;}
    else if(portal)this.prompt.textContent=buildingOpen(this.buildingHours,portal.target,this.clock.minutes)?"E · "+portal.label:closedMessage(this.buildingHours,portal.target,this.clock.minutes);
    else if(npc)this.prompt.textContent="E · Talk";
    else if(wardrobeNear(this))this.prompt.textContent="E · Open wardrobe";
    else if(bed)this.prompt.textContent="E · Rest to restore health and stamina";
    else if(object?.monsterLoot&&(!this.combat.target||object.arrowRecovery)&&Math.hypot((object.x+.5)*scene.tileSize-this.player.x,(object.y+.5)*scene.tileSize-this.player.y)<48)this.prompt.textContent="E · Collect "+this.world.items[object.item].name+" ×"+object.quantity;
    else if(milk)this.prompt.textContent="E · Milk cow";
    else if(enemy&&this.player.equipment.item("sword")?.weaponClass==="bow")this.prompt.textContent="E · Hold to draw bow · Release to shoot";
    else if(enemy)this.prompt.textContent=this.combat.target?(this.combat.manual?"E · Attack "+enemy.def.name:"Fighting "+enemy.def.name+" · run to escape"):"E · "+(enemy.dummy?"Test attack":"Fight "+enemy.def.name+" (Lv "+enemy.level+")");
    else if(priorityFarmPlot(this)||priorityWateringCan(this))this.prompt.textContent=farm;
    else if(fire)this.prompt.textContent="E · Cook at fire";
    else if(fishing)this.prompt.textContent="E · Fish ("+nearbyWater(scene,this.player).type+")";
    else if(farm)this.prompt.textContent=farm;
    else if(rock)this.prompt.textContent=rockRestriction(this.player,rock)||(this.player.equipment.item("pickaxe")?"E · Mine "+rock.name+" ("+rock.remaining+"/"+rock.maxHardness+")":"Equip a pickaxe");
    else if(tree&&tree.paidRequired&&!tree.protected&&!this.player.paidMembership)this.prompt.textContent="Paid membership required to chop this tree.";
    else if(tree&&this.player.equipment.item("hatchet"))this.prompt.textContent=tree.protected?"Protected boundary tree":this.player.skills.woodcutting.level<tree.requiredLevel?"Woodcutting level "+tree.requiredLevel+" required":"E · Chop "+tree.name+" ("+tree.remaining+"/"+tree.maxHardness+")";
    else if(object?.type==="service"&&!buildingOpen(this.buildingHours,scene.id,this.clock.minutes))this.prompt.textContent=closedMessage(this.buildingHours,scene.id,this.clock.minutes);
    else if(object?.type==="wardrobe")this.prompt.textContent="E · Open wardrobe";
    else if(object?.type==="dirt"){if(object.id==="slime-burrow-dirt"&&this.fisherQuest.stage<3)this.prompt.hidden=true;else this.prompt.textContent="Loose dirt";}
    else if(object?.type==="fire")this.prompt.textContent="E · Cook at fire";
    else if(this.railRide&&scene.railCar){this.prompt.hidden=false;this.prompt.textContent=this.railRide.arrived?seatKey+" · Leave train":Number.isFinite(this.railRide.ticketCheckAt)?(this.terminalOneTicket?.from===this.railRide.from?"Ticket collected at departure":"Ticket required at departure")+" · "+seatKey+" to exit by the door":"Walk beside a seat to sit";}
    else if(scene.railStation){this.prompt.hidden=false;this.prompt.textContent=this.player.y/scene.tileSize<2.2?"E · Leave station":"E · Train departures";}
    else if(walkOnHint(this)){this.prompt.hidden=false;this.prompt.textContent="Walk through the open train door";}
    else if(nearbyStation(this)){const station=nearbyStation(this),key={xbox:"RT",playstation:"R2",touch:"Interact"}[this.mobile?.inputKind]??"E";this.prompt.hidden=false;this.prompt.textContent=key+(station.terminal?" · "+(terminalServiceNear(this,station)?.name??station.stationName+" departures"):" · Enter train station");}
    else if(object?.type==="arcade-station"){const input=this.mobile?.inputKind,key=input==="xbox"?"RT":input==="playstation"?"R2":input==="touch"?"Interact":"E";this.prompt.textContent=key+" · Play "+object.label;}
    else if(object)this.prompt.textContent="E · "+(["computer-shop-counter","computer-shop-bench","exchange-counter","city-bank","service","range-deposit","arcade-station","arcade-prizes","bowling-cashier","bowling-rack","bowling-bar"].includes(object.type)?object.label:object.deathGrave?object.text:object.type==="rune-relic"?(object.relicForm==="tablet"?"Read ":"Inspect ")+(object.name??"rune relic"):object.type==="npc"?"Talk":object.type==="collectible-shop"?(this.player.paidMembership?"Browse collectibles":"Members only · Collectibles"):object.type==="reward-chest"?"Open reward chest":object.type==="chest"?"Open chest":"Collect "+(this.world.items[object.item]?.name??"item"));
    else if(tree)this.prompt.textContent="Equip a hatchet";
    const textile=nearbyTextileWorkshop(this);if(textile&&!npc&&!portal&&!enemy&&!buildPrompt){this.prompt.hidden=false;this.prompt.textContent="E · Use "+(textile.kind==="spinning_wheel"?"Spinning Wheel":"Tannery");}
    if(farmService&&!npc&&!portal&&!enemy&&!buildPrompt){this.prompt.hidden=false;this.prompt.textContent="E · "+(farmService.kind==="seedmaker"?"Use Seed Maker":"Manage livestock");}
    if(buildPrompt&&!npc&&!shieldRock&&!lodestone&&!portal&&!bed&&!wardrobeNear(this)){this.prompt.hidden=false;this.prompt.textContent=buildPrompt;}
    const placedRadio=!npc&&!portal&&!opening&&!lodestone&&!this.player.mount&&!this.combat.hostile()?nearbyRadio(this):null;
    if(placedRadio){this.prompt.hidden=false;this.prompt.textContent="E · Tune "+FURNITURE[placedRadio.kind].name;}
    if(!npc&&!portal&&!opening&&!lodestone&&!this.combat.hostile()&&nearbyComputer(this)){this.prompt.hidden=false;this.prompt.textContent="E · Use Willowfin Desktop";}
    const hammerHint=hammerPrompt(this);if(hammerHint&&!buildPrompt){this.prompt.hidden=false;this.prompt.textContent="E · "+hammerHint;}
    const boardwalk=parkPrompt(this);if(boardwalk&&!portal){this.prompt.hidden=false;this.prompt.textContent="E · "+boardwalk;}
    const altarFocus=arcaneFocusNear(scene,this.player);
    if(altarFocus&&!this.player.mount){this.prompt.hidden=false;this.prompt.textContent="E · "+altarFocus.label;}
    if(this.player.mount){this.prompt.hidden=false;this.prompt.textContent=enemy?"E · Attack":"Dismount to interact";}
    updateConstructionPanel(document.getElementById("rpg-construction-remaining"),nearbyConstructionReadout(this));
    const preview=this.player.furniturePreview,notice=document.getElementById("rpg-furniture-hint");if(notice){const placed=preview?null:nearbyRotatableFurniture(this);notice.hidden=!preview&&!placed;const l=this.gamepad.active?this.gamepad.labels():null,msg=preview?(preview.valid?"Place ":"Blocked: ")+preview.name+" · "+(l?l.lt+"/"+l.y:keyLabel(this.controls.keys.use)+"/"+keyLabel(this.controls.keys.tool))+" place / rotate":placed?(l?l.y:keyLabel(this.controls.keys.tool))+" · Rotate "+FURNITURE[placed.kind].name:"";if(notice.textContent!==msg)notice.textContent=msg;}
    if(!this.combat.drawnMelee()&&!this.combat.hostile()&&!this.player.climb&&nearbyTV(this)){const key={xbox:"RT",playstation:"R2",touch:"Interact"}[this.mobile?.inputKind]??keyLabel(this.controls.keys.interact);this.prompt.hidden=false;this.prompt.textContent=key+" · Watch TV";}
    const escapeLadder=this.player.climb||climbNearby(this);if(escapeLadder){this.prompt.hidden=false;this.prompt.textContent=this.player.climb?"Climbing · Move up / down":"Interact or walk toward the ladder to climb";}
    if(!escapeLadder&&!isWeaponSheathed(this.player)&&this.player.equipment.item("sword")?.weaponClass==="bow"&&(this.combat.draw||this.prompt.hidden)){this.prompt.hidden=false;this.prompt.textContent="E · Hold to draw bow · Release to shoot";}
    if(this.hallBowling?.holding){this.prompt.hidden=false;this.prompt.textContent="E · Bowl at foul line";}
    const interactKey=this.gamepad.active?this.gamepad.labels().rt:this.mobile.touch?"Hold":"Left click";
    const action=actionPresentation(this.prompt.textContent,this.prompt.hidden,this.paused(),Boolean(portal)&&!escapeLadder);
    if(this.prompt.textContent.startsWith("E · "))this.prompt.textContent=interactKey+this.prompt.textContent.slice(1);
    updateActionIndicator(document.getElementById("mobile-interact"),action,interactKey);
    const fishingLabel=action.kind==="fish"&&!this.paused()&&!escapeLadder&&this.tutorial.hint.hidden;
    this.prompt.classList.toggle("willow-player-prompt",fishingLabel);
    if(fishingLabel){
      const anchor=this.renderer.view?.shown&&!this.renderer.firstPersonActive?this.renderer.view.playerHintPosition?.(scene,this.player):null;
      this.prompt.style.setProperty("--willow-x",(anchor?.x??50)+"%");this.prompt.style.setProperty("--willow-y",(anchor?.y??56)+"%");
      const input=this.mobile.inputKind;const key=input==="xbox"?"RT":input==="playstation"?"R2":input==="touch"?"Interact":keyLabel(this.controls.keys.interact)+" / Left click";
      this.prompt.textContent=key+" · Fish";this.prompt.hidden=false;
    }else if(escapeLadder&&!this.paused()){
      this.prompt.hidden=false;
      this.prompt.textContent=this.player.climb?"Climbing · Move up / down":"Walk toward ladder to climb";
    }else if(action.kind==="radio"&&!this.paused()){
      this.prompt.hidden=false;
    }else this.prompt.hidden=true;
    const event=eventState(this.xpEvent);
    this.eventBadge.hidden=!event.active;
    if(event.active){const label=eventLabel(this.xpEvent);if(this.eventBadge.textContent!==label)this.eventBadge.textContent=label;}
    for(const row of this.message.children)if(row.expiresAt<=now)row.remove();
    this.renderWater();this.guides.maybeShow();
    this.frame=requestAnimationFrame(time=>this.tick(time));
  }
}
