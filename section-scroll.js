// Change sections only at the corresponding edge of the current page.
export function sectionScroll(main, nav, names, reduced) {
  let pending = "",
    blockedUntil = 0,
    lastWheel = -Infinity,
    lastDelta = 0,
    queued;
  let travel = 0,
    consumed = false,
    touch = null;
  const active = () => {
    const el = main.lastElementChild;
    if (
      !el ||
      pending ||
      nav.classList.contains("expanded") ||
      !el.matches(".home.ready,.about,.works,.contacts")
    )
      return null;
    return el;
  };
  const edge = (el, direction, top = el.scrollTop) => {
    if (direction < 0) return !el.matches(".home") && top <= 4;
    if (!direction || el.matches(".contacts")) return false;
    // Desktop previews can extend past the viewport, even when hidden.
    if (el.matches(".home") && !el.querySelector(".endlinks")) return true;
    return el.scrollHeight - el.clientHeight - top <= 4;
  };
  // Keep the latest deliberate input during a slide instead of discarding it.
  function advance(el, direction) {
    clearTimeout(queued);
    const delay = blockedUntil - performance.now();
    if (delay > 0) {
      queued = setTimeout(() => {
        if (active() === el && edge(el, direction, position(el)))
          advance(el, direction);
      }, Math.ceil(delay));
      return;
    }
    const i = names.findIndex((name) =>
      el.classList.contains(name.toLowerCase()),
    );
    pending = names[i + direction].toLowerCase();
    location.hash = pending;
  }
  // Lenis eases toward the requested position. A second gesture can arrive
  // before the last few pixels have actually been painted.
  function position(el) {
    return el.smooth?.isScrolling === "smooth"
      ? el.smooth.targetScroll
      : el.scrollTop;
  }
  window.addEventListener(
    "wheel",
    (e) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        !e.deltaY ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
      )
        return;
      const el = active();
      if (!el || e.target.closest("textarea,input,select,[contenteditable]"))
        return;
      const thread = e.target.closest(".thread");
      if (thread && (e.deltaY > 0 || thread.scrollTop > 2)) return;
      const dy =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      const now = performance.now(),
        gap = now - lastWheel,
        direction = Math.sign(dy);
      // A reversal or a renewed push is distinct from decaying trackpad inertia.
      const fresh =
        gap > 105 ||
        (dy === lastDelta && Math.abs(dy) >= 32 && gap >= 42) ||
        direction !== Math.sign(lastDelta) ||
        (Math.abs(dy) >= 9 &&
          Math.abs(dy) > Math.abs(lastDelta) * 1.7 &&
          gap > 12);
      const decaying = !fresh && Math.abs(dy) < Math.abs(lastDelta);
      lastDelta = dy;
      lastWheel = now;
      if (now < blockedUntil && !edge(el, direction, position(el))) {
        e.preventDefault(); e.stopPropagation(); consumed = true; return;
      }
      if (fresh) {
        consumed = false;
        travel = 0;
      }
      e.preventDefault();
      e.stopPropagation();
      if (consumed) return;
      const top = position(el);
      if (!edge(el, direction, top)) {
        clearTimeout(queued);
        travel = 0;
        // Identical response over content, portrait and header.
        if (el.smooth) el.smooth.scrollTo(top + dy, { programmatic: false });
        else el.scrollTop = top + dy;
        return;
      }
      if (decaying && !edge(el, direction)) return;
      travel += dy;
      if (Math.abs(travel) >= 6) {
        consumed = true;
        advance(el, direction);
      }
    },
    { capture: true, passive: false },
  );

  window.addEventListener(
    "touchstart",
    (e) => {
      touch = null;
      const el = active();
      if (
        !el ||
        e.touches.length !== 1 ||
        e.target.closest(".file,textarea,input,nav")
      )
        return;
      const { clientX: x, clientY: y } = e.touches[0];
      touch = {
        el,
        x,
        y,
        forward: edge(el, 1),
        backward: edge(el, -1) && !(e.target.closest(".thread")?.scrollTop > 2),
        top: el.scrollTop,
        sliding: performance.now() < blockedUntil,
        overlay: !el.contains(e.target),
      };
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      if (!touch || e.touches.length !== 1) return;
      if (touch.sliding && touch.el.matches(".about")) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (!touch.overlay) return;
      const dy = touch.y - e.touches[0].clientY;
      if (Math.abs(dy) > Math.abs(touch.x - e.touches[0].clientX))
        touch.el.scrollTop = touch.top + dy;
    },
    { passive: false },
  );
  window.addEventListener("touchcancel", () => {
    touch = null;
  });
  window.addEventListener(
    "touchend",
    (e) => {
      const start = touch;
      touch = null;
      if (!start || start.el !== active()) return;
      const dy = start.y - e.changedTouches[0].clientY;
      if (
        (dy > 0 ? start.forward : start.backward) &&
        edge(start.el, Math.sign(dy)) &&
        Math.abs(dy) >= 32 &&
        Math.abs(dy) > Math.abs(start.x - e.changedTouches[0].clientX) * 1.25
      )
        advance(start.el, Math.sign(dy));
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.altKey ||
      (e.shiftKey && e.key !== " ") ||
      e.ctrlKey ||
      e.metaKey ||
      !["PageDown", "PageUp", "ArrowDown", "ArrowUp", " "].includes(e.key) ||
      e.target.closest("input,textarea,button,select,[contenteditable]")
    )
      return;
    const el = active();
    if (!el) return;
    e.preventDefault();
    const direction = e.key.endsWith("Up") || e.shiftKey ? -1 : 1;
    if (edge(el, direction)) advance(el, direction);
    else
      el.scrollBy(
        0,
        direction * (e.key.startsWith("Arrow") ? 48 : el.clientHeight * 0.85),
      );
  });
  return (key) => {
    const fromScroll = pending !== "" && pending === key;
    clearTimeout(queued);
    consumed = true;
    pending = "";
    touch = null;
    travel = 0;
    blockedUntil = performance.now() + (reduced ? 0 : 520);
    return fromScroll;
  };
}
