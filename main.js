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
let dots = [];
function particles(e, n) {
  if (reduce) return;
  const r = dust.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    let a = Math.random() * 6.28,
      v = n > 5 ? 3 : Math.random() * 1.2;
    dots.push([
      e.clientX - r.left,
      e.clientY - r.top,
      v * Math.cos(a),
      v * Math.sin(a),
      1,
    ]);
  }
}
onpointermove = (e) => particles(e, 3);
onpointerdown = (e) => particles(e, 44);
function paint() {
  if (dust.width !== main.clientWidth || dust.height !== main.clientHeight) {
    dust.width = main.clientWidth;
    dust.height = main.clientHeight;
  }
  ctx.clearRect(0, 0, dust.width, dust.height);
  dots = dots.filter((d) => d[4] > 0);
  for (const d of dots) {
    ctx.fillStyle = "rgba(69,100,142," + d[4] * 0.23 + ")";
    ctx.fillRect(
      Math.round((d[0] += d[2]) / 5) * 5,
      Math.round((d[1] += d[3]) / 5) * 5,
      4,
      4,
    );
    d[4] -= 0.035;
  }
  requestAnimationFrame(paint);
}
paint();
const projects = ["✳", "◒", "✦", "◩", "✺", "◈"].map((mark, i) => ({
  mark,
  name: "Study 0" + (i + 1),
  style:
    "--bg:" +
    ["#1445df", "#fff", "#ed8007", "#fff", "#18191c", "#ed24ac"][i] +
    ";--ink:" +
    ["white", "#151515", "white", "#679342", "white", "white"][i],
}));
const art = (p) =>
  '<div class="art" style="' + p.style + '">' + p.mark + "</div>";
