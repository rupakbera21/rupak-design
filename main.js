import { education, degree } from "./education.js";
import { readIntro, readRow } from "./attention.js";
import { soundtrack } from "./sound.js";
import { viewer } from "./viewer.js";
import { slide } from "./ambience.js";
import { vinyl } from "./stickers.js";
import { sectionScroll } from "./section-scroll.js";
import Lenis from "lenis";
import "@fontsource/inter-tight/latin-500.css";
import "./style.css";
import { contact } from "./chat.js";
import { portrait } from "./face.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  face = $("#face"),
  dust = $("#dust"),
  ctx = dust.getContext("2d"),
  reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const names = ["Home", "About", "Works", "Contacts"];
names.forEach((n, i) =>
  $("nav").insertAdjacentHTML(
    "beforeend",
    '<a href="#' +
      n.toLowerCase() +
      '"><sup>' +
      (i + 1) +
      "</sup><span>" +
      n +
      "</span></a>",
  ),
);
const nav = $("nav"),
  links = document.createElement("div");
links.className = "links";
links.id = "links";
[...nav.querySelectorAll("a:not(.logo)")].forEach((a) => links.append(a));
nav.insertAdjacentHTML(
  "beforeend",
  '<button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="links"><i></i><i></i></button>',
);
nav.append(links);
function menu(open) {
  nav.classList.toggle("expanded", open);
  $(".burger").setAttribute("aria-expanded", String(open));
}
$(".burger").onclick = () => menu(!nav.classList.contains("expanded"));
document.addEventListener("pointerdown", (e) => {
  if (!nav.contains(e.target)) menu(false);
  if (!e.target.closest(".file"))
    document.querySelector(".selected")?.classList.remove("selected");
});
nav.addEventListener("click", (e) => {
  if (e.target.closest("a")) menu(false);
});
for (const label of document.querySelectorAll(".links a>span,header>a.dark")) {
  const word = label.textContent.replace("↗", "");
  label.closest("a").setAttribute("aria-label", word.trim());
  label.innerHTML =
    '<span class="reel" aria-hidden="true">' +
    [...word].map((c, j) => '<i style="--j:' + j + '">' + c + "</i>").join("") +
    "</span>";
}
function clock() {
  $("time").textContent = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}
clock();
setInterval(clock, 10000);
let movedAt = 0,
  emitter,
  target,
  lastFrame = 0;
const pixels = new Map(),
  fog = [];
// Composite soft light below the sharp pixel trail. A small tiled dither
// prevents adjacent low-contrast shades from forming visible boundaries.
const mist = document.createElement("canvas");
mist.id = "mist";
mist.setAttribute("aria-hidden", "true");
dust.before(mist);
const glow = mist.getContext("2d");
const noise = document.createElement("canvas");
noise.width = noise.height = 150;
const texture = noise.getContext("2d"),
  grains = texture.createImageData(150, 150);
