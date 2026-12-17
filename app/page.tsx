"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  ArrowUpRight,
  Upload,
  Images,
  ShieldCheck,
  Shuffle,
  ArrowLeft,
  ArrowRight,
  Grid2x2,
  Menu,
  X,
  Download,
  SlidersHorizontal,
  Blocks,
} from "lucide-react";
import { initial, Settings, preset, presets } from "./engine";
import { Preview, useRender, Slider } from "./preview";
import Studio from "./studio";
const names = [
  "Fuji at dusk",
  "Marmalade",
  "Alpine lake",
  "Night drive",
  "Sound waves",
  "Sky fortress",
  "Forest floor",
  "Pocket play",
  "Santorini",
];
export type Project = { file: string | Blob; name: string; s: Settings };
export function Logo() {
  return (
    <strong className="logo">
      <img src="/icon.svg" alt="" />
      Pixelate
    </strong>
  );
}
export function Mascot() {
  return (
    <svg className="pet" viewBox="0 0 16 13" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M3 0h2v2H3zm8 0h2v2h-2zM5 2h6v1h2v2h1v2h2v4h-2V9h-1v2H3V9H2v2H0V7h2V5h1V3h2zm0 3v3h2V5zm5 0v3h2V5zM3 11v2H1v-2zm10 0h2v2h-2z"
      />
    </svg>
  );
}
async function draft(value?: Project | null) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("pixelate", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("studio");
    r.onsuccess = () => resolve(r.result);
    r.onerror = reject;
  });
  try {
    return await new Promise<Project | undefined>((resolve, reject) => {
      const t = db.transaction(
          "studio",
          value === undefined ? "readonly" : "readwrite",
        ),
        store = t.objectStore("studio"),
        r =
          value === undefined
            ? store.get("draft")
            : value
              ? store.put(value, "draft")
              : store.delete("draft");
      t.oncomplete = () => resolve(value || r.result);
      t.onabort = reject;
    });
  } finally {
    db.close();
  }
}
export default function Page() {
  const [project, edit] = useState<Project>(),
    [saved, save] = useState<Project>(),
    [notice, tell] = useState(""),
    [drag, setDrag] = useState(false),
    input = useRef<HTMLInputElement>(null);
  const file = project?.file;
  const src = useMemo(
    () =>
      typeof file === "string" ? file : file ? URL.createObjectURL(file) : "",
    [file],
  );
  useEffect(
    () => () => {
      if (src.startsWith("blob:")) URL.revokeObjectURL(src);
    },
    [src],
  );
  useEffect(() => {
    draft()
      .then(save)
      .catch(() => tell("Local storage unavailable. Export before leaving."));
    window.onpopstate = () => edit(undefined);
    return () => {
      window.onpopstate = null;
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => tell(""), 4000);
      return () => clearTimeout(t);
    }
  }, [notice]);
  useEffect(() => {
    if (!project) return;
    save(project);
    const timer = setTimeout(
      () =>
        draft(project).catch(() =>
          tell("Draft could not be saved. Export before leaving."),
        ),
      150,
    );
    return () => clearTimeout(timer);
  }, [project]);
  function open(p: Project) {
    if (
      saved &&
      saved !== p &&
      typeof saved.file !== "string" &&
      !confirm(
        "Replace your locally saved photo and edits? Export first to keep your artwork.",
      )
    )
      return;
    if (!project) history.pushState(null, "", "#studio");
    window.scrollTo({ top: 0, behavior: "instant" });
    edit(p);
  }
  async function upload(f?: File) {
    setDrag(false);
    if (!f || !["image/png", "image/jpeg", "image/webp"].includes(f.type))
      return tell("Choose a PNG, JPEG or WebP image.");
    try {
      const b = await createImageBitmap(f);
      const area = b.width * b.height;
      b.close();
      if (area > 64000000)
        return tell("Choose a photo smaller than 64 megapixels.");
      open({ file: f, s: initial, name: f.name.replace(/\.[^.]+$/, "") });
    } catch {
      tell("This image could not be opened.");
    }
  }
  useEffect(() => {
    function paste(e: ClipboardEvent) {
      if (e.clipboardData?.files.length) upload(e.clipboardData.files[0]);
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  });
  const pick = () => input.current?.click();
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.relatedTarget) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        upload(e.dataTransfer.files[0]);
      }}
    >
      <input
        hidden
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {project ? (
        <Studio
          key={src}
          {...{ src, project, edit, pick, tell }}
          close={() => {
            draft(project).catch(() => tell("Could not save draft"));
            history.back();
          }}
        />
      ) : (
        <Home
          {...{ pick, saved, open }}
          clear={() =>
            draft(null)
              .then(() => save(undefined))
              .catch(() => tell("Could not delete the draft"))
          }
        />
      )}
      {drag && <div className="drop">Drop a photo to open Studio</div>}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
