export const WILLOWFIN_VOICE_CHAPTERS = Object.freeze({
  arrival: "Arrival",
  farming: "Farming",
  smithing: "Mining and smithing",
  "old-fin": "Old Fin and fishing",
  "cooking-archery": "Cooking and archery",
});

const controls = Object.freeze({
  keyboard: "Keyboard and mouse",
  xbox: "Xbox controller",
  playstation: "PlayStation controller",
  touch: "Touch controls",
});
const instances = new WeakMap();
const defaultAssetBase = new URL("../assets/tutorial/", import.meta.url);

export function willowfinVoiceFile(chapter, inputMode = "keyboard") {
  if (chapter === "controls") {
    const mode = Object.hasOwn(controls, inputMode) ? inputMode : "keyboard";
    return "willowfin-" + mode + "-controls.mp3";
  }
  return Object.hasOwn(WILLOWFIN_VOICE_CHAPTERS, chapter) ? "willowfin-" + chapter + "-guide.mp3" : null;
}

export function mountWillowfinVoiceGuide(container, game, options = {}) {
  if (instances.has(container)) return instances.get(container);
  const doc = container.ownerDocument;
  const dialog = container.closest?.("dialog");
  const view = doc.defaultView;
  const base = new URL(options.assetBase || defaultAssetBase, doc.baseURI);
  const panel = doc.createElement("div");
  panel.className = "willowfin-voice-guide";
  const chapter = doc.createElement("select");
  chapter.setAttribute("aria-label", "Spoken tutorial chapter");
  const available = { ...WILLOWFIN_VOICE_CHAPTERS, controls: "Controls" };
  for (const [id, title] of Object.entries(available)) {
    const option = doc.createElement("option");
    option.value = id;
    option.textContent = title;
    chapter.append(option);
  }
  chapter.value = willowfinVoiceFile(options.chapter) ? options.chapter : "arrival";
  const play = doc.createElement("button");
  play.type = "button";
  play.textContent = "Play guide";
  const stopButton = doc.createElement("button");
  stopButton.type = "button";
  stopButton.textContent = "Stop guide";
  const audio = doc.createElement("audio");
  audio.controls = true;
  audio.preload = "none";
  audio.hidden = true;
  audio.setAttribute("aria-label", "Spoken Willowfin guide player");
  const status = doc.createElement("span");
  status.setAttribute("role", "status");
  panel.append(chapter, play, stopButton, audio, status);
  container.append(panel);

  let inputMode;
  let attempt = 0;
  let isDucked = false;
  const setDucked = (active) => {
    if (isDucked === active) return;
    isDucked = active;
    game?.audio?.setNarrationActive?.(active);
  };
  const setInputMode = (mode) => {
    const nextMode = Object.hasOwn(controls, mode) ? mode : "keyboard";
    if (inputMode !== undefined && inputMode !== nextMode && chapter.value === "controls" && !audio.hidden) stop();
    inputMode = nextMode;
    chapter.lastElementChild.textContent = "Controls (" + controls[inputMode] + ")";
  };
  setInputMode(options.inputMode);
  function stop() {
    attempt++;
    audio.pause();
    if (audio.hasAttribute("src")) audio.currentTime = 0;
    audio.hidden = true;
    status.textContent = "";
    setDucked(false);
  }
  function announceFailure() {
    setDucked(false);
    status.textContent = "Audio guide unavailable. You can still read the tutorial.";
  }
  async function start() {
    if (options.getInputMode) setInputMode(options.getInputMode());
    const request = ++attempt;
    const url = new URL(willowfinVoiceFile(chapter.value, inputMode), base).href;
    if (audio.src !== url) audio.src = url;
    audio.hidden = false;
    status.textContent = "";
    try {
      await audio.play();
    } catch {
      if (request === attempt) announceFailure();
    }
  }
  play.addEventListener("click", start);
  stopButton.addEventListener("click", stop);
  chapter.addEventListener("change", () => {
    const wasPlaying = !audio.hidden && !audio.paused && !audio.ended;
    stop();
    if (wasPlaying) void start();
  });
  audio.addEventListener("playing", () => {
    if (audio.hidden || audio.paused) {
      audio.pause();
      return;
    }
    status.textContent = "";
    setDucked(true);
  });
  for (const event of ["pause", "ended", "waiting", "stalled"]) {
    audio.addEventListener(event, () => setDucked(false));
  }
  audio.addEventListener("error", () => { if (!audio.hidden) announceFailure(); });
  dialog?.addEventListener("close", stop);

  const observer = view?.MutationObserver ? new view.MutationObserver(() => {
    if (!container.isConnected || !container.contains(panel)) destroy();
    else if (!audio.hidden && (container.closest?.("[hidden], [aria-hidden='true']") || options.isOpen?.() === false)) stop();
  }) : null;
  // Watch only the guide and its ancestors, not game HUD mutations each frame.
  if (observer) for (let element=container; element; element=element.parentElement) {
    observer.observe(element, {childList:true,attributes:true,attributeFilter:["hidden","aria-hidden","open","class","style"]});
    if (element===doc.documentElement) break;
  }
  function destroy() {
    stop();
    observer?.disconnect();
    dialog?.removeEventListener("close", stop);
    panel.remove();
    instances.delete(container);
  }
  const result = { stop, destroy, setInputMode, element: panel };
  instances.set(container, result);
  return result;
}