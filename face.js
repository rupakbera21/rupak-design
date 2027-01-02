import { gestures } from "./voxel.js";
import { secrets } from "./secrets.js";
import { attention } from "./attention.js";
import { projectLooks } from "./project-looks.js";
import { studioFinish } from "./studio.js";
import { installPortraitEffects } from "./portrait-effects.js";
import { eyePass } from "./gaze.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
export async function portrait(progress) {
  const start = performance.now();
  const box = document.querySelector("#face"),
    canvas = box.firstChild,
    renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
  const size = Math.min(
    600,
    Math.max(320, Math.round(box.offsetWidth * devicePixelRatio * 1.3)),
  );
  renderer.setSize(size, size, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.55, 0.55, 0.55, -0.55, 0.1, 10);
  camera.position.z = 3;
  const lamp = new T.DirectionalLight(0xf2f7ff, 1.35);
  lamp.position.set(-2, 4, 5);
  const pivot = new T.Group();
  scene.add(lamp, new T.HemisphereLight(0xf5f8ff, 0xe3ecff, 1.27), pivot);
  const g = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/head.glb", (e) =>
      progress(Math.min(99, Math.round(e.loaded / 16900))),
    );
  pivot.add(g.scene);
  g.scene.position.y -= 0.5;
  const parts = [],
    shift = new T.Vector2();
  g.scene.traverse((o) => {
    if (o.material?.name === "Rupak | Skin and hair")
      studioFinish(o.material, shift);
    if (o.morphTargetDictionary) parts.push(o);
  });
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const projects = reduce ? null : projectLooks(scene);
  const draw = eyePass(renderer, size);
  let last = start,
    moved = -Infinity,
    next = 0,
    gx = 0,
    gy = 0,
    tx = 0,
    ty = 0;
  const voxel = reduce ? null : gestures(box);
  const actor = personality();
  actor.reset(performance.now());
  const hiddenReaction = reduce ? null : secrets(box, canvas, actor.reset);
  let cursor, active = false, closure = 0;
  let raiseLevel = 0, smirkLevel = 0, calmLevel = 1, left = false;
  const visible = () => !box.classList.contains("mini") && !box.classList.contains("away");
  document.addEventListener("visibilitychange", () => {
    active = false;
    cursor = null;
    moved = -Infinity;
    tx = ty = gx = gy = closure = 0;
    canvas.style.rotate = canvas.style.translate = "";
  });
  window.addEventListener("pointermove", (e) => {
    if (reduce || e.pointerType === "touch") return;
    cursor = [e.clientX, e.clientY];
    moved = performance.now();
    if (box.classList.contains("mini")) return;
    if (active && visible()) actor.move(e, moved);
    const r = box.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const tilt = T.MathUtils.clamp((dx * 2) / innerWidth, -1, 1);
    canvas.style.rotate = tilt * 3 + "deg";
    canvas.style.translate =
      tilt * 9 +
      "px " +
      T.MathUtils.clamp((dy * 2) / innerHeight, -1, 1) * 6 +
      "px";
  });
  function follow() {
    const r = box.getBoundingClientRect(),
      dx = cursor[0] - r.left - r.width / 2,
      dy = cursor[1] - r.top - r.height * 0.52;
    const distance = Math.hypot(dx, dy) || 1,
      scale = Math.min(distance / 220, 1) ** 0.8 / distance;
    tx = dx * scale;
    ty = dy * scale;
  }
  document.documentElement.addEventListener("pointerleave", () => {
    canvas.style.rotate = "";
    canvas.style.translate = "";
    if (cursor && active && visible()) actor.leave(performance.now(), cursor[0] - innerWidth / 2);
    cursor = null;
    tx = ty = 0;
  });
  if (!reduce) installPortraitEffects(box, canvas);
  function render(ms) {
    if (box.classList.contains("away") && !reduce) {
      voxel(ms,false);
      hiddenReaction(ms, false);
      projects.update(false, 0);
      active = false;
      requestAnimationFrame(render);
      return;
    }
    const fixed = box.classList.contains("mini");
    if (fixed && canvas.style.rotate) {
      canvas.style.rotate = "";
      canvas.style.translate = "";
    }
    const enabled = !fixed && !reduce && !document.hidden;
    if (enabled && !active) actor.reset(ms);
    active = enabled;
    const pose = enabled ? actor.sample(ms) : null;
    const dt = Math.max(0, ms - last);
    const reaction = projects?.update(enabled && !box.classList.contains("bio"), dt);
    const fx = voxel?.(ms, enabled && !reaction && !box.classList.contains("bio"));
    const hidden = hiddenReaction?.(ms, enabled && !fx && !reaction && !box.classList.contains("bio"));
    const secret = fx?.expression || hidden;
    const glance = secret || (!reduce && attention(ms, box));
    const blend = (base, key) => reaction
      ? base + ((reaction.look[key] || 0) - base) * reaction.weight
      : base;
    closure = enabled ? Math.max(pose.blink, closure - dt / 130) : 0;
    const blink = Math.round(Math.max(closure * (1 - (secret?.weight || 0)), glance?.blink || 0) * 100) / 100;
    if (!reduce) {
      if (cursor && ms - moved < 6000) follow();
      else if (ms - moved > 6000 && ms > next) {
        const rest = Math.random() < 0.35;
        tx = rest ? 0 : (Math.random() - 0.5) * 0.78;
        ty = rest ? 0 : (Math.random() - 0.5) * 0.46;
        next = ms + 3200 + 2600 * Math.random();
      }
      const ease = 1 - (ms - moved < 6000 ? 0.8 : 0.94) ** (Math.max(0, ms - last) * 0.06);
      const mix = pose?.weight || 0;
      const weight = glance?.weight || 0;
      const response = weight ? 1 - Math.exp(-Math.min(dt, 60) / 62)
        : mix ? 1 - Math.exp(-dt / 53) : ease;
      const aimX = tx + ((pose?.x || 0) - tx) * mix;
      const aimY = ty + ((pose?.y || 0) - ty) * mix;
      gx += (aimX + ((glance?.x || 0) - aimX) * weight - gx) * response;
      gy += (aimY + ((glance?.y || 0) - aimY) * weight - gy) * response;
      last = ms;
    }
    // Keep the original brow rhythm independent of the lip movement.
    const still = fixed || reduce;
    const lift = still ? 0 : (1 - Math.cos((ms - start) * Math.PI / 5600)) / 2;
    const brow = Math.round(lift * 14) * 0.0018;
    // A gentle smile followed by a smaller, closed-lip smile. Leave the
    // Contacts avatar and reduced-motion portrait at their resting pose.
    const phase = still ? 0 : ((ms - start) / 1000) % 9.6;
    const pulse = (begin, peak, end) =>
      T.MathUtils.smoothstep(phase, begin, peak) *
      (1 - T.MathUtils.smoothstep(phase, peak, end));
    const grin = pulse(0.45, 1.75, 3.9);
    const smile = 0.24 + Math.round(42 * grin + 28 * pulse(5, 6.15, 8.25)) / 100;
    const parting = Math.round(11 * pulse(0.95, 1.95, 3.25)) / 100;
    // Let interrupted expressions relax instead of snapping on pointer re-entry.
    const settle = enabled ? 1 - Math.exp(-dt / 68) : 1;
    calmLevel += (1 - (pose?.soften || 0) - calmLevel) * settle;
    raiseLevel += ((pose?.brow || 0) - raiseLevel) * settle;
    smirkLevel += ((pose?.smirk || 0) - smirkLevel) * settle;
    if (pose?.brow || pose?.smirk) left = pose.side < 0;
    const calm = calmLevel;
    const raise = Math.round(raiseLevel * 100) / 100;
    const smirk = Math.round(smirkLevel * 100) / 100;
    const express = (base, target) => secret
      ? Math.round((base + (target - base) * secret.weight) * 100) / 100
      : base;
    for (const part of parts) {
      const keys = part.morphTargetDictionary;
      part.morphTargetInfluences[keys.Smile] = Math.round(blend(express(smile * calm + (secret ? 0 : glance?.smile || 0), secret?.smile), "smile") * 100) / 100;
      part.morphTargetInfluences[keys["Jaw Open"]] = Math.round(blend(express(parting * calm, 0), "jaw") * 100) / 100;
      part.morphTargetInfluences[keys["Brow Raise"]] = brow;
      const weights = part.morphTargetInfluences;
      weights[keys["Brow Up.L"]] = blend(Math.max(left ? raise : 0, Math.round((secret ? 0 : glance?.brow || 0)*100)/100), "brow");
      weights[keys["Brow Up.R"]] = blend(left ? 0 : raise, "other");
      weights[keys["Smirk.L"]] = blend(left ? smirk : 0, "other");
      weights[keys["Smirk.R"]] = blend(left ? 0 : smirk, "smirk");
      weights[keys["Brow Furrow"]] = Math.round((secret?.furrow || 0) * 100) / 100;
      if (secret) {
        const onLeft = secret.side < 0;
        for (const suffix of ["L", "R"]) {
          // Model left is viewer right. Lift the opposite brow to the wink.
          const same = (suffix === "R") === onLeft;
          const up = keys["Brow Up." + suffix], lip = keys["Smirk." + suffix];
          weights[up] = express(weights[up], same ? 0 : secret.brow);
          weights[lip] = express(weights[lip], same ? secret.smirk : 0);
        }
      }
    }
    if (fixed) shift.set(0, 0);
    else shift.set(Math.round(gx * 12) * 0.005, Math.round(gy * 8) * 0.005);
    draw(
      scene,
      camera,
      gx,
      gy,
      blink,
      parts[0].morphTargetInfluences.join(",") + ":" + shift.x + ":" + shift.y + ":" + (projects?.stamp || ""),
      secret ? secret.side * Math.round(secret.wink * 100) / 100 : 0,
      fx,
    );
    if (!reduce) requestAnimationFrame(render);
  }
  render(performance.now());
}

