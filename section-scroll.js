// Advance only on a new downward gesture at the end of a portfolio section.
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
      !el.matches(".home.ready,.about,.works")
    )
      return null;
    return el;
  };
  const atEnd = (el) => {
    // Desktop previews can extend past the viewport, even when hidden.
    if (el.matches(".home") && !el.querySelector(".endlinks")) return true;
    return el.scrollHeight - el.clientHeight - el.scrollTop <= 2;
  };
  function advance(el) {
    const i = names.findIndex((name) =>
      el.classList.contains(name.toLowerCase()),
    );
    pending = names[i + 1].toLowerCase();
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
      if (!el) return;
      if (now < blockedUntil || consumed) {
        consumed = true;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const dy =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1);
      if (dy <= 0 || !atEnd(el)) {
        travel = 0;
        // The portrait and header are siblings of the scroll container.
        if (!el.contains(e.target)) {
          e.preventDefault();
          if (el.smooth) el.smooth.scrollTo(el.smooth.targetScroll + dy);
          else el.scrollTop += dy;
        }
        return;
      }
      travel += dy;
      if (travel >= 36) {
        consumed = true;
        e.preventDefault();
        e.stopPropagation();
        advance(el);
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
        end: atEnd(el),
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
      if (!start?.end || start.el !== active() || !atEnd(start.el)) return;
      const dy = start.y - e.changedTouches[0].clientY;
      if (
        dy >= 48 &&
        dy > Math.abs(start.x - e.changedTouches[0].clientX) * 1.25
      )
        advance(start.el);
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      e.repeat ||
      e.altKey ||
      e.shiftKey ||
      e.ctrlKey ||
      e.metaKey ||
      !["PageDown", "ArrowDown", " "].includes(e.key) ||
      e.target.closest("input,textarea,button,select,[contenteditable]")
    )
      return;
    const el = active();
    if (!el || performance.now() < blockedUntil) return;
    e.preventDefault();
    if (atEnd(el)) advance(el);
    else el.scrollBy(0, e.key === "ArrowDown" ? 48 : el.clientHeight * 0.85);
  });
  return (key) => {
    const fromScroll = pending !== "" && pending === key;
    pending = "";
    touch = null;
    travel = 0;
    blockedUntil = performance.now() + (reduced ? 100 : 600);
    return fromScroll;
  };
}
