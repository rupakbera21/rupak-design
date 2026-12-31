"use strict";
const $ = (id) => document.getElementById(id);
const repo = "https://api.github.com/repos/rupakbera21/rupak-design";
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
let access = "",
  catalog = [],
  pages = [],
  head,
  tree,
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
window.addEventListener("pagehide", () => {
  access = "";
  $("token").value = "";
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
$("lock").onclick = () => location.reload();
async function gh(path, body, method = body ? "POST" : "GET") {
  const res = await fetch(
    path === "/user" ? "https://api.github.com/user" : repo + path,
    {
      method,
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
      headers: {
        Authorization: "Bearer " + access,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!res.ok)
    throw Error(
      {
        401: "Token expired or invalid.",
        403: "Check the token’s Contents permission and GitHub rate limits.",
        404: "Repository or file unavailable. Check repository access.",
        409: "The branch changed. Reload before trying again.",
        422: "GitHub declined the update. Reload to check for changes.",
      }[res.status] || "GitHub request failed (" + res.status + ").",
    );
  return res.json();
}
const current = async () => (await gh("/git/ref/heads/main")).object.sha;
const encode = (bytes) => {
  let s = "";
  for (let k = 0; k < bytes.length; k += 8192)
    s += String.fromCharCode(...bytes.subarray(k, k + 8192));
  return btoa(s);
};
$("login").onsubmit = async (e) => {
  e.preventDefault();
  access = $("token").value.trim();
  $("token").value = "";
  const button = e.target.querySelector("button");
  button.disabled = true;
  try {
    if (!access.startsWith("github_pat_"))
      throw Error("Use a fine-grained GitHub token.");
    note("Checking owner access…");
    if ((await gh("/user")).id !== 154492310)
      throw Error("Only the portfolio owner can publish.");
    head = await current();
    tree = (await gh("/git/commits/" + head)).tree.sha;
    const data = await gh("/contents/portfolio.json?ref=" + head);
    const encoded =
      data.content || (await gh("/git/blobs/" + data.sha)).content;
    catalog = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0)),
      ),
    );
    $("gate").hidden = true;
    $("desk").hidden = $("lock").hidden = false;
    selectProject("");
    note("");
  } catch (err) {
    access = "";
    note(err.message);
  } finally {
    button.disabled = false;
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
  $("token").value = "";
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
    note("Checking the latest version…");
    if ((await current()) !== head)
      throw Error("The repository changed. Reload before publishing.");
    const entries = [];
    for (const [i, page] of pages.entries()) {
      if (page.image) {
        p.images.push(page.image);
        continue;
      }
      note("Preparing image " + (i + 1) + " of " + pages.length + "…");
      const { width, height, content } = await prepare(page.file);
      const { sha } = await gh("/git/blobs", { content, encoding: "base64" });
      const src = "/cases/" + id + "/" + sha + ".webp";
      if (!entries.some((x) => x.path === "public" + src))
        entries.push({
          path: "public" + src,
          mode: "100644",
          type: "blob",
          sha,
        });
      p.images.push({ src, width, height, alt: p.name + " — " + (i + 1) });
    }
    const updated = old
      ? catalog.map((x) => (x.id === id ? p : x))
      : [...catalog, p];
    entries.push({
      path: "portfolio.json",
      mode: "100644",
      type: "blob",
      content: JSON.stringify(updated, null, 2),
    });
    note("Publishing the project…");
    const next = await gh("/git/trees", { base_tree: tree, tree: entries });
    const commit = await gh("/git/commits", {
      tree: next.sha,
      parents: [head],
      message: "Portfolio: " + p.name,
    });
    await gh(
      "/git/refs/heads/main",
      { sha: commit.sha, force: false },
      "PATCH",
    );
    catalog = updated;
    head = commit.sha;
    tree = next.sha;
    selectProject(id);
    note("Saved to GitHub. Allow time for deployment, then open /#" + id);
  } catch (err) {
    note(err.message);
  } finally {
    busy = false;
    $("desk").inert = false;
  }
};
