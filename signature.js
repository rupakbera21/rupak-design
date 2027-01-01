// Custom spray lettering, drawn at display-independent resolution.
export function sign(article, reduced) {
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 480;
  canvas.className = "signature";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Rupak Bera");
  article.querySelector("p").after(canvas);
  const c = canvas.getContext("2d");
  c.scale(3, 3);
  let seed = 133;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blue = "#1944ef",
    dark = "#091758";
  for (let i = 0; i < 3400; i++) {
    const x = 12 + rand() * 576,
      y = 81 + (rand() + rand() - 1) * 78;
    c.fillStyle = i % 3 ? blue : dark;
    c.globalAlpha = rand() * 0.75;
    c.beginPath();
    c.arc(x, y, rand() ** 5 * 2 + 0.25, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  const glyph = {
    R: "M0 8Q71 -13 49 28L31 44 61 76 38 73 16 50 14 81 -3 85 3 23 -6 26ZM18 18L17 34Q52 8 18 18Z",
    U: "M0 5L19 0Q8 94 32 46L39 8 57 3 46 76 30 79 32 69Q-11 102 0 5Z",
    P: "M-6 9Q69 -17 50 25Q44 44 16 51L16 78 -2 85 1 23 -8 26ZM18 18L16 36Q50 11 18 18Z",
    A: "M-5 81L21 3 46 -3 54 77 35 82 34 59 18 61 13 76ZM24 45L34 44 31 17Z",
    K: "M1 3L19 -2 16 33 44 0 65 -4 29 40 60 83 32 73 15 48 13 79 -3 84Z",
    B: "M-6 9Q71 -13 41 32Q78 56 2 84L-3 69 2 23 -8 25ZM18 17L17 32Q47 11 18 17ZM17 45L16 61Q54 39 17 45Z",
    E: "M-6 8L54 -1 45 17 17 21 15 33 42 27 37 44 14 48 14 62 53 49 44 73 -4 83 0 23 -10 24Z",
  };
  const letters = Array.from("RUPAKBERA", (l, i) => [
    new Path2D(glyph[l]),
    [47, 102, 156, 202, 259, 342, 397, 447, 499][i],
    [31, 37, 30, 37, 28, 31, 39, 32, 36][i],
  ]);
  c.lineJoin = "round";
  c.lineCap = "round";
  const paint = c.createLinearGradient(0, 0, 0, 84);
  ["#fff", "#77efff", "#457aff", "#2443fd"].forEach((col, i) =>
    paint.addColorStop(i / 3, col),
  );
  for (const [dy, width, col] of [
    [7, 18, "white"],
    [7, 12, dark],
    [0, 10, dark],
    [0, 4, dark],
  ]) {
    for (const [path, x, y] of letters) {
      c.save();
      c.translate(x, y + dy);
      c.transform(1, 0, -0.2, 1, 0, 0);
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke(path);
      if (width === 4) {
        c.fillStyle = paint;
        c.fill(path, "evenodd");
      }
      c.restore();
    }
  }
  c.fillStyle = blue;
  c.fill(new Path2D("M20 147Q193 104 579 119L504 137 524 126Q195 121 20 147"));
  for (const [x, y, h] of [
    [74, 114, 30],
    [80, 115, 15],
    [211, 119, 24],
    [425, 122, 26],
    [530, 110, 32],
  ]) {
    c.fill(new Path2D("M" + x + " " + y + "q3 4 1 " + h + "q-4 7 -2 -4Z"));
  }
  for (const [x, y, s] of [
    [35, 50, 1],
    [315, 95, 1],
    [537, 41, 0.8],
    [150, 76, 0.6],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = "white";
    c.fill(new Path2D("M0 -20Q1 -1 14 0Q1 1 0 20Q-1 1 -14 0Q-1 -1 0 -20"));
    c.restore();
  }
  if (!reduced)
    canvas.animate(
      [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
      { delay: 380, duration: 850, easing: "ease-in-out", fill: "backwards" },
    );
}
