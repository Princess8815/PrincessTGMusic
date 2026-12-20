import {TECH,techRequirements,requiredAcademyLevel,researchFacilityRequirement} from "./axolotl-civilisation-tech.mjs?v=classic-parity-1";
export function researchPrerequisites(id,state=null){
  if(!Object.hasOwn(TECH,id))return "";
  const facility=researchFacilityRequirement(state,id);
  return "Requires "+["Academy Lv "+Math.max(1,requiredAcademyLevel(state,id)),
    ...(facility?[facility.label+" Lv "+facility.level]:[]),
    ...Object.entries(techRequirements(id,state)).map(([key,n])=>TECH[key].label+" Lv "+n)].join(" · ");
}
export function mountResearchPrerequisites(root,getState=()=>null){
  const note=root.querySelector("[data-research-prerequisites]");
  if(!note)return;
  function update(event){
    const id=event.target?.closest?.("[data-tech]")?.dataset.tech;
    const requirements=researchPrerequisites(id,getState());
    if(requirements)note.textContent=TECH[id].label+": "+requirements+".";
  }
  const panel=note.closest("dialog")??root;
  panel.addEventListener("focusin",update);
  panel.addEventListener("pointerover",update);
  panel.addEventListener("pointerup",event=>{if(event.pointerType==="touch")update(event);});
  panel.addEventListener("click",update);
}
export function mountResearchTree(root) {
  const viewport = root.querySelector?.("[data-tech-viewport]");
  if (!viewport) return {update() {}};
  const tooltip = viewport.closest(".civ-tree-frame").querySelector("[data-tree-tooltip]");
  let mouseFocused = null;
  let hover = null, focused = null, pointer = null, suppressed = false, centered = false;
  const nodeFor = target => target?.closest?.("[data-tech]");
  const update = () => {
    const active = viewport.ownerDocument.activeElement;
    const keyboardNode = viewport.contains(active) && active !== mouseFocused ? nodeFor(active) : null;
    const node = pointer?.dragging ? null : hover || focused || keyboardNode;
    if (!node || !viewport.getClientRects().length) {
      tooltip.hidden = true;
      return;
    }
    const area = viewport.getBoundingClientRect(), card = node.getBoundingClientRect();
    if (card.right <= area.left || card.left >= area.right || card.bottom <= area.top || card.top >= area.bottom) {
      tooltip.hidden = true;
      return;
    }
    tooltip.querySelector("strong").textContent = node.querySelector("[data-tech-label]").textContent;
    tooltip.querySelector("span").textContent = node.querySelector("[data-tech-info]").textContent;
    tooltip.hidden = false;
    const width = tooltip.offsetWidth, height = tooltip.offsetHeight;
    tooltip.style.left = Math.max(4, Math.min(area.width - width - 4, card.left - area.left + (card.width - width) / 2)) + "px";
    const below = card.bottom - area.top + 9;
    tooltip.style.top = Math.max(4, below + height <= area.height ? below : card.top - area.top - height - 9) + "px";
  };
  function center() {
    if (!centered && viewport.clientWidth && viewport.clientHeight) {
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = 0;
      centered = true;
    }
    update();
  }
  (viewport.closest("[aria-labelledby]")?.getAttribute("aria-labelledby") ? viewport.ownerDocument.getElementById(viewport.closest("[aria-labelledby]").getAttribute("aria-labelledby")) : null)?.addEventListener("click", center);
  viewport.ownerDocument.getElementById("tech-tab")?.addEventListener("click", center);
  viewport.addEventListener("focusin", event => { focused = pointer?.kind === "mouse" ? null : nodeFor(event.target); center(); });
  viewport.addEventListener("focusout", () => { focused = null; mouseFocused = null; queueMicrotask(update); });
  viewport.addEventListener("pointerover", event => { if (event.pointerType !== "touch") { hover = nodeFor(event.target); update(); } });
  viewport.addEventListener("pointerout", event => { if (event.pointerType !== "touch") { hover = nodeFor(event.relatedTarget); update(); } });
  viewport.addEventListener("scroll", update, {passive:true});
  viewport.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") { focused = null; mouseFocused = nodeFor(event.target); }
    if (event.button !== 0 || !event.isPrimary || pointer) return;
    suppressed = false;
    pointer = {id:event.pointerId, x:event.clientX, y:event.clientY,
      left:viewport.scrollLeft, top:viewport.scrollTop, dragging:false, kind:event.pointerType};
  });
  viewport.addEventListener("pointermove", event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (!pointer.dragging && Math.hypot(dx,dy) >= 7) {
      pointer.dragging = true;
      suppressed = true;
      hover = null;
      viewport.setPointerCapture(event.pointerId);
      viewport.dataset.dragging = "";
    }
    if (!pointer.dragging) return;
    viewport.scrollLeft = pointer.left - dx;
    viewport.scrollTop = pointer.top - dy;
    update();
  });
  function release(event) {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (event.type === "pointerup" && pointer.kind === "touch" && !pointer.dragging) {
      const node = nodeFor(event.target);
      // First touch previews a new tech, but an active job opens its speedups immediately.
      if (node && node.dataset.inProgress !== "true" && focused !== node) {
        suppressed = true;
        node.focus({preventScroll:true});
        focused = node;
      }
    }
    pointer = null;
    delete viewport.dataset.dragging;
    update();
  }
  viewport.addEventListener("pointerleave", event => { if (pointer && !pointer.dragging) release(event); });
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  viewport.addEventListener("click", event => {
    if (suppressed && event.detail !== 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressed = false;
    }
  }, true);
  viewport.addEventListener("keydown", () => { mouseFocused = null; update(); });
  if (globalThis.ResizeObserver) new ResizeObserver(center).observe(viewport);
  return {update};
}

