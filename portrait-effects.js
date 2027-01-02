// The overlay uses one small colour sample per cell, shared by all active strokes.
export function installPortraitEffects(box, canvas) {
  let active = null,
    anchor,
    overlay,
    ctx,
    layers,
    patches = [],
    frame = 0;
  const sizes = [2, 2.5, 3, 4, 5.5, 4, 3, 2.5, 2];
  function initialize() {
    const side = box.clientWidth;
    overlay = document.createElement("canvas");
    overlay.className = "pixel-layer";
    overlay.width = overlay.height = Math.ceil(
      side * Math.min(devicePixelRatio, 2),
    );
    box.append(overlay);
    ctx = overlay.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    layers = new Map();
    const frozen=document.createElement("canvas");
    frozen.width=canvas.width;
    frozen.height=canvas.height;
    frozen.getContext("2d",{willReadFrequently:true}).drawImage(canvas,0,0);
    for (const step of new Set(sizes)) {
      const sample = document.createElement("canvas");
      sample.width = sample.height = Math.round(side / step);
      const c = sample.getContext("2d");
      c.drawImage(frozen, 0, 0, sample.width, sample.height);
      layers.set(step, {
        sample,
        colors: c.getImageData(0, 0, sample.width, sample.height).data,
      });
    }
  }
  function fragment(x, y, span) {
    const { sample, colors } = layers.get(3);
    const n = sample.width;
    let i;
    for (let j = 0; j < 32; j++) {
      const col = Math.floor(
        ((x + span * (Math.random() - 0.5)) * n) / box.clientWidth,
      );
      const row = Math.floor(
        ((y + span * (Math.random() - 0.5)) * n) / box.clientWidth,
      );
      if (Math.min(col, row) < 0 || Math.max(col, row) >= n) continue;
      i = 4 * (col + row * n);
      if (colors[i + 3] > 200) break;
    }
    if (i == null || colors[i + 3] < 200) return;
    const bit = document.createElement("i"),
      len = 3 + Math.random() * 4,
      angle = Math.random() * Math.PI * 2,
      d = 35 + 55 * Math.random();
    bit.className = "shard";
    Object.assign(bit.style, {
      left: x - len / 2 + "px",
      top: y - len / 2 + "px",
      width: len + "px",
      height: len + "px",
      background: "rgb(" + colors.slice(i, i + 3).join(",") + ")",
    });
    box.append(bit);
    const motion = bit.animate(
      [
        { opacity: 0 },
        { opacity: 0.95, offset: 0.1 },
        {
          opacity: 0,
          transform:
            "translate(" +
            Math.cos(angle) * d +
            "px," +
            (8 + Math.sin(angle) * d) +
            "px) scale(.4)",
        },
      ],
      {
        fill: "both",
        duration: 600 + 350 * Math.random(),
        delay: Math.random() * 90,
        easing: "cubic-bezier(.15,.75,.3,1)",
      },
    );
    motion.finished.finally(() => bit.remove());
  }
  function stamp(p, step, radius, band, opacity) {
    const { sample } = layers.get(step),
      n = sample.width,
      pitch = box.clientWidth / n,
      reach = radius + band * 1.5;
    const unit = overlay.width / n;
    ctx.globalAlpha = opacity;
    for (
      let i = Math.max(0, Math.floor((p.x - reach) / pitch));
      i < n && i * pitch < p.x + reach;
      i++
    )
      for (
        let j = Math.max(0, Math.floor((p.y - reach) / pitch));
        j < n && j * pitch < p.y + reach;
        j++
      ) {
        const d = Math.hypot((i + 0.5) * pitch - p.x, (j + 0.5) * pitch - p.y);
        const noise = p.noise[(i * 137 + j * 31) % 256];
        if (
          band
            ? Math.abs(d - radius) < band * (0.35 + noise * 1.1)
            : d < radius * (0.55 + 0.95 * noise)
        )
          ctx.drawImage(
            sample,
            i,
            j,
            1,
            1,
            Math.floor(i * unit),
            Math.floor(j * unit),
            Math.ceil(unit),
            Math.ceil(unit),
          );
      }
  }
  function animate(t) {
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    patches = patches.filter((p) => {
      const age = Math.max(0, t - p.start);
      if (p.press) {
        if (age >= 760) return false;
        for (const lag of [0, 0.22]) {
          const q = (age / 760 - lag) / (1 - lag);
          if (q < 0) continue;
          stamp(
            p,
            lag ? 3 : 4,
            4 + (lag ? 46 : 62) * (1 - (1 - q) ** 3),
            (lag ? 7 : 10) * (1 - 0.6 * q),
            1 - q * q,
          );
        }
      } else {
        const size = sizes[Math.floor(age / 55)];
        if (!size) return false;
        stamp(p, size, 12 + 2.6 * size, 0, 1);
      }
      return true;
    });
    if (patches.length) frame = requestAnimationFrame(animate);
    else {
      overlay.remove();
      overlay = null;
      layers = null;
      frame = 0;
    }
  }
  function add(e, press) {
    if (!overlay) initialize();
    const r = box.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    anchor = [e.clientX, e.clientY];
    patches.push({
      x,
      y,
      start: performance.now(),
      press,
      noise: Float32Array.from({ length: 256 }, Math.random),
    });
    for (let i = 0; i < (press ? 14 : 3); i++) fragment(x, y, press ? 40 : 24);
    if (!frame) frame = requestAnimationFrame(animate);
  }
  box.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (e.pointerType !== "touch") {
      active = e.pointerId;
      box.setPointerCapture(active);
    }
    anchor = [e.clientX,e.clientY];
    requestAnimationFrame(()=>{if(!box.dataset.voxel)add(e, true)});
  };
  box.onpointermove = (e) => {
    if (
      !box.dataset.voxel && active === e.pointerId &&
      Math.hypot(e.clientX - anchor[0], e.clientY - anchor[1]) >= 9
    )
      add(e, false);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    box.addEventListener(type, () => (active = null));
}
