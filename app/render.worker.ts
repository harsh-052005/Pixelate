import { processPixels, type Settings } from "./engine";
let source: ImageBitmap;
self.onmessage = ({
  data,
}: {
  data: { source?: ImageBitmap; s: Settings };
}) => {
  try {
    if (data.source) {
      source?.close();
      source = data.source;
    }
    const { s } = data,
      swap = s.angle % 180 !== 0,
      scale = 1 - s.crop / 100;
    const a = (swap ? source.height : source.width) * scale,
      b = (swap ? source.width : source.height) * scale;
    const w = Math.max(
        1,
        s.width || Math.round(s.height ? (s.height * a) / b : a / s.size),
      ),
      h = Math.max(
        1,
        s.height || Math.round(s.width ? (s.width * b) / a : b / s.size),
      );
    if (w * h > 4000000 || Math.max(w, h) > 8192)
      throw Error(
        "Increase pixel size or reduce dimensions to stay under 4 MP and 8192 px per side.",
      );
    const canvas = new OffscreenCanvas(w, h),
      ctx = canvas.getContext("2d")!;
    ctx.translate(w / 2, h / 2);
    ctx.rotate((s.angle * Math.PI) / 180);
    ctx.imageSmoothingEnabled = s.sampling === "Average";
    ctx.imageSmoothingQuality = "high";
    const dw = (swap ? h : w) / scale,
      dh = (swap ? w : h) / scale;
    ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
    const frame = ctx.getImageData(0, 0, w, h),
      colors = processPixels(frame.data, w, s);
    self.postMessage({ frame, colors }, { transfer: [frame.data.buffer] });
  } catch (e) {
    self.postMessage({ error: (e as Error).message });
  }
};
