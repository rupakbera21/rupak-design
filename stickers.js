import "./stickers.css";
const { ink, decals } = window.rubStickers;
let serial = 0;
export function vinyl(button, index, project, reduce) {
  const target = button.querySelector(".icon"),
    id = "vinyl" + ++serial;
  const [shape, color, graphic] =
    decals[project.sticker ?? index % decals.length];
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
    const picks = window.rubStickers.stackSlots(project).slice(1).reverse();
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
