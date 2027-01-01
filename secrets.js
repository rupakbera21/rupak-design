// Passive recognition: the original pixel brush owns capture and drawing.
export function secrets(box, canvas, resetActor) {
  let press,
    taps,
    scene,
    cooldown = 0,
    tilt;
  const eligible = () =>
    !document.hidden &&
    !box.matches(".mini,.away,.bio") &&
    document.querySelector("main > .home.ready:last-child:not([inert])");
  function cancel() {
    press = taps = scene = null;
    tilt?.cancel();
    tilt = null;
  }
  document.addEventListener("visibilitychange", cancel);
  window.addEventListener("blur", cancel);
  window.addEventListener("hashchange", cancel);
  function play(kind, side, now) {
    if (now < cooldown || !eligible()) return;
    resetActor(now);
    scene = { kind, side, start: now, fired: false };
    cooldown = now + 2300;
    taps = press = null;
  }
  function zone(x, y) {
    if (y > 0.325 && y < 0.487 && Math.abs(x - 0.5) < 0.19) return "brow";
    if (
      y > 0.65 &&
      y < 0.81 &&
      Math.abs(x - 0.5) > 0.115 &&
      Math.abs(x - 0.5) < 0.29
    )
      return x < 0.5 ? "left" : "right";
    if (y > 0.11 && y < 0.324 && Math.abs(x - 0.5) < 0.3) return "hair";
  }
  box.addEventListener(
    "pointerdown",
    (e) => {
      const now = performance.now();
      if (!e.isPrimary || e.button !== 0 || now < cooldown || !eligible()) {
        press = taps = null;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width,
        y = (e.clientY - rect.top) / rect.height;
      const part = zone(x, y);
      if (!part) {
        press = taps = null;
        return;
      }
      if (taps?.part !== part || now - taps.time > 525) taps = null;
      press = {
        part,
        id: e.pointerId,
        x,
        y,
        rect,
        time: now,
        end: x,
        dir: 0,
        passes: 0,
      };
    },
    { passive: true },
  );
  box.addEventListener(
    "pointermove",
    (e) => {
      const p = press;
      if (!p || p.id !== e.pointerId) return;
      const x = (e.clientX - p.rect.left) / p.rect.width,
        y = (e.clientY - p.rect.top) / p.rect.height;
      if (p.part !== "hair") {
        if (Math.hypot(x - p.x, y - p.y) > 0.052) press = taps = null;
        return;
      }
      const age = performance.now() - p.time;
      if (age > 2400 || y < 0.055 || y > 0.36 || Math.abs(x - 0.5) > 0.37) {
        press = null;
        return;
      }
      // Three deliberate strokes, with a dead zone for pointer noise.
      if (p.dir && (x - p.end) * p.dir > 0) p.end = x;
      if (Math.abs(x - p.end) < 0.145) return;
      p.dir = Math.sign(x - p.end);
      p.end = x;
      p.passes++;
    },
    { passive: true },
  );
  box.addEventListener(
    "pointerup",
    (e) => {
      const p = press;
      if (!p || e.pointerId !== p.id) return;
      press = null;
      const now = performance.now(),
        age = now - p.time;
      if (p.part === "hair") {
        if (p.passes >= 3 && age >= 300 && age <= 2400)
          play("relax", p.dir, now);
        return;
      }
      const x = (e.clientX - p.rect.left) / p.rect.width,
        y = (e.clientY - p.rect.top) / p.rect.height;
      if (age > 380 || Math.hypot(x - p.x, y - p.y) > 0.052) {
        taps = null;
        return;
      }
      const count = taps && now - taps.time < 600 ? taps.count + 1 : 1;
      taps = { part: p.part, count, time: now };
      if (p.part === "brow" && count === 3)
        play("flick", p.x < 0.5 ? -1 : 1, now);
      if (p.part !== "brow" && count === 2)
        play("wink", p.x < 0.5 ? -1 : 1, now);
    },
    { passive: true },
  );
  for (const event of ["pointercancel", "lostpointercapture"])
    box.addEventListener(event, (e) => {
      if (press?.id === e.pointerId) press = taps = null;
    });
  function flick(side) {
    // Add to the existing float, never move the pointer or its hit area.
    tilt = canvas.animate(
      [0, -1.7, 2.8, -0.45, 0].map((a, i) => ({
        transform: "rotate(" + a * side + "deg)",
        offset: [0, 0.25, 0.42, 0.72, 1][i],
      })),
      { duration: 510, easing: "ease-in-out", composite: "add" },
    );
    const width = box.clientWidth;
    for (let i = 0; i < 8; i++) {
      const pixel = document.createElement("i");
      pixel.className = "shard";
      pixel.setAttribute("aria-hidden", "true");
      const size = width * (0.009 + 0.003 * (i % 3));
      Object.assign(pixel.style, {
        left: 50 + 11 * side + "%",
        top: "39%",
        width: size + "px",
        height: size + "px",
        background: i % 3 ? "#18243e" : "#f7fbff",
      });
      box.append(pixel);
      const dx = width * side * (0.31 + 0.045 * (i % 4)),
        dy = -width * (0.18 + 0.041 * i);
      const flight = pixel.animate(
        [
          { opacity: 0, transform: "translate(0,0)" },
          { opacity: 0.84, offset: 0.16 },
          {
            opacity: 0,
            transform:
              "translate(" + dx + "px," + dy + "px) rotate(100deg) scale(.35)",
          },
        ],
        {
          duration: 470 + 18 * i,
          delay: 180 + 7 * i,
          fill: "both",
          easing: "cubic-bezier(.16,.7,.29,1)",
        },
      );
      const remove = () => pixel.remove();
      flight.onfinish = flight.oncancel = remove;
    }
  }
  return function sample(now, enabled) {
    if (!enabled) {
      if (scene || press || taps || tilt) cancel();
      return;
    }
    if (!scene) return;
    const { kind, side, start } = scene;
    const t = now - start;
    if (t > 1800) {
      scene = null;
      return;
    }
    function ramp(a, b) {
      const q = Math.max(0, Math.min(1, (t - a) / (b - a)));
      return q * q * (3 - 2 * q);
    }
    const pulse = (a, b, c, d) => ramp(a, b) * (1 - ramp(c, d));
    let weight,
      smile,
      brow = 0,
      smirk = 0,
      blink = 0,
      wink = 0,
      furrow = 0,
      x = 0,
      y = 0;
    if (kind === "wink") {
      weight = pulse(65, 310, 800, 1320);
      smile = 0.53;
      brow = 0.22;
      smirk = 0.28;
      wink = pulse(315, 435, 565, 775);
      x = side * 0.18;
    } else if (kind === "relax") {
      weight = pulse(20, 420, 1100, 1690);
      smile = 0.79;
      blink = pulse(110, 420, 880, 1280);
      y = 0.32;
    } else {
      weight = pulse(30, 260, 1190, 1700);
      const soften = ramp(750, 1160);
      smile = 0.06 + 0.39 * soften;
      furrow = 0.34 * pulse(40, 295, 640, 920);
      brow = 0.21 * soften;
      smirk = 0.3 * soften;
      x = side * (0.18 + 0.68 * pulse(575, 810, 920, 1250));
      y = -0.97 * (1 - ramp(920, 1330));
      blink = pulse(554, 636, 666, 790);
      if (t >= 480 && !scene.fired) {
        scene.fired = true;
        if (t < 720) flick(side);
      }
    }
    return { weight, smile, brow, smirk, furrow, blink, wink, side, x, y };
  };
}
