import { writing, delivered } from "./attention.js";
import "./chat.css";
const icon = (content) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
  content +
  "</svg>";
const arrow = icon('<path d="M6 18 18 6M7 6h11v11"/>');
const smile = icon(
  '<circle cx="12" cy="12" r="9"/><path d="M8.8 14a3.6 3.6 0 0 0 6.4 0M9 9h.01M15 9h.01"/>',
);
const send = icon('<path d="M12 20V4m-7 7 7-7 7 7"/>');
const starters = [
  ["Project enquiry", "Hi Rupak! I’d like to discuss a design project. "],
  ["Collaborate", "Hi Rupak! I have an idea for a collaboration. "],
  ["Just saying hi", "Hey Rupak! 👋 "],
];
let draft = "",
  reply = "",
  sending = false;
export function contact(el) {
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  el.className = "contacts";
  const time = () =>
    new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  el.innerHTML = `
 <div class="chat" aria-label="Contact Rupak">
  <div class="identity">
    <div class="portrait-slot"></div>
    <div><h1>Rupak Bera</h1><span>Designer &amp; Developer · Kolkata</span></div>
    <a class="profile" target="_blank" rel="noopener noreferrer" href="https://github.com/rupakbera21" aria-label="Open Rupak’s GitHub profile" title="GitHub profile">${arrow}</a>
  </div>
  <div class="thread" role="log" aria-label="Conversation" data-lenis-prevent>
   <div class="stamp">Today, ${time()}</div>
   <div class="received"></div>
  </div>
  <div class="compose">
   <div class="starters">${starters.map(([label], i) => '<button type="button" data-start="' + i + '">' + label + "</button>").join("")}</div>
   <input class="reply" form="message" type="email" maxlength="254" autocomplete="email" placeholder="Your email for a reply (optional)" aria-label="Your email for a reply (optional)">
   <form id="message">
    <div class="entry">
      <textarea rows="1" aria-label="Message" placeholder="Write a message…" maxlength="3000"></textarea>
      <button type="button" class="smiley" aria-label="Choose emoji" aria-expanded="false">${smile}</button>
    </div>
    <button class="copy" type="submit" disabled aria-label="Send message" title="Send message">${send}</button>
    <div class="emojis" hidden>${["👋", "🙂", "✨", "💙", "🙌", "🚀"].map((e) => '<button type="button">' + e + "</button>").join("")}</div>
   </form>
   <div class="draft-note" role="status">Private message to Rupak</div>
  </div>
 </div>`;
  const get = (s) => el.querySelector(s),
    thread = get(".thread"),
    messages = get(".received"),
    email = get(".reply"),
    field = get("textarea"),
    status = get(".draft-note"),
    button = get(".copy"),
    smiley = get(".smiley"),
    tray = get(".emojis");
  const head = document.querySelector("#face"),
    slot = get(".portrait-slot");
  function align() {
    if (el !== el.parentElement?.lastChild) return;
    // Layout offsets stay stable during the horizontal page transition.
    head.style.left =
      get(".chat").offsetLeft + slot.offsetLeft + slot.offsetWidth / 2 + "px";
    head.style.top =
      get(".chat").offsetTop + slot.offsetTop + slot.offsetHeight / 2 + "px";
  }
  const resize = new ResizeObserver(align);
  resize.observe(el);
  resize.observe(get(".chat"));
  align();
  const controller = new AbortController();
  el.cleanup = () => {
    resize.disconnect();
    controller.abort();
  };
  function showEmojis(open) {
    tray.hidden = !open;
    smiley.setAttribute("aria-expanded", String(open));
  }
  const shortcuts = get(".starters");
  function fitDraft() {
    const top = field.scrollTop;
    field.style.height = "auto";
    const height = field.scrollHeight;
    field.style.height = Math.min(88, height) + "px";
    shortcuts.hidden = height > 44;
    field.scrollTop = field.selectionEnd === field.value.length ? field.scrollHeight : top;
  }
  const fieldObserver = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width !== lastWidth) {
      lastWidth = entry.contentRect.width;
      fitDraft();
    }
  });
  let lastWidth = 0;
  fieldObserver.observe(field);
  controller.signal.addEventListener("abort", () => fieldObserver.disconnect(), {once:true});
  const update = () => {
    draft = field.value;
    button.disabled = sending || !draft.trim();
    fitDraft();
    const left = field.maxLength - field.value.length;
    status.textContent = left <= 300 ? (left ? left + " characters left" : "3,000 character limit reached") : "Private message to Rupak";
  };
  email.value = reply;
  email.oninput = () => {
    reply = email.value;
  };
  field.value = draft;
  update();
  field.oninput = () => {
    update();
    if (!reduce) writing(el, field);
  };
  function insert(text) {
    if (field.value.length - (field.selectionEnd - field.selectionStart) + text.length > field.maxLength) {
      status.textContent = "3,000 character limit";
      return;
    }
    field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");
    update();
    if (!reduce) writing(el, field);
    field.focus({ preventScroll: true });
  }
  get(".starters").onclick = (e) => {
    if (!e.target.matches("button")) return;
    const text = starters[Number(e.target.dataset.start)][1];
    if (starters.some(([, v]) => v === field.value)) field.select();
    insert(text);
  };
  smiley.onclick = () => showEmojis(tray.hidden);
  tray.onclick = (e) => {
    if (e.target.matches("button")) {
      insert(e.target.textContent);
      showEmojis(false);
    }
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!tray.contains(e.target) && !smiley.contains(e.target))
        showEmojis(false);
    },
    { signal: controller.signal },
  );
  el.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      showEmojis(false);
      field.focus();
    }
  });
  const pause = (ms) =>
    new Promise((resolve) => setTimeout(resolve, reduce ? 0 : ms));
  (async () => {
    for (const [i, text] of [
      "Hey, I’m Rupak! 👋",
      "Have a project in mind or just want to say hello?",
      "Browse my work",
    ].entries()) {
      await pause(i ? 250 : 180);
      if (controller.signal.aborted) return;
      const node = document.createElement(i === 2 ? "a" : "div");
      node.className = "incoming";
      if (i !== 2) {
        node.innerHTML = '<i class="typing"><b></b><b></b><b></b></i>';
        messages.append(node);
        await pause(i ? 820 : 550);
        if (controller.signal.aborted) return;
      } else {
        node.href = "#works";
        messages.append(node);
      }
      node.textContent = text;
      if (i === 2) node.insertAdjacentHTML("beforeend", arrow);
      if (!reduce)
        node.animate(
          [
            { opacity: 0.15, scale: ".84" },
            { opacity: 1, scale: "1" },
          ],
          { duration: 360, easing: "cubic-bezier(.2,1.3,.35,1)" },
        );
    }
  })();
  get("form").onsubmit = async (e) => {
    e.preventDefault();
    showEmojis(false);
    const value = field.value.trim();
    if (!value || sending || field.value.length > field.maxLength) return;
    const origin = field.getBoundingClientRect();
    sending = true;
    button.classList.add("transmitting");
    button.disabled = true;
    status.textContent = "Sending…";
    const address = email.value.trim();
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: value, email: address }),
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok || !(await res.json()).ok) {
        status.textContent =
          res.status === 429
            ? "Please wait 30 seconds before sending again."
            : "Couldn’t send. Try again shortly.";
        return;
      }
      if (draft.trim() === value) draft = "";
      if (controller.signal.aborted) return;
      const preview = document.createElement("div");
      preview.className = "outgoing";
      preview.textContent = value;
      const note = document.createElement("div");
      note.className = "receipt";
      note.innerHTML =
        '<svg viewBox="0 0 18 16" width="15" height="14" aria-hidden="true"><path d="M2 8l4 4 10-10" pathLength="1" fill="none" stroke="#1265ed" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      note.append("Sent · " + time());
      preview.style.animation = "none";
      thread.append(preview, note);
      if (field.value.trim() === value) field.value = "";
      update();
      thread.scrollTop = thread.scrollHeight;
      if (!reduce) delivered(el, preview);
      if (!reduce && preview.offsetHeight < thread.clientHeight) {
        preview.style.animation = "none";
        const dest = preview.getBoundingClientRect();
        const dx = origin.left + origin.width / 2 - dest.left - dest.width / 2;
        const dy = origin.top + origin.height / 2 - dest.top - dest.height / 2;
        // Animate above the composer rather than clipping the flight inside the thread.
        const chat = get(".chat");
        const bounds = chat.getBoundingClientRect();
        const flight = preview.cloneNode(true);
        flight.setAttribute("aria-hidden", "true");
        Object.assign(flight.style, {
          position: "absolute",
          pointerEvents: "none",
          zIndex: "4",
          transformOrigin: "center",
          left: dest.left - bounds.left + "px",
          top: dest.top - bounds.top + "px",
          width: dest.width + "px",
          margin: "0",
          height: dest.height + "px",
          overflow: "hidden",
        });
        chat.append(flight);
        preview.style.visibility = "hidden";
        const travel = flight.animate(
          [
            {
              transform: "translate(" + dx + "px," + dy + "px) scale(.78,.55)",
              opacity: 0.16,
              borderRadius: "30px",
            },
            {
              transform: "translateY(-4px) scale(1.025)",
              opacity: 1,
              offset: 0.74,
            },
            { transform: "none", opacity: 1 },
          ],
          { duration: 470, easing: "cubic-bezier(.19,.72,.29,1)" },
        );
        travel.oncancel = travel.onfinish = () => {
          flight.remove();
          preview.style.visibility = "";
        };
      }
    } catch {
      status.textContent = "Couldn’t confirm delivery. Check your connection.";
    } finally {
      button.classList.remove("transmitting");
      sending = false;
      const current = document.querySelector(
        "main section:last-child.contacts .copy",
      );
      if (current) current.disabled = !draft.trim();
    }
  };
}
