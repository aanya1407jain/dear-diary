"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Group, Image as KImage, Layer, Line, Rect, Stage, Text as KText, Transformer } from "react-konva";
import type Konva from "konva";
import { useConvex } from "convex/react";
import { motion } from "motion/react";
import { useGeometry } from "@/lib/book/geometry";
import { uploadPhoto } from "@/lib/decor/assets";
import { QUOTES, TEMPLATES } from "@/lib/decor/templates";
import { BRUSH, newId, type Brush, type DecorEl, type DoodleEl, type PhotoEl, type TextEl } from "@/lib/decor/types";
import { FRAMES, STICKER_PACKS, WASHI } from "@/lib/stickers/manifest";
import { useVault } from "@/lib/vault/VaultProvider";
import type { FontKey } from "@/themes";
import { POLAROID, usePhoto, WASHI_CLIP } from "./DecorView";

type Tool = "stickers" | "washi" | "text" | "photo" | "draw" | "frames" | "templates";
const TOOLS: [Tool, string][] = [
  ["stickers", "stickers"],
  ["washi", "washi"],
  ["text", "words"],
  ["photo", "polaroid"],
  ["draw", "doodle"],
  ["frames", "borders"],
  ["templates", "templates"],
];
const INK_COLORS = ["#3b2a4a", "#23408e", "#c9487a", "#6a3d9a", "#8a5a3c", "#2f7a5a", "#d9435a", "#f2b84b"];
const FONTS: (FontKey | "display")[] = ["casual", "cursive", "messy", "neat", "marker", "typewriter", "display"];
const FONT_VAR: Record<string, string> = {
  display: "--font-fraunces",
  neat: "--font-patrick-hand",
  cursive: "--font-homemade-apple",
  messy: "--font-indie-flower",
  casual: "--font-caveat",
  marker: "--font-kalam",
  typewriter: "--font-special-elite",
};

/** Canvas can't read CSS variables, so resolve next/font's real family names once. */
function useCanvasFonts() {
  return useMemo(() => {
    const out: Record<string, string> = {};
    if (typeof document === "undefined") return out;
    const cs = getComputedStyle(document.documentElement);
    for (const [k, v] of Object.entries(FONT_VAR)) out[k] = cs.getPropertyValue(v).trim() || "cursive";
    return out;
  }, []);
}

function useImage(src: string | null) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) return;
    const i = new window.Image();
    i.onload = () => setImg(i);
    i.src = src;
  }, [src]);
  return img;
}

/** Zig-zag washi outline as Konva points (matches WASHI_CLIP in the DOM view). */
function washiPoints(w: number, h: number) {
  const nums = WASHI_CLIP.replace(/polygon\(|\)/g, "")
    .split(",")
    .map((p) => p.trim().split(/\s+/).map((v) => parseFloat(v) / 100));
  return nums.flatMap(([x, y]) => [x * w, y * h]);
}

// ───────── Konva element nodes ─────────

type NodeProps<T> = { el: T; draggable: boolean; onSelect: () => void; onChange: (patch: Partial<T>) => void; fonts: Record<string, string> };

function common<T extends { x: number; y: number; rotation: number; scale: number }>(p: NodeProps<T>) {
  return {
    x: p.el.x,
    y: p.el.y,
    rotation: p.el.rotation,
    scaleX: p.el.scale,
    scaleY: p.el.scale,
    draggable: p.draggable,
    onMouseDown: p.onSelect,
    onTap: p.onSelect,
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => p.onChange({ x: e.target.x(), y: e.target.y() } as Partial<T>),
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
      const n = e.target;
      p.onChange({ x: n.x(), y: n.y(), rotation: n.rotation(), scale: n.scaleX() } as Partial<T>);
    },
  };
}

