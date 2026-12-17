import test from "node:test";
import assert from "node:assert/strict";
import { initial, processPixels } from "../app/engine.ts";
for (const dither of [
  "None",
  "Floyd–Steinberg",
  "Atkinson",
  "Bayer",
  "Jarvis–Judice–Ninke",
]) {
  test(dither + " preserves alpha and maps only to palette entries", () => {
    const a = new Uint8ClampedArray(
      Array.from({ length: 256 }, (_, i) => [i, i, i, i]).flat(),
    );
    processPixels(a, 16, { ...initial, palette: "Custom", dither });
    for (let i = 1; i < 256; i++) {
      assert.equal(a[i * 4 + 3], i);
      assert.ok([0, 255].includes(a[i * 4]));
      assert.equal(a[i * 4], a[i * 4 + 2]);
    }
  });
}
test("adaptive colors respect pins and limit", () => {
  const colors = processPixels(
    new Uint8ClampedArray([244, 99, 2, 255, 0, 2, 4, 255]),
    2,
    { ...initial, pins: ["#ffffff"], colors: 2 },
  );
  assert.equal(colors.length, 2);
  assert.ok(colors.includes("#ffffff"));
});
