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
  window.addEventListener("pointermove", (e) => {
    x = (e.clientX / innerWidth) * 2 - 1;
    y = (e.clientY / innerHeight) * 2 - 1;
  });
  box.onpointerdown = (e) => {
    x = (e.clientX / innerWidth) * 2 - 1;
    y = (e.clientY / innerHeight) * 2 - 1;
    tap = performance.now() / 1000;
    down = true;
  };
  window.addEventListener("pointerup", () => (down = false));
  function render(ms) {
    if (box.classList.contains("away") && !reduce) {
      requestAnimationFrame(render);
      return;
    }
    const t = ms / 1000,
      k = Math.max(0, 1 - (t - tap) / 1.1);
    if (!reduce) {
      pivot.rotation.y += (x * 0.37 - pivot.rotation.y) * 0.12;
      pivot.rotation.x += (y * 0.23 - pivot.rotation.x) * 0.12;
      pivot.rotation.z = -0.05 * x + 0.016 * Math.sin(t * 1.5);
      pivot.position.y = 0.018 * Math.sin(t * 1.9);
      for (const m of parts)
        for (const [key, value] of Object.entries({
          Blink: Math.max(0, 1 - Math.abs((t % 4.3) - 3) * 10),
          Smile: 0.12 + 0.64 * k,
          Curious: Math.abs(x) * 0.35,
        }))
          m.morphTargetInfluences[m.morphTargetDictionary[key]] = value;
    }
    renderer.render(scene, camera);
    if (!reduce && (down || k > 0.2)) {
      const r = box.getBoundingClientRect(),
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
