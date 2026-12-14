// Main menu: the audio engine is intentionally in its own module.
import {isConsoleBuild} from "./console-mode.js";
import { RpgAudio } from "./audio.js?v=willowfin-title-1";
import { VillageGame } from "./game.js";
import {installRpgWiki} from "./rpg-wiki.js";
import {installQuickWheel} from "./quick-wheel.js";
import {mountCombatLoadoutUI} from "./combat-loadout-ui.js";
import {TEST_REENTER_KEY} from "./save-manager.js";

const SETTINGS_KEY = "axolotl-rpg:menu-settings";
const motionInput = document.getElementById("motion-setting");
const lightingInput = document.getElementById("lighting-setting");
const musicInput = document.getElementById("music-volume");
const soundInput = document.getElementById("sound-volume");
const ambienceInput = document.getElementById("ambience-volume");
const audioStatus = document.getElementById("audio-status");
const audio = new RpgAudio();
const game = new VillageGame(audio);
if(game.consoleBuild){
  for(const el of document.querySelectorAll("[data-rpg-console-only]"))el.hidden=false;
  import("./console-ui.js").then(module=>module.mountConsoleUI(game)).catch(()=>{
    document.getElementById("play-button").disabled=false;
    audioStatus.textContent="Account menu unavailable. Try playing offline or reload.";
  });
}
const wiki=installRpgWiki(game);
game.combatLoadoutUI=mountCombatLoadoutUI(game);
game.quickWheel=installQuickWheel(game,{openWiki:view=>wiki.show(null,view),openCombat:view=>game.combatLoadoutUI.open(view)});

function volume(value, fallback) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value))) : fallback;
}

function loadSettings() {
  const defaults = {
    motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    lighting: "day", musicVolume: 55, soundVolume: 70, ambienceVolume: 45
  };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    return {
      motion: typeof saved.motion === "boolean" ? saved.motion : defaults.motion,
      lighting: saved.lighting === "evening" ? "evening" : "day",
      musicVolume: volume(saved.musicVolume, defaults.musicVolume),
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
  soundInput.value = settings.soundVolume;
  document.getElementById("music-volume-value").textContent = settings.musicVolume + "%";
  document.getElementById("sound-volume-value").textContent = settings.soundVolume + "%";
  ambienceInput.value=settings.ambienceVolume;
  document.getElementById("ambience-volume-value").textContent=settings.ambienceVolume+"%";
  audio.setVolumes(settings.musicVolume / 100, settings.soundVolume / 100,settings.ambienceVolume/100);
}

function saveSettings() {
  const settings = {
    motion: motionInput.checked, lighting: lightingInput.value,
    musicVolume: Number(musicInput.value), soundVolume: Number(soundInput.value), ambienceVolume: Number(ambienceInput.value)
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

document.getElementById("play-button").addEventListener("click", () => game.enter());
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
soundInput.addEventListener("change", () => audio.playEffect("select"));
document.addEventListener("visibilitychange", () => {
  audio.setHidden(document.hidden);
  if (!document.hidden) activateAudio();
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
try{if(!game.consoleBuild&&sessionStorage.getItem(TEST_REENTER_KEY)==="1"){sessionStorage.removeItem(TEST_REENTER_KEY);void game.enter();}}catch{}