// One gesture owns the face at a time. All timings use the portrait's RAF clock.
function personality() {
  let kind = "", began = 0, side = 1, quiet, nextBlink, blinkAt;
  let previous, direction, turns, lastTurn, cooldown, tracking, trackedAt;
  function reset(now) {
    kind = "";
    quiet = now + 8300;
    nextBlink = now + 3900 + Math.random() * 2100;
    blinkAt = lastTurn = trackedAt = -Infinity;
    previous = direction = null;
    turns = tracking = cooldown = 0;
  }
  function play(name, now, sign) {
    kind = name;
    began = now;
    side = sign;
    tracking = turns = 0;
    nextBlink = now + 3100 + Math.random() * 2200;
  }
  function move(e, now) {
    quiet = now + 8300;
    if (kind === "search" || kind === "curious" || kind === "sleepy") kind = "";
    const point = { x: e.clientX, y: e.clientY, time: now };
    const old = previous;
    if (!old || now - old.time > 140 || e.buttons) {
      previous = point;
      direction = null;
      turns = 0;
      return;
    }
    const dx = point.x - old.x, dy = point.y - old.y;
    const length = Math.hypot(dx, dy);
    if (length < 18) return;
    previous = point;
    const dt = now - old.time;
    if (now - trackedAt > 950) tracking = 0;
    trackedAt = now;
    if (!kind) tracking += dt;
    if (now < cooldown || length < dt * 1.05) return;
    const x = dx / length, y = dy / length;
    // Count deliberate reversals across a distance, ignoring small jitters.
    if (direction && direction.x * x + direction.y * y < -0.68) {
      if (direction.distance >= Math.max(90, innerWidth * 0.09)) {
        turns = now - lastTurn < 420 ? turns + 1 : 1;
        lastTurn = now;
      }
      direction = null;
    }
    if (!direction) direction = { x, y, distance: 0 };
    direction.distance += length;
    if (turns >= 3) {
      play("dizzy", now, Math.sign(dx || dy));
      cooldown = now + 8500;
    }
  }
  function leave(now, x) {
    previous = direction = null;
    tracking = turns = 0;
    if (kind !== "dizzy") play("search", now, x < 0 ? -1 : 1);
    quiet = now + 10500;
  }
  function sample(now) {
    if (!kind && tracking > 5200 && now - trackedAt < 300) {
      play("bored", now, -1);
    } else if (!kind && now > quiet) {
      play(Math.random() < 0.5 ? "sleepy" : "curious", now, Math.random() < 0.5 ? -1 : 1);
      quiet = now + 11500 + Math.random() * 6500;
    }
    const t = now - began;
    const ramp = (a, b) => T.MathUtils.smoothstep(t, a, b);
    const envelope = (a, b, c, d) => ramp(a, b) * (1 - ramp(c, d));
    let x = 0, y = 0, weight = 0, brow = 0, smirk = 0, soften = 0, lids = 0;
    if (kind === "search") {
      weight = envelope(80, 230, 1490, 1900);
      x = side * (0.72 - 1.36 * ramp(620, 750));
      y = -0.57 + 0.94 * ramp(1070, 1210);
      brow = 0.19 * envelope(160, 420, 1180, 1750);
    } else if (kind === "dizzy") {
      weight = envelope(0, 105, 570, 1100);
      const radius = 0.76 * (1 - ramp(150, 990));
      x = side * Math.cos(t * 0.0105) * radius;
      y = Math.sin(t * 0.0105) * radius;
      soften = 0.65 * weight;
      brow = 0.18 * weight;
      lids = envelope(850, 935, 955, 1090);
    } else if (kind === "curious") {
      weight = envelope(0, 190, 1140, 1530);
      x = side * (0.51 - 0.76 * ramp(660, 780));
      y = -0.54;
      brow = 0.22 * envelope(120, 390, 910, 1480);
      smirk = 0.16 * envelope(540, 990, 1350, 1960);
    } else if (kind === "sleepy" || kind === "bored") {
      const sleepy = kind === "sleepy";
      weight = envelope(0, 460, 1260, 1830);
      x = side * 0.35;
      y = sleepy ? 0.58 : -0.7;
      soften = 0.79 * weight;
      lids = sleepy ? envelope(430, 890, 1140, 1560) : envelope(720, 880, 910, 1150);
      brow = sleepy ? 0 : 0.12 * weight;
    }
    if (t > 2000) kind = "";
    if (!kind && now >= nextBlink) {
      blinkAt = now;
      nextBlink = now + 3700 + Math.random() * 3400;
    }
    const age = now - blinkAt;
    const blink = Math.max(lids, T.MathUtils.smoothstep(age, 0, 78) *
      (1 - T.MathUtils.smoothstep(age, 96, 230)));
    return { x, y, weight, brow, smirk, soften, blink, side };
  }
  return { reset, move, leave, sample };
}
