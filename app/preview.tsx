import { useEffect, useRef, useState } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { Settings } from "./engine";

export function useRender(src: string, s: Settings) {
  const [result, set] = useState<{
    frame?: ImageData;
    colors: string[];
    error?: string;
  }>({ colors: [] });
  const [busy, mark] = useState(true);
  const send = useRef<() => void>(() => {}),
    latest = useRef(s);
  useEffect(() => {
    let active = true,
      pending = false,
      ready = false,
      last: Settings | undefined;
    const worker = new Worker(new URL("./render.worker.ts", import.meta.url));
    function draw(source?: ImageBitmap) {
      if (!ready || pending || !active) return;
      pending = true;
      last = latest.current;
      mark(true);
      worker.postMessage({ source, s: last }, source ? [source] : []);
    }
    send.current = () => draw();
    worker.onmessage = (e) => {
      pending = false;
      if (latest.current !== last) return draw();
      set(e.data);
      mark(false);
    };
    const fail = () => {
      if (active) {
        mark(false);
        set({
          colors: [],
          error:
            "Unable to process this image. Try another photo or a newer browser.",
        });
      }
    };
    worker.onerror = fail;
    set({ colors: [] });
    mark(true);
    fetch(src)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b))
      .then((b) => {
        ready = true;
        draw(b);
      })
      .catch(fail);
    return () => {
      active = false;
      worker.terminate();
    };
  }, [src]);
  useEffect(() => {
    latest.current = s;
    send.current();
  }, [s]);
  return { ...result, busy };
}
export function Preview({
  src,
  frame,
  compare = true,
  hero = false,
  grid = false,
  s,
}: {
  src: string;
  frame?: ImageData;
  compare?: boolean;
  hero?: boolean;
  grid?: boolean;
  s: Settings;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [pos, move] = useState(50);
  useEffect(() => {
    if (frame) {
      const c = canvas.current!;
      c.width = frame.width;
      c.height = frame.height;
      c.getContext("2d")!.putImageData(frame, 0, 0);
    }
  }, [frame]);
  const swap = s.angle % 180 !== 0,
    ratio = frame ? frame.width / frame.height : 1.5;
  return (
    <div className="preview">
      <canvas ref={canvas} />
      {grid && frame && (
        <div
          className="grid"
          style={{
            backgroundSize: 100 / frame.width + "% " + 100 / frame.height + "%",
          }}
        />
      )}
      {compare && (
        <>
          <div
            className="original"
            style={{
              clipPath: "inset(0 " + (frame ? 100 - pos : 0) + "% 0 0)",
            }}
          >
            <img
              alt="Original photograph"
              src={src}
              style={{
                width: swap ? 100 / ratio + "%" : "100%",
                height: swap ? ratio * 100 + "%" : "100%",
                transform:
                  "translate(-50%,-50%) rotate(" +
                  s.angle +
                  "deg) scale(" +
                  100 / (100 - s.crop) +
                  ")",
              }}
            />
          </div>
          {hero && (
            <>
              <span>Original</span>
              <span>Pixelated</span>
            </>
          )}
          <div className="line" style={{ left: pos + "%" }}>
            <b>
              <ChevronsLeftRight />
            </b>
          </div>
          <input
            aria-label="Compare original and pixel art"
            type="range"
            min="0"
            max="100"
            value={pos}
            onChange={(e) => move(+e.target.value)}
          />
        </>
      )}
    </div>
  );
}
export function Slider({
  label,
  value,
  min = 1,
  max = 40,
  change,
  unit = "",
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  change: (n: number) => void;
  unit?: string;
}) {
  const p = (100 * (value - min)) / (max - min) + "%";
  return (
    <label className="slider">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => change(+e.target.value)}
        style={{
          backgroundImage:
            "linear-gradient(90deg,var(--lime) " + p + ",#39393f " + p + ")",
        }}
      />
      <output>
        {value}
        {unit}
      </output>
    </label>
  );
}
