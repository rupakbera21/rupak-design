"use strict";
const $ = (id) => document.getElementById(id);
const marks = Array.from("✳◒✦◩✺◈✷✲✸✹✴✧✥✤✣✢✱✽✻✼◉◍◐◑◓◔◕◧◨◪◫◬◭◮◰◱◲◳◴◵◶◷◆◇◎◌");
const tones = [
  ["#1445df", "white"],
  ["#fff", "#151515"],
  ["#ed8007", "white"],
  ["#fff", "#679342"],
  ["#18191c", "white"],
  ["#5953d9", "white"],
  ["#acf682", "#163a24"],
  ["#ffcae4", "#942557"],
];
let catalog = [],
  pages = [],
  head,
  mark,
  bg,
  ink,
  busy = false;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function note(s) {
  $("status").textContent = s;
  $("status").hidden = !s;
}
window.addEventListener("pointermove", (e) => {
  const style = document.documentElement.style;
  style.setProperty("--x", 30 + (40 * e.clientX) / innerWidth + "%");
  style.setProperty("--y", 30 + (40 * e.clientY) / innerHeight + "%");
});
async function api(action, fields = {}) {
  const res = await fetch("/api/studio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify({ action, ...fields }),
  });
  const result = await res
    .json()
    .catch(() => ({ error: "Could not reach the studio service." }));
  if (!res.ok || result.error) {
    if (res.status === 401 && !$("desk").hidden) {
      resetPasswordForm();
      clearMail();
      $("desk").hidden = $("lock").hidden = true;
      $("gate").hidden = false;
      mode("password");
    }
    throw Error(result.error || "Request failed.");
  }
  return result;
}
const signIn = (action, email, password, code) =>
  api(action, { email, password, code });
const logout = () => api("logout");
async function loadCatalog() {
  ({ head, catalog } = await api("read"));
}
const encode = (bytes) => {
  let s = "";
  for (let k = 0; k < bytes.length; k += 8192)
    s += String.fromCharCode(...bytes.subarray(k, k + 8192));
  return btoa(s);
};
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
let method = "send",
  waiting = false;
function mode(next) {
  method = next;
  const pw = next === "password",
    code = next === "verify";
  $("passwordField").hidden = $("password").disabled = !pw;
  $("codeField").hidden = $("code").disabled = $("resend").hidden = !code;
  $("code").required = code;
  $("password").value = $("code").value = "";
  $("email").readOnly = code;
  $("pwMode").setAttribute("aria-pressed", pw);
  $("otpMode").setAttribute("aria-pressed", !pw);
  $("sign").textContent = pw
    ? "Unlock studio ↗"
    : code
      ? "Verify and unlock ↗"
      : "Send email code ↗";
  $("hint").textContent = code
    ? "Enter the code in your email. Check spam if it’s missing."
    : pw
      ? "Forgot your password? Choose Email code."
      : "Use the email address registered for this Studio.";
  note("");
}
mode("send");
$("pwMode").onclick = () => mode("password");
$("otpMode").onclick = () => mode("send");
$("resend").onclick = () => {
  mode("send");
  $("login").requestSubmit();
};
$("login").onsubmit = async (e) => {
  e.preventDefault();
  if (waiting) return;
  waiting = true;
  $("login").inert = true;
  note(method === "send" ? "Requesting a code…" : "Checking your account…");
  try {
    const email = $("email").value.trim();
    await signIn(method, email, $("password").value, $("code").value.trim());
    if (method === "send") {
      mode("verify");
      return;
    }
    await openStudio();
  } catch (err) {
    note(err.message);
  } finally {
    $("password").value = $("code").value = "";
    $("login").inert = false;
    waiting = false;
  }
};
async function openStudio() {
  await loadCatalog();
  $("gate").hidden = true;
  $("desk").hidden = $("lock").hidden = false;
  selectProject("");
  $("accountEmail").value = $("email").value.trim();
  $("security").open = method === "verify";
  window.scrollTo(0, 0);
  note("");
}
function resetPasswordForm() {
  $("passwordForm").reset();
  $("accountEmail").value = "";
  $("passwordStatus").textContent = "";
  $("security").open = false;
}
$("passwordForm").onsubmit = async (e) => {
  e.preventDefault();
  const form = $("passwordForm"),
    status = $("passwordStatus");
  if (form.inert) return;
  if ($("newPassword").value !== $("confirmPassword").value) {
    status.textContent =
      "Passwords don’t match. Please re-enter the confirmation.";
    $("confirmPassword").select();
    return;
  }
  form.inert = true;
  status.textContent = "Saving…";
  try {
    await api("setPassword", { password: $("newPassword").value });
    status.textContent =
      "Password saved. Next time choose Password to sign in.";
  } catch (err) {
    if (!$("desk").hidden) status.textContent = err.message;
    else note(err.message);
  } finally {
    $("newPassword").value = $("confirmPassword").value = "";
    form.inert = false;
  }
};
$("lock").onclick = async () => {
  resetPasswordForm();
  clearMail();
  $("desk").hidden = true;
  try {
    await logout();
  } finally {
    location.reload();
  }
};
function choose(m, pair) {
  mark = m;
  [bg, ink] = pair;
  $("badge").textContent = m;
  Object.assign($("badge").style, { background: bg, color: ink });
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
    $("badge").animate(
      [
        { transform: "scale(.65) rotate(-18deg)" },
        { transform: "scale(1.13) rotate(4deg)" },
        { transform: "none" },
      ],
      { duration: 440 },
    );
  Array.from($("marks").children).forEach((b) =>
    b.setAttribute("aria-pressed", b.textContent === mark),
  );
  Array.from($("colors").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", tones[i][0] === bg && tones[i][1] === ink),
  );
}
function shuffle() {
  const pool = marks
    .slice(6)
    .filter((m) => m !== mark && !catalog.some((p) => p.mark === m));
  choose(pick(pool.length ? pool : marks), pick(tones));
}
$("shuffle").onclick = shuffle;
function button(text, fn, label = text) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.onclick = fn;
  b.setAttribute("aria-label", label);
  return b;
}
marks.forEach((m) =>
  $("marks").append(button(m, () => choose(m, [bg, ink]), "Use " + m)),
);
tones.forEach(([b, c]) => {
  let sw = button("✦", () => choose(mark, [b, c]), "Use " + b + " with " + c);
  Object.assign(sw.style, { background: b, color: c });
  $("colors").append(sw);
});
$("project").oninput = () =>
  ($("caption").textContent = $("project").value || "New project");
