// Original lettering. A flexible pen broadens on downstrokes and tapers at lifts.
const lines = [
  "M11 61 Q16 49 33 13",
  "M7 33 C-4 21 47 -5 51 12 C55 26 23 39 21 38 C42 42 27 73 59 54",
  "M56 35 C40 65 57 59 69 35 C62 50 58 68 85 35 L66 78 Q83 34 96 34 C109 36 86 66 82 54 Q90 57 107 43",
  "M125 38 C121 23 96 52 105 56 Q113 58 126 33 C114 62 128 60 145 30 C162 0 156 3 148 17 L130 56 Q143 32 154 34 Q161 38 139 46 Q151 64 170 48",
  "M178 57 L198 13",
  "M170 30 C165 20 219 -3 218 13 Q217 25 190 32 C249 24 193 73 174 56 Q170 48 201 47 Q230 43 227 34 C222 23 199 71 230 48",
  "M228 50 Q246 28 239 32 Q234 36 244 38 L236 53 Q253 28 259 33 Q260 36 256 37",
  "M274 35 C265 23 243 54 253 55 Q262 55 275 30 Q256 69 304 36",
  "M30 73 Q150 58 294 63 Q322 65 240 72",
];
export function sign(article, reduced) {
  const canvas = document.createElement("canvas");
  canvas.width = 1260;
  canvas.height = 344;
  canvas.className = "signature";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Rupak Bera");
  article.querySelector("p").after(canvas);
  const ctx = canvas.getContext("2d");
  ctx.scale(4, 4);
  ctx.fillStyle = "#164799";
  const dots = [];
  let t = 0;
  for (const d of lines) {
    const pen = document.createElementNS("http://www.w3.org/2000/svg", "path");
    pen.setAttribute("d", d);
    let prev = pen.getPointAtLength(0),
      length = pen.getTotalLength();
    for (let i = 0; i <= length; i += 0.55) {
      const p = pen.getPointAtLength(i);
      const pressure =
        Math.min(1, (length - i) / 7, (i + 1) / 5) *
        (1.12 + (p.y - prev.y) * 0.91);
      dots.push({ x: p.x, y: p.y, r: 0.17 + pressure, t });
      t += d === lines.at(-1) ? 0.24 : 0.92;
      prev = p;
    }
    t += 42;
  }
  let j = 0;
  const start = performance.now() + 510;
  function write(now) {
    if (!canvas.isConnected) return;
    while (j < dots.length && (reduced || dots[j].t <= now - start)) {
      const { x, y, r } = dots[j++];
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.83, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (j < dots.length) requestAnimationFrame(write);
  }
  requestAnimationFrame(write);
}
