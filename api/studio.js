const { createClient } = require("@supabase/supabase-js");
const repository = "https://api.github.com/repos/rupakbera21/rupak-design";
const cookie = "__Host-rubstudio";
function fail(status, message) {
  throw Object.assign(new Error(message), { httpStatus: status });
}
function check(ok) {
  if (!ok) fail(400, "Check the project details and image format.");
}
const conflict = () =>
  fail(409, "A newer version was published. Reload before editing.");
async function github(path, body, method = body ? "POST" : "GET") {
  const token = process.env.STUDIO_GITHUB_TOKEN;
  if (!token) fail(503, "Set STUDIO_GITHUB_TOKEN in Vercel and redeploy.");
  const response = await fetch(repository + path, {
    method,
    redirect: "error",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "rupak-design-studio",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 409 || response.status === 422) conflict();
  if (!response.ok)
    fail(
      502,
      "GitHub could not complete the request. Check the repository token and permissions.",
    );
  return response.json();
}
async function read() {
  const head = (await github("/git/ref/heads/main")).object.sha;
  const file = await github("/contents/portfolio.json?ref=" + head);
  const content =
    file.content || (await github("/git/blobs/" + file.sha)).content;
  return {
    head,
    catalog: JSON.parse(Buffer.from(content, "base64").toString("utf8")),
  };
}
function text(value, max) {
  check(
    typeof value === "string" && value.trim().length > 0 && value.length <= max,
  );
  return value.trim();
}
async function publish({ head, project: p }) {
  const current = await read();
  if (current.head !== head) conflict();
  const catalog = current.catalog;
  check(p && typeof p.id === "string");
  const i = catalog.findIndex((x) => x.id === p.id);
  check(i >= 0 || /^work-[a-f0-9]{8}-[a-f0-9]{3}$/.test(p.id));
  const item = {
    ...catalog[i],
    id: p.id,
    name: text(p.name, 50),
    type: text(p.type, 32),
    summary: text(p.summary, 78),
    description: text(p.description, 2000),
  };
  check(Number.isInteger(p.sticker) && p.sticker >= 0 && p.sticker < 48);
  item.sticker = p.sticker;
  const entries = new Map();
  check(
    Array.isArray(p.images) && p.images.length >= 3 && p.images.length <= 150,
  );
  item.images = p.images.map((image, j) => {
    const known = catalog[i]?.images.find((x) => x.src === image?.src);
    if (known) return known;
    const prefix = "/cases/" + item.id + "/";
    check(
      typeof image?.src === "string" &&
        image.src.startsWith(prefix) &&
        /^[0-9a-f]{40}\.webp$/.test(image.src.slice(prefix.length)),
    );
    for (const n of [image.width, image.height])
      check(Number.isInteger(n) && n > 0 && n <= 14000);
    const path = "public" + image.src;
    entries.set(path, {
      path,
      mode: "100644",
      type: "blob",
      sha: image.src.slice(prefix.length, -5),
    });
    return {
      src: image.src,
      width: image.width,
      height: image.height,
      alt: item.name + " — " + (j + 1),
    };
  });
  if (i >= 0) catalog[i] = item;
  else catalog.push(item);
  const base = (await github("/git/commits/" + head)).tree.sha;
  const tree = await github("/git/trees", {
    base_tree: base,
    tree: [
      ...entries.values(),
      {
        path: "portfolio.json",
        mode: "100644",
        type: "blob",
        content: JSON.stringify(catalog, null, 2),
      },
    ],
  });
  const commit = await github("/git/commits", {
    tree: tree.sha,
    parents: [head],
    message: "Portfolio: " + item.name,
  });
  await github(
    "/git/refs/heads/main",
    { sha: commit.sha, force: false },
    "PATCH",
  );
  return { head: commit.sha, catalog };
}
// Owner-only, bounded uploads. Never use a supplied filename as a path.
const { createHmac } = require("node:crypto");
function receipt(head, index, sha) {
  return createHmac("sha256", process.env.STUDIO_GITHUB_TOKEN)
    .update("music:"+head+":"+index+":"+sha).digest("hex");
}
function validateMusic(bytes) {
  const bad = () => fail(400,"Use a complete MPEG Layer III audio file.");
  let offset = 0;
  if(bytes.toString("latin1",0,3)==="ID3"){
    if(bytes.length<10 || bytes.subarray(6,10).some(x=>x>127))bad();
    offset=10+bytes.subarray(6,10).reduce((a,b)=>128*a+b,0);
  }
  let frames=0;
  while (offset+4<=bytes.length) {
    if(bytes.length-offset===128 && bytes.toString("latin1",offset,offset+3)==="TAG")break;
    const b=bytes[offset+1],c=bytes[offset+2],version=(b>>3)&3;
    const rate=[44100,48000,32000][(c>>2)&3]/(version===3?1:version===2?2:4);
    const kb=(version===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[c>>4];
    if(bytes[offset]!==255 || (b&224)!==224 || version===1 || ((b>>1)&3)!==1 || !rate || !kb)bad();
    offset+=Math.floor((version===3?144000:72000)*kb/rate)+((c>>1)&1);
    frames++;
  }
  if(frames<3 || (offset!==bytes.length && !(bytes.length-offset===128 && bytes.toString("latin1",offset,offset+3)==="TAG")))bad();
}
async function musicPart({head,index,content}) {
  if(!/^[a-f0-9]{40}$/.test(head)||!Number.isInteger(index)||index<0||index>=10||
    typeof content!=="string"||!content.length||content.length>2800000||!/^[A-Za-z0-9+/]+={0,2}$/.test(content))
    fail(400,"Invalid audio part.");
  const {sha}=await github("/git/blobs",{encoding:"base64",content});
  return {sha,proof:receipt(head,index,sha)};
}
async function publishMusic({head,parts,track}) {
  if((await github("/git/ref/heads/main")).object.sha!==head)conflict();
  if(!track || !Array.isArray(parts) || parts.length>10)fail(400,"Invalid soundtrack.");
  const meta={title:text(track.title,100),credit:text(track.credit,140),label:text(track.label,55),link:text(track.link,320)};
  let url;
  try{url=new URL(meta.link)}catch{}
  if(url?.protocol!=="https:"||url.username||url.password)fail(400,"Use a public HTTPS credit link.");
  const entry=(path,content)=>({path,type:"blob",mode:"100644",content});
  const tree=[entry("music.json",JSON.stringify(meta,null,2))];
  if(parts.length){
    const chunks=await Promise.all(parts.map(async (part,i)=>{
      if(!part||!/^[a-f0-9]{40}$/.test(part.sha)||receipt(head,i,part.sha)!==part.proof) fail(400,"Invalid audio receipt.");
      const blob=await github("/git/blobs/"+part.sha);
      return Buffer.from(blob.content,"base64");
    }));
    const bytes=Buffer.concat(chunks);
    if(bytes.length>20*1024*1024)fail(400,"MP3 must be 20 MB or smaller.");
    validateMusic(bytes);
    const {sha}=await github("/git/blobs",{encoding:"base64",content:bytes.toString("base64")});
    tree.push({path:"studio-track.mp3",mode:"100644",type:"blob",sha},
      entry("music-source.js",'import song from "./studio-track.mp3?url";\nexport default song;\n'));
  }
  const base=(await github("/git/commits/"+head)).tree.sha;
  const next=await github("/git/trees",{base_tree:base,tree});
  const commit=await github("/git/commits",{tree:next.sha,parents:[head],message:"Studio: update soundtrack and credits"});
  await github("/git/refs/heads/main",{sha:commit.sha,force:false},"PATCH");
  return {head:commit.sha};
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const setCookie = (token, age) =>
    res.setHeader(
      "Set-Cookie",
      cookie +
        "=" +
        token +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        age,
    );
  try {
    if (req.method !== "POST") fail(405, "POST required.");
    if (
      req.headers.origin !== "https://" + req.headers.host ||
      !/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")
    )
      fail(403, "Open the studio on its own website.");
    const { action, email, password, code, content } = req.body || {};
    const token = req.headers.cookie
      ?.split(/; */)
      .find((s) => s.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    if (action === "logout") {
      setCookie("", 0);
      return res.json({ ok: true });
    }
    const {
      SUPABASE_URL: url,
      SUPABASE_PUBLISHABLE_KEY: key,
      STUDIO_OWNER_EMAIL: owner,
    } = process.env;
    if (!url || !key || !owner)
      fail(
        503,
        "Studio setup pending. Add the Supabase settings in Vercel and redeploy.",
      );
    const { auth } = createClient(url.trim(), key.trim(), {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const matches = (address) =>
      typeof address === "string" &&
      address.trim().toLowerCase() === owner.trim().toLowerCase();
    const allowed = (user) =>
      user?.email_confirmed_at && !user.is_anonymous && matches(user.email);
    if (["password", "send", "verify"].includes(action)) {
      const invalid = () =>
        fail(
          401,
          "Sign-in failed. Check your email and password or request a fresh code.",
        );
      if (!matches(email)) {
        if (action === "send") return res.json({ ok: true });
        invalid();
      }
      const address = email.trim().toLowerCase();
      if (action === "send") {
        const { error } = await auth.signInWithOtp({
          email: address,
          options: {
            // Only the configured owner can reach this branch.
            shouldCreateUser: true,
            emailRedirectTo: "https://rupak-design.vercel.app/studio/",
          },
        });
        if (error)
          fail(
            error.status === 429 ? 429 : 400,
            "Unable to send a code. Wait a minute, check Supabase mail settings or use your password.",
          );
        return res.json({ ok: true });
      }
      if (
        action === "verify" &&
        (typeof code !== "string" || !/^\d{6,10}$/.test(code))
      )
        invalid();
      if (
        action === "password" &&
        (typeof password !== "string" || !password || password.length > 256)
      )
        invalid();
      const { data, error } =
        action === "password"
          ? await auth.signInWithPassword({ email: address, password })
          : await auth.verifyOtp({
              email: address,
              token: code,
              type: "email",
            });
      if (error || !data?.session?.access_token || !allowed(data.user))
        invalid();
      setCookie(
        data.session.access_token,
        Math.min(3600, data.session.expires_in || 3600),
      );
      return res.json({ ok: true });
    }
    const unauth = () => fail(401, "Unlock the studio again to continue.");
    if (!token) unauth();
    const { data, error } = await auth.getUser(token);
    if (error || !allowed(data?.user)) unauth();
    if (action === "setPassword") {
      if (
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 128 ||
        !password.trim()
      )
        fail(400, "Use 12–128 characters for your new password.");
      // The session stays in an HttpOnly cookie. Update only the verified user.
      const endpoint = new URL("/auth/v1/user", url.trim());
      if (endpoint.protocol !== "https:")
        fail(503, "Check the Studio configuration.");
      const result = await fetch(endpoint, {
        method: "PUT",
        redirect: "error",
        cache: "no-store",
        headers: {
          apikey: key.trim(),
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
        signal: AbortSignal.timeout(12000),
      });
      const response = await result.json().catch(() => ({}));
      if (result.status === 401) unauth();
      if (!result.ok) {
        if (response.error_code === "same_password")
          fail(400, "Choose a password different from your current one.");
        if (result.status === 429)
          fail(429, "Wait a minute before trying again.");
        if (response.error_code === "weak_password")
          fail(
            400,
            "Choose a stronger password with letters, numbers and symbols.",
          );
        fail(
          400,
          "Password update failed. Sign in with a fresh email code and try again.",
        );
      }
      if (response.id !== data.user.id)
        fail(502, "Could not confirm the password update.");
      return res.json({ ok: true });
    }
    if (action === "musicPart") return res.json(await musicPart(req.body));
    if (action === "publishMusic") return res.json(await publishMusic(req.body));
    if (action === "inbox") {
      const { get, list } = require("@vercel/blob");
      const { cursor } = req.body;
      if (cursor && (typeof cursor !== "string" || cursor.length > 2048))
        fail(400, "Invalid page.");
      const page = await list({
        prefix: "inbox/",
        limit: 10,
        cursor: cursor || undefined,
      });
      const messages = await Promise.all(
        page.blobs.map(async ({ pathname }) => {
          const result = await get(pathname, { access: "private" });
          if (result?.statusCode !== 200)
            fail(502, "Could not open the inbox. Refresh to retry.");
          const { message, email, createdAt } = await new Response(
            result.stream,
          ).json();
          return { message, email, createdAt };
        }),
      );
      return res.json({
        messages: messages.sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        ),
        cursor: page.cursor || null,
      });
    }
    if (action === "read") {
      const page=await read();
      const file=await github("/contents/music.json?ref="+page.head);
      return res.json({...page,track:JSON.parse(Buffer.from(file.content,"base64").toString("utf8"))});
    }
    if (action === "upload") {
      check(
        typeof content === "string" &&
          content.length <= 4000000 &&
          /^[A-Za-z0-9+/]+={0,2}$/.test(content),
      );
      const bytes = Buffer.from(content, "base64");
      check(
        bytes.length > 20 &&
          bytes.toString("ascii", 0, 4) === "RIFF" &&
          bytes.toString("ascii", 8, 12) === "WEBP" &&
          bytes.readUInt32LE(4) + 8 === bytes.length,
      );
      const { sha } = await github("/git/blobs", {
        content,
        encoding: "base64",
      });
      return res.json({ sha });
    }
    if (action === "publish") return res.json(await publish(req.body));
    fail(400, "Unknown action.");
  } catch (e) {
    return res.status(e.httpStatus || 502).json({
      error: e.httpStatus
        ? e.message
        : "Studio service unavailable. Check the project configuration and retry.",
    });
  }
};