function selectProject(id) {
  pages.forEach((p) => {
    if (p.file) URL.revokeObjectURL(p.url);
  });
  $("which").replaceChildren(
    new Option("＋ New project", ""),
    ...catalog.map((p) => new Option("Edit " + p.name, p.id)),
  );
  $("which").value = id;
  const p = catalog.find((x) => x.id === id),
    j = catalog.indexOf(p);
  for (const [key, k] of Object.entries({
    project: "name",
    category: "type",
    tagline: "summary",
    story: "description",
  }))
    $(key).value = p?.[k] || "";
  $("project").oninput();
  const fixed = j === 0 || j === 1;
  for (const k of ["marks", "colors", "shuffle"]) $(k).hidden = fixed;
  if (fixed) choose(marks[j], tones[j]);
  else if (p) choose(p.mark, [p.bg, p.ink]);
  else shuffle();
  pages = p ? p.images.map((image) => ({ url: image.src, image })) : [];
  render();
}
$("which").onchange = () => {
  selectProject($("which").value);
  note("");
};
function render() {
  $("list").replaceChildren();
  $("cover").hidden = !pages.length;
  if (pages.length) $("cover").src = pages[0].url;
  pages.forEach((p, i) => {
    const row = document.createElement("div"),
      img = new Image(),
      title = document.createElement("span");
    row.className = "item";
    img.src = p.url;
    img.alt = "";
    title.textContent =
      i + 1 + " · " + (p.file?.name || p.image.alt || "Image");
    function move(n) {
      if (n < 0 || n >= pages.length) return;
      pages.splice(n, 0, ...pages.splice(i, 1));
      render();
    }
    row.append(
      img,
      title,
      button("↑", () => move(i - 1), "Move earlier"),
      button("↓", () => move(i + 1), "Move later"),
      button(
        "×",
        () => {
          if (p.file) URL.revokeObjectURL(p.url);
          pages.splice(i, 1);
          render();
        },
        "Remove from gallery",
      ),
    );
    $("list").append(row);
  });
}
function add(files) {
  if (busy) return;
  let skipped = false;
  for (const file of files) {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 30000000
    ) {
      skipped = true;
      continue;
    }
    pages.push({ file, url: URL.createObjectURL(file) });
  }
  render();
  note(
    skipped
      ? "Skipped unsupported files. Choose JPG, PNG or WebP up to 30 MB each."
      : "",
  );
}
$("picker").onchange = (e) => {
  add(e.target.files);
  e.target.value = "";
};
for (const key of ["dragover", "dragleave", "drop"])
  $("drop").addEventListener(key, (e) => {
    e.preventDefault();
    $("drop").classList.toggle("over", key === "dragover");
    if (key === "drop") add(e.dataTransfer.files);
  });