function Home({
  open,
  pick,
  saved,
  clear,
}: {
  open: (p: Project) => void;
  pick: () => void;
  saved?: Project;
  clear: () => void;
}) {
  const [n, switchTo] = useState(0),
    [size, resize] = useState(12),
    [menu, toggle] = useState(false),
    [offset, scroll] = useState(0),
    [style, choose] = useState(2);
  const s = useMemo(() => ({ ...initial, size }), [size]);
  const src = "/" + n + ".webp",
    { frame, error } = useRender(src, s);
  function sample(i = n, settings: Settings = s) {
    open({ name: names[i], file: "/" + i + ".webp", s: settings });
  }
  return (
    <>
      <header>
        <div className="wrap nav">
          <a href="#">
            <Logo />
          </a>
          <nav className={menu ? "show" : ""} onClick={() => toggle(false)}>
            <a href="#features">Features</a>
            <a href="#gallery">Gallery</a>
            <a href="#how">How it works</a>
          </nav>
          <button
            className="primary"
            onClick={() => (saved ? open(saved) : sample())}
          >
            {saved ? "Resume Studio" : "Open Studio"} <ArrowUpRight />
          </button>
          <button
            className="menu"
            onClick={() => toggle(!menu)}
            aria-label="Toggle navigation"
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <div className="backdrop">
          <section className="wrap hero">
            <div className="copy">
              <div className="eyebrow">
                <Mascot /> PHOTO TO PIXEL ART
              </div>
              <h1>
                Turn reality
                <br />
                into <em>pixels.</em>
              </h1>
              <p>
                Transform your photos into stunning pixel art. Fine-tune every
                detail and export in seconds.
              </p>
              <div className="actions">
                <button className="primary" onClick={pick}>
                  <Upload /> Upload an Image
                </button>
                <button onClick={() => sample()}>
                  <Images /> Try a Sample
                </button>
              </div>
              <small>
                <ShieldCheck />
                Free to use <i /> No account required
              </small>
              {saved && (
                <small>
                  Local draft · {saved.name.slice(0, 20)}{" "}
                  <button onClick={clear}>Delete draft</button>
                </small>
              )}
            </div>
            <div className="demo">
              <div className="picture">
                <Preview {...{ src, frame, s }} hero />
              </div>
              <div className="controls">
                <Blocks />
                <Slider
                  label="Pixel size"
                  value={size}
                  unit=" px"
                  change={resize}
                />
                <button
                  title="Change sample"
                  onClick={() => {
                    switchTo((n + 1) % 9);
                    resize(n === 8 ? 12 : 6);
                  }}
                >
                  <Shuffle />
                </button>
              </div>
              {error}
            </div>
          </section>
        </div>
        <section id="gallery" className="wrap block">
          <div className="row">
            <h2>
              <Grid2x2 />
              Sample gallery
            </h2>
            <div className="arrows">
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  aria-label={d === 1 ? "Next samples" : "Previous samples"}
                  onClick={() => scroll((offset + d + 8) % 8)}
                >
                  {d === 1 ? <ArrowRight /> : <ArrowLeft />}
                </button>
              ))}
            </div>
          </div>
          <div className="cards">
            {Array.from(
              { length: 4 },
              (_, j) => [2, 4, 1, 3, 5, 6, 7, 8][(offset + j) % 8],
            ).map((i) => (
              <button
                key={i}
                onClick={() => sample(i, { ...initial, size: 6 })}
              >
                <div>
                  <img src={"/g" + i + ".png"} alt={names[i]} />
                  <img src={"/" + i + ".webp"} alt="" />
                  <ArrowUpRight />
                </div>
                <b>{names[i]}</b>
                <small>Original · 126 × 84 · 6 px</small>
              </button>
            ))}
          </div>
        </section>
        <section className="wrap block features" id="features">
          <div>
            <h2>
              Small pixels.
              <br />
              Big possibilities.
            </h2>
            <p>
              Try a preset, then make it yours in Studio. Adjust colors, add
              dithering and see every change as you work.
            </p>
            <div className="chips">
              {presets.map((v, i) => (
                <button
                  key={v}
                  aria-pressed={style === i}
                  onClick={() => choose(i)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <button
            className="example"
            onClick={() => sample(2, { ...initial, ...preset(style) })}
          >
            <img src={"/p" + style + ".png"} alt={presets[style]} />
            Edit in Studio <ArrowUpRight />
          </button>
        </section>
        <section className="wrap block" id="how">
          <h2>How it works</h2>
          <div className="steps">
            {[Upload, SlidersHorizontal, Download].map((Icon, i) => (
              <article key={i}>
                <Icon />
                <h3>
                  0{i + 1} / {["Upload", "Create", "Export"][i]}
                </h3>
                <p>
                  {
                    [
                      "Drop, paste or choose a PNG, JPEG or WebP photo. Your image stays in this browser.",
                      "Dial in your pixel size, choose a palette and compare the result with your original.",
                      "Save at native resolution or scale up with sharp edges. No watermarks.",
                    ][i]
                  }
                </p>
              </article>
            ))}
          </div>
        </section>
        <div className="end">
          <h2>Your next masterpiece is a few pixels away.</h2>
          <button className="primary" onClick={pick}>
            Start Creating for Free <ArrowUpRight />
          </button>
        </div>
      </main>
      <footer className="wrap row">
        <Logo />
        <small>© 2026 Pixelate</small>
        <a href="/licenses.txt">Licenses</a>
        <a href="#">Back to top ↑</a>
      </footer>
    </>
  );
}
