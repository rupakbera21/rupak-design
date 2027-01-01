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
  const draw = eyePass(renderer, size);
  let last = start,
    moved = -Infinity,
    next = 0,
    gx = 0,
    gy = 0,
    tx = 0,
    ty = 0;
  let cursor;
  window.addEventListener("pointermove", (e) => {
    if (reduce || e.pointerType === "touch") return;
    cursor = [e.clientX, e.clientY];
    moved = performance.now();
    if (box.classList.contains("mini")) return;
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
    cursor = null;
    tx = ty = 0;
  });
  if (!reduce) installPortraitEffects(box, canvas);
  function render(ms) {
    if (box.classList.contains("away") && !reduce) {
      requestAnimationFrame(render);
      return;
    }
    const fixed = box.classList.contains("mini");
    if (fixed && canvas.style.rotate) {
      canvas.style.rotate = "";
      canvas.style.translate = "";
    }
    let blink = 0;
    if (!reduce) {
      if (cursor && ms - moved < 6000) follow();
      else if (ms - moved > 6000 && ms > next) {
        const rest = Math.random() < 0.35;
        tx = rest ? 0 : (Math.random() - 0.5) * 0.78;
        ty = rest ? 0 : (Math.random() - 0.5) * 0.46;
        next = ms + 3200 + 2600 * Math.random();
      }
      const ease = 1 - (ms - moved < 6000 ? 0.8 : 0.94) ** (Math.max(0, ms - last) * 0.06);
      gx += (tx - gx) * ease;
      gy += (ty - gy) * ease;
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
    for (const part of parts) {
      const keys = part.morphTargetDictionary;
      part.morphTargetInfluences[keys.Smile] = smile;
      part.morphTargetInfluences[keys["Jaw Open"]] = parting;
      part.morphTargetInfluences[keys["Brow Raise"]] = brow;
    }
    if (fixed) shift.set(0, 0);
    else shift.set(Math.round(gx * 12) * 0.005, Math.round(gy * 8) * 0.005);
    draw(
      scene,
      camera,
      gx,
      gy,
      blink,
      parts[0].morphTargetInfluences.join(",") + ":" + shift.x + ":" + shift.y,
    );
    if (!reduce) requestAnimationFrame(render);
  }
  render(performance.now());
}