async function prepare(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    2000 / bitmap.width,
    14000 / bitmap.height,
    Math.sqrt(22000000 / (bitmap.width * bitmap.height)),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.9),
  );
  if (!blob || blob.type !== "image/webp")
    throw Error("Use a browser with WebP export support.");
  return {
    width: canvas.width,
    height: canvas.height,
    content: encode(new Uint8Array(await blob.arrayBuffer())),
  };
}
$("editor").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  const id = $("which").value || "work-" + crypto.randomUUID().slice(0, 12);
  const old = catalog.find((x) => x.id === id);
  const p = {
    ...old,
    id,
    name: $("project").value.trim(),
    type: $("category").value.trim(),
    summary: $("tagline").value.trim(),
    description: $("story").value.trim(),
    images: [],
  };
  if (!p.name || !p.type || !p.summary || !p.description || !pages.length)
    return note("Add an image and complete the project details.");
  if (!old || catalog.indexOf(old) > 1) Object.assign(p, { bg, ink, mark });
  busy = true;
  $("desk").inert = true;
  try {
    for (const [i, page] of pages.entries()) {
      if (page.image) {
        p.images.push(page.image);
        continue;
      }
      note("Preparing image " + (i + 1) + " of " + pages.length + "…");
      const { width, height, content } = await prepare(page.file);

      if (content.length > 4000000)
        throw Error(
          "Image " + (i + 1) + " is too large. Split it into smaller panels.",
        );
      const { sha } = await api("upload", { content });
      const src = "/cases/" + id + "/" + sha + ".webp";
      p.images.push({ src, width, height });
    }
    note("Publishing the project…");
    ({ head, catalog } = await api("publish", { head, project: p }));
    selectProject(id);
    note("Saved to GitHub. Allow time for deployment, then open /#" + id);
  } catch (err) {
    note(err.message);
  } finally {
    busy = false;
    $("desk").inert = false;
  }
};

let mailPage,
  mailEpoch = 0;
function clearMail() {
  mailEpoch++;
  $("inbox").open = false;
  $("mailList").replaceChildren();
  $("mailStatus").textContent = "";
  $("refreshMail").disabled = false;
  $("olderMail").hidden = true;
  mailPage = null;
}
async function readMail(cursor) {
  const epoch = ++mailEpoch;
  $("refreshMail").disabled = true;
  $("olderMail").hidden = true;
  $("mailStatus").textContent = "Loading…";
  try {
    const result = await api("inbox", { cursor });
    if (epoch !== mailEpoch || $("desk").hidden) return;
    const list = $("mailList");
    if (!cursor) list.replaceChildren();
    for (const item of result.messages) {
      const card = document.createElement("article"),
        date = document.createElement("small"),
        body = document.createElement("p");
      date.textContent = new Date(item.createdAt).toLocaleString();
      body.textContent = item.message;
      card.append(date, body);
      if (item.email) {
        const link = document.createElement("a");
        link.href =
          "mailto:" + encodeURIComponent(item.email).replace("%40", "@");
        link.textContent = "Reply to " + item.email;
        card.append(link);
      }
      list.append(card);
    }
    mailPage = result.cursor;
    $("mailStatus").textContent = list.childElementCount
      ? "Newest first"
      : "No messages yet";
  } catch (err) {
    if (epoch === mailEpoch) $("mailStatus").textContent = err.message;
  } finally {
    if (epoch === mailEpoch) {
      $("refreshMail").disabled = false;
      $("olderMail").hidden = !mailPage;
    }
  }
}
$("inbox").ontoggle = () => {
  if ($("inbox").open) readMail();
};
$("refreshMail").onclick = () => readMail();
$("olderMail").onclick = () => readMail(mailPage);