const glyphs = {
  homeExtensions:"🪚", upperStories:"🪜", bigHouse:"🏘️", irrigation:"💧", milling:"🪵", stoneDressing:"🪨", oreRefining:"🔥",
  stockpile:"▤", construction:"⚒", musterGrounds:"⚑", garrisonNetwork:"▥", militaryScience:"⚔",
  militaryTradition:"★", ironWorking:"⬡", archery:"➶", horsebackRiding:"♞", compass:"✥",
  medicine:"✚", machinery:"⚙", engineering:"♜", fortifications:"▥", metalCasting:"♨", informatics:"◉", privateering:"☸", logistics:"▦"
};
export function buildExtraTrees(root, tech, requirements) {
  const doc = root.ownerDocument, svgNs = "http://www.w3.org/2000/svg";
  if (!doc?.createElement) return;
  function node(id) {
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "civ-tech-node ptg-theme-exempt";
    button.dataset.tech = id;
    button.setAttribute("aria-labelledby","tech-label-"+id);
    button.setAttribute("aria-describedby","tech-info-"+id);
    button.setAttribute("aria-disabled","true");
    const icon = doc.createElement("span");
    icon.textContent = glyphs[id]; icon.className = "civ-tech-symbol"; icon.setAttribute("aria-hidden","true");
    const level = doc.createElement("small");
    level.dataset.techRank = id; level.setAttribute("aria-hidden","true");
    const label = doc.createElement("strong"), info = doc.createElement("span");
    label.className = info.className = "civ-sr-only";
    label.id = "tech-label-"+id; label.dataset.techLabel = id;
    info.id = "tech-info-"+id; info.dataset.techInfo = id;
    button.append(icon,level,label,info);
    return button;
  }
  const housing = root.querySelector("[data-housing-research]");
  if(housing) for (const id of ["homeExtensions","upperStories","bigHouse"]) {
    const branch = doc.createElement("div"); branch.className = "civ-housing-branch";
    branch.append(node(id)); housing.append(branch);
  }
  const resources = root.querySelector("[data-resource-research]");
  if(resources) {
    const heading = doc.createElement("span"); heading.textContent = "Resource specializations";
    resources.append(heading,...["irrigation","milling","stoneDressing","oreRefining"].map(node));
  }
  const economy = root.querySelector("[data-extra-economy-tree]");
  if (economy) {
    const heading = doc.createElement("span");
    heading.textContent = "Advanced economy";
    economy.append(heading,node("stockpile"),node("construction"));
  }
  const military = root.querySelector("[data-military-tree]");
  if (!military) return;
  const rows = [
    ["engineering","militaryScience","militaryTradition","ironWorking","metalCasting","informatics","logistics"],
    ["fortifications","compass","archery","horsebackRiding","machinery","privateering","medicine"],
    []
  ];
  const columns = [1,2,3,4,5,6,7];
  const positions = Object.fromEntries(rows.flatMap((row,y)=>row.map((id,x)=>[id,{x:columns[x] - 0.5,y:y+0.5}])));
  positions.militaryTradition = {x:1.5,y:2.5};
  positions.engineering = {x:4.5,y:2.5};
  positions.fortifications = {x:5.5,y:2.5};
  const lines = doc.createElementNS(svgNs,"svg");
  lines.setAttribute("viewBox","0 0 700 300");
  lines.setAttribute("preserveAspectRatio","none");
  lines.setAttribute("aria-hidden","true");
  for (const [id,point] of Object.entries(positions)) for(const parent of Object.keys(requirements(id))) {
    if (!positions[parent]) continue;
    const p=positions[parent];
    const path=doc.createElementNS(svgNs,"path");
    const x=p.x*100,y=p.y*100,X=point.x*100,Y=point.y*100;
    path.setAttribute("d", "M"+x+","+y+" V"+((y+Y)/2)+" H"+X+" V"+Y);
    path.setAttribute("vector-effect","non-scaling-stroke");
    lines.append(path);
  }
  military.append(lines);
  for (const [id,point] of Object.entries(positions)) {
    const button=node(id);
    button.style.left=(point.x/7*100)+"%"; button.style.top=(point.y/3*100)+"%";
    if (tech[id].tree !== "military") continue;
    military.append(button);
  }
}
