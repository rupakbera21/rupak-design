import { eyePass } from "./gaze.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
export async function portrait(progress) {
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
  const lamp = new T.DirectionalLight(0xfff5eb, 1.6);
  lamp.position.set(-2, 4, 5);
  const pivot = new T.Group();
  scene.add(lamp, new T.HemisphereLight(0xfffaff, 0xffe0dc, 1.35), pivot);
  const g = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/head.glb", (e) =>
      progress(Math.min(99, Math.round(e.loaded / 16900))),
    );
  pivot.add(g.scene);
  g.scene.position.y -= 0.5;
  const parts = [];
  g.scene.traverse((o) => {
    if (o.morphTargetDictionary) parts.push(o);
  });
  let x = 0,
    y = 0,
    tap = -5,
    down = false;
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const draw = eyePass(renderer, size),
    start = performance.now();
  let last = start,
    moved = -Infinity,
    next = 0,
    gx = 0,
    gy = 0,
    tx = 0,
    ty = 0;
  function point(e) {
    x = (e.clientX / innerWidth) * 2 - 1;
    y = (e.clientY / innerHeight) * 2 - 1;
  }
  window.addEventListener("pointermove", (e) => {
    point(e);
    if (reduce || e.pointerType === "touch") return;
    moved = performance.now();
    const r = box.getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height * 0.52;
    const distance = Math.hypot(dx, dy) || 1,
      scale = Math.min(distance / 220, 1) ** 0.8 / distance;
    tx = dx * scale;
    ty = dy * scale;
    const tilt = T.MathUtils.clamp((dx * 2) / innerWidth, -1, 1);
    canvas.style.rotate = tilt * 3 + "deg";
    canvas.style.translate =
      tilt * 9 +
      "px " +
      T.MathUtils.clamp((dy * 2) / innerHeight, -1, 1) * 6 +
      "px";
  });
  document.documentElement.addEventListener("pointerleave", () => {
    canvas.style.rotate = "";
    canvas.style.translate = "";
    tx = ty = 0;
  });
  function scatter(e) {
    if (reduce || box.classList.contains("away")) return;
    const r = canvas.getBoundingClientRect(),
      origin = box.getBoundingClientRect();
    const left = e.clientX - r.left,
      top = e.clientY - r.top;
    const step = r.width / size;
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const px = left + Math.cos(angle) * 14,
        py = top + Math.sin(angle) * 14;
      const bit = document.createElement("canvas");
      bit.width = bit.height = 2;
      bit
        .getContext("2d")
        .drawImage(canvas, px / step, py / step, 4, 4, 0, 0, 2, 2);
      const d = r.width * (0.22 + Math.random() * 0.45);
      bit.style.cssText =
        "pointer-events:none;position:absolute;width:7px;height:7px;image-rendering:pixelated;left:" +
        (r.left + px - origin.left) +
        "px;top:" +
        (r.top + py - origin.top) +
        "px";
      box.append(bit);
      bit
        .animate(
          [
            { opacity: 1, transform: "scale(1)" },
            {
              opacity: 0,
              transform:
                "translate(" +
                Math.cos(angle) * d +
                "px," +
                Math.sin(angle) * d +
                "px) scale(.3)",
            },
          ],
          {
            duration: 600 + Math.random() * 350,
            easing: "cubic-bezier(.15,.75,.3,1)",
          },
        )
        .finished.then(() => bit.remove());
    }
  }
  let lastShed = 0;
  box.addEventListener("pointermove", (e) => {
    if (down && performance.now() - lastShed > 120) {
      scatter(e);
      lastShed = performance.now();
    }
  });
  box.onpointerdown = (e) => {
    if (e.button || reduce) return;
    scatter(e);
    box.setPointerCapture(e.pointerId);
    x = (e.clientX / innerWidth) * 2 - 1;
    y = (e.clientY / innerHeight) * 2 - 1;
    tap = performance.now() / 1000;
    down = true;
  };
  for (const event of ["pointerup", "pointercancel", "blur"])
    window.addEventListener(event, () => (down = false));
  function render(ms) {
    if (box.classList.contains("away") && !reduce) {
      requestAnimationFrame(render);
      return;
    }
    const t = ms / 1000,
      k = Math.max(0, 1 - (t - tap) / 1.1);
    let blink = 0;
    if (!reduce) {
      if (ms - moved > 6000 && ms > next) {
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
      const pulse = (a, b) =>
        T.MathUtils.smoothstep(phase, a, a + 0.048) *
        (1 - T.MathUtils.smoothstep(phase, b - 0.048, b));
      const smile = pulse(0.06, 0.288),
        pout = pulse(0.54, 0.768);
      blink = Math.max(0, 1 - Math.abs(((ms - start) % 4300) - 3000) / 105);
      for (const part of parts)
        for (const [key, value] of Object.entries({
          Blink: blink,
          Smile: smile * 0.65,
          Pucker: pout * 0.48,
          "Brow Raise": smile * 0.28,
          "Brow Worry": pout * 0.23,
        }))
          part.morphTargetInfluences[part.morphTargetDictionary[key]] = value;
    }
    draw(
      scene,
      camera,
      gx,
      gy,
      blink,
      parts[0].morphTargetInfluences.join(","),
    );
    if (!reduce && (down || k > 0.2)) {
      const r = canvas.getBoundingClientRect(),
        a = (((innerWidth * (x + 1)) / 2 - r.left) * size) / r.width,
        b = (((innerHeight * (y + 1)) / 2 - r.top) * size) / r.height;
      const ctx = document.querySelector("#dust").getContext("2d"),
        bounds = ctx.canvas.getBoundingClientRect();
      const step = size / 28,
        cell = r.width / 28,
        wave = (1 - k) * 30;
      for (let col = 0; col < 28; col++)
        for (let row = 0; row < 28; row++) {
          const u = col * step,
            v = row * step,
            d = Math.hypot(u - a, v - b) / step;
          const edge = Math.min(Math.abs(d - wave), Math.abs(d - wave + 5));
          if (
            (down && d < 3 + Math.random() * 2) ||
            (edge < 1.75 && Math.random() < k * 0.87)
          ) {
            ctx.drawImage(
              canvas,
              u,
              v,
              2,
              2,
              r.left - bounds.left + col * cell,
              r.top - bounds.top + row * cell,
              cell + 1,
              cell + 1,
            );
          }
        }
    }
    if (!reduce) requestAnimationFrame(render);
  }
  render(performance.now());
}
