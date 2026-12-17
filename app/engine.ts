export const palettes: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    Pocket: "142d28 406645 92ae55 e5f5a4",
    Arcade:
      "180d33 353bad 187dfa 29e7cf 93fb60 ffe045 fe8628 ff315b c2349b 995ad9 fcf3ef",
    Neon: "100e2c 283179 4729ac 9c42ed ff2880 ff8369 ffde8b 1edee6 d0ffff",
    Pastel: "46445e 937898 ca9ed5 ffa5bb ffd7ad fff0d8 a0daca 92beea",
    Mono: "111111 414141 767676 a6a6a6 d6d6d6 ffffff",
    Sunset: "1c1634 483267 9e527a e75a6f ff8554 ffc767 ffeac4",
    Adventure:
      "13162c 35466e 6997bb b8deea fff6d9 e9c169 c57651 864553 493451 285849 66a551 c4dc62",
    Vaporwave: "1a1435 363264 596398 67bfcd e7d4fc ff9dbd c775ab",
    Forest: "0e2027 164347 267255 73a453 d3db75 fff0bc",
    Noir: "09081a 303046 686885 aba8b4 faf3ea",
    Ocean: "071735 15456b 157998 30bbb7 8ddfd4 efffef",
    Earth: "271f27 604338 936242 c59663 f7db99 89904a 45523e",
  }).map(([k, s]) => [k, s.split(" ").map((c) => "#" + c)]),
);
export const presets = [
  "Pocket Classic",
  "Arcade ’89",
  "Midnight Neon",
  "Dreamscape",
  "Monochrome",
  "Golden Hour",
  "Retro RPG",
  "Lo-Fi City",
];
export const initial = {
  size: 10,
  width: 0,
  height: 0,
  locked: true,
  angle: 0,
  crop: 0,
  sampling: "Average",
  palette: "Original",
  custom: ["#000000", "#ffffff"],
  pins: [] as string[],
  colors: 64,
  dither: "None",
  strength: 80,
  brightness: 0,
  contrast: 10,
  saturation: 18,
  gamma: 100,
};
export type Settings = typeof initial;
export function preset(i: number) {
  return {
    palette: Object.keys(palettes)[i],
    size: [12, 8, 7, 9, 6, 8, 10, 9][i],
    dither: [
      "Bayer",
      "None",
      "Floyd–Steinberg",
      "Atkinson",
      "Jarvis–Judice–Ninke",
      "None",
      "Bayer",
      "Atkinson",
    ][i],
    width: 0,
    height: 0,
  };
}
const kernels: Record<string, number[][]> = {
  "Floyd–Steinberg": [
    [1, 0, 7],
    [-1, 1, 3],
    [0, 1, 5],
    [1, 1, 1],
  ],
  Atkinson: [
    [1, 0, 1],
    [2, 0, 1],
    [-1, 1, 1],
    [0, 1, 1],
    [1, 1, 1],
    [0, 2, 1],
  ],
  "Jarvis–Judice–Ninke": [
    [1, 0, 7],
    [2, 0, 5],
    ...[1, 2].flatMap((y) =>
      [-2, -1, 0, 1, 2].map((x) => [x, y, 9 - 2 * y - 2 * Math.abs(x)]),
    ),
  ],
};
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (x: number) => Math.max(0, Math.min(255, x));
export function processPixels(data: Uint8ClampedArray, w: number, s: Settings) {
  const values = new Float32Array(data.length),
    sample: number[][] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    for (let j = 0; j < 3; j++) {
      const c = data[i + j] + ((data[i + j] - gray) * s.saturation) / 100;
      values[i + j] =
        255 *
        (clamp((c - 128) * (1 + s.contrast / 100) + 128 + s.brightness * 2.55) /
          255) **
          (100 / s.gamma);
    }
    if (sample.length < 8192 && (i / 4) % Math.ceil(data.length / 32768) === 0)
      sample.push([values[i], values[i + 1], values[i + 2]]);
  }
  const pins = s.pins.slice(0, s.colors);
  let groups = sample.length ? [sample] : [];
  if (!sample.length)
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3]) {
        groups = [[Array.from(values.slice(i, i + 3))]];
        break;
      }
  while (groups.length < s.colors - pins.length && groups[0]?.length > 1) {
    const g = groups.shift()!,
      ranges = [0, 1, 2].map((j) => {
        const a = g.map((p) => p[j]);
        return Math.max(...a) - Math.min(...a);
      });
    const k = ranges.indexOf(Math.max(...ranges));
    g.sort((a, b) => a[k] - b[k]);
    groups.push(g.splice(0, g.length >> 1), g);
    groups.sort((a, b) => b.length - a.length);
  }
  const extracted = [
    ...new Set([
      ...pins,
      ...groups.map(
        (g) =>
          "#" +
          [0, 1, 2]
            .map((j) =>
              Math.round(g.reduce((n, p) => n + p[j], 0) / g.length)
                .toString(16)
                .padStart(2, "0"),
            )
            .join(""),
      ),
    ]),
  ].slice(0, s.colors);
  const hex =
    s.palette === "Original"
      ? extracted
      : s.palette === "Custom"
        ? s.custom
        : palettes[s.palette];
  const palette = hex.map((h) =>
    [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  );
  const kernel = kernels[s.dither],
    factor =
      s.strength /
      100 /
      (s.dither === "Atkinson" ? 8 : s.dither === "Floyd–Steinberg" ? 16 : 48);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const x = (i / 4) % w,
      y = Math.floor(i / 4 / w),
      bias =
        s.dither === "Bayer"
          ? (bayer[(y % 4) * 4 + (x % 4)] - 7.5) * s.strength * 0.07
          : 0;
    let best = Infinity,
      match = palette[0];
    for (const p of palette) {
      const d =
        (values[i] + bias - p[0]) ** 2 +
        (values[i + 1] + bias - p[1]) ** 2 +
        (values[i + 2] + bias - p[2]) ** 2;
      if (d < best) {
        best = d;
        match = p;
      }
    }
    for (let j = 0; j < 3; j++) {
      data[i + j] = match[j];
      if (kernel)
        for (const [dx, dy, weight] of kernel) {
          const t = i + 4 * (dy * w + dx);
          if (x + dx >= 0 && x + dx < w && t < data.length)
            values[t + j] += (values[i + j] - match[j]) * weight * factor;
        }
    }
  }
  return extracted;
}
