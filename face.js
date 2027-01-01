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
        tx = rest ? 0 : Math.random() * 2 - 1;
        ty = rest ? 0 : Math.random() * 1.2 - 0.6;
        next = ms + 1400 + 2200 * Math.random();
      }
      const ease = 1 - 0.8 ** (Math.max(0, ms - last) * 0.06);
      gx += (tx - gx) * ease;
      gy += (ty - gy) * ease;
      last = ms;
      const phase = (Math.max(0, ms - start - 2000) % 8000) / 8000;
      // Three 128 ms expression stages, held and then reversed.
      function expression(begin) {
        const edge = Math.min(phase - begin, begin + 0.228 - phase);
        return [0, 0.016, 0.032].reduce(
          (v, at) => v + T.MathUtils.smoothstep(edge, at, at + 0.016) / 3,
          0,
        );
      }
      const smile = fixed ? 0 : expression(0.06),
        pout = fixed ? 0 : expression(0.54);
      for (const part of parts)
        for (const [key, value] of Object.entries({
          Blink: blink,
          Smile: smile * 0.82,
          Pucker: pout * 0.78,
          Frown: pout * 0.16,
          "Brow Raise": smile * 0.28,
          "Brow Worry": pout * 0.23,
        }))
          part.morphTargetInfluences[part.morphTargetDictionary[key]] = value;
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
