import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 940 } });
  p.setDefaultTimeout(30000);
  p.on("pageerror", (e) => console.log(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 400));
  });
  await p.goto(process.env.URL || "http://127.0.0.1:3001");
  await p.locator("canvas[width]").first().waitFor();
  await p.screenshot({ path: "/tmp/home.jpg" });
  await p.getByText("Try a Sample").click();
  await p.waitForTimeout(900);
  await p.screenshot({ path: "/tmp/editor.jpg" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/mobile.jpg" });
  await p.getByTitle("Home", { exact: true }).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: "/tmp/small.jpg" });
  await p.locator("input[type=file]").first().setInputFiles("public/g1.png");
  await p.getByText("Presets", { exact: true }).click();
  await p.getByText("Arcade ’89", { exact: true }).click();
  await p.getByTitle("Undo", { exact: true }).click();
  await p.getByTitle("Redo", { exact: true }).click();
  await p.waitForTimeout(350);
  await p.reload();
  await p.getByText("Resume Studio").click();
  await p.getByRole("button", { name: "Export", exact: true }).click();
  const sharp = (await import("sharp")).default;
  for (const fmt of ["png", "jpeg", "webp"]) {
    await p.locator("dialog select").first().selectOption(fmt);
    await p.waitForTimeout(300);
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      p.getByText("Download", { exact: true }).click(),
    ]);
    const info = await sharp(await d.path()).metadata();
    assert.equal(info.width, 64);
    assert.equal(info.height, 44);
    assert.equal(info.format, fmt);
    console.log(fmt, "ok");
    if (fmt !== "webp")
      await p.getByRole("button", { name: "Export", exact: true }).click();
  }

  const buffer = await sharp({
    create: {
      width: 100,
      height: 100,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .png()
    .toBuffer();
  p.once("dialog", (d) => d.accept());
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "alpha.png", mimeType: "image/png", buffer });
  await p.getByText("10 × 10", { exact: true }).waitFor();
  await p.getByRole("button", { name: "Export", exact: true }).click();
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.getByText("Download", { exact: true }).click(),
  ]);
  assert.equal(
    (
      await sharp(await download.path())
        .raw()
        .toBuffer()
    )[3],
    0,
  );
  console.log("alpha ok");
} finally {
  await b.close();
}
