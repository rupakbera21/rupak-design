import "./ambience.css";
const sky = document.querySelector("#sky");
const light = document.createElement("div");
light.className = "daylight";
light.setAttribute("aria-hidden", "true");
sky.prepend(light);
function daylight() {
  const hour = new Date().getHours();
  sky.dataset.light =
    hour < 6 || hour >= 21
      ? "moon"
      : hour < 11
        ? "morning"
        : hour < 17
          ? "day"
          : "dusk";
}
daylight();
setInterval(daylight, 60000);
const logo = document.querySelector("nav .logo");
logo.insertAdjacentHTML(
  "beforeend",
  '<svg aria-hidden="true"><rect x="0.6" y="0.6" rx="5" /></svg>',
);
const motion = matchMedia("(prefers-reduced-motion:reduce)");
logo.addEventListener("click", () => {
  if (motion.matches) return;
  const seal = document.createElement("span");
  seal.textContent = logo.textContent;
  seal.className = "rub-stamp";
  const r = logo.getBoundingClientRect();
  Object.assign(seal.style, {
    left: r.left + "px",
    top: r.top + "px",
    width: r.width + "px",
    height: r.height + "px",
    fontSize: getComputedStyle(logo).fontSize,
  });
  document.body.append(seal);
  logo.animate(
    [
      { scale: 1 },
      { scale: 0.84, offset: 0.23 },
      { scale: 1.08, offset: 0.62 },
      { scale: 1 },
    ],
    { duration: 350, easing: "ease-out" },
  );
  seal.animate(
    [
      { opacity: 0, transform: "rotate(5deg)" },
      {
        opacity: 0.65,
        offset: 0.28,
        transform: "translateY(8px) rotate(2deg)",
      },
      { opacity: 0, transform: "translateY(15px) rotate(-4deg)" },
    ],
    { duration: 650 },
  ).onfinish = () => seal.remove();
});
// A brief horizontal blur only during the fastest part of the slide.
sky.insertAdjacentHTML(
  "beforeend",
  '<svg aria-hidden="true" width="0" height="0" style="position:absolute"><filter id="pan-blur" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0 0"><animate attributeName="stdDeviation" values="0 0;0 0;4 0;0 0;0 0" keyTimes="0;.18;.48;.78;1" dur="0.52s" begin="indefinite"/></feGaussianBlur></filter></svg>',
);
export function slide(old, el, sign, opts) {
  const { duration, easing } = opts;
  const blur = sky.querySelector("#pan-blur animate");
  if (blur.beginElement) {
    blur.beginElement();
    for (const page of [old, el])
      page.animate(
        [{ filter: "url(#pan-blur)" }, { filter: "url(#pan-blur)" }],
        { duration },
      );
  }
  light.animate(
    [
      { translate: "0" },
      { translate: -sign * 6 + "vw", offset: 0.55 },
      { translate: "0" },
    ],
    { duration: duration * 1.85, easing: "ease-in-out" },
  );
  const frames = (start, end) => [{ transform: start }, { transform: end }];
  const outgoing = frames(
    "none",
    "translateX(" + -sign * 100 + "%) scale(.91)",
  );
  const incoming = frames("translateX(" + sign * 100 + "%) scale(.95)", "none");
  old.animate(outgoing, opts).onfinish = () => old.remove();
  el.animate(incoming, { duration, easing });
}
