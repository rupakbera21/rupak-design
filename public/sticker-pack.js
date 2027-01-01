(() => {
  const ink = "#171735";
  function burst(n, r, R, offset = 0) {
    return (
      Array.from({ length: 2 * n }, (_, i) => {
        const t = (i * Math.PI) / n + offset,
          v = i % 2 ? r : R;
        return (
          (i ? "L" : "M") +
          (50 + Math.cos(t) * v).toFixed(2) +
          " " +
          (50 + Math.sin(t) * v).toFixed(2)
        );
      }).join("") + "Z"
    );
  }
  const spark =
    '<path d="M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9" fill="white"/>';
  const decals = [
    [
      "M38 19C41 -1 62 0 63 19C80 6 94 24 81 37C102 39 100 61 81 63C95 80 77 94 63 81C62 101 40 100 38 81C21 95 5 78 19 63C-1 61 0 39 19 37C5 21 22 6 38 19Z",
      "#3650ff",
      '<circle cx="50" cy="50" r="24" fill="#fff345" stroke="#171735" stroke-width="3"/><path d="M35 51Q50 74 65 51M43 40v6m14-6v6" stroke="#171735" fill="none" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(72 28)">' +
        spark +
        "</g>",
    ],
    [
      "M5 50C5 7 95 7 95 50S5 93 5 50Z",
      "#ff71c5",
      '<g fill="none" stroke="#781347" stroke-width="2"><ellipse cx="50" cy="50" rx="29" ry="32"/><ellipse cx="50" cy="50" rx="12" ry="32"/><path d="M6 50H94M13 34H87M13 66H87"/></g><path fill="#fffde8" stroke="#16172d" stroke-width="2.6" stroke-linejoin="round" d="M13 55L39 45 27 26 36 23 56 39 Q84 28 86 38 Q86 42 60 53L49 76 40 78 43 58 24 63 17 70 12 69 15 61Z"/>',
    ],
    [
      burst(11, 32, 45, -0.2),
      "#ff6628",
      '<path fill="#ffdc21" d="' +
        burst(11, 22, 37, -0.2) +
        '"/><g stroke="#18132a" stroke-linejoin="round" stroke-width="3.5"><path fill="#fffbef" d="M14 48L84 27 62 76 46 62 30 71 32 55Z"/><path fill="#95bfed" d="M32 55 84 27 42 59 30 71Z"/><path d="M42 59 48 64"/></g>',
    ],
    [
      "M13 28Q14 8 34 9L73 11Q90 12 90 31L88 73Q87 92 67 91L28 89Q8 87 10 67Z",
      "#ff4823",
      '<path d="M32 34l-9 31M53 27 40 72M72 32 62 66" fill="none" stroke="#fff6e4" stroke-width="11" stroke-linecap="round"/><g transform="translate(76 75) scale(.65)">' +
        spark +
        "</g>",
    ],
    [
      "M6 51A44 44 0 1 0 94 51A44 44 0 1 0 6 51Z",
      "#c1fa24",
      '<path d="M12 37L50 40 88 37Q85 75 50 50Q14 76 12 37Z" fill="#161526"/><path d="M25 43l-5 6m12-6-8 10m47-10-7 9" stroke="#fff" stroke-width="2.5"/><path d="M34 66q20 16 34-4" stroke="#161526" stroke-width="5" fill="none" stroke-linecap="round"/>',
    ],
    [
      "M50 88Q2 59 7 32C11 9 39 5 50 26C63 6 91 9 93 32Q98 57 50 88Z",
      "#9660ff",
      '<path d="M17 36Q20 18 36 23M61 28Q75 14 84 33" fill="none" stroke="#e9ccff" stroke-width="6" stroke-linecap="round"/><g transform="translate(49 50) scale(2.45)">' +
        spark +
        '</g><g transform="translate(70 40) scale(.8)">' +
        spark +
        "</g>",
    ],
  ];
  const names = [
    "Acid daisy",
    "Jet pop",
    "Air mail",
    "Slash",
    "Shades",
    "Love",
  ];
  const drawings = {
    Orbit:
      '<circle r="22"/><ellipse rx="34" ry="8" transform="rotate(-30)" fill="none"/><path d="M-13 -10Q-10 -15 -4 -16" stroke="white"/>',
    Voltage: '<path d="M-3 -28L20 -28 4 -6 22 -6 -17 31 -6 6 -22 6Z"/>',
    Boo: '<path d="M-22 23V-4a22 22 0 0 1 44 0V23L11 14 1 24 -10 14Z"/><path d="M-9 -8v7M5 -8v7" stroke-width="6"/>',
    Arcade:
      '<path d="M-25 -9Q-22 -24 -8 -15H8Q23 -23 26 -6L30 14Q28 26 15 14L9 8H-9L-18 17Q-32 25 -30 11Z"/><path d="M-19 -4h12m-6 -6V2M12 -2h.1M19 -8h.1" stroke-width="5"/>',
    Shroom:
      '<path fill="white" d="M-10 1L-15 17Q-14 29 0 26Q17 28 15 16L10 1Z"/><path d="M-28 -3Q-23 -27 0 -27Q23 -27 28 -3Q32 10 0 6Q-32 10 -28 -3Z"/><g fill="white" stroke="none"><circle cy="-15" r="7"/><circle cx="16" cy="-6" r="5"/><circle cx="-16" cy="-6" r="5"/></g><path d="M-6 13v3m12 -3v3"/>',
    Flash:
      '<path d="M-27 -14H-13L-8 -21H9L13 -14H27V20H-27Z"/><circle r="13" cy="2" fill="#232240"/><circle cx="-4" cy="-2" r="5" fill="white" stroke="none"/>',
    Cherry:
      '<path d="M-16 8Q-9 -6 6 -24Q7 -4 17 9M6 -23Q-21 -29 -24 -11Q-8 -9 6 -23" fill="none"/><circle cx="-13" cy="11" r="14"/><circle cx="14" cy="13" r="13"/><path d="M-20 9l3 -4M8 10l3 -3" stroke="white"/>',
    Crown:
      '<path d="M-27 -17L-12 -6 0 -25 12 -6 27 -17 20 18H-20Z"/><path d="M-17 25H17M0 -3V7"/>',
    Paws: '<path d="M-24 -21L-9 -12Q0 -16 10 -12L24 -21V8C24 28 -24 28 -24 8Z"/><path d="M-14 0v4M14 0v4M-6 9Q0 15 6 9" fill="none"/>',
    Record:
      '<circle r="26"/><circle r="16" fill="#191632"/><circle r="6" fill="white"/><path d="M-21 -7Q-18 -17 -8 -21M7 21Q19 18 21 7" fill="none" stroke="white"/>',
    Bloom:
      '<path d="' +
      burst(7, 17, 29) +
      '" transform="translate(-50 -50)"/><circle r="11" fill="white"/><circle r="6" fill="#14152a"/>',
    Audio:
      '<path d="M-12 12V-16L20 -24V9H14V-10L-6 -5V12Z"/><ellipse cx="-16" cy="15" rx="11" ry="9"/><ellipse cx="10" cy="11" rx="11" ry="9"/>',
    Focus:
      '<path d="M-32 0Q0 -39 32 0Q0 39 -32 0Z" fill="white"/><circle r="15"/><circle r="8" fill="#161631"/><circle cx="-5" cy="-4" r="4" fill="white" stroke="none"/>',
    Melt: '<circle r="26"/><path d="M-15 5Q0 25 15 5M-13 -12l8 8m0 -8 -8 8M5 -12l8 8m0 -8 -8 8" fill="none" stroke-width="4"/>',
  };
  const palettes = [
    "#fc72ba #ffed47",
    "#64f7b7 #8746ff",
    "#ff5426 #ffe452",
    "#4555ff #9bfefe",
    "#cefc28 #ff67c0",
    "#aa81ff #ffdb93",
    "#2be1ff #ff7356",
  ];
  for (let k = 0; k < 3; k++)
    Object.entries(drawings).forEach(([name, svg], j) => {
      const [base, accent] = palettes[(j + 2 * k) % 7].split(" ");
      const path = [
        decals[4][0],
        burst(13, 37, 46),
        decals[3][0],
        decals[0][0],
        burst(8, 35, 46),
        decals[1][0],
      ][(j + 2 * k) % 6];
      const scale = path === decals[1][0] ? 0.82 : 1;
      decals.push([
        path,
        base,
        `<g transform="translate(50 50) rotate(${[-9, 10, 0][k]}) scale(${scale})" fill="${accent}" stroke="${ink}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${svg}</g><g transform="translate(73 30) scale(.72)">${spark}</g>`,
      ]);
      names.push(name + " " + ["Pop", "Candy", "Club"][k]);
    });
  function icon(i) {
    const [d, color, art] = decals[i];
    return `<svg viewBox="-4 -4 108 108" aria-hidden="true"><g stroke-linejoin="round"><path d="${d}" fill="white" stroke="white" stroke-width="11"/><path d="${d}" fill="${color}" stroke="${ink}" stroke-width="2.7"/></g>${art}</svg>`;
  }
  function stackSlots(p) {
    if (p?.id === "jetsetgo") {
      const pair = ["07", "17"].map((n) =>
        p.images.findIndex((x) => x.src.endsWith("JetSetGo-" + n + ".webp")),
      );
      if (pair.every((i) => i > 0)) return [0, ...pair];
    }
    return [0, 1, 2];
  }
  window.rubStickers = { decals, names, icon, ink, stackSlots };
})();