function StickerNode(p: NodeProps<Extract<DecorEl, { type: "sticker" }>>) {
  const img = useImage(p.el.src);
  return (
    <KImage
      {...common(p)}
      id={p.el.id}
      image={img ?? undefined}
      width={p.el.w}
      height={p.el.h}
      offsetX={p.el.w / 2}
      offsetY={p.el.h / 2}
      shadowColor="black"
      shadowBlur={6}
      shadowOpacity={0.22}
      shadowOffsetY={3}
    />
  );
}

function WashiNode(p: NodeProps<Extract<DecorEl, { type: "washi" }>>) {
  const img = useImage(p.el.src);
  return (
    <Group {...common(p)} id={p.el.id} offsetX={p.el.w / 2} offsetY={p.el.h / 2}>
      <Line points={washiPoints(p.el.w, p.el.h)} closed fillPatternImage={img ?? undefined} fill={img ? undefined : "#f6b8c8"} opacity={0.78} />
    </Group>
  );
}

function TextNode(p: NodeProps<TextEl>) {
  const ref = useRef<Konva.Text>(null);
  useEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.offsetX(t.width() / 2);
    t.offsetY(t.height() / 2);
    t.getLayer()?.batchDraw();
  });
  return (
    <KText
      ref={ref}
      {...common(p)}
      id={p.el.id}
      text={p.el.text}
      fontFamily={p.fonts[p.el.font]}
      fontSize={p.el.size}
      fill={p.el.color}
      lineHeight={1.1}
      align="center"
    />
  );
}

function PhotoNode(p: NodeProps<PhotoEl>) {
  const url = usePhoto(p.el.assetId);
  const img = useImage(url);
  const { pad, bottom } = POLAROID;
  const W = p.el.w + pad * 2;
  const H = p.el.h + pad + bottom;
  return (
    <Group {...common(p)} id={p.el.id} offsetX={W / 2} offsetY={H / 2}>
      <Rect width={W} height={H} fill="#fdfbf6" shadowColor="black" shadowBlur={14} shadowOpacity={0.28} shadowOffsetY={6} />
      {img ? (
        <KImage image={img} x={pad} y={pad} width={p.el.w} height={p.el.h} crop={cover(img, p.el.w, p.el.h)} />
      ) : (
        <Rect x={pad} y={pad} width={p.el.w} height={p.el.h} fill="#e8e2d6" />
      )}
      {p.el.caption && (
        <KText text={p.el.caption} x={0} y={H - 34} width={W} align="center" fontFamily={p.fonts.casual} fontSize={20} fill="#3b2a4a" />
      )}
    </Group>
  );
}

function cover(img: HTMLImageElement, w: number, h: number) {
  const r = Math.max(w / img.width, h / img.height);
  const cw = w / r;
  const ch = h / r;
  return { x: (img.width - cw) / 2, y: (img.height - ch) / 2, width: cw, height: ch };
}

function FrameNode({ src, W, H }: { src: string; W: number; H: number }) {
  const img = useImage(src);
  return <KImage image={img ?? undefined} width={W} height={H} listening={false} />;
}

function DoodleNode({ el }: { el: DoodleEl }) {
  const b = BRUSH[el.brush];
  return (
    <Line
      points={el.points}
      stroke={el.brush === "glitter" ? undefined : el.color}
      strokeLinearGradientStartPoint={{ x: 0, y: 0 }}
      strokeLinearGradientEndPoint={{ x: 300, y: 0 }}
      strokeLinearGradientColorStops={el.brush === "glitter" ? [0, "#ff8ae2", 0.5, "#9ff3ff", 1, "#c9b3f0"] : undefined}
      strokeWidth={el.width}
      opacity={b.opacity}
      lineCap="round"
      lineJoin="round"
      globalCompositeOperation={el.brush === "highlighter" ? "multiply" : "source-over"}
      shadowColor={el.brush === "glitter" ? "white" : undefined}
      shadowBlur={el.brush === "glitter" ? 4 : 0}
      listening={false}
    />
  );
}

/** Somewhere near the middle, slightly crooked, like a real sticker. */
function scatter(W: number, H: number) {
  return { x: W / 2 + (Math.random() - 0.5) * 60, y: H / 2 + (Math.random() - 0.5) * 80, rotation: (Math.random() - 0.5) * 16 };
}

