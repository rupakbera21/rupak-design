import Lenis from "lenis";
import "@fontsource/inter-tight/latin-500.css";
import "./style.css";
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
const art = (p) =>
  '<div class="art" style="' + p.style + '">' + p.mark + "</div>";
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
    '<div class="bubble">loading 0%</div><div class="intro"></div>';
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
  )[layout];
  if (narrow) {
    el.insertAdjacentHTML(
      "beforeend",
      '<div class="endlinks"><a class="dark" href="#contacts">Contact Me ↗</a><a href="https://github.com/rupakbera21">GitHub ↗</a>Copyright © 2026 by Rupak Bera.</div>',
    );
    el.onscroll = () => {
      if (main.lastChild === el) face.style.marginTop = -el.scrollTop + "px";
    };
  }
  const select = (b) => {
    el.querySelectorAll(".file").forEach((f) =>
      f.classList.toggle("selected", b === f),
    );
  };
  el.onpointerdown = (e) => {
    if (e.target === el) select(null);
  };
  projects.forEach((p, i) => {
    const b = document.createElement("button"),
      [x, y] = positions.get(i) || coords[i];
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
      (260 + i * 70) +
      "ms";
    b.style.setProperty("--fr", [-16, 14, -12, 18, -15, 12][i] + "deg");
    b.innerHTML =
      '<span class="icon">' +
      p.mark +
      "</span><small>" +
      p.name +
      '</small><span class="peek">' +
      art(p) +
      '<span class="caption">' +
      p.name +
      '<em>UI/UX</em></span><span class="summary">Interaction preview</span><span class="hint">' +
      (matchMedia("(hover:none)").matches ? "Tap again" : "Double-click") +
      " to open</span></span>";
    el.append(b);
    const preview = b.querySelector(".peek");
    const align = () => {
      const mid = b.offsetLeft,
        w = preview.offsetWidth,
        h = preview.offsetHeight;
      const left = Math.max(8, Math.min(mid - w / 2, el.clientWidth - w - 8));
      const top = b.offsetTop - b.offsetHeight / 2,
        below = top - h - 12 < 8;
      const preferred = below
        ? b.offsetTop + b.offsetHeight / 2 + 42
        : top - h - 12;
      const y = Math.max(8, Math.min(preferred, el.clientHeight - h - 8));
      preview.style.left = left - mid + b.offsetWidth / 2 + "px";
      preview.style.top = y - top + "px";
      preview.style.transformOrigin =
        mid - left + "px " + (below ? 0 : h) + "px";
    };
    const resize = new ResizeObserver(align);
    resize.observe(el);
    const cleanup = el.cleanup;
    el.cleanup = () => {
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
      drag = null;
      b.classList.remove("drag");
    };
    let drag,
      repeat = false;
    b.onpointerdown = (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      repeat = b.classList.contains("selected") && e.pointerType !== "mouse";
      b.classList.remove("muted");
      select(b);
      align();
      b.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, b.offsetLeft, b.offsetTop];
    };
    b.onpointermove = (e) => {
      if (!drag) return;
      let dx = e.clientX - drag[0],
        dy = e.clientY - drag[1];
      if (Math.hypot(dx, dy) >= 4) {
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
      if (repeat) location.hash = "study-" + i;
    };
    b.ondblclick = () => {
      if (b.isConnected && !el.inert) location.hash = "study-" + i;
    };
    b.onclick = (e) => {
      if (!e.detail) location.hash = "study-" + i;
    };
  });
  if (loaded) welcome(el, true);
}
function welcome(el, instant) {
  const bubble = el.querySelector(".bubble"),
    intro = el.querySelector(".intro");
  const lines =
    innerWidth <= 760
      ? [
          "Hello, my name is Rupak.",
          "I am a UI/UX Designer",
          "based in Kolkata, IN.",
        ]
      : [
          "Hello, my name is Rupak. I am a",
          "UI/UX Designer based in Kolkata, IN.",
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
    ["Computer", "Science"],
    ["Creative", "Coding"],
    ["Web", "Development"],
  ];
  el.innerHTML =
    '<article><p>Hello, my name is Rupak. I’m a UI/UX designer and computer science student in Kolkata. I design interfaces and build interactive experiences for the web.</p><button class="dark">Scroll ↓</button></article><div class="journey"><h2>What I do</h2>' +
    rows
      .map(
        ([a, b]) =>
          '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>",
      )
      .join("") +
    '<h2>My skills</h2><div class="row skills"><span>Prototyping</span><span>Visual design</span></div><div class="row skills"><span>3D interaction</span><span>Front-end</span></div><a class="dark" href="#works">See my work ↗</a></div>';
  const items = [...el.querySelectorAll(".row")];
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
    for (const row of items) {
      const delta =
        (row.offsetTop + row.offsetHeight / 2 - cy) /
        (radius + row.offsetHeight * 0.55 + 26);
      const spread = Math.sqrt(Math.max(0, 1 - delta * delta)) * (radius + 10);
      row.style.setProperty("--push", spread + "px");
      row.classList.toggle(
        "seen",
        row.offsetTop < el.scrollTop + el.clientHeight - 24,
      );
    }
  };
  el.onscroll = update;
  el.addEventListener("scrollend", () => {
    if (reduce || el.smooth?.isScrolling || el !== main.lastChild) return;
    const half = el.clientHeight / 2;
    const stops = [
      0,
      el.clientHeight * 0.56,
      items[2].offsetTop + items[2].offsetHeight / 2 - half,
      (items[4].offsetTop + items[5].offsetTop) / 2 - half,
      el.scrollHeight - el.clientHeight,
    ];
    const y = stops.sort(
      (a, b) => Math.abs(el.scrollTop - a) - Math.abs(el.scrollTop - b),
    )[0];
    const distance = Math.abs(y - el.scrollTop);
    if (distance > 2 && distance < half * 0.27) glide(el, y, 350);
  });
  el.querySelector("button").onclick = () =>
    glide(el, el.clientHeight * 0.56, 900);
  const obs = new ResizeObserver(update);
  obs.observe(el);
  el.cleanup = () => obs.disconnect();
  update();
}
function works(el) {
  el.className = "works";
  el.innerHTML =
    '<p>Selected work. <span>UI/UX and interaction design.</span></p><div class="grid">' +
    projects
      .map(
        (p, i) =>
          '<a href="#study-' +
          i +
          '">' +
          '<div class="cover">' +
          art(p) +
          '<span aria-hidden="true">↗</span></div>' +
          p.name +
          "<small>UI/UX</small></a>",
      )
      .join("") +
    "</div>";
}
function contact(el) {
  el.className = "contacts";
  el.innerHTML =
    '<p>Get in touch with me!</p><div class="chat"><div class="who">Rupak ›</div><small>Today at ' +
    new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }) +
    '</small><div class="thread"></div><form><textarea rows="1" aria-label="Local message draft" placeholder="Draft a message"></textarea><button disabled aria-label="Copy draft" title="Copy draft">⧉</button></form><small role="status">Draft only · Copy to clipboard</small></div>';
  const thread = el.querySelector(".thread"),
    field = el.querySelector("textarea"),
    btn = el.querySelector("button"),
    status = el.querySelector("[role=status]");
  const lines = [
    "Hey there!",
    "You can find my work and reach me through GitHub.",
    "View GitHub profile ↗",
  ];
  const delay = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  (async () => {
    for (const [i, line] of lines.entries()) {
      await delay(i ? 650 : 150);
      if (!el.isConnected) return;
      const node = document.createElement(i === 2 ? "a" : "div");
      node.className = "msg";
      if (i === 2) node.href = "https://github.com/rupakbera21";
      node.innerHTML = '<i class="typing"><b></b><b></b><b></b></i>';
      thread.append(node);
      await delay(1300);
      if (!el.isConnected) return;
      node.textContent = line;
      if (!reduce)
        node.animate(
          [
            { opacity: 0, transform: "scale(.6)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" },
        );
    }
  })();
  field.oninput = () => {
    btn.disabled = !field.value.trim();
    field.style.height = "auto";
    field.style.height = Math.min(96, field.scrollHeight) + "px";
  };
  el.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = "Copied · Paste into your preferred app";
    } catch {
      field.select();
      status.textContent = "Select Copy to keep your draft";
    }
  };
}
function detail(el, i) {
  const p = projects[i];
  el.className = "detail";
  const labels = ["Overview", "Interface", "Details"];
  el.innerHTML =
    '<button class="dark">↓ Back</button><h1>' +
    p.name +
    '</h1><p>UI/UX · Preview layout</p><div class="track"><div class="browser"><div class="tabs">' +
    labels
      .map((l, j) => '<button data-tab="' + j + '">' + l + "</button>")
      .join("") +
    '</div><div class="address"></div><div class="film">' +
    labels.map((l, j) => art(projects[(i + j) % 6])).join("") +
    '</div></div></div><a class="dark" href="#study-' +
    ((i + 1) % 6) +
    '">Next study ↗</a>';
  el.querySelector("button").onclick = goBack;
  const film = el.querySelector(".film"),
    frame = film.parentElement,
    track = frame.parentElement,
    tabs = [...el.querySelectorAll("[data-tab]")];
  let start, travel;
  function sync() {
    const y = Math.max(0, Math.min(travel, el.scrollTop - start));
    film.style.transform = "translateY(" + -y + "px)";
    let index = 0;
    [...film.children].forEach((c, j) => {
      if (
        c.offsetTop - film.firstElementChild.offsetTop <=
        y + frame.clientHeight * 0.35
      )
        index = j;
    });
    if (y >= travel - 3) index = 2;
    tabs.forEach((tab, j) =>
      tab.setAttribute("aria-pressed", String(j === index)),
    );
    el.querySelector(".address").textContent = p.name + " / " + labels[index];
  }
  function fit() {
    start = track.offsetTop - 85;
    travel = Math.max(1, film.offsetHeight - frame.clientHeight + 78);
    track.style.height = frame.offsetHeight + travel + "px";
    sync();
  }
  tabs.forEach(
    (tab, j) =>
      (tab.onclick = () =>
        glide(
          el,
          start +
            Math.min(
              travel,
              film.children[j].offsetTop - film.firstElementChild.offsetTop,
            ),
        )),
  );
  const obs = new ResizeObserver(fit);
  obs.observe(frame);
  obs.observe(film);
  el.cleanup = () => obs.disconnect();
  el.onscroll = sync;
  fit();
}
function goBack() {
  if (history.state?.from) history.back();
  else location.hash = "works";
}
let current = -1,
  previousHash = "";
