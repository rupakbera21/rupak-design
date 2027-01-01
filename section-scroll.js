// Change sections only at the corresponding edge of the current page.
export function sectionScroll(main, nav, names, reduced) {
  let pending = "",
    blockedUntil = 0,
    lastWheel = -Infinity;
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
  const edge = (el, direction) => {
    if (direction < 0) return !el.matches(".home") && el.scrollTop <= 2;
    if (!direction || el.matches(".contacts")) return false;
    // Desktop previews can extend past the viewport, even when hidden.
    if (el.matches(".home") && !el.querySelector(".endlinks")) return true;
    return el.scrollHeight - el.clientHeight - el.scrollTop <= 2;
  };
  function advance(el, direction) {
    const i = names.findIndex((name) =>
      el.classList.contains(name.toLowerCase()),
    );
    pending = names[i + direction].toLowerCase();
    location.hash = pending;
  }
  window.addEventListener(
    "wheel",
    (e) => {
      const now = performance.now();
      if (now - lastWheel > 170) {
        travel = 0;
        consumed = false;
      }
      lastWheel = now;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
      )
        return;
      const el = active();
      if (!el || e.target.closest("textarea,input")) return;
      const thread = e.target.closest(".thread");
      if (thread && (e.deltaY > 0 || thread.scrollTop > 2)) return;
      if (now < blockedUntil || consumed) {
        consumed = true;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const dy =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      const direction = Math.sign(dy);
      if (!edge(el, direction)) {
        travel = 0;
        // The portrait and header are siblings of the scroll container.
        if (!el.contains(e.target)) {
          e.preventDefault();
          if (el.smooth) el.smooth.scrollTo(el.smooth.targetScroll + dy);
          else el.scrollTop += dy;
        }
        return;
      }
      travel = Math.sign(travel) === direction ? travel + dy : dy;
      if (Math.abs(travel) >= 36) {
        consumed = true;
        e.preventDefault();
        e.stopPropagation();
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
        performance.now() < blockedUntil ||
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
        overlay: !el.contains(e.target),
      };
    },
    { passive: true },
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      if (!touch || !touch.overlay || e.touches.length !== 1) return;
      const dy = touch.y - e.touches[0].clientY;
      if (Math.abs(dy) > Math.abs(touch.x - e.touches[0].clientX))
        touch.el.scrollTop = touch.top + dy;
    },
    { passive: true },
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
        Math.abs(dy) >= 48 &&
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
    if (!el || performance.now() < blockedUntil) return;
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
    pending = "";
    touch = null;
    travel = 0;
    blockedUntil = performance.now() + (reduced ? 100 : 520);
    return fromScroll;
  };
}