// ───────── the decorator ─────────

export function Decorator({
  initial,
  background,
  owner,
  onSave,
  onClose,
}: {
  initial: DecorEl[];
  /** The page itself (paper + any writing), drawn under the canvas. */
  background: ReactNode;
  owner?: string;
  onSave: (els: DecorEl[]) => Promise<void>;
  onClose: () => void;
}) {
  const { W, H } = useGeometry();
  const fonts = useCanvasFonts();
  const client = useConvex();
  const vault = useVault();
  const [history, setHistory] = useState<DecorEl[][]>([initial]);
  const [at, setAt] = useState(0);
  const els = history[at];
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>("stickers");
  const [pack, setPack] = useState(STICKER_PACKS[0].id);
  const [brush, setBrush] = useState<Brush>("pen");
  const [color, setColor] = useState(INK_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const drawing = useRef<DoodleEl | null>(null);
  const [liveDoodle, setLiveDoodle] = useState<DoodleEl | null>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const stageRef = useRef<Konva.Stage>(null);

  // Fit the page in the space left by the toolbar.
  const [vp, setVp] = useState({ w: 1200, h: 800 });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const wide = vp.w >= 900;
  const k = Math.min(wide ? (vp.w - 420) / W : (vp.w - 24) / W, wide ? (vp.h - 90) / H : (vp.h * 0.56) / H, 1.4);

  const commit = useCallback(
    (next: DecorEl[]) => {
      setHistory((h) => [...h.slice(0, at + 1), next].slice(-60));
      setAt((a) => Math.min(a + 1, 59));
    },
    [at],
  );
  const patch = (id: string, p: Partial<DecorEl>) => commit(els.map((e) => (e.id === id ? ({ ...e, ...p } as DecorEl) : e)));
  const add = (el: DecorEl) => {
    commit([...els, el]);
    if (el.type !== "doodle" && el.type !== "frame") setSelected(el.id);
  };
  const center = () => scatter(W, H);
  const sel = els.find((e) => e.id === selected);

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const node = selected ? stage.findOne(`#${selected}`) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selected, els]);

  // keyboard: delete, undo/redo
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        commit(els.filter((x) => x.id !== selected));
        setSelected(null);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) setAt((a) => Math.min(a + 1, history.length - 1));
        else setAt((a) => Math.max(0, a - 1));
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [selected, els, commit, history.length]);

  const pointerPos = () => {
    const p = stageRef.current?.getPointerPosition();
    return p ? { x: p.x / k, y: p.y / k } : null;
  };

  const onDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (tool === "draw") {
      const p = pointerPos();
      if (!p) return;
      drawing.current = { id: newId(), type: "doodle", points: [p.x, p.y], brush, color: brush === "highlighter" ? "#ffe25a" : color, width: BRUSH[brush].width };
      setLiveDoodle(drawing.current);
      return;
    }
    if (e.target === e.target.getStage()) setSelected(null);
  };
  const onMove = () => {
    const d = drawing.current;
    if (!d) return;
    const p = pointerPos();
    if (!p) return;
    d.points = [...d.points, p.x, p.y];
    setLiveDoodle({ ...d });
  };
  const onUp = () => {
    const d = drawing.current;
    drawing.current = null;
    setLiveDoodle(null);
    if (d && d.points.length > 3) add(d);
  };

  const ordered = [...els.filter((e) => e.type === "frame"), ...els.filter((e) => e.type !== "frame" && e.type !== "doodle")];
  const doodles = els.filter((e): e is DoodleEl => e.type === "doodle");

  const move = (dir: 1 | -1) => {
    if (!selected) return;
    const i = els.findIndex((e) => e.id === selected);
    const j = i + dir;
    if (j < 0 || j >= els.length) return;
    const next = [...els];
    [next[i], next[j]] = [next[j], next[i]];
    commit(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[70] flex flex-col bg-[rgba(20,12,8,.92)] md:flex-row"
      role="dialog"
      aria-label="Decorate this page"
    >
      {/* canvas */}
      <div className="relative grid flex-1 place-items-center p-3">
        <div className="relative" style={{ width: W * k, height: H * k }}>
          <div className="pointer-events-none absolute left-0 top-0" style={{ width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0" }}>
            {background}
          </div>
          <Stage
            ref={stageRef}
            width={W * k}
            height={H * k}
            scaleX={k}
            scaleY={k}
            className="absolute left-0 top-0"
            style={{ cursor: tool === "draw" ? "crosshair" : "default", touchAction: "none" }}
            onMouseDown={onDown}
            onTouchStart={onDown}
            onMouseMove={onMove}
            onTouchMove={onMove}
            onMouseUp={onUp}
            onTouchEnd={onUp}
          >
            <Layer>
              {ordered.map((el) => {
                const np = {
                  draggable: tool !== "draw",
                  onSelect: () => tool !== "draw" && setSelected(el.id),
                  onChange: (p: Partial<DecorEl>) => patch(el.id, p),
                  fonts,
                };
                switch (el.type) {
                  case "frame":
                    return <FrameNode key={el.id} src={el.src} W={W} H={H} />;
                  case "sticker":
                    return <StickerNode key={el.id} el={el} {...np} />;
                  case "washi":
                    return <WashiNode key={el.id} el={el} {...np} />;
                  case "text":
                    return <TextNode key={el.id} el={el} {...np} />;
                  case "photo":
                    return <PhotoNode key={el.id} el={el} {...np} />;
                  default:
                    return null;
                }
              })}
              {doodles.map((d) => (
                <DoodleNode key={d.id} el={d} />
              ))}
              {liveDoodle && <DoodleNode el={liveDoodle} />}
              <Transformer
                ref={trRef}
                rotateEnabled
                keepRatio
                enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
                anchorSize={14}
                anchorCornerRadius={7}
                borderStroke="#c9487a"
                anchorStroke="#c9487a"
                borderDash={[6, 4]}
                rotateAnchorOffset={28}
                boundBoxFunc={(o, n) => (n.width < 20 ? o : n)}
              />
            </Layer>
          </Stage>
        </div>
      </div>

      {/* toolbar */}
      <aside className="paper relative flex max-h-[44dvh] w-full flex-col md:max-h-none md:w-[400px]">
        <div className="flex items-center justify-between gap-2 border-b border-ink/10 px-4 py-2 font-hand text-lg">
          <button onClick={onClose} className="text-ink-soft hover:text-ink">
            cancel
          </button>
          <div className="flex items-center gap-1">
            <button aria-label="Undo" disabled={at === 0} onClick={() => setAt((a) => Math.max(0, a - 1))} className="px-2 text-xl disabled:opacity-30">
              ↶
            </button>
            <button aria-label="Redo" disabled={at >= history.length - 1} onClick={() => setAt((a) => Math.min(history.length - 1, a + 1))} className="px-2 text-xl disabled:opacity-30">
              ↷
            </button>
          </div>
          <button
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave(els);
                onClose();
              } catch {
                setSaving(false);
                setBusy("couldn't save, try again");
              }
            }}
            className="rounded-full bg-accent px-4 py-0.5 text-accent-ink disabled:opacity-60"
          >
            {saving ? "sticking…" : "done ✓"}
          </button>
        </div>

        {sel && sel.type !== "doodle" && sel.type !== "frame" && (
          <div className="flex flex-wrap items-center gap-1 border-b border-ink/10 px-3 py-1.5 font-hand text-base">
            <span className="text-ink-soft">selected:</span>
            <button className="rounded px-2 hover:bg-ink/10" onClick={() => move(1)}>
              bring forward
            </button>
            <button className="rounded px-2 hover:bg-ink/10" onClick={() => move(-1)}>
              send back
            </button>
            <button className="rounded px-2 hover:bg-ink/10" onClick={() => add({ ...sel, id: newId(), x: sel.x + 20, y: sel.y + 20 } as DecorEl)}>
              duplicate
            </button>
            <button
              className="rounded px-2 text-[#a2342f] hover:bg-ink/10"
              onClick={() => {
                commit(els.filter((x) => x.id !== sel.id));
                setSelected(null);
              }}
            >
              remove
            </button>
          </div>
        )}

        <nav className="flex gap-1 overflow-x-auto px-3 pt-2" aria-label="Tools">
          {TOOLS.map(([t, label]) => (
            <button
              key={t}
              onClick={() => {
                setTool(t);
                setSelected(null);
              }}
              aria-pressed={tool === t}
              className={`shrink-0 rounded-[8px_12px_8px_12px] px-2.5 py-0.5 font-hand text-lg ${tool === t ? "bg-ink text-paper" : "text-ink hover:bg-ink/10"}`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {tool === "stickers" && (
            <>
              <div className="mb-2 flex flex-wrap gap-1">
                {STICKER_PACKS.map((p) => (
                  <button key={p.id} onClick={() => setPack(p.id)} className={`rounded-full px-2 font-hand text-base ${pack === p.id ? "bg-accent text-accent-ink" : "ring-1 ring-ink/15"}`}>
                    {p.name.toLowerCase()}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {STICKER_PACKS.find((p) => p.id === pack)!.stickers.map((s) => (
                  <button
                    key={s.id}
                    aria-label={`Add ${s.id.split("/")[1].replace(/-/g, " ")} sticker`}
                    onClick={() => add({ id: newId(), type: "sticker", src: s.src, w: s.w, h: s.h, scale: 0.7, ...center() })}
                    className="grid aspect-square place-items-center rounded-lg hover:bg-ink/5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.src} alt="" className="h-full w-full object-contain p-1" />
                  </button>
                ))}
              </div>
            </>
          )}

          {tool === "washi" && (
            <div className="grid grid-cols-2 gap-3">
              {WASHI.map((t) => (
                <button
                  key={t.id}
                  aria-label={`Add ${t.name} washi tape`}
                  onClick={() => add({ id: newId(), type: "washi", src: t.src, w: 170, h: 30, scale: 1, ...center() })}
                  className="h-9 rounded-sm"
                  style={{ backgroundImage: `url(${t.src})`, backgroundSize: "40px 40px", opacity: 0.85, clipPath: WASHI_CLIP }}
                />
              ))}
            </div>
          )}

          {tool === "text" && <TextPanel sel={sel?.type === "text" ? sel : undefined} owner={owner} add={add} patch={patch} center={center} />}

          {tool === "photo" && (
            <div className="space-y-2 font-hand text-lg text-ink">
              <label className="block cursor-pointer rounded-xl border-2 border-dashed border-ink/25 p-5 text-center hover:bg-ink/5">
                {busy ?? "choose a photo 📷"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    setBusy("sealing it…");
                    try {
                      const r = await vault.withMasterKey((key) => uploadPhoto(client, key, f));
                      const w = 170;
                      const h = Math.round((w * r.h) / r.w);
                      add({ id: newId(), type: "photo", assetId: r.id, w, h: Math.min(h, 220), scale: 1, ...center() });
                      setBusy(null);
                    } catch {
                      setBusy("couldn't add that one, try another?");
                    }
                  }}
                />
              </label>
              <p className="text-base leading-5 text-ink-soft">
                The photo is shrunk and its hidden details (location, camera) removed, then encrypted on this device before upload. Only you can see it.
              </p>
              {sel?.type === "photo" && (
                <input
                  className="ink-input"
                  placeholder="caption"
                  maxLength={30}
                  value={sel.caption ?? ""}
                  onChange={(e) => patch(sel.id, { caption: e.target.value })}
                  aria-label="Polaroid caption"
                />
              )}
            </div>
          )}

          {tool === "draw" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(BRUSH) as Brush[]).map((b) => (
                  <button key={b} onClick={() => setBrush(b)} aria-pressed={brush === b} className={`rounded-full px-3 font-hand text-lg ${brush === b ? "bg-ink text-paper" : "ring-1 ring-ink/15"}`}>
                    {BRUSH[b].label}
                  </button>
                ))}
              </div>
              <ColorRow value={color} onChange={setColor} />
              <p className="font-hand text-base text-ink-soft">draw right on the page. ↶ undoes the last stroke.</p>
            </div>
          )}

          {tool === "frames" && (
            <div className="grid grid-cols-2 gap-3">
              {FRAMES.map((f) => (
                <button
                  key={f.id}
                  aria-label={`Use the ${f.name} border`}
                  onClick={() => commit([...els.filter((e) => e.type !== "frame"), { id: newId(), type: "frame", src: f.src }])}
                  className="aspect-[440/624] rounded-md bg-[var(--paper)] ring-1 ring-ink/10 hover:ring-ink/40"
                  style={{ backgroundImage: `url(${f.src})`, backgroundSize: "contain" }}
                />
              ))}
              <button onClick={() => commit(els.filter((e) => e.type !== "frame"))} className="font-hand text-lg text-ink-soft">
                no border
              </button>
            </div>
          )}

          {tool === "templates" && (
            <div className="grid grid-cols-2 gap-3">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    commit(t.make(W, H, owner));
                    setSelected(null);
                  }}
                  className="rounded-xl p-3 text-left font-hand text-xl ring-1 ring-ink/15 hover:bg-ink/5"
                >
                  {t.name}
                  <span className="block font-sans text-xs text-ink-soft">replaces this page&apos;s stickers</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </motion.div>
  );
}

function ColorRow({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {INK_COLORS.map((c) => (
        <button key={c} aria-label={`colour ${c}`} onClick={() => onChange(c)} className={`h-7 w-7 rounded-full ${value === c ? "ring-2 ring-ink ring-offset-2" : ""}`} style={{ background: c }} />
      ))}
    </div>
  );
}

function TextPanel({
  sel,
  owner,
  add,
  patch,
  center,
}: {
  sel?: TextEl;
  owner?: string;
  add: (e: DecorEl) => void;
  patch: (id: string, p: Partial<DecorEl>) => void;
  center: () => { x: number; y: number; rotation: number };
}) {
  const [draft, setDraft] = useState("");
  const make = (text: string) => add({ id: newId(), type: "text", text, font: "casual", size: 34, color: "#3b2a4a", scale: 1, ...center() });
  if (sel) {
    return (
      <div className="space-y-3">
        <textarea className="ink-input min-h-16 resize-none" value={sel.text} onChange={(e) => patch(sel.id, { text: e.target.value })} aria-label="Edit words" />
        <div className="flex flex-wrap gap-2">
          {FONTS.map((f) => (
            <button
              key={f}
              onClick={() => patch(sel.id, { font: f })}
              aria-pressed={sel.font === f}
              className={`rounded-lg px-2 text-lg ${sel.font === f ? "bg-ink text-paper" : "ring-1 ring-ink/15"}`}
              style={{ fontFamily: `var(${FONT_VAR[f]})` }}
            >
              Aa
            </button>
          ))}
        </div>
        <ColorRow value={sel.color} onChange={(c) => patch(sel.id, { color: c })} />
        <label className="flex items-center gap-2 font-hand text-lg">
          size
          <input type="range" min={16} max={72} value={sel.size} onChange={(e) => patch(sel.id, { size: Number(e.target.value) })} className="accent-[var(--accent)]" />
        </label>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (draft.trim()) make(draft.trim());
          setDraft("");
        }}
      >
        <input className="ink-input" placeholder="write something…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="New words" />
        <button className="font-hand text-xl text-accent">add</button>
      </form>
      <div className="flex flex-wrap gap-2">
        {[...QUOTES, ...(owner ? [owner] : [])].map((q) => (
          <button key={q} onClick={() => make(q)} className="rounded-full px-3 font-hand text-lg ring-1 ring-ink/15 hover:bg-ink/5">
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
