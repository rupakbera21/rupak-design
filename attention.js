// One short glance at a time, on the same clock as the portrait.
// Keep geometry local to the visible section. No text or message data is needed.
let cue,
  lastPointer = -Infinity;
const clamp = (x) => Math.min(1, Math.max(0, x));
function ease(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
function clear() {
  cue = null;
}
document.addEventListener("visibilitychange", clear);
window.addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType === "touch") return;
    lastPointer = performance.now();
    if (cue?.kind === "intro") clear();
  },
  { passive: true },
);

function start(kind, section, target, duration) {
  if (!section?.isConnected || section.inert || document.hidden) return;
  const now = performance.now();
  if (cue?.kind !== kind || cue.section !== section || now >= cue.until)
    cue = { kind, section, begin: now, beat: now };
  cue.target = target;
  cue.until = now + duration;
  return cue;
}
export function readIntro(section, letter) {
  if (
    (cue?.kind === "title" &&
      cue.section === section &&
      cue.until > performance.now()) ||
    performance.now() - lastPointer < 950
  )
    return;
  start("intro", section, letter, 440);
}
export function readTitle(button) {
  if (!button) {
    if (cue?.kind === "title") clear();
    return;
  }
  clear();
  start(
    "title",
    button.closest(".home"),
    button.querySelector(".caption"),
    1140,
  );
}
export function readRow(section, row, delta) {
  const state = start("row", section, row, 690);
  if (!state) return;
  state.delta = delta;
  // Keep the existing CSS spread. Add one small recoil as the words
  // pass the cheek, with the second half following the gaze.
  if (Math.abs(delta) > 0.28 || state.touched === row) return;
  const now = performance.now();
  if (now - (state.hit ?? -Infinity) < 460) return;
  state.hit = now;
  state.touched = row;
  const distance = Math.min(6, section.clientWidth * 0.005);
  for (const [i, word] of Array.from(row.children).entries()) {
    const dx = (i ? 1 : -1) * distance;
    word.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(" + dx + "px)", offset: 0.34 },
        { transform: "translateX(0)" },
      ],
      { duration: 390, delay: i * 95, easing: "cubic-bezier(.22,.68,.35,1)" },
    );
  }
}
export function writing(section, field) {
  const state = start("typing", section, field, 1140);
  if (state && performance.now() - state.beat > 320) {
    state.beat = performance.now();
    state.step = ((state.step || 0) + 1) % 4;
  }
}
export function delivered(section, message) {
  start("sent", section, message, 1270);
}
export function attention(ms, box) {
  if (!cue) return;
  const { kind, section, target, until, begin } = cue;
  if (
    ms >= until ||
    !target?.isConnected ||
    section.inert ||
    section.parentElement?.lastElementChild !== section ||
    document.hidden
  ) {
    clear();
    return;
  }
  const age = ms - begin;
  const sent = kind === "sent";
  const typing = kind === "typing";
  const weight = ease((age - 35) / 135) * ease((until - ms) / 240);
  let x,
    y,
    brow = 0,
    smile = 0,
    blink = 0;
  if (kind === "row") {
    // Read the two halves in order, even when a fast scroll skips rows.
    x = -0.73 + 1.46 * ease((age - 235) / 135);
    y = Math.max(-0.66, Math.min(0.66, cue.delta * 0.86));
    brow = 0.085;
  } else {
    if (
      !cue.point ||
      cue.measured !== target ||
      (kind === "title" && age < 330) ||
      (typing && cue.measuredBeat !== cue.beat)
    ) {
      const r = target.getBoundingClientRect();
      const f = box.getBoundingClientRect();
      const dx =
        r.left +
        r.width * (kind === "title" ? 0.24 : 0.5) -
        f.left -
        f.width * 0.5;
      const dy = r.top + r.height * 0.5 - f.top - f.height * 0.61;
      const distance = Math.max(70, Math.hypot(dx, dy));
      cue.point = { x: dx / distance, y: dy / distance };
      cue.measured = target;
      cue.measuredBeat = cue.beat;
    }
    ({ x, y } = cue.point);
    if (kind === "title") {
      x = Math.max(
        -1,
        Math.min(1, x * 0.86 + 0.26 * ease((age - 270) / 160) - 0.13),
      );
    } else if (typing) {
      x = Math.min(0.93, x * 0.68 + 0.085 * (cue.step || 0));
      y = Math.max(0.68, y);
      smile = 0.12;
    } else if (sent) {
      // Follow the outgoing bubble, then look up with a brief smile.
      y += (1 - y) * (1 - ease(age / 470));
      const back = ease((age - 480) / 285);
      x *= 1 - back;
      y *= 1 - back;
      smile = 0.42 * ease((age - 160) / 320);
      blink = ease((age - 415) / 82) * (1 - ease((age - 510) / 138));
    }
  }
  return { x, y, weight, brow: brow * weight, smile: smile * weight, blink };
}
