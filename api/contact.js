const { put } = require("@vercel/blob");
const { createHmac } = require("node:crypto");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const reject = (code) => res.status(code).json({ ok: false });
  if (req.method !== "POST") return reject(405);
  if (
    req.headers.origin !== "https://" + req.headers.host ||
    !/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")
  )
    return reject(403);
  const { message, email = "" } = req.body || {};
  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 3000 ||
    typeof email !== "string" ||
    email.length > 254 ||
    (email &&
      !/^[^\s@<>\x00-\x1f]+@[^\s@<>\x00-\x1f]+\.[^\s@<>\x00-\x1f]+$/.test(
        email,
      ))
  )
    return reject(400);
  const key = process.env.BLOB_READ_WRITE_TOKEN;
  if (!key) return reject(503);
  // One write per network address per time bucket. No raw IP in storage.
  const now = Date.now(),
    bucket = Math.floor(now / 30000);
  const ip =
    req.headers["x-vercel-forwarded-for"] ||
    req.socket?.remoteAddress ||
    "unknown";
  const hash = createHmac("sha256", key)
    .update(bucket + ":" + ip)
    .digest("hex")
    .slice(0, 32);
  const path = "inbox/" + (9999999999 - bucket) + "-" + hash + ".json";
  try {
    await put(
      path,
      JSON.stringify({
        message: message.trim(),
        email,
        createdAt: new Date(now).toISOString(),
      }),
      {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: false,
      },
    );
    return res.status(201).json({ ok: true });
  } catch (err) {
    if (/already exists|overwrite/i.test(err.message)) {
      res.setHeader("Retry-After", "30");
      return reject(429);
    }
    return reject(503);
  }
};