function route() {
  const key = location.hash.slice(1).toLowerCase(),
    study = /^study-[0-5]$/.test(key);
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
  const old = main.lastChild,
    el = document.createElement("section");
  main.append(el);
  document
    .querySelectorAll("nav a")
    .forEach((a, j) => a.classList.toggle("active", j === (study ? 3 : i + 1)));
  face.style.marginTop = "";
  $("footer").hidden = i !== 0;
  face.className = ["", "bio", "away", "mini", "away"][i];
  face.style.top = "";
  [home, about, works, contact, detail][i](el, Number(key.at(-1)));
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
    old.smooth?.destroy();
    old.cleanup?.();
    old.inert = true;
    const vertical = study,
      rank = [1, 2, 3, 4, 3.5],
      sign = vertical || rank[i] > rank[current] ? 1 : -1;
    const off = (n) =>
      "translate" + (vertical ? "Y" : "X") + "(" + n * sign * 100 + "%)";
    const opts = {
      duration: reduce ? 0 : vertical ? 600 : 520,
      easing: "cubic-bezier(.65,0,.25,1)",
      fill: "both",
    };
    const hasHead = (n) => [0, 1, 3].includes(n);
    face.getAnimations().forEach((a) => a.cancel());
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
            width: oldRect.width + "px",
            height: oldRect.height + "px",
          },
          {
            top:
              startRect.top +
              startRect.height / 2 -
              main.getBoundingClientRect().top +
              "px",
            width: startRect.width + "px",
            height: startRect.height + "px",
          },
        ],
        { ...opts, duration: reduce ? 0 : 650, fill: "none" },
      );
    } else if (hasHead(current)) {
      const lift =
        oldRect.top + oldRect.height / 2 - main.getBoundingClientRect().top;
      face.animate(
        [
          { top: lift + "px", opacity: 1, translate: "0 0" },
          {
            top: lift + "px",
            opacity: 1,
            translate: vertical
              ? "0 -" + main.clientHeight + "px"
              : -sign * main.clientWidth + "px 0",
          },
        ],
        { ...opts, fill: "none" },
      );
    } else if (hasHead(i)) {
      face.animate(
        [{ translate: sign * main.clientWidth + "px 0" }, { translate: "0 0" }],
        { ...opts, fill: "none" },
      );
    }
    old
      .animate([{ transform: "none" }, { transform: off(-1) }], opts)
      .finished.then(() => old.remove());
    el.animate([{ transform: off(1) }, { transform: "none" }], opts);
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
    if (current === 4) goBack();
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
    face.textContent = "RB";
  })
  .finally(() => (modelReady = true));
let narrow = innerWidth <= 760;
window.addEventListener("resize", () => {
  if (narrow !== innerWidth <= 760) {
    narrow = !narrow;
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
