export function mountResearchTree(root) {
  const viewport = root.querySelector?.("[data-tech-viewport]");
  if (!viewport) return {update() {}};
  const tooltip = root.querySelector("[data-tree-tooltip]");
  let hover = null, focused = null, pointer = null, suppressed = false, centered = false;
  const nodeFor = target => target?.closest?.("[data-tech]");
  const update = () => {
    const node = pointer?.dragging ? null : hover || focused;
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
      viewport.scrollTop = 24;
      centered = true;
    }
    update();
  }
  root.querySelector("#tech-tab")?.addEventListener("click", center);
  viewport.addEventListener("focusin", event => { focused = nodeFor(event.target); center(); });
  viewport.addEventListener("focusout", event => { focused = nodeFor(event.relatedTarget); update(); });
  viewport.addEventListener("pointerover", event => { if (event.pointerType !== "touch") { hover = nodeFor(event.target); update(); } });
  viewport.addEventListener("pointerout", event => { if (event.pointerType !== "touch") { hover = nodeFor(event.relatedTarget); update(); } });
  viewport.addEventListener("scroll", update, {passive:true});
  viewport.addEventListener("pointerdown", event => {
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
  if (globalThis.ResizeObserver) new ResizeObserver(center).observe(viewport);
  return {update};
}
