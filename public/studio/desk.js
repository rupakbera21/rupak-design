"use strict";
const $ = (id) => document.getElementById(id);
const { names, icon, stackSlots } = window.rubStickers;
let catalog = [],
  pages = [],
  head,
  sticker,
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
  const data = await api("read");
  ({head,catalog}=data);
  for(const key of ["title","credit","label","link"]) $("m"+key).value=data.track[key];
  chooseSong(null);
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
function choose(index) {
  sticker = index;
  $("badge").innerHTML = icon(index);
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
    $("badge").animate(
      [
        { transform: "scale(.65) rotate(-18deg)" },
        { transform: "scale(1.13) rotate(4deg)" },
        { transform: "none" },
      ],
      { duration: 440 },
    );
  Array.from($("marks").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", i === index),
  );
}
function shuffle() {
  const all = names.map((_, i) => i).filter((i) => i !== sticker);
  const unused = all.filter(
    (i) => i >= 6 && !catalog.some((p) => p.sticker === i),
  );
  choose(pick(unused.length ? unused : all));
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
names.forEach((name, i) => {
  const b = button("", () => choose(i), name);
  b.innerHTML = icon(i);
  b.title = name;
  $("marks").append(b);
});
$("project").oninput = () =>
  ($("caption").textContent = $("project").value || "New project");
function selectProject(id) {
  pages.forEach((p) => {
    if (p?.file) URL.revokeObjectURL(p.url);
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
  if (p) choose(p.sticker ?? j % names.length);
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
  const current = catalog.find((x) => x.id === $("which").value);
  const source = current?.cover?.src || pages[0]?.url;
  $("cover").hidden = !source;
  if (source) $("cover").src = source;
  const filled = pages.filter(Boolean).length;
  $("count").textContent =
    filled >= 3 ? "✓ Stack ready" : filled + " / 3 required";
  $("publish").disabled = filled < 3;
  $("guide").textContent =
    (current?.cover ? "Existing cover preserved. " : "") +
    "3 images minimum · JPG, PNG or WebP · 30 MB each. Select multiple files in a slot to add extra pages.";
  $("slots").replaceChildren();
  const indices = stackSlots({
    id: current?.id,
    images: pages.map((p) => ({ src: p?.url || "" })),
  });
  indices.forEach((index, i) => {
    const label = document.createElement("label"),
      input = document.createElement("input");
    const title = [
      current?.cover ? "Page 1" : "Cover",
      "Preview 1",
      "Preview 2",
    ][i];
    label.textContent = title;
    input.type = "file";
    input.multiple = true;
    input.accept = "image/jpeg,image/png,image/webp";
    input.id = i ? "preview" + i : "picker";
    input.setAttribute("aria-label", title);
    input.onchange = () => putFiles(input.files, index);
    label.append(input);
    if (pages[index]) {
      const img = new Image();
      img.alt = "";
      img.src = pages[index].url;
      label.append(img);
    } else
      label.append(
        Object.assign(document.createElement("strong"), { textContent: "＋" }),
      );
    label.ondragover = (e) => e.preventDefault();
    label.ondrop = (e) => {
      e.preventDefault();
      putFiles(e.dataTransfer.files, index);
    };
    $("slots").append(label);
  });
  pages.forEach((p, i) => {
    if (!p) return;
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
          if (p?.file) URL.revokeObjectURL(p.url);
          pages.splice(i, 1);
          render();
        },
        "Remove from gallery",
      ),
    );
    $("list").append(row);
  });
}
function putFiles(files, index) {
  const batch = Array.from(files);
  if (
    batch.some(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 30000000,
    )
  )
    return note("Choose JPG, PNG or WebP up to 30 MB.");
  if (
    pages.filter(Boolean).length + batch.length - (pages[index] ? 1 : 0) >
    150
  )
    return note("Up to 150 images per project.");
  batch.forEach((file, i) => {
    const empty = [0, 1, 2].find((j) => !pages[j]);
    put(file, i === 0 ? index : (empty ?? pages.length));
  });
  render();
  note("");
}
function put(file, index) {
  if (busy || !file) return;
  if (pages[index]?.file) URL.revokeObjectURL(pages[index].url);
  pages[index] = { file, url: URL.createObjectURL(file) };
}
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
  if (
    !p.name ||
    !p.type ||
    !p.summary ||
    !p.description ||
    pages.filter(Boolean).length < 3
  )
    return note("Add three images and complete the project details.");
  p.sticker = sticker;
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

let selectedSong;
const drop=$("musicDrop"), label=$("musicFileLabel"), originalLabel=label.textContent;
function chooseSong(file) {
  selectedSong=null;
  $("musicStatus").textContent="";
  label.textContent=originalLabel;
  if(!file){$("musicFile").value="";return}
  if(!/\.mp3$/i.test(file.name)||!file.size||file.size>20*1024*1024){
    $("musicFile").value="";
    $("musicStatus").textContent="Choose a valid MP3 of up to 20 MB.";
    return;
  }
  selectedSong=file;
  label.textContent=file.name+" · "+(file.size/1048576).toFixed(1)+" MB";
}
$("musicClear").onclick=()=>chooseSong(null);
$("musicFile").onchange=e=>chooseSong(e.target.files[0]);
drop.ondragover=e=>{e.preventDefault();drop.style.background="#daeefe"};
drop.ondragleave=()=>drop.style.background="";
drop.ondrop=e=>{
  e.preventDefault();drop.style.background="";$("musicFile").value="";
  chooseSong(e.dataTransfer.files[0]);
};
$("musicForm").onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;$("desk").inert=true;
  const status=$("musicStatus"),parts=[],track={};
  try {
    for(const key of ["title","credit","label","link"])track[key]=$("m"+key).value.trim();
    const file=selectedSong, size=2100000;
    if(file){
      for(let offset=0;offset<file.size;offset+=size){
        status.textContent="Uploading part "+(parts.length+1)+" of "+Math.ceil(file.size/size)+"…";
        const content=encode(new Uint8Array(await file.slice(offset,offset+size).arrayBuffer()));
        parts.push(await api("musicPart",{head,index:parts.length,content}));
      }
    }
    status.textContent="Checking and publishing…";
    ({head}=await api("publishMusic",{head,parts,track}));
    chooseSong(null);
    status.textContent="Saved to GitHub. The player and Contacts update after deployment.";
  }catch(err){status.textContent=err.message}
  finally{busy=false;$("desk").inert=false}
};