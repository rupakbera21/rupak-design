import "./stickers.css";
const ink = "#171735";
function burst(n, r, R, offset = 0) {
  return (
    Array.from({ length: 2 * n }, (_, i) => {
      const t = (i * Math.PI) / n + offset,
        v = i % 2 ? r : R;
      return (
        (i ? "L" : "M") +
        (50 + Math.cos(t) * v).toFixed(2) +
        " " +
        (50 + Math.sin(t) * v).toFixed(2)
      );
    }).join("") + "Z"
  );
}
const spark =
  '<path d="M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9" fill="white"/>';
const decals = [
  [
    "M38 19C41 -1 62 0 63 19C80 6 94 24 81 37C102 39 100 61 81 63C95 80 77 94 63 81C62 101 40 100 38 81C21 95 5 78 19 63C-1 61 0 39 19 37C5 21 22 6 38 19Z",
    "#3650ff",
    '<circle cx="50" cy="50" r="24" fill="#fff345" stroke="#171735" stroke-width="3"/><path d="M35 51Q50 74 65 51M43 40v6m14-6v6" stroke="#171735" fill="none" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(72 28)">' +
      spark +
      "</g>",
  ],
  [
    "M5 50C5 7 95 7 95 50S5 93 5 50Z",
    "#ff71c5",
    '<g fill="none" stroke="#781347" stroke-width="2"><ellipse cx="50" cy="50" rx="29" ry="32"/><ellipse cx="50" cy="50" rx="12" ry="32"/><path d="M6 50H94M13 34H87M13 66H87"/></g><path fill="#fffde8" stroke="#16172d" stroke-width="2.6" stroke-linejoin="round" d="M13 55L39 45 27 26 36 23 56 39 Q84 28 86 38 Q86 42 60 53L49 76 40 78 43 58 24 63 17 70 12 69 15 61Z"/>',
  ],
  [
    burst(11, 32, 45, -0.2),
    "#ff6628",
    '<path fill="#ffdc21" d="' +
      burst(11, 22, 37, -0.2) +
      '"/><g stroke="#18132a" stroke-linejoin="round" stroke-width="3.5"><path fill="#fffbef" d="M14 48L84 27 62 76 46 62 30 71 32 55Z"/><path fill="#95bfed" d="M32 55 84 27 42 59 30 71Z"/><path d="M42 59 48 64"/></g>',
  ],
  [
    "M13 28Q14 8 34 9L73 11Q90 12 90 31L88 73Q87 92 67 91L28 89Q8 87 10 67Z",
    "#ff4823",
    '<path d="M32 34l-9 31M53 27 40 72M72 32 62 66" fill="none" stroke="#fff6e4" stroke-width="11" stroke-linecap="round"/><g transform="translate(76 75) scale(.65)">' +
      spark +
      "</g>",
  ],
  [
    "M6 51A44 44 0 1 0 94 51A44 44 0 1 0 6 51Z",
    "#c1fa24",
    '<path d="M12 37L50 40 88 37Q85 75 50 50Q14 76 12 37Z" fill="#161526"/><path d="M25 43l-5 6m12-6-8 10m47-10-7 9" stroke="#fff" stroke-width="2.5"/><path d="M34 66q20 16 34-4" stroke="#161526" stroke-width="5" fill="none" stroke-linecap="round"/>',
  ],
  [
    "M50 88Q2 59 7 32C11 9 39 5 50 26C63 6 91 9 93 32Q98 57 50 88Z",
    "#9660ff",
    '<path d="M17 36Q20 18 36 23M61 28Q75 14 84 33" fill="none" stroke="#e9ccff" stroke-width="6" stroke-linecap="round"/><g transform="translate(49 50) scale(2.45)">' +
      spark +
      '</g><g transform="translate(70 40) scale(.8)">' +
      spark +
      "</g>",
  ],
];
let serial = 0;
export function vinyl(button, index, project, reduce) {
  const target = button.querySelector(".icon"),
    id = "vinyl" + ++serial;
  const [shape, color, graphic] = decals[index] || [
    decals[3][0],
    project.bg,
    '<text x="50" y="68" text-anchor="middle" font-size="54" fill="' +
      project.ink +
      '">' +
      project.mark +
      "</text>",
  ];
  target.classList.add("vinyl");
  target.style.setProperty(
    "--slant",
    [-9, -14, 9, 9, 12, -12][index % 6] + "deg",
  );
  target.innerHTML = `<svg viewBox="-2 -2 104 104" aria-hidden="true">
 <defs>
 <linearGradient id="${id}foil" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="54" y2="47" spreadMethod="reflect">
 ${["#6173ab", "#9cefff", "#fff", "#ffeaa7", "#ffacf5", "#9875fc", "#9cfff7", "#fafaff", "#8c99bb"].map((c, j) => '<stop offset="' + j / 8 + '" stop-color="' + c + '"/>').join("")}
 </linearGradient>
 <linearGradient id="${id}gloss" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".38"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#15105e" stop-opacity=".18"/></linearGradient>
 <clipPath id="${id}cut"><rect x="-180" y="-180" height="360" width="310"/></clipPath>
 </defs>
 <g clip-path="url(#${id}cut)">
 <g stroke-linejoin="round"><path d="${shape}" fill="white" stroke="white" stroke-width="11"/><path d="${shape}" fill="${color}" stroke="${ink}" stroke-width="2.7"/></g>
 ${graphic}<path d="${shape}" fill="url(#${id}gloss)"/>
 <path class="foil" d="${shape}" stroke-linejoin="round" fill="url(#${id}foil)" stroke="url(#${id}foil)" stroke-width="10" visibility="hidden"/></g>
 </svg>`;
  const peek = button.querySelector(".peek");
  if (project.images?.length > 1) {
    const stack = document.createElement("span");
    stack.className = "prints";
    stack.setAttribute("aria-hidden", "true");
    const picks =
      project.id === "jetsetgo" && project.images.length >= 17
        ? [6, 16]
        : [2, 1];
    for (const j of picks) {
      const img = new Image();
      img.alt = "";
      img.draggable = false;
      img.fetchPriority = "low";
      img.onerror = () => {
        img.onerror = null;
        img.src = project.images[0].src;
      };
      img.src = (project.images[j] || project.images[0]).src;
      stack.append(img);
    }
    peek.prepend(stack);
  }
  const clip = target.querySelector("rect"),
    back = target.querySelector(".foil"),
    foil = target.querySelector("linearGradient");
  const cover = peek.querySelector(".art img");
  let angle = 45,
    depth = 0,
    goal = 0,
    raf = 0,
    last = 0,
    press,
    opened = false;
  const slant = parseFloat(target.style.getPropertyValue("--slant"));
  const active = () =>
    button.isConnected && !button.closest("[inert]") && !opened;
  function paint() {
    const edge = 60 - 115 * depth;
    clip.setAttribute("width", 230 + edge);
    clip.setAttribute("transform", "rotate(" + angle + " 50 50)");
    back.setAttribute("visibility", depth > 0.01 ? "visible" : "hidden");
    back.setAttribute(
      "transform",
      `translate(50 50) rotate(${angle}) translate(${edge * 2} 0) scale(-1 1) rotate(${-angle}) translate(-50 -50)`,
    );
    foil.setAttribute(
      "gradientTransform",
      `rotate(${angle * 0.6} 50 50) translate(${depth * 90} 0)`,
    );
    target.style.opacity = Math.min(1, (1 - depth) * 5);
  }
  function tick(now) {
    raf = 0;
    if (!active()) return;
    if (press?.mouse) {
      const t = Math.min(1, (now - press.time) / 950);
      if (t >= 1) return finish();
      if (t > 0.14) button.classList.add("peeling");
      goal = 0.21 + 0.79 * t * t;
    }
    depth += (goal - depth) * (1 - Math.exp(-Math.min(80, now - last) / 60));
    last = now;
    if (!reduce) paint();
    if (press?.mouse || Math.abs(depth - goal) > 0.001)
      raf = requestAnimationFrame(tick);
  }
  function aim(value) {
    goal = value;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function finish() {
    if (!active() || !press) return;
    opened = true;
    press = null;
    cancelAnimationFrame(raf);
    if (!reduce) {
      depth = 1;
      paint();
      const r = button.getBoundingClientRect();
      const glass = document.createElement("div"),
        card = document.createElement("div");
      glass.className = "peel-glass";
      glass.append(card);
      card.append(cover.cloneNode());
      document.body.append(glass);
      const box = card.getBoundingClientRect();
      const dx = r.x + r.width / 2 - innerWidth / 2,
        dy = r.y + r.height / 2 - innerHeight / 2;
      card.animate(
        [
          {
            transform: `translate(${dx}px,${dy}px) rotate(${slant}deg) scale(${r.width / box.width})`,
          },
          {
            transform:
              "perspective(950px) rotateX(8deg) rotateZ(-3deg) scale(.91)",
            offset: 0.56,
          },
          { transform: "scale(1.15)" },
        ],
        { duration: 860, easing: "cubic-bezier(.23,.75,.2,1)" },
      );
      glass
        .animate(
          [
            { opacity: 0 },
            { opacity: 1, offset: 0.12 },
            { opacity: 1, offset: 0.66 },
            { opacity: 0 },
          ],
          860,
        )
        .finished.finally(() => glass.remove());
    }
    location.hash = project.id;
  }
  function cancel() {
    press = null;
    button.classList.remove("peeling");
    aim(0);
  }
  button.addEventListener("pointerenter", (e) => {
    if (press || e.pointerType !== "mouse") return;
    const r = button.getBoundingClientRect();
    if (depth < 0.04)
      angle =
        (e.clientX < r.x + r.width / 2 ? 135 : 45) *
          (e.clientY < r.y + r.height / 2 ? -1 : 1) -
        slant;
    aim(0.21);
  });
  button.addEventListener("pointerleave", () => {
    if (!press) aim(0);
  });
  return {
    start(e) {
      if (!cover || !active()) return;
      press = { mouse: e.pointerType === "mouse", time: performance.now() };
      aim(0.21);
    },
    move(x, y) {
      if (!press || press.mouse) return false;
      const distance = Math.hypot(x, y);
      if (distance < 8 && !press.swiping) return false;
      if (!press.swiping) angle = (Math.atan2(-y, -x) * 180) / Math.PI - slant;
      press.swiping = true;
      button.classList.add("peeling");
      const progress = Math.min(
        1,
        distance / Math.max(58, button.offsetWidth * 0.95),
      );
      aim(0.18 + 0.82 * progress);
      if (progress >= 1) finish();
      return true;
    },
    cancel,
    end() {
      const used =
        opened || press?.swiping || button.classList.contains("peeling");
      cancel();
      return used;
    },
  };
}