let loaded = false;
const layout = (Number(sessionStorage.getItem("scatter") || -1) + 1) % 4;
sessionStorage.setItem("scatter", layout);
const positions = new Map();
function home(el) {
  el.innerHTML =
    '<div class="bubble">loading 0%</div><div class="intro"></div>';
  const narrow = innerWidth < 700;
  const coords = narrow
    ? [
        [15, 21],
        [72, 18],
        [87, 40],
        [13, 49],
        [18, 80],
        [80, 81],
      ]
    : [
        [12, 29],
        [72, 17],
        [92, 42],
        [23, 57],
        [8, 83],
        [81, 84],
      ];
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
      [x, y] = positions.get(i) || coords[(i + layout) % 6];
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
      i * 55 +
      "ms";
    b.innerHTML =
      '<span class="icon">' +
      p.mark +
      "</span><small>" +
      p.name +
      '</small><span class="peek">' +
      art(p) +
      "</span>";
    el.append(b);
    const align = () => {
      const half = b.querySelector(".peek").offsetWidth / 2 + 6;
      const center = Math.max(
        half,
        Math.min(el.clientWidth - half, b.offsetLeft),
      );
      b.querySelector(".peek").style.left =
        center - b.offsetLeft + b.offsetWidth / 2 + "px";
      b.classList.toggle("low", b.offsetTop < 210);
    };
    b.onpointerenter = align;
    b.onfocus = align;
    b.onpointercancel = () => {
      drag = null;
      b.classList.remove("drag");
    };
    let drag,
      last = 0;
    b.onpointerdown = (e) => {
      select(b);
      b.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY, b.offsetLeft, b.offsetTop];
    };
    b.onpointermove = (e) => {
      if (!drag) return;
      let dx = e.clientX - drag[0],
        dy = e.clientY - drag[1];
      if (Math.hypot(dx, dy) > 5) {
        b.classList.add("drag");
        b.style.left =
          Math.max(40, Math.min(el.clientWidth - 40, drag[2] + dx)) + "px";
        b.style.top =
          Math.max(94, Math.min(el.clientHeight - 96, drag[3] + dy)) + "px";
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
        last = 0;
        b.classList.remove("drag");
        return;
      }
      if (Date.now() - last < 500) location.hash = "study-" + i;
      last = Date.now();
    };
    b.onclick = (e) => {
      if (!e.detail) location.hash = "study-" + i;
    };
  });
  if (loaded) welcome(el, true);
}
function welcome(el, instant) {
  el.classList.add("ready");
  el.querySelector(".bubble").textContent = "welcome!";
  const intro = el.querySelector(".intro"),
    s = "Hello, my name is Rupak. I am a\nUI/UX Designer based in Kolkata, IN.";
  intro.style.whiteSpace = "pre-line";
  const start = performance.now();
  function type() {
    const i =
      instant || reduce
        ? s.length
        : 1 + Math.floor((performance.now() - start) / 23);
    intro.textContent = s.slice(0, i);
    if (i < s.length) requestAnimationFrame(type);
  }
  type();
}
function about(el) {
  el.className = "about";
  el.innerHTML =
    '<article><p>Hello, my name is Rupak. I’m a UI/UX designer and computer science student in Kolkata. I design interfaces and build interactive experiences for the web.</p><button class="dark">Scroll ↓</button></article><article><h2>What I do</h2><div class="pair"><span>Product design<br>Interaction design</span><span>Web development<br>Creative coding</span></div></article><article><h2>My skills</h2><div class="pair"><span>Prototyping<br>Visual design</span><span>3D interaction<br>Front-end</span></div><a class="dark" href="#works">See my work ↗</a></article>';
  el.querySelector("button").onclick = () =>
    el.scrollTo({
      top: el.clientHeight,
      behavior: reduce ? "instant" : "smooth",
    });
  el.onscroll = () => {
    if (el === main.lastChild)
      face.style.top =
        36 + 14 * Math.min(1, el.scrollTop / el.clientHeight) + "%";
  };
}
function works(el) {
  el.className = "works";
  el.innerHTML =
    '<p>Selected work. <span>UI/UX and interaction design.</span></p><div class="grid">' +
    projects
      .map(
        (p, i) =>
          '<a href="#study-' + i + '">' + art(p) + p.name + " &nbsp;↗</a>",
      )
      .join("") +
    "</div>";
}
function contact(el) {
  el.className = "contacts";
  el.innerHTML =
    '<p>Get in touch with me!</p><div class="chat"><div class="who">Rupak ›</div><small>Today</small><div class="msg">Hey there!</div><div class="msg">You can find my work and reach me through GitHub.</div><a class="msg" href="https://github.com/rupakbera21">View GitHub profile ↗</a></div>';
}
function detail(el, i) {
  const p = projects[i];
  el.className = "detail";
  el.innerHTML =
    '<button class="dark">↓ Back</button><h1>' +
    p.name +
    '</h1><p>UI/UX · Preview layout</p><div class="track"><div class="browser"><div>● &nbsp;● &nbsp;●</div>' +
    '<div class="film">' +
    art(p) +
    art(projects[(i + 1) % 6]) +
    '</div></div></div><a class="dark" href="#study-' +
    ((i + 1) % 6) +
    '">Next study ↗</a>';
  el.querySelector("button").onclick = goBack;
  const film = el.querySelector(".film"),
    frame = film.parentElement,
    track = frame.parentElement;
  el.onscroll = () => {
    const progress = Math.max(
      0,
      Math.min(
        1,
        (el.scrollTop - track.offsetTop + 85) /
          (track.offsetHeight - frame.offsetHeight),
      ),
    );
    film.style.transform =
      "translateY(" +
      -progress * (film.offsetHeight - frame.clientHeight + 48) +
      "px)";
  };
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
  const old = main.lastChild,
    el = document.createElement("section");
  main.append(el);
  document
    .querySelectorAll("nav a")
    .forEach((a, j) => a.classList.toggle("active", j === (study ? 3 : i + 1)));
  $("footer").hidden = i !== 0;
  face.className = ["", "bio", "away", "mini", "away"][i];
  face.style.top = "";
  [home, about, works, contact, detail][i](el, Number(key.at(-1)));
  if (old) {
    old.inert = true;
    const vertical = study || current === 4,
      sign = i >= current ? 1 : -1;
    const off = (n) =>
      "translate" + (vertical ? "Y" : "X") + "(" + n * sign * 100 + "%)";
    const opts = {
      duration: reduce ? 0 : vertical ? 600 : 520,
      easing: "cubic-bezier(.76,0,.24,1)",
      fill: "both",
    };
    old
      .animate([{ transform: "none" }, { transform: off(-1) }], opts)
      .finished.then(() => old.remove());
    el.animate([{ transform: off(1) }, { transform: "none" }], opts);
  }
  current = i;
}
onhashchange = route;
onkeydown = (e) => {
  if (e.key === "Escape") {
    if (current === 4) goBack();
    else document.querySelector(".selected")?.classList.remove("selected");
  }
};
route();
portrait((v) => {
  if ($(".bubble")) $(".bubble").textContent = "loading " + v + "%";
})
  .catch((e) => {
    console.error(e);
    face.textContent = "RB";
  })
  .finally(() => {
    loaded = true;
    if (main.lastChild.querySelector(".bubble")) welcome(main.lastChild, false);
  });
