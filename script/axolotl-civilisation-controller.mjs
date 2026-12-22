const actions = {0:"activate", 1:"back", 4:"previousTab", 5:"nextTab"};
const directions = [[12,"up"],[13,"down"],[14,"left"],[15,"right"]];

export function createPadReader() {
  let previous = new Set(), direction = null, repeatAt = 0;
  return (pad, time) => {
    if (!pad) { previous.clear(); direction = null; return null; }
    const pressed = new Set(Object.keys(actions).filter(id => pad.buttons[id]?.pressed));
    const edge = [...pressed].find(id => !previous.has(id));
    previous = pressed;
    const [x = 0, y = 0] = pad.axes || [];
    const next = directions.find(([id]) => pad.buttons[id]?.pressed)?.[1]
      ?? (Math.abs(x) >= Math.abs(y) && Math.abs(x) > .55 ? (x < 0 ? "left" : "right")
        : Math.abs(y) > .55 ? (y < 0 ? "up" : "down") : null);
    let move = null;
    if (next !== direction) {
      direction = next;
      move = next;
      repeatAt = time + 340;
    } else if (next && time >= repeatAt) {
      move = next;
      repeatAt = time + 120;
    }
    return edge === undefined ? move : actions[edge];
  };
}

export function directionalTarget(source, options, direction) {
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "left" || direction === "up" ? -1 : 1;
  const center = rect => [rect.left + rect.width / 2, rect.top + rect.height / 2];
  const [sx, sy] = center(source);
  let best = null, score = Infinity;
  for (const [item, rect] of options) {
    const [x, y] = center(rect);
    const forward = sign * (horizontal ? x - sx : y - sy);
    const cross = Math.abs(horizontal ? y - sy : x - sx);
    if (forward < 3 || (horizontal && cross > Math.max(24, forward * 2))) continue;
    const distance = horizontal ? forward + cross * 3 : forward * 2 + cross * 1.25;
    if (distance < score) { best = item; score = distance; }
  }
  return best;
}

