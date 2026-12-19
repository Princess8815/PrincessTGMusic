import {mountWillowfinVoiceGuide} from "./willowfin-voice-guide.js?v=willowfin-voice-guide-1";
import {CharacterRoster} from "./character-roster.js?v=character-slots-modes";
// Main menu: the audio engine is intentionally in its own module.
import { RpgAudio } from "./audio.js?v=release-main-sync-1";
import { VillageGame } from "./game.js?v=willowfin-byte-shop-1-farm-assets-1-idle-1-cutoff-2-tv-power-1-fps-1-render-relief-1-world-picture-3-tv-session-1-handoff-1-acted-scenes-year-voice-1-close-talk-1-reward-art-1-catalog-art-2-pc-art-3-grove-visibility-1-full-wheel-1-menu-return-1-combat-input-2-spell-grid-1-bar-items-1-bottom-combat-1-ten-bar-slots-1-loot-art-1-wheel-relative-1-manual-aim-1-quest-complete-1-dispatch-2-fleet-1-rail-pass-1-coach-1-graded-ribbon-1-station-sweep-1-route-circuit-1-chairs-1-walk-on-1-full-size-1-level-boarding-1-clear-aisle-1-window-projection-1-offline-ride-1-ticket-departure-1-persist-fare-1-east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1-rail-metal-1-live-radio-1-coach-display-1-rail-tree-setback-1-all-coach-doors-1-chat-return-1-boardwalk-access-1-boardwalk-reload-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";
import {installRpgWiki} from "./rpg-wiki.js?v=staff-strike-1";
import {installQuickWheel} from "./quick-wheel.js?v=alpha-220-merge-1-full-wheel-1-combat-input-2-spell-grid-1-ten-bar-slots-1-wheel-relative-1";
import {mountCombatLoadoutUI} from "./combat-loadout-ui.js?v=spell-grid-1-bar-items-1-ten-bar-slots-1";
import {TEST_REENTER_KEY} from "./save-manager.js?v=east-loop-1-boarding-solid-1-forecourt-1-rail-view-1-vestibule-1-extra-trains-1";

const SETTINGS_KEY = "axolotl-rpg:menu-settings";
const motionInput = document.getElementById("motion-setting");
const lightingInput = document.getElementById("lighting-setting");
const musicInput = document.getElementById("music-volume");
const radioInput = document.getElementById("radio-volume");
const soundInput = document.getElementById("sound-volume");
const ambienceInput = document.getElementById("ambience-volume");
const audioStatus = document.getElementById("audio-status");
const audio = new RpgAudio();
const game = new VillageGame(audio);
const willowfinGuideHost=document.getElementById("rpg-willowfin-guide");
if(willowfinGuideHost)mountWillowfinVoiceGuide(willowfinGuideHost,game,{getInputMode:()=>game.mobile?.inputKind||(game.mobile?.touch?"touch":"keyboard")});
const roster=new CharacterRoster(game);
document.getElementById("open-rpg-mobile-chat")?.addEventListener("click",()=>{
 if(!game.active)return;
 game.clearKeys();game.mobile?.setMenu(false);game.desktopMouse?.release();
 const panel=document.getElementById("ptg-global-chat-panel");
 if(!panel||panel.dispatchEvent(new Event("ptg-rpg-chat-mobile-menu",{cancelable:true})))game.notify("Sign in on the site to use chat.");
});
document.addEventListener("ptg-rpg-chat-ping",event=>{if(game.active)audio.playChatPing(event.detail);});
const wiki=installRpgWiki(game);
game.combatLoadoutUI=mountCombatLoadoutUI(game);
game.quickWheel=installQuickWheel(game,{openWiki:view=>wiki.show(null,view),openCombat:view=>game.combatLoadoutUI.open(view),openAdmin:()=>game.adminTest?.openStats()});

function volume(value, fallback) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
}

function loadSettings() {
  const defaults = {
    motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    lighting: "day", musicVolume: 55, radioVolume: 100, soundVolume: 70, ambienceVolume: 45
  };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return {
      motion: typeof saved.motion === "boolean" ? saved.motion : defaults.motion,
      lighting: saved.lighting === "evening" ? "evening" : "day",
      musicVolume: volume(saved.musicVolume, defaults.musicVolume),
      radioVolume: volume(saved.radioVolume, defaults.radioVolume),
      soundVolume: volume(saved.soundVolume, defaults.soundVolume), ambienceVolume: volume(saved.ambienceVolume, defaults.ambienceVolume)
    };
  } catch { return defaults; }
}

function applySettings(settings) {
  document.body.classList.toggle("motion-off", !settings.motion);
  document.body.classList.toggle("motion-on", settings.motion);
  document.body.classList.toggle("twilight", settings.lighting === "evening");
  motionInput.checked = settings.motion;
  lightingInput.value = settings.lighting;
  musicInput.value = settings.musicVolume;
  radioInput.value = settings.radioVolume;
  document.getElementById("radio-volume-value").textContent = settings.radioVolume + "%";
  soundInput.value = settings.soundVolume;
  document.getElementById("music-volume-value").textContent = settings.musicVolume + "%";
  document.getElementById("sound-volume-value").textContent = settings.soundVolume + "%";
  ambienceInput.value=settings.ambienceVolume;
  document.getElementById("ambience-volume-value").textContent=settings.ambienceVolume+"%";
  audio.setVolumes(settings.musicVolume / 100, settings.soundVolume / 100,settings.ambienceVolume/100, settings.radioVolume/100);
  game.radio.refreshVolume();
}