for (let j = 0; j < grains.data.length; j += 4) {
  const value = Math.random() * 255;
  grains.data.set([value, value, value, 255], j);
}
texture.putImageData(grains, 0, 0);
$("#sky").style.setProperty("--grain", "url(" + noise.toDataURL() + ")");
const jitter = () =>
  (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
function distribute(x, y, n, radius) {
  for (let i = 0; i < n; i++) {
    const d = radius * (Math.random() < 0.55 ? 0.38 : 1);
    const u = Math.round((x + jitter() * d) / 6) * 6,
      v = Math.round((y + jitter() * d) / 6) * 6;
    pixels.set(u + ":" + v, {
      x: u,
      y: v,
      start: performance.now(),
      alpha: 0.45 + Math.random() * 0.55,
    });
  }
}
function local(e) {
  const r = dust.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
onpointermove = (e) => {
  if (reduce || e.pointerType === "touch") return;
  movedAt = performance.now();
  target = local(e);
  emitter ??= { ...target };
};
document.documentElement.addEventListener("pointerleave", () => {
  emitter = target = null;
});
onpointerdown = (e) => {
  if (
    reduce ||
    e.pointerType === "touch" ||
    e.button ||
    e.target.closest("#face")
  )
    return;
  const p = local(e);

  fog.push({ ...p, start: performance.now(), dx: 0, dy: 0 });
  distribute(p.x, p.y, 40, 40);
};
function paint(t) {
  if (dust.width !== main.clientWidth || dust.height !== main.clientHeight) {
    dust.width = main.clientWidth;
    dust.height = main.clientHeight;
    mist.width = Math.ceil(dust.width / 3);
    mist.height = Math.ceil(dust.height / 3);
    glow.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0);
  }
  ctx.clearRect(0, 0, dust.width, dust.height);
  glow.clearRect(0, 0, dust.width + 3, dust.height + 3);
  const factor = 0.07;
  lastFrame = t;
  if (target) {
    const dx = target.x - emitter.x,
      dy = target.y - emitter.y,
      d = Math.hypot(dx, dy);
    if (d > 0.5) {
      emitter.x += dx * factor;
      emitter.y += dy * factor;
      distribute(
        emitter.x,
        emitter.y,
        Math.min(120, Math.round(d * factor * 5)),
        175,
      );
      if (d * factor > 2 && t - movedAt < 90)
        fog.push({ ...emitter, start: t, dx: dx * factor, dy: dy * factor });
    }
  }
  for (let i = fog.length - 1; i >= 0; i--) {
    const f = fog[i],
      q = Math.max(0, (t - f.start) / 1000);
    if (q >= 1) {
      fog.splice(i, 1);
      continue;
    }
    const damp = 0.93 ** (q * 60),
      speed = Math.hypot(f.dx, f.dy),
      distance = (1 - damp) * 12.86;
    const radius = (speed ? 90 + Math.min(80, speed * 3.4) : 60) + 120 * q;
    const stretch = 1 + Math.min(1.6, speed * 0.108 * damp);
    glow.save();
    glow.translate(f.x + distance * f.dx, f.y + distance * f.dy);
    glow.rotate(Math.atan2(f.dy, f.dx));
    glow.scale(stretch, 1 / Math.sqrt(stretch));
    const haze = glow.createRadialGradient(0, 0, 0, 0, 0, radius);
    haze.addColorStop(0, "#f6ffff40");
    haze.addColorStop(0.48, "#e6fbff15");
    haze.addColorStop(1, "#e6fbff00");
    glow.globalAlpha = (1 - q) ** 2 * Math.min(1, 7 / fog.length);
    glow.fillStyle = haze;
    glow.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    glow.restore();
  }
  ctx.fillStyle = "#103663";
  for (const [key, pt] of pixels) {
    const life = pt.alpha - (t - pt.start) / 480;
    if (life <= 0) pixels.delete(key);
    else {
      ctx.globalAlpha =
        0.18 *
        life *
        (0.72 + 0.28 * Math.sin(t * 0.011 + pt.x * 0.15 + pt.y * 0.217));
      ctx.fillRect(pt.x, pt.y, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
  requestAnimationFrame(paint);
}
if (!reduce) requestAnimationFrame(paint);
const projects = ["✳", "◒", "✦", "◩", "✺", "◈"].map((mark, i) => ({
  mark,
  name: "Study 0" + (i + 1),
  style:
    "--bg:" +
    ["#1445df", "#fff", "#ed8007", "#fff", "#18191c", "#5953d9"][i] +
    ";--ink:" +
    ["white", "#151515", "white", "#679342", "white", "white"][i],
}));
import catalog from "./portfolio.json";
import "./gallery.css";
function escapeHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function picture(image, index, alt = image.alt) {
  return (
    "<img " +
    (index > 1 ? 'loading="lazy" ' : "") +
    'decoding="async" width="' +
    image.width +
    '" height="' +
    image.height +
    '" src="' +
    escapeHtml(image.src) +
    '" alt="' +
    escapeHtml(alt) +
    '">'
  );
}
const reservedProjects = Math.min(6, catalog.length);
const published = catalog.map((p, i) => ({
  ...p,
  name: escapeHtml(p.name),
  summary: escapeHtml(p.summary),
  type: escapeHtml(p.type),
  slot: i < reservedProjects ? i : i + projects.length - reservedProjects,
}));
projects.splice(
  0,
  reservedProjects,
  ...published
    .slice(0, reservedProjects)
    .map((p, i) => ({ ...projects[i], ...p })),
);
for (const p of published.slice(reservedProjects))
  projects.push({ ...p, style: "--bg:#edf4ff;--ink:#161631" });
const details = [...projects, ...education];
const development = p => p.id === "apna" || p.id === "noticesaathi";
const art = (p) =>
  '<div class="art" style="' +
  p.style +
  '">' +
  (p.images ? picture(p.cover || p.images[0], 0, "") : p.mark) +
  "</div>";
// Leave all six authored positions intact. Fill gaps outside the portrait first.
function scatter(el, coords, narrow) {
  const W = el.clientWidth,
    H = el.clientHeight;
  const used = coords.map((p, i) => positions.get(i) || p);
  const slots = [];
  if (desktopPage === 0) homeCapacity = null;
  else if (homeCapacity !== null) {
    for (let i = 6; i < 6 + homeCapacity; i++) {
      slots.push(i);
      coords[i] = [0, 0];
    }
  }
  for (let i = 6; i < projects.length && homeCapacity === null; i++) {
    let chosen,
      score = 0;
    for (let j = 0; j < 400; j++) {
      const x = (narrow ? 47 : 60) + Math.random() * (W - (narrow ? 94 : 120)),
        y = 110 + Math.random() * (H - 205);
      if (
        !narrow &&
        Math.abs(x - W / 2) < Math.min(W * 0.27, H * 0.27) + 38 &&
        y > H * 0.22 &&
        y < H * 0.8
      )
        continue;
      if (
        narrow &&
        y > H * 0.29 &&
        y < H * 0.76 &&
        (Math.abs(x - W / 2) < Math.min(W * 0.29, H * 0.135) + 35 ||
          y < H * 0.44 ||
          y > H * 0.59)
      )
        continue;
      const gap = Math.min(
        ...used.map(([u, v]) =>
          Math.max(
            Math.abs((u * W) / 100 - x) / (narrow ? 105 : 138),
            Math.abs((v * H) / 100 - y) / (narrow ? 84 : 123),
          ),
        ),
      );
      if (gap > 1 && gap > score) {
        chosen = [(100 * x) / W, (100 * y) / H];
        score = gap;
      }
    }
    if (!chosen) break;
    slots.push(i);
    used.push(chosen);
    coords[i] = chosen;
  }
  if (homeCapacity === null) homeCapacity = slots.length;
  // Keep overflow accessible on another desktop, preserving the original six.
  if (slots.length < projects.length - 6) {
    const rest = projects.map((_, i) => i).filter((i) => i >= 6 && !coords[i]);
    const total = 1 + Math.ceil(rest.length / 6);
    const page = desktopPage % total;
    if (page) {
      const available = coords.slice(0, 6).sort(() => Math.random() - 0.5);
      coords.fill(null);
      rest
        .slice((page - 1) * 6, page * 6)
        .forEach((id, j) => (coords[id] = available[j]));
    }
    const more = document.createElement("button");
    more.className = "more-files";
    more.textContent = "Stickers " + (page + 1) + " / " + total + " →";
    more.onclick = () => {
      desktopPage = (page + 1) % total;
      el.cleanup?.();
      el.cleanup = null;
      home(el);
    };
    el.append(more);
  }
}
let desktopPage = 0,
  homeCapacity = null;
let loaded = false;
const layout =
  (Number(sessionStorage.getItem("scatter") || -1) +
    1 +
    Math.floor(Math.random() * 3)) %
  4;
sessionStorage.setItem("scatter", layout);
const positions = new Map();
function home(el) {
  el.innerHTML =
    '<div class="bubble">loading 0%</div><div class="intro" role="heading" aria-level="1"></div>';
  el.className = "home";
  const bubble = el.querySelector(".bubble");
  bubble.innerHTML = "<span>loading 0%</span>";
  const narrow = innerWidth <= 760;
  const coords = (
    narrow
      ? [
          [
            [84, 19],
            [50, 23],
            [85, 86],
            [15, 92],
            [14, 17],
            [50, 87],
          ],
          [
            [50, 89],
            [50, 17],
            [85, 90],
            [86, 24],
            [15, 24],
            [15, 84],
          ],
          [
            [15, 20],
            [85, 24],
            [50, 84],
            [85, 91],
            [50, 16],
            [15, 90],
          ],
          [
            [85, 23],
            [16, 19],
            [14, 86],
            [50, 91],
            [51, 24],
            [85, 84],
          ],
        ]
      : [
          [
            [12, 29],
            [72, 17],
            [92, 42],
            [23, 57],
            [8, 83],
            [81, 84],
          ],
          [
            [19, 75],
            [25, 24],
            [86, 50],
            [80, 21],
            [10, 38],
            [74, 78],
          ],
          [
            [9, 51],
            [33, 21],
            [69, 79],
            [87, 24],
            [27, 78],
            [93, 70],
          ],
          [
            [29, 60],
            [72, 41],
            [10, 21],
            [86, 78],
            [90, 20],
            [12, 80],
          ],
        ]
  )[layout].slice();
  if (projects.length === 6) {
    // Preserve a clear face and caption.
    if (narrow) {
      coords.splice(0, 6, [16,19],[50,22],[84,19],[16,85],[50,87],[84,85]);
    } else {
      const slots = [[12,24],[32,18],[68,19],[88,29],[15,76],[83,77]];
      const orders = [[0,1,2,3,4,5],[4,0,5,2,1,3],[1,3,0,5,4,2],[5,2,4,1,3,0]];
      coords.splice(0,6,...orders[layout].map(j=>slots[j]));
    }
  } else scatter(el, coords, narrow);
  if (narrow) {
    el.insertAdjacentHTML(
      "beforeend",
      '<div class="endlinks"><a class="dark" href="#contacts">Contact Me ↗</a><a href="https://github.com/rupakbera21">GitHub ↗</a></div>',
    );
    el.onscroll = () => {
      if (main.lastChild === el) face.style.marginTop = -el.scrollTop + "px";
    };
  }
  mountStickers(el, projects, coords, narrow);
  if (loaded) welcome(el, true);
}
function mountStickers(el, entries, coords, narrow) {
  const select = (b) => {
    el.querySelectorAll(".file").forEach((f) =>
      f.classList.toggle("selected", b === f),
    );
  };
  el.onpointerdown = (e) => {
    if (e.target === el) select(null);
  };
  entries.forEach((p, i) => {
    if (!coords[i]) return;
    const b = document.createElement("button"),
      [x, y] = (p.type === 'Education' ? null : positions.get(i)) || coords[i];
    if (p.id) b.dataset.project = p.id;
    if (p.id === "last-bench-wars" || p.id === "noticesaathi") b.dataset.wideLabel = "";
    b.className = "file" + (y < 35 ? " low" : "");
    b.style.cssText =
      p.style +
      ";left:" +
      x +
      "%;top:" +
      y +
      "%;--dx:" +
      (50 - x) +
      "vw;--dy:" +
      (55 - y) +
      "vh;--delay:" +
      (260 + Math.min(i, 9) * 70) +
      "ms";
    b.style.setProperty("--fr", [-16, 14, -12, 18, -15, 12][i % 6] + "deg");
    b.innerHTML =
      '<span class="icon">' +
      (p.mark || "") +
      "</span><small>" +
      p.name +
      '</small><span class="peek">' +
      art(p) +
      '<span class="caption">' +
      p.name +
      "<em>" +
      (p.type === "Education" ? "Education" : development(p) ? "Development" : p.id === "last-bench-wars" ? "Game UI" : "UI/UX") +
      '</em></span><span class="summary">' +
      (p.summary || "Coming soon") +
      '</span><span class="hint">' +
      (p.images
        ? matchMedia("(hover:none)").matches
          ? "Swipe sticker"
          : "Drag sticker"
        : "Double-click") +
      " to open</span></span>";
    el.append(b);
    const peel = vinyl(b, i, p, reduce);
    const preview = b.querySelector(".peek");
    const align = () => {
      const mid = b.offsetLeft,
        w = preview.offsetWidth,
        h = preview.offsetHeight;
      const inset = Math.max(8, Math.min(42, (el.clientWidth - w) / 2));
      const left = Math.max(
        inset,
        Math.min(mid - w / 2, el.clientWidth - w - inset),
      );
      const top = b.offsetTop - b.offsetHeight / 2,
        below =
          top - h - 12 < 105 && top + b.offsetHeight + h + 78 < el.clientHeight;
      const preferred = below
        ? b.offsetTop + b.offsetHeight / 2 + 66
        : top - h - 12;
      const y = Math.max(8, Math.min(preferred, el.clientHeight - h - 12));
      preview.style.left = left - mid + b.offsetWidth / 2 + "px";
      preview.style.top = y - top + "px";
      preview.style.transformOrigin =
        mid - left + "px " + (below ? 0 : h) + "px";
    };
    const resize = new ResizeObserver(align);
    resize.observe(el);
    const cleanup = el.cleanup;
    el.cleanup = () => {
      clearTimeout(timer);
      resize.disconnect();
      cleanup?.();
    };
    let timer;
    b.onpointerleave = () => {
      clearTimeout(timer);
      b.classList.remove("previewing");
      if (!b.classList.contains("selected")) b.classList.remove("muted");
    };
    b.onpointerenter = (e) => {
      clearTimeout(timer);
      if (e.pointerType === "mouse")
        timer = setTimeout(() => b.classList.add("previewing"), 350);
      el.querySelectorAll(".file").forEach((f) => {
        if (f !== b) f.classList.add("muted");
      });
      align();
      b.classList.remove("muted");
    };
    b.onkeydown = (e) => {
      if (e.key === "Escape") b.onpointercancel();
      if (e.key === " ") {
        e.preventDefault();
        const was = b.classList.contains("selected");
        select(b);
        b.classList.toggle("muted", was && !b.classList.contains("muted"));
      }
    };
    b.onfocus = () => {
      align();
      b.classList.remove("muted");
    };
    b.onpointercancel = () => {
      peel.cancel();
      drag = null;
      b.classList.remove("drag");
    };
    let drag,
      suppressDouble = false,
      repeat = false;
    b.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      repeat = b.classList.contains("selected") && e.pointerType !== "mouse";
      b.classList.remove("muted");
      select(b);
      align();
      b.setPointerCapture(e.pointerId);
      suppressDouble = false;
      const reposition = p.type !== "Education" && e.pointerType === "mouse" && (e.shiftKey || !p.images);
      if (!reposition) peel.start();
      drag = [e.clientX, e.clientY, b.offsetLeft, b.offsetTop, reposition];
    };
    b.onpointermove = (e) => {
      if (!drag) return;
      let dx = e.clientX - drag[0],
        dy = e.clientY - drag[1];
      if (!drag[4]) {
        peel.move(dx, dy);
        return;
      }
      if (b.classList.contains("drag") || Math.hypot(dx, dy) >= 26) {
        peel.cancel();
        b.classList.add("drag");
        b.style.left =
          Math.max(40, Math.min(el.clientWidth - 40, drag[2] + dx)) + "px";
        b.style.top =
          Math.max(
            94,
            Math.min(el.clientHeight - (narrow ? 60 : 96), drag[3] + dy),
          ) + "px";
      }
    };
    b.onpointerup = () => {
      if (peel.end()) {
        suppressDouble = true;
        drag = null;
        return;
      }
      drag = null;
      if (b.classList.contains("drag")) {
        positions.set(i, [
          (100 * b.offsetLeft) / el.clientWidth,
          (100 * b.offsetTop) / el.clientHeight,
        ]);
        align();
        repeat = false;
        b.classList.add("muted");
        setTimeout(() => b.classList.remove("muted"), 60);
        b.classList.remove("drag");
        return;
      }
      if (repeat) location.hash = p.id || "study-" + i;
    };
    b.ondblclick = () => {
      if (!suppressDouble && b.isConnected && !el.inert)
        location.hash = p.id || "study-" + i;
    };
    b.onclick = (e) => {
      if (!e.detail) location.hash = p.id || "study-" + i;
    };
  });
}
function welcome(el, instant) {
  const bubble = el.querySelector(".bubble"),
    intro = el.querySelector(".intro");
  const lines =
    innerWidth <= 760
      ? [
          "Hello, I’m Rupak Bera.",
          "I’m a designer and developer",
          "based in Kolkata, IN.",
        ]
      : [
          "Hello, I’m Rupak Bera.",
          "I’m a designer and developer in Kolkata.",
        ];
  const text = lines.join("\n");
  const skip = instant || reduce;
  el.classList.add("ready");
  if (skip) el.classList.add("instant");
  const before = bubble.offsetWidth;
  const word = bubble.firstElementChild;
  word.textContent = "welcome!";
  word.classList.remove("swap");
  bubble.style.cssText = "";
  if (!skip) {
    const after = bubble.offsetWidth;
    bubble.animate([{ width: before + "px" }, { width: after + "px" }], {
      duration: 450,
      easing: "cubic-bezier(.34,1.56,.64,1)",
    });
  }
  intro.setAttribute("aria-label", lines.join(" "));
  intro.replaceChildren();
  let time = 450;
  for (const c of text) {
    const ch = document.createElement("span");
    ch.textContent = c;
    intro.append(ch);
    if (!skip) {
      ch.style.animationDelay = time + "ms";
      if (c !== "\n") time += c === "." ? 260 : 38;
    }
  }
  if (!skip) {
    let caret;
    const started = performance.now();
    function tick(now) {
      if (!el.isConnected) return;
      const at = [...intro.children].findLast(
        (c) => parseFloat(c.style.animationDelay) <= now - started,
      );
      if (at !== caret) {
        caret?.classList.remove("caret");
        at?.classList.add("caret");
        caret = at;
        if (at && at.textContent.trim()) readIntro(el, at);
      }
      if (now - started < time + 1800) requestAnimationFrame(tick);
      else caret?.classList.remove("caret");
    }
    requestAnimationFrame(tick);
  }
}
function glide(el, to, duration = 900) {
  if (!el.smooth) {
    el.scrollTop = to;
    return;
  }
  el.smooth.scrollTo(to, {
    duration: duration / 1000,
    easing: (v) => (v < 0.5 ? 4 * v ** 3 : 1 - 4 * (1 - v) ** 3),
    force: true,
  });
}
function about(el) {
  el.className = "about";
  const rows = [
    ["UI/UX", "Design"],
    ["Interaction", "Design"],
    ["Computer", "Vision"],
    ["Creative", "Coding"],
    ["Web", "Development"],
  ];
  el.innerHTML =
    '<article><p>I’m Rupak, a designer and developer based in Kolkata. I love giving interfaces a little personality. I sketch ideas, bring them to life in code, and fine-tune how each interaction feels.</p><button class="dark">Scroll ↓</button></article><div class="journey"><h2>What I do</h2>' +
    rows
      .map(
        ([a, b]) =>
          '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>",
      )
      .join("") +
    '<h2>My skills</h2><div class="row skills"><span>Prototyping</span><span>Visual design</span></div><div class="row skills"><span>3D interaction</span><span>Front-end</span></div>' +
    '<div class="row skills"><span>Machine learning</span><span>Python</span></div>' +
    '<div class="row skills development"><span>Motion design</span><span>Back-end development</span></div><a class="dark" href="#works">See my work ↗</a></div>';
  for (const tag of el.querySelectorAll(".skills span")) {
    tag.insertAdjacentHTML(
      "beforeend",
      '<svg aria-hidden="true" focusable="false"><rect width="100%" height="100%" rx="8"/></svg>',
    );
  }
  const items = [...el.querySelectorAll(".row")];
  let previousTop = el.scrollTop;
  const update = () => {
    if (main.lastChild !== el) return;
    const center = el.clientHeight / 2,
      radius = face.offsetWidth / 2;
    const ratio = Math.min(
      1,
      el.scrollTop / Math.max(320, el.clientHeight * 0.56),
    );
    face.style.top = 36 + 14 * (1 - (1 - ratio) ** 3) + "%";
    const cy = el.scrollTop + center;
    const moving = !reduce && el.scrollTop !== previousTop;
    previousTop = el.scrollTop;
    let nearest, proximity = 1;
    for (const row of items) {
      const delta =
        (row.offsetTop + row.offsetHeight / 2 - cy) /
        (radius + row.offsetHeight * 0.55 + 26);
      if (moving && Math.abs(delta) < Math.abs(proximity)) {
        nearest = row;
        proximity = delta;
      }
      const spread = Math.sqrt(Math.max(0, 1 - delta * delta)) * (radius + 10);
      row.style.setProperty("--push", spread + "px");
      row.classList.toggle(
        "seen",
        row.offsetTop < el.scrollTop + el.clientHeight - 24,
      );
    }
    if (nearest) readRow(el, nearest, proximity);
  };
  el.onscroll = update;
  el.querySelector("button").onclick = () =>
    glide(el, el.clientHeight * 0.56, 900);
  const obs = new ResizeObserver(update);
  obs.observe(el);
  el.cleanup = () => obs.disconnect();
  mountStickers(el, education, [[16, 33], [84, 33]], innerWidth <= 760);
  update();
}
function works(el) {
  el.className = "works";
  el.innerHTML =
    '<p>Selected work. <span>Design, development and games.</span></p><div class="grid">' +
    published
      .map(
        (p) =>
          '<a href="#' +
          p.id +
          '"><div class="cover">' +
          art(p) +
          '<span aria-hidden="true">↗</span></div>' +
          p.name +
          "<small>" +
          p.type +
          "</small></a>",
      )
      .join("") +
    "</div>";
}
function detail(el, i) {
  const p = details[i],
    next =
      published[
        (published.findIndex((q) => q.id === p.id) + 1) % published.length
      ];
  el.className = "detail journal";
  if (p.type === "Education") {
    degree(el, p);
  } else if (!p.images) {
    el.innerHTML =
      '<button class="dark">← Back</button><h1>' +
      p.name +
      '</h1><p>This folder is waiting for a project.</p><a class="dark" href="#works">Selected work ↗</a>';
  } else {
    el.innerHTML =
      '<button class="dark">← Back</button><div class="story"><div><small>' +
      p.type +
      "</small><h1>" +
      p.name +
      "</h1>" +
      (p.tech ? '<ul class="tech-list" aria-label="Technologies">' +
        p.tech.map(t => "<li>" + escapeHtml(t) + "</li>").join("") +
        '</ul><a class="live-project" target="_blank" rel="noopener noreferrer" href="' +
        escapeHtml(p.link) + '">Visit ' + p.name + ' ↗</a>' : "") +
      "</div><div><p>" +
      escapeHtml(p.description) +
      "</p>" +
      (p.link && !p.tech
        ? '<a target="_blank" rel="noopener noreferrer" href="' +
          escapeHtml(p.link) +
          '">' + "View on Behance" + ' ↗</a>'
        : "") +
      '</div></div><div class="pages">' +
      p.images
        .map((image, j) =>
          picture(image, j, image.alt || p.name + " • " + (j + 1)),
        )
        .join("") +
      '</div><div class="turn"><button>↑ Back to top</button><a class="dark" href="#' +
      next.id +
      '">Next · ' +
      next.name +
      " ↗</a></div>";
    el.querySelector(".turn button").onclick = () => glide(el, 0);
    if (p.tech) el.classList.add("development");
    viewer(el, p, glide, reduce);
  }
  el.querySelector("button").onclick = () => {
    if (p.type === "Education") location.hash = "about";
    else goBack();
  };
}
function goBack() {
  if (history.state?.from) history.back();
  else location.hash = "works";
}
const scrollRoute = sectionScroll(main, nav, names, reduce);
let current = -1,
  previousHash = "";
history.scrollRestoration = "manual";
function route() {
  const key = location.hash.slice(1).toLowerCase(),
    slot = details.findIndex((p, j) => p.id === key || key === "study-" + j),
    study = slot >= 0;
  const i = study
    ? 4
    : Math.max(
        0,
        names.findIndex((n) => n.toLowerCase() === key),
      );
  if (current === i && !study) return;
  if (study && !history.state && previousHash)
    history.replaceState({ from: previousHash }, "");
  previousHash = key || "home";
  const oldRect = face.getBoundingClientRect();
  // Capture the interpolated pose before tearing down any previous transition.
  face.getAnimations().forEach(a => a.cancel());
  for (const stale of main.querySelectorAll("section[inert]")) stale.remove();
  const old = main.lastChild,
    el = document.createElement("section");
  if (old) {
    old.smooth?.destroy();
    old.cleanup?.();
    old.inert = true;
    old.getAnimations().forEach(a => a.cancel());
  }
  main.append(el);
  document
    .querySelectorAll("nav a")
    .forEach((a, j) => a.classList.toggle("active", j === (study ? (details[slot].type === "Education" ? 2 : 3) : i + 1)));
  face.style.marginTop = "";
  $("footer").hidden = i !== 0;
  face.className = ["", "bio", "away", "mini", "away"][i];
  face.style.top = "";
  face.style.left = "";
  [home, about, works, contact, detail][i](el, slot);
  soundtrack(el);
  // Scrolling back enters the previous long section where reading left off.
  const fromScroll = old && scrollRoute(key);
  if (!(fromScroll && i < current && (i === 1 || i === 2))) {
    el.scrollTop = 0;
    if (i === 1) el.onscroll();
  } else {
    el.scrollTop = el.scrollHeight;
    el.onscroll?.();
  }
  const reduceAnimations = reduce || !old;
  if (!reduceAnimations && (i === 2 || i === 4)) {
    const entries = el.querySelectorAll(
      ".grid a, .detail>h1, .detail>p, .detail>.track",
    );
    entries.forEach((entry, j) =>
      entry.animate(
        [
          { opacity: 0, translate: "0 16px" },
          { opacity: 1, translate: "0 0" },
        ],
        {
          duration: 800,
          delay: 80 * (j % 3),
          easing: "cubic-bezier(.22,1,.36,1)",
          fill: "backwards",
        },
      ),
    );
  }
  if (old) {
    const vertical = study,
      rank = [1, 2, 3, 4, 3.5],
      sign = vertical || rank[i] > rank[current] ? 1 : -1;
    const off = (n) =>
      "translate" + (vertical ? "Y" : "X") + "(" + n * sign * 100 + "%)";
    const peeling = vertical && document.querySelector(".peel-glass");
    const opts = {
      duration: reduce ? 0 : peeling ? 940 : vertical ? 600 : 520,
      easing: "cubic-bezier(.65,0,.25,1)",
      fill: "both",
    };
    const hasHead = (n) => [0, 1, 3].includes(n);

    const startRect = face.getBoundingClientRect();
    if (hasHead(i) && hasHead(current)) {
      face.animate(
        [
          {
            top:
              oldRect.top +
              oldRect.height / 2 -
              main.getBoundingClientRect().top +
              "px",
            left:
              oldRect.left +
              oldRect.width / 2 -
              main.getBoundingClientRect().left +
              "px",
            width: oldRect.width + "px",
            height: oldRect.height + "px",
          },
          {
            top:
              startRect.top +
              startRect.height / 2 -
              main.getBoundingClientRect().top +
              "px",
            left:
              startRect.left +
              startRect.width / 2 -
              main.getBoundingClientRect().left +
              "px",
            width: startRect.width + "px",
            height: startRect.height + "px",
          },
        ],
        { ...opts, duration: reduce ? 0 : 650, fill: "backwards" },
      );
    } else if (hasHead(current)) {
      const lift =
        oldRect.top + oldRect.height / 2 - main.getBoundingClientRect().top;
      const previousPose = {
        left: oldRect.left + oldRect.width/2 - main.getBoundingClientRect().left + "px",
        width: oldRect.width + "px", height: oldRect.height + "px"
      };
      face.animate(
        [
          { ...previousPose, top: lift + "px", opacity: 1, translate: "0 0" },
          {
            ...previousPose, top: lift + "px",
            opacity: 1,
            translate: vertical
              ? "0 -" + main.clientHeight + "px"
              : -sign * main.clientWidth + "px 0",
          },
        ],
        { ...opts, fill: "backwards" },
      );
    } else if (hasHead(i)) {
      face.animate(
        [{ translate: sign * main.clientWidth + "px 0" }, { translate: "0 0" }],
        { ...opts, fill: "backwards" },
      );
    }
    if (!vertical && !reduce) slide(old, el, sign, opts);
    else {
      old
        .animate([{ transform: "none" }, { transform: off(-1) }], opts)
        .finished.then(() => old.remove(), () => old.remove());
      el.animate([{ transform: off(1) }, { transform: "none" }], opts);
    }
  }
  const header = $("header");
  header.classList.remove("glass");
  el.addEventListener("scroll", () => {
    if (el === main.lastChild)
      header.classList.toggle("glass", el.scrollTop > 8);
  });
  if (!reduce)
    el.smooth = new Lenis({
      wrapper: el,
      content: el,
      lerp: 0.1,
      autoRaf: true,
      prevent: (node) => node.matches?.("textarea,.thread"),
    });
  if (i === 3)
    el.addEventListener("scroll", () => {
      if (el === main.lastChild) face.style.marginTop = -el.scrollTop + "px";
    });
  current = i;
}
onhashchange = route;
onkeydown = (e) => {
  if (e.key === "Escape") {
    menu(false);
    document.querySelectorAll(".file").forEach((b) => b.classList.add("muted"));
    if (current === 4) {
      if (main.lastChild.classList.contains("degree")) location.hash = "about";
      else goBack();
    }
    else document.querySelector(".selected")?.classList.remove("selected");
  }
};
route();
const start = performance.now();
let modelReady = false;
function loading(now) {
  const p = Math.max(0, Math.min(1, (now - start - 300) / 2200));
  const fraction = Math.min(modelReady ? 1 : 0.99, 1 - (1 - p) ** 2.2);
  const bubble = main.lastChild.querySelector(".bubble");
  if (bubble) {
    const word = bubble.firstElementChild;
    const label = "loading " + Math.round(fraction * 100) + "%";
    if (word.textContent !== label) {
      const before = bubble.offsetWidth;
      word.textContent = label;
      if (!reduce && Math.abs(before - bubble.offsetWidth) > 5)
        bubble.animate(
          [{ width: before + "px" }, { width: bubble.offsetWidth + "px" }],
          { duration: 450, easing: "cubic-bezier(.34,1.56,.64,1)" },
        );
    }
    bubble.style.setProperty("--fill", fraction ** 2.5 * 100 + "%");
    bubble.style.color = fraction > 0.76 ? "#151515" : "white";
    if (now - start >= 2750 && modelReady) word.classList.add("swap");
  }
  if (modelReady && (reduce || now - start >= 2950)) {
    loaded = true;
    if (bubble) welcome(main.lastChild, false);
  } else requestAnimationFrame(loading);
}
requestAnimationFrame(loading);
portrait(() => {})
  .catch((e) => {
    console.error(e);
    const still = new Image();
    still.id = "head";
    still.alt = "Rupak Bera";
    still.src = "/portrait-still.webp";
    face.replaceChildren(still);
  })
  .finally(() => (modelReady = true));
let narrow = innerWidth <= 760;
window.addEventListener("resize", () => {
  if (narrow !== innerWidth <= 760) {
    narrow = !narrow;
    desktopPage = 0;
    positions.clear();
    menu(false);
    if (current === 0) {
      main.lastChild.cleanup?.();
      main.lastChild.cleanup = null;
      home(main.lastChild);
    }
    face.style.marginTop = "";
  }
});
