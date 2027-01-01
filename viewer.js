import "./viewer.css";

export function viewer(el, project, glide, reduce) {
  const pages = [...el.querySelectorAll(".pages img")];
  const abort = new AbortController(),
    opts = { signal: abort.signal };
  const root = document.createElement("aside");
  root.className = "index-rail";
  root.setAttribute("aria-label", "Project pages");
  root.innerHTML = `<button class="count" aria-label="Toggle page thumbnails" aria-expanded="true"></button>
 <div class="reel-pages" data-lenis-prevent></div>
 <button class="inspect" aria-label="Open fullscreen viewer" title="Fullscreen">
 <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/></svg></button>
 <div class="proof" hidden><img alt=""><span></span></div>`;
  document.querySelector("#sky").append(root);
  const rail = root.querySelector(".reel-pages"),
    count = root.querySelector(".count"),
    proof = root.querySelector(".proof");
  const mobile = matchMedia("(max-width:760px)");
  let current = -1,
    open = !mobile.matches;
  function toggle(val) {
    open = val;
    root.classList.toggle("folded", !open);
    count.setAttribute("aria-expanded", open);
    proof.hidden = true;
    if (open && current >= 0) center(current);
  }
  toggle(open);
  mobile.addEventListener("change", () => toggle(!mobile.matches), opts);
  count.onclick = () => toggle(!open);
  function number(i) {
    return String(i + 1).padStart(2, "0");
  }
  const dialog = document.createElement("dialog");
  dialog.className = "inspector";
  dialog.setAttribute("aria-label", "Project image viewer");
  dialog.innerHTML = `<div class="inspect-bar"><span></span><button aria-label="Previous page">←</button><output></output><button aria-label="Next page">→</button>
 <button aria-label="Zoom out">−</button><button aria-label="Reset zoom">100%</button><button aria-label="Zoom in">+</button><button aria-label="Close viewer">×</button></div>
 <div class="viewport"><img draggable="false" alt=""></div>`;
  document.body.append(dialog);
  const port = dialog.querySelector(".viewport"),
    photo = port.firstElementChild;
  const [prev, next, out, reset, plus, close] =
    dialog.querySelectorAll("button");
  const output = dialog.querySelector("output");
  let position = 0,
    zoom = 1;
  dialog.querySelector("span").textContent = project.name;
  function scale(value) {
    const w = port.clientWidth,
      h = port.clientHeight;
    const cx = (port.scrollLeft + w / 2) / Math.max(1, port.scrollWidth),
      cy = (port.scrollTop + h / 2) / Math.max(1, port.scrollHeight);
    zoom = Math.min(5, Math.max(1, value));
    const src = pages[position],
      ratio = Math.min(w / src.width, h / src.height);
    photo.style.width = Math.round(src.width * ratio * zoom) + "px";
    photo.style.height = Math.round(src.height * ratio * zoom) + "px";
    port.scrollLeft = cx * port.scrollWidth - w / 2;
    port.scrollTop = cy * port.scrollHeight - h / 2;
    port.classList.toggle("zoomed", zoom > 1);
    reset.textContent = Math.round(zoom * 100) + "%";
    out.disabled = zoom <= 1;
    plus.disabled = zoom >= 5;
  }
  function inspect(i) {
    if (i < 0 || i >= pages.length) return;
    proof.hidden = true;
    position = i;
    if (!dialog.open) dialog.showModal();
    photo.src = pages[i].src;
    photo.alt = pages[i].alt;
    output.textContent = number(i) + " / " + pages.length;
    prev.disabled = i === 0;
    next.disabled = i === pages.length - 1;
    scale(1);
  }
  root.querySelector(".inspect").onclick = () => inspect(Math.max(0, current));
  prev.onclick = () => inspect(position - 1);
  next.onclick = () => inspect(position + 1);
  close.onclick = () => dialog.close();
  out.onclick = () => scale(zoom / 1.35);
  plus.onclick = () => scale(zoom * 1.35);
  reset.onclick = () => scale(1);
  window.addEventListener(
    "resize",
    () => {
      if (dialog.open) scale(zoom);
    },
    opts,
  );
  dialog.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "ArrowRight") next.click();
    if (e.key === "ArrowLeft") prev.click();
    if (e.key === "+" || e.key === "=") plus.click();
    if (e.key === "-") out.click();
    if (e.key === "0") reset.click();
  };
  dialog.onclose = () => {
    if (el.isConnected && !el.inert && position !== current) jump(position);
  };
  let pan;
  port.onpointerdown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    port.setPointerCapture(e.pointerId);
    pan = [e.clientX, e.clientY, port.scrollLeft, port.scrollTop];
  };
  port.onpointermove = (e) => {
    if (!pan) return;
    port.scrollLeft = pan[2] + pan[0] - e.clientX;
    port.scrollTop = pan[3] + pan[1] - e.clientY;
  };
  port.onpointerup = (e) => {
    if (pan && Math.hypot(e.clientX - pan[0], e.clientY - pan[1]) < 4)
      scale(zoom > 1 ? 1 : 2);
    pan = null;
  };
  port.onlostpointercapture = () => (pan = null);
  function jump(i) {
    const offset =
      pages[i].getBoundingClientRect().top -
      el.getBoundingClientRect().top +
      el.scrollTop;
    const gap = Math.max(84, (el.clientHeight - pages[i].offsetHeight) * 0.5);
    glide(el, Math.max(0, offset - gap), 620);
    if (mobile.matches) toggle(false);
    proof.hidden = true;
  }
  function showProof(i, button) {
    if (mobile.matches) return;
    proof.querySelector("img").src = pages[i].src;
    proof.querySelector("span").textContent =
      number(i) + "  /  " + pages[i].alt;
    proof.hidden = false;
    proof.style.top =
      Math.max(
        0,
        Math.min(
          root.clientHeight - proof.offsetHeight,
          button.getBoundingClientRect().top -
            root.getBoundingClientRect().top -
            proof.offsetHeight / 2 +
            18,
        ),
      ) + "px";
  }
  const buttons = pages.map((img, i) => {
    const b = document.createElement("button"),
      thumb = new Image();
    b.setAttribute("aria-label", "Page " + number(i) + " · " + img.alt);
    thumb.alt = "";
    thumb.loading = "lazy";
    thumb.decoding = "async";
    thumb.src = img.src;
    b.append(thumb);
    rail.append(b);
    b.onclick = () => jump(i);
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse") showProof(i, b);
    };
    b.onfocus = () => {
      if (b.matches(":focus-visible")) showProof(i, b);
    };
    b.onpointerleave = b.onblur = () => (proof.hidden = true);
    img.onclick = () => inspect(i);
    return b;
  });
  function center(i) {
    const b = buttons[i];
    rail.scrollTo({
      top: b.offsetTop + (b.offsetHeight - rail.clientHeight) / 2,
      behavior: reduce ? "instant" : "smooth",
    });
  }
  function sync() {
    const line = el.getBoundingClientRect().top + el.clientHeight * 0.48;
    let n = 0;
    while (
      n + 1 < pages.length &&
      pages[n + 1].getBoundingClientRect().top <= line
    )
      n++;
    if (n === current) return;
    buttons[current]?.removeAttribute("aria-current");
    current = n;
    buttons[n].setAttribute("aria-current", "page");
    count.textContent = number(n) + "/" + pages.length;
    if (open && !rail.matches(":hover,:focus-within")) center(n);
  }
  const observer = new ResizeObserver(sync);
  observer.observe(el.querySelector(".pages"));
  el.addEventListener("scroll", sync, { ...opts, passive: true });
  rail.onscroll = () => (proof.hidden = true);
  sync();
  el.cleanup = () => {
    abort.abort();
    observer.disconnect();
    root.remove();
    dialog.remove();
  };
}