function saveSettings() {
  const settings = {
    motion: motionInput.checked, lighting: lightingInput.value,
    musicVolume: Number(musicInput.value), radioVolume: Number(radioInput.value), soundVolume: Number(soundInput.value), ambienceVolume: Number(ambienceInput.value)
  };
  applySettings(settings);
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }
  catch { /* Menu remains usable if storage is blocked. */ }
}

function openDialog(id) {
  const dialog = document.getElementById(id);
  if (!dialog.open) dialog.showModal();
}

async function loadMenuConfig() {
  try {
    const response = await fetch("json/menu.json");
    if (!response.ok) throw new Error("Menu config unavailable");
    const config = await response.json();
    if (typeof config.version === "string") for (const label of document.querySelectorAll("[data-rpg-version]")) label.textContent = config.version;
  } catch (error) { console.warn("Using built-in menu text.", error); }
}

// Start immediately; browsers may require a trusted gesture before playing.
let audioNoticeTimer;
function activateAudio() {
  if (!audio.supported) {
    audioStatus.textContent = "Audio is unavailable in this browser.";
    return Promise.resolve(false);
  }
  clearTimeout(audioNoticeTimer);
  audioNoticeTimer = setTimeout(() => {
    if (audio.context?.state !== "running" && !document.hidden) {
      audioStatus.textContent = "Click anywhere to enable audio (browser autoplay restriction).";
    }
  }, 1200);
  return audio.unlock().then(ready => {
    if (ready || audio.context?.state === "running") {
      clearTimeout(audioNoticeTimer);
      audioStatus.textContent = "";
    }
    return ready;
  });
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  const effect = button?.id === "play-button" ? "play"
    : ["options-button", "game-options", "open-combat-settings", "planned-updates-button"].includes(button?.id) ? "open"
    : (button?.hasAttribute("data-close") || button?.id === "exit-game") ? "close" : null;
  activateAudio().then(ready => { if (ready && effect) audio.playEffect(effect); });
}, true);
document.addEventListener("pointerup", () => activateAudio(), true);
document.addEventListener("keydown", event => {
  if (!event.repeat) activateAudio();
}, true);

const playNow=()=>roster.open({auto:true});
document.getElementById("rpg-characters-button").addEventListener("click",()=>roster.open());
document.getElementById("rpg-switch-character").addEventListener("click",()=>roster.open());
document.getElementById("game-options").addEventListener("click", () => {
  game.clearKeys();
  openDialog("options-dialog");
});
document.getElementById("open-combat-settings").addEventListener("click",()=>{if(game.combatLoadouts){game.combatLoadoutUI.open("settings");return;}game.clearKeys();openDialog("combat-settings-dialog");});
for(const id of ["options-dialog","combat-settings-dialog"])document.getElementById(id).addEventListener("close",()=>{if(game.active&&!document.querySelector("dialog[open]"))game.canvas.focus();});
const options=document.getElementById("options-dialog");
for(const button of options.querySelectorAll("[data-option-page]"))button.addEventListener("click",()=>{
  const page=button.dataset.optionPage;
  for(const other of options.querySelectorAll("[data-option-page]"))other.setAttribute("aria-pressed",String(other===button));
  for(const section of options.querySelectorAll("[data-option-section]"))section.hidden=section.dataset.optionSection!==page;
  options.scrollTop=0;
});
document.getElementById("exit-game").addEventListener("click", () => {audio.updateSoundscape(null,null,null,false,false);game.leave();});
document.getElementById("retry-game").addEventListener("click", () => game.enter());
document.getElementById("rpg-loading-exit").addEventListener("click",()=>{if(!game.entering)void game.leave();});
document.getElementById("changelog-button").addEventListener("click", () => openDialog("changelog-dialog"));
document.getElementById("planned-updates-button").addEventListener("click", () => openDialog("planned-updates-dialog"));
document.getElementById("options-button").addEventListener("click", () => openDialog("options-dialog"));
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
});
document.querySelectorAll("dialog").forEach(dialog => {
  dialog.addEventListener("cancel", () => audio.playEffect("close"));
});
motionInput.addEventListener("change", () => { saveSettings(); audio.playEffect("select"); });
lightingInput.addEventListener("change", () => { saveSettings(); audio.playEffect("select"); });
musicInput.addEventListener("input", saveSettings);
soundInput.addEventListener("input", saveSettings);
ambienceInput.addEventListener("input",saveSettings);
radioInput.addEventListener("input",saveSettings);
soundInput.addEventListener("change", () => audio.playEffect("select"));
document.addEventListener("visibilitychange", () => {
  audio.setHidden(document.hidden);
  if (!document.hidden) activateAudio();
});
window.addEventListener("storage", event => {
  if(event.key===SETTINGS_KEY)applySettings(loadSettings());
});
window.addEventListener("pagehide", () => audio.setHidden(true));
window.addEventListener("pageshow", event => {
  if (event.persisted) {
    audio.setHidden(document.hidden);
    if (!document.hidden) activateAudio();
  }
});

for(const b of document.querySelectorAll("[data-rpg-feedback]"))b.addEventListener("click",()=>import("../../script/site-feedback.js").then(m=>m.openFeedback()));
applySettings(loadSettings());
activateAudio();
loadMenuConfig();
try{if(sessionStorage.getItem(TEST_REENTER_KEY)==="1"){sessionStorage.removeItem(TEST_REENTER_KEY);void game.enter();}else roster.resume();}catch{}
if(typeof window.rpgPlayReady==="function")window.rpgPlayReady(playNow);
else document.getElementById("play-button").addEventListener("click",playNow);
