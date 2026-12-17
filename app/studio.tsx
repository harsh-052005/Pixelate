import { useEffect, useState, useRef } from "react";
import {
  Undo2,
  Redo2,
  Upload,
  Download,
  Grid3x3,
  Maximize,
  Minus,
  Plus,
  Columns2,
  RotateCw,
  Lock,
  Unlock,
  X,
  ChevronLeft,
  Heart,
} from "lucide-react";
import { initial, Settings, palettes, preset, presets } from "./engine";
import { Preview, Slider, useRender } from "./preview";
import type { Project } from "./page";

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function Studio({
  src,
  project,
  edit,
  pick,
  tell,
  close,
}: {
  src: string;
  project: Project;
  edit: (p: Project) => void;
  pick: () => void;
  tell: (msg: string) => void;
  close: () => void;
}) {
  const { s, name } = project,
    { frame, colors, error, busy } = useRender(src, s);
  const [past, back] = useState<Settings[]>([]),
    [future, forward] = useState<Settings[]>([]),
    [tab, select] = useState("Adjust"),
    [grid, lines] = useState(false),
    [compare, split] = useState(false),
    [full, expand] = useState(false),
    [modal, show] = useState(false);
  const [view, move] = useState({ x: 0, y: 0, z: 1 }),
    pointers = useRef(new Map<number, number[]>());
  const zoom = (z: number) =>
    move((v) => ({ ...v, z: Math.max(0.1, Math.min(z, 24)) }));
  function change(p: Partial<Settings>) {
    back([...past.slice(-79), s]);
    forward([]);
    edit({ ...project, s: { ...s, ...p } });
  }
  function undo() {
    if (past.length) {
      forward([s, ...future]);
      edit({ ...project, s: past.at(-1)! });
      back(past.slice(0, -1));
    }
  }
  function redo() {
    if (future.length) {
      back([...past, s]);
      edit({ ...project, s: future[0] });
      forward(future.slice(1));
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal) return;
      if (e.key === "Escape") expand(false);
      if ((e.target as HTMLElement).matches("input,select")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
      if (e.key === "g") lines(!grid);
      if (e.key === "c") split(!compare);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const slider = (
    key:
      | "size"
      | "brightness"
      | "saturation"
      | "contrast"
      | "gamma"
      | "crop"
      | "strength"
      | "colors",
    label: string,
    min: number,
    max: number,
  ) => (
    <Slider
      label={label}
      min={min}
      max={max}
      value={s[key]}
      change={(v) =>
        change({ [key]: v, ...(key === "size" ? { width: 0, height: 0 } : {}) })
      }
    />
  );
  const dropdown = (
    key: "sampling" | "palette" | "dither",
    label: string,
    options: string[],
  ) => (
    <label>
      {label}
      <select
        value={s[key]}
        onChange={(e) => change({ [key]: e.target.value })}
      >
        {options.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  const ratio = frame ? frame.width / frame.height : 1.5;
  return (
    <main className={"studio " + (full ? "full" : "")}>
      <div className="toolbar">
        <button title="Home" onClick={close}>
          <ChevronLeft />
          <img width="22" src="/icon.svg" alt="Pixelate" />
        </button>
        <input
          aria-label="Project name"
          value={name}
          onChange={(e) => edit({ ...project, name: e.target.value })}
        />
        <button title="Upload image" onClick={pick}>
          <Upload />
        </button>
        <button title="Undo" disabled={!past.length} onClick={undo}>
          <Undo2 />
        </button>
        <button title="Redo" disabled={!future.length} onClick={redo}>
          <Redo2 />
        </button>
        <button
          disabled={!frame || busy}
          className="primary"
          onClick={() => show(true)}
        >
          Export <Download />
        </button>
      </div>
      <div className="workspace">
        <div
          className="stage"
          onWheel={(e) => zoom(view.z * Math.exp(-e.deltaY * 0.002))}
          onPointerDown={(e) => {
            if (compare && (e.target as HTMLElement).tagName === "INPUT")
              return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
          }}
          onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
          onPointerMove={(e) => {
            const m = pointers.current,
              p = m.get(e.pointerId);
            if (!p) return;
            const x = e.clientX,
              y = e.clientY,
              other = [...m.values()].find((v) => v !== p);
            if (other)
              zoom(
                (view.z * Math.hypot(other[0] - x, other[1] - y)) /
                  Math.max(1, Math.hypot(other[0] - p[0], other[1] - p[1])),
              );
            else move((v) => ({ ...v, x: v.x + x - p[0], y: v.y + y - p[1] }));
            m.set(e.pointerId, [x, y]);
          }}
        >
          {frame && (
            <div
              className="art"
              style={{
                width: "min(91cqw," + 90 * ratio + "cqh)",
                aspectRatio: ratio,
                transform:
                  "translate(" +
                  view.x +
                  "px," +
                  view.y +
                  "px) scale(" +
                  view.z +
                  ")",
              }}
            >
              <Preview {...{ frame, src, s, compare, grid }} />
            </div>
          )}
          {error || (!frame && "Rendering…")}
        </div>
        <div className="tools">
          <code>
            {frame?.width} × {frame?.height}
          </code>
          <button
            title="Compare (C)"
            aria-pressed={compare}
            onClick={() => split(!compare)}
          >
            <Columns2 />
          </button>
          <button
            title="Pixel grid (G)"
            aria-pressed={grid}
            onClick={() => lines(!grid)}
          >
            <Grid3x3 />
          </button>
          <button title="Zoom out" onClick={() => zoom(view.z / 1.25)}>
            <Minus />
          </button>
          {Math.round(view.z * 100)}%
          <button title="Zoom in" onClick={() => zoom(view.z * 1.25)}>
            <Plus />
          </button>
          <button onClick={() => move({ x: 0, y: 0, z: 1 })}>Fit</button>
          <button
            title="Toggle fullscreen preview"
            onClick={() => expand(!full)}
          >
            <Maximize />
          </button>
        </div>
      </div>
      <aside>
        <div className="tabs">
          {["Adjust", "Presets", "Palette", "History"].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => select(t === tab ? "" : t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab && (
          <div className="panel" key={tab}>
            {tab === "Adjust" && (
              <>
                <div className="row">
                  <h3>Adjustments</h3>
                  <button onClick={() => change(initial)}>Reset</button>
                </div>
                {slider("size", "Pixel size", 1, 64)}
                <div className="dims">
                  {(["width", "height"] as const).map((k) => (
                    <input
                      key={k}
                      type="number"
                      min="1"
                      max="8192"
                      aria-label={k}
                      placeholder={String(frame?.[k] || "")}
                      value={s[k] || ""}
                      onChange={(e) =>
                        change({
                          [k]: Math.min(
                            8192,
                            Math.max(0, Math.round(+e.target.value)),
                          ),
                          ...(s.locked
                            ? { [k === "width" ? "height" : "width"]: 0 }
                            : {}),
                        })
                      }
                    />
                  ))}
                  <button
                    title="Lock aspect ratio"
                    aria-pressed={s.locked}
                    onClick={() =>
                      change({
                        locked: !s.locked,
                        ...(!s.locked
                          ? { height: 0 }
                          : { width: frame?.width, height: frame?.height }),
                      })
                    }
                  >
                    {s.locked ? <Lock /> : <Unlock />}
                  </button>
                  <button
                    title="Rotate clockwise"
                    onClick={() =>
                      change({
                        angle: (s.angle + 90) % 360,
                        width: s.height,
                        height: s.width,
                      })
                    }
                  >
                    <RotateCw />
                  </button>
                </div>
                {slider("crop", "Center crop %", 0, 90)}
                {dropdown("sampling", "Sampling", ["Average", "Nearest"])}
                {dropdown("dither", "Dithering", [
                  "None",
                  "Floyd–Steinberg",
                  "Atkinson",
                  "Bayer",
                  "Jarvis–Judice–Ninke",
                ])}
                {s.dither !== "None" && slider("strength", "Intensity", 0, 100)}
                {slider("brightness", "Brightness", -100, 100)}
                {slider("contrast", "Contrast", -100, 100)}
                {slider("saturation", "Saturation", -100, 100)}
                {slider("gamma", "Gamma %", 20, 300)}
              </>
            )}
            {tab === "Presets" && (
              <div className="presets">
                {presets.map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={s.palette === preset(i).palette}
                    onClick={() => change(preset(i))}
                  >
                    <img src={"/p" + i + ".png"} alt="" />
                    {v}
                  </button>
                ))}
              </div>
            )}
            {tab === "Palette" && (
              <>
                {dropdown("palette", "Palette", [
                  "Original",
                  ...Object.keys(palettes),
                  "Custom",
                ])}
                {slider("colors", "Extract colors", 2, 64)}
                <Palette {...{ s, colors, change, tell }} />
              </>
            )}
            {tab === "History" && (
              <>
                {[...past, s, ...future].map((v, i, arr) => (
                  <button
                    key={i}
                    aria-pressed={i === past.length}
                    onClick={() => {
                      back(arr.slice(0, i));
                      forward(arr.slice(i + 1));
                      edit({ ...project, s: v });
                    }}
                  >
                    {i + 1} · {v.palette} · {v.size}px · {v.dither}
                  </button>
                ))}
                <small>History lasts until you leave Studio.</small>
              </>
            )}
          </div>
        )}
      </aside>
      {modal && frame && (
        <Export
          frame={frame}
          name={name}
          close={() => show(false)}
          tell={tell}
        />
      )}
    </main>
  );
}
function Palette({
  s,
  colors,
  change,
  tell,
}: {
  s: Settings;
  colors: string[];
  change: (p: Partial<Settings>) => void;
  tell: (m: string) => void;
}) {
  const list =
    s.palette === "Original"
      ? colors
      : s.palette === "Custom"
        ? s.custom
        : palettes[s.palette];
  const [favorites, fav] = useState<string[][]>([]);
  useEffect(() => {
    try {
      fav(JSON.parse(localStorage.getItem("favorites") || "[]"));
    } catch {}
  }, []);
  function use(custom: string[]) {
    change({ custom, palette: "Custom" });
  }
  const save = (arr: string[][]) => {
    try {
      localStorage.setItem("favorites", JSON.stringify(arr));
      fav(arr);
    } catch {
      tell("Could not save favorites");
    }
  };
  return (
    <>
      <small>
        Edit a swatch to customize. Locked colors stay in extracted palettes.
      </small>
      <div className="swatches">
        {list.map((c, i) => (
          <div key={i}>
            <input
              aria-label={"Color " + (i + 1)}
              type="color"
              value={c}
              onChange={(e) =>
                use(list.map((v, j) => (i === j ? e.target.value : v)))
              }
            />
            <button
              title="Lock in extracted palette"
              aria-pressed={s.pins.includes(c)}
              onClick={() =>
                change({
                  pins: s.pins.includes(c)
                    ? s.pins.filter((v) => v !== c)
                    : [c, ...s.pins].slice(0, s.colors),
                })
              }
            >
              <Lock size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="chips">
        <button
          disabled={list.length >= 64}
          onClick={() => use([...list, "#ffffff"])}
        >
          Add
        </button>
        <button
          disabled={list.length <= 2}
          onClick={() => use(list.slice(0, -1))}
        >
          Remove last
        </button>
        <button onClick={() => change({ palette: "Original" })}>Extract</button>
        <button onClick={() => change({ pins: [] })}>Unlock all</button>
        <button onClick={() => save([...favorites, list])}>
          <Heart />
          Save
        </button>
        <button
          onClick={() =>
            download(new Blob([JSON.stringify(list)]), "palette.json")
          }
        >
          Export JSON
        </button>
        <label className="button">
          Import JSON
          <input
            hidden
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const a = JSON.parse(await f.text());
                if (
                  !Array.isArray(a) ||
                  !a.length ||
                  a.length > 64 ||
                  !a.every(
                    (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c),
                  )
                )
                  throw Error();
                use(a);
              } catch {
                tell("Choose a JSON array of 1–64 hex colors (#rrggbb).");
              }
            }}
          />
        </label>
      </div>
      {favorites.map((a, i) => (
        <div className="row" key={i}>
          <button onClick={() => use(a)}>
            Favorite {i + 1}
            <span
              style={{
                width: 80,
                height: 16,
                background: "linear-gradient(90deg," + a.join(",") + ")",
              }}
            />
          </button>
          <button
            title="Remove favorite"
            onClick={() => save(favorites.filter((_, j) => i !== j))}
          >
            <X />
          </button>
        </div>
      ))}
    </>
  );
}
function Export({
  frame,
  name,
  close,
  tell,
}: {
  frame: ImageData;
  name: string;
  close: () => void;
  tell: (msg: string) => void;
}) {
  const [format, change] = useState("png"),
    [scale, set] = useState(4),
    [filename, rename] = useState(name),
    [width, w] = useState(frame.width),
    [height, h] = useState(frame.height),
    [blob, ready] = useState<Blob | null>(null),
    [error, fail] = useState("");
  const ref = useRef<HTMLDialogElement>(null),
    thumb = useRef<HTMLCanvasElement>(null),
    x = scale ? scale * frame.width : width,
    y = scale ? scale * frame.height : height;
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    ready(null);
    fail("");
    const c = thumb.current!;
    c.width = frame.width;
    c.height = frame.height;
    c.getContext("2d")!.putImageData(frame, 0, 0);
    if (x * y > 32000000 || Math.max(x, y) > 16384 || x < 1 || y < 1)
      return fail("Choose dimensions up to 32 MP and 16,384 px per side.");
    let active = true;
    const timer = setTimeout(() => {
      const out = document.createElement("canvas");
      out.width = x;
      out.height = y;
      const ctx = out.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      if (format === "jpeg") {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, x, y);
      }
      ctx.drawImage(c, 0, 0, x, y);
      out.toBlob(
        (b) => {
          if (active) {
            if (b?.type === "image/" + format) ready(b);
            else fail("Try a smaller size or a different format.");
          }
        },
        "image/" + format,
        0.96,
      );
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [x, y, format, frame]);
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="panel">
        <div className="row">
          <h2>Export artwork</h2>
          <button title="Close" onClick={close}>
            <X />
          </button>
        </div>
        <canvas ref={thumb} />
        <label>
          Filename
          <input value={filename} onChange={(e) => rename(e.target.value)} />
        </label>
        <label>
          Format
          <select value={format} onChange={(e) => change(e.target.value)}>
            {["png", "jpeg", "webp"].map((f) => (
              <option key={f} value={f}>
                {f.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scale
          <select value={scale} onChange={(e) => set(+e.target.value)}>
            {[1, 2, 4, 8, 16, 0].map((v) => (
              <option key={v} value={v}>
                {v ? v + "×" : "Custom"}
              </option>
            ))}
          </select>
        </label>
        {!scale && (
          <div className="dims">
            <input
              aria-label="Export width"
              type="number"
              value={width || ""}
              onChange={(e) => w(Math.round(+e.target.value))}
            />
            <input
              aria-label="Export height"
              type="number"
              value={height || ""}
              onChange={(e) => h(Math.round(+e.target.value))}
            />
          </div>
        )}
        <small>
          {error ||
            [
              x + " × " + y,
              blob ? Math.ceil(blob.size / 1024) + " KB" : "Encoding…",
              format === "jpeg" ? "White background" : "Alpha preserved",
            ].join(" · ")}
        </small>
        <button
          className="primary"
          disabled={!blob}
          onClick={() => {
            download(blob!, (filename.trim() || "Pixelate") + "." + format);
            close();
            tell("Download started");
          }}
        >
          <Download /> Download
        </button>
      </div>
    </dialog>
  );
}