export function mountController(root) {
  if (!navigator.getGamepads) return;
  const document = root.ownerDocument;
  const worldNav = root.id==="civilisation" ? document.querySelector("[data-civ-world-header] [data-civ-world]") : null;
  const worldScope = worldNav ?? root;
  const belongs = el => root.contains(el) || !!worldNav?.contains(el);
  const hint = root.querySelector("[data-controller-hint]");
  let read = createPadReader(), previousIndex = null, lastFocused = null, lastFrame = 0;
  const trees = [...root.querySelectorAll("[data-tech-viewport]")];
  const focus = el => {
    if (!el) return;
    lastFocused = el;
    el.focus({preventScroll:true});
    el.scrollIntoView({block:"nearest",inline:"nearest"});
  };
  const leaveController = () => { delete root.dataset.controller; };
  root.addEventListener("pointerdown", leaveController);
  worldNav?.addEventListener("pointerdown",leaveController);
  root.addEventListener("keydown", event => { if (event.isTrusted) leaveController(); });
  let idleTimer=null,frameId=null;
  function schedule(hot){
    if(frameId!==null||idleTimer!==null||document.hidden)return;
    if(hot)frameId=requestAnimationFrame(frame);
    else idleTimer=setTimeout(()=>{idleTimer=null;schedule(true);},900);
  }
  const wake=()=>{clearTimeout(idleTimer);idleTimer=null;schedule(true);};
  document.defaultView?.addEventListener("gamepadconnected",wake);
  document.defaultView?.addEventListener("focus",wake);
  document.addEventListener("visibilitychange",wake);
  function frame(time) {
    frameId=null;
    const seconds = Math.min(50, Math.max(0,time - lastFrame)) / 1000;
    lastFrame = time;
    if (document.hidden || !document.hasFocus()) {
      read(null, time);
      previousIndex = null;
      return;
    }
    let pads;
    try { pads = navigator.getGamepads(); } catch { schedule(false);return; }
    const pad = [...pads].find(device => device?.connected && device.mapping === "standard");
    if (!pad) {
      read(null, time);
      previousIndex = null;
      if (hint) hint.hidden = true;
      leaveController();
      schedule(false);return;
    }
    schedule(true);
    if (pad.index !== previousIndex) {
      previousIndex = pad.index;
      read = createPadReader();
      // Show the hint after the browser recognizes a connected pad.
      if (hint) hint.hidden = false;
    }
    const active = document.activeElement;
    const tree = trees.find(view => view.getClientRects().length);
    const panTree = tree && (tree.contains(active) || ["tech-tab","economy-tree-tab","military-tree-tab"].includes(active?.id));
    if (panTree) {
      const [x=0,y=0] = pad.axes;
      if (Math.abs(x) > .2) tree.scrollLeft += Math.sign(x) * Math.ceil(Math.abs(x) * 580 * seconds);
      if (Math.abs(y) > .2) tree.scrollTop += Math.sign(y) * Math.ceil(Math.abs(y) * 580 * seconds);
    }
    const action = read(panTree ? {buttons:pad.buttons,axes:[]} : pad, time);
    if (!action) return;
    if (!belongs(active) && active?.matches("a, button, input, select, textarea, [contenteditable], [tabindex]")) return;
    root.dataset.controller = "";
    const popup=root.querySelector(".civ-map-tile-popup:not([hidden])");
    const modal=root.querySelector("dialog[open]")??popup;
    const worldView = root.dataset.civWorldView ?? "city";
    const worldTab = worldScope.querySelector("[data-civ-view][aria-selected=true]");
    const tab = worldView !== "city" || active?.hasAttribute("data-civ-view") ? worldTab : root.querySelector('.civ-tabs [role="tab"][aria-selected="true"]');
    const radioPanel=active?.closest("#civ-radio-panel:not([hidden])");
    if(radioPanel&&!modal){
      if(action==="back"){root.querySelector("[data-radio-close]")?.click();return;}
      if(action==="up"||action==="down"){
        const controls=[...radioPanel.querySelectorAll("select,button,input[type=range]")].filter(element=>!element.disabled&&element.getClientRects().length);
        const i=controls.indexOf(active);if(controls.length)focus(controls[(i+(action==="up"?-1:1)+controls.length)%controls.length]);
        return;
      }
    }
    if (action === "back") {
      if(modal){if(modal===popup)popup.querySelector(".civ-map-tile-close")?.click();else modal.close();return;}
      if(worldView !== "city"){const city=worldScope.querySelector("[data-civ-view=city]");city?.click();focus(city);return;}
      const panel = active?.closest(".civ-subpanel");
      const back=root.querySelector("[data-shop-back]");
      if(back&&!tab){focus(back);back.click();return;}
      focus((panel && root.querySelector("#" + panel.getAttribute("aria-labelledby"))) || tab);
      return;
    }
    if (action === "previousTab" || action === "nextTab") {
      if(modal)return;
      const tabs = tab===worldTab && worldTab ? [...worldScope.querySelectorAll("[data-civ-view]")] : [...root.querySelectorAll('.civ-tabs [role="tab"]')];
      if(!tabs.length)return;
      const index = tabs.indexOf(tab);
      const target = tabs[(index + (action === "nextTab" ? 1 : -1) + tabs.length) % tabs.length];
      target?.click();
      focus(target);
      return;
    }
    const controls = [...(modal||root).querySelectorAll('button, a[data-civ-nav], input[type="range"], input[type="number"], select:is([data-radio-station],[data-training-destination],[data-fort-type],[data-hospital-unit],[data-dungeon-commander],[data-infinity-commander],[data-attack-commander],[data-hero-assignment])')]
      .filter(el => !el.disabled && el.getClientRects().length);
    if(worldNav && !modal)controls.push(...worldNav.querySelectorAll("button:not(:disabled)"));
    if (!controls.includes(active)) {
      if (lastFocused && belongs(lastFocused) && lastFocused.getClientRects().length && action !== "activate") {
        const options = controls.map(el => [el, el.getBoundingClientRect()]);
        focus(directionalTarget(lastFocused.getBoundingClientRect(), options, action) ?? tab);
      } else focus((modal?null:tab) ?? controls[0]);
      return;
    }
    lastFocused = active;
    if (active.localName === "select" && (action === "left" || action === "right")) {
      const options=[...active.options].filter(option=>!option.disabled);
      const index=options.findIndex(option=>option.value===active.value);
      const next=options[(index+(action==="right"?1:-1)+options.length)%options.length];
      if(next&&next.value!==active.value){
        active.value=next.value;
        active.dispatchEvent(new Event("change",{bubbles:true}));
      }
      return;
    }
    if ((active.type === "range" || active.type === "number") && (action === "left" || action === "right")) {
      const before = active.value;
      if (action === "left") active.stepDown();
      else active.stepUp();
      if (active.value !== before) active.dispatchEvent(new Event("input", {bubbles:true}));
      return;
    }
    if (action === "activate") {
      if (active.type !== "range" && active.type !== "number" && active.getAttribute("aria-disabled") !== "true") active.click();
      return;
    }
    const options = controls.filter(el => el !== active).map(el => [el, el.getBoundingClientRect()]);
    focus(directionalTarget(active.getBoundingClientRect(), options, action));
  }
  schedule(true);
}
