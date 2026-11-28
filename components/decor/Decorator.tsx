"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Group, Image as KImage, Layer, Line, Path as KPath, Rect, Stage, Text as KText, Transformer } from "react-konva";
import type Konva from "konva";
import KonvaCore from "konva";
import { useConvex } from "convex/react";
import { motion } from "motion/react";
import { FONT_CHOICES } from "@/lib/fonts";
import { useGeometry } from "@/lib/book/geometry";
import { uploadPhoto } from "@/lib/decor/assets";
import { QUOTES, TEMPLATES } from "@/lib/decor/templates";
import { BRUSH, newId, type Brush, type DecorEl, type DoodleEl, type PhotoEl, type TextEl } from "@/lib/decor/types";
import { CUTOUTS, FRAMES, STICKER_PACKS, WASHI } from "@/lib/stickers/manifest";
import { useVault } from "@/lib/vault/VaultProvider";
import type { FontKey } from "@/themes";
import { POLAROID, TAPE, usePhoto, WASHI_CLIP } from "./DecorView";
import { OUTLINED, PHOTO_FRAMES, shapePath, type PhotoFrame } from "@/lib/decor/photoShapes";

// Phone screens are 3x: drawing the canvas at 3x makes dragging stickers stutter,
// and 2x looks the same.
if (typeof window !== "undefined") KonvaCore.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

type Tool = "stickers" | "cutouts" | "washi" | "text" | "photo" | "draw" | "frames" | "templates";
const TOOLS: [Tool, string][] = [
  ["stickers", "stickers"],
  ["cutouts", "cutouts"],
  ["washi", "washi"],
  ["text", "words"],
  ["photo", "photos"],
  ["draw", "doodle"],
  ["frames", "borders"],
  ["templates", "templates"],
];
const INK_COLORS = ["#3b2a4a", "#23408e", "#c9487a", "#6a3d9a", "#8a5a3c", "#2f7a5a", "#d9435a", "#f2b84b", "#ffffff", "#f6b8c8"];
const FONTS = FONT_CHOICES.map((f) => f.key) as TextEl["font"][];
const FONT_VAR: Record<string, string> = Object.fromEntries(FONT_CHOICES.map((f) => [f.key, f.cssVar]));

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
      shadowBlur={p.el.flat ? 3 : 6}
      shadowOpacity={p.el.flat ? 0.14 : 0.22}
      shadowOffsetY={p.el.flat ? 1 : 3}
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
  const f = p.el.frame ?? "polaroid";
  if (f !== "polaroid") {
    const { w, h } = p.el;
    const d = shapePath(f, w, h, p.el.id);
    return (
      <Group {...common(p)} id={p.el.id} offsetX={w / 2} offsetY={h / 2}>
        {OUTLINED.includes(f) ? (
          <KPath data={d} fill="#fff" stroke="#fff" strokeWidth={12} lineJoin="round" shadowColor="black" shadowBlur={10} shadowOpacity={0.28} shadowOffsetY={5} />
        ) : (
          <KPath data={d} fill="#e8e2d6" shadowColor="black" shadowBlur={10} shadowOpacity={0.28} shadowOffsetY={5} />
        )}
        <Group clipFunc={() => [new Path2D(d)]}>
          {img ? <KImage image={img} width={w} height={h} crop={cover(img, w, h)} /> : <Rect width={w} height={h} fill="#e8e2d6" />}
        </Group>
        {f === "taped" && (
          <>
            <Rect x={-14} y={-6} width={54} height={18} fill={TAPE} rotation={-32} />
            <Rect x={w - 40} y={-6} width={54} height={18} fill={TAPE} rotation={32} />
          </>
        )}
      </Group>
    );
  }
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

export type DecorGroup = "decorate" | "photos" | "borders" | "templates";
export type DecorArea = { left: number; top: number; scale: number };

const GROUP_TOOLS: Record<DecorGroup, Tool[]> = {
  decorate: ["stickers", "cutouts", "washi", "text", "photo", "draw"],
  photos: ["photo"],
  borders: ["frames"],
  templates: ["templates"],
};
const GROUP_TITLE: Record<DecorGroup, string> = { decorate: "Decorate", photos: "Photos", borders: "Borders & frames", templates: "Templates" };

/**
 * Decorate right on the open diary: the canvas sits exactly over the page
 * (or the whole spread), the tools live in a side drawer, and every change
 * saves itself.
 */
export function Decorator({
  initial,
  owner,
  group,
  area,
  width,
  spread,
  header,
  onSave,
  onClose,
}: {
  initial: DecorEl[];
  owner?: string;
  group: DecorGroup;
  /** Where the decorated area is on screen (top-left corner + book scale). */
  area: DecorArea;
  /** Canvas width in page units: one page, or two for a full spread. */
  width: number;
  spread: boolean;
  /** Page / spread picker shown at the top of the drawer. */
  header?: ReactNode;
  onSave: (els: DecorEl[]) => Promise<void>;
  onClose: () => void;
}) {
  const { H } = useGeometry();
  const W = width;
  const fonts = useCanvasFonts();
  const client = useConvex();
  const vault = useVault();
  const [history, setHistory] = useState<DecorEl[][]>([initial]);
  const [at, setAt] = useState(0);
  // Never read past the ends of the history, whatever order updates land in.
  const els = history[Math.max(0, Math.min(at, history.length - 1))] ?? [];
  const [selected, setSelected] = useState<string | null>(null);
  // The tool you picked, as long as it belongs to the open tab; otherwise that tab's first tool.
  const [picked, setTool] = useState<Tool>(GROUP_TOOLS[group][0]);
  const tool: Tool = GROUP_TOOLS[group].includes(picked) ? picked : GROUP_TOOLS[group][0];
  const tools = TOOLS.filter(([t]) => GROUP_TOOLS[group].includes(t));
  const [pack, setPack] = useState(STICKER_PACKS[0].id);
  const [brush, setBrush] = useState<Brush>("pen");
  const [color, setColor] = useState(INK_COLORS[0]);
  const [saved, setSaved] = useState("changes save by themselves");
  const [busy, setBusy] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const drawing = useRef<DoodleEl | null>(null);
  const [liveDoodle, setLiveDoodle] = useState<DoodleEl | null>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const stageRef = useRef<Konva.Stage>(null);

  const k = area.scale;

  const atRef = useRef(0);
  useEffect(() => {
    atRef.current = at; // undo/redo move the cursor; keep the ref in step
  }, [at]);
  /** Apply a change to the latest elements (safe even from async callbacks). */
  const update = useCallback((fn: (cur: DecorEl[]) => DecorEl[]) => {
    setHistory((h) => {
      const i = Math.max(0, Math.min(atRef.current, h.length - 1));
      const next = [...h.slice(0, i + 1), fn(h[i] ?? [])].slice(-60);
      atRef.current = next.length - 1;
      return next;
    });
    setAt(() => atRef.current);
  }, []);
  const commit = useCallback((next: DecorEl[]) => update(() => next), [update]);

  // Every change saves itself (a moment after you stop), and anything still
  // pending is saved when the drawer closes.
  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  }, [onSave]);
  const pending = useRef<DecorEl[] | null>(null);
  const firstEls = useRef(els);
  const flush = useCallback(async () => {
    const next = pending.current;
    pending.current = null;
    if (!next) return;
    try {
      await saveRef.current(next);
      setSaved("saved ✓");
    } catch {
      pending.current = next;
      setSaved("couldn't save yet, will retry");
    }
  }, []);
  useEffect(() => {
    if (els === firstEls.current) return;
    pending.current = els;
    setSaved("saving…");
    const t = setTimeout(() => void flush(), 700);
    return () => clearTimeout(t);
  }, [els, flush]);
  useEffect(() => () => void flush(), [flush]);
  const patch = (id: string, p: Partial<DecorEl>) => commit(els.map((e) => (e.id === id ? ({ ...e, ...p } as DecorEl) : e)));
  const center = () => scatter(W, H);
  const add = (el: DecorEl) => {
    update((cur) => [...cur, el]);
    if (el.type !== "doodle" && el.type !== "frame") setSelected(el.id);
  };

  /** Encrypt + upload a photo from the gallery / laptop / clipboard and place it. */
  const addPhotoFile = async (file: File, at?: { x: number; y: number }) => {
    if (!file.type.startsWith("image/")) return;
    setBusy("sealing it…");
    try {
      const r = await vault.withMasterKey((key) => uploadPhoto(client, key, file));
      const w = 170;
      const h = Math.min(220, Math.round((w * r.h) / r.w));
      const place = at ? { x: at.x, y: at.y, rotation: (Math.random() - 0.5) * 10 } : center();
      add({ id: newId(), type: "photo", assetId: r.id, w, h, scale: 1, frame: "polaroid", ...place });
      setBusy(null);
    } catch {
      setBusy("couldn't add that one, try another?");
    }
  };

  // Paste a photo (Ctrl/Cmd+V).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (!files.length) return;
      e.preventDefault();
      setTool("photo");
      files.forEach((f) => void addPhotoFile(f));
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });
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
    <>
      {/* the canvas, right over the page(s) */}
      <div
        className="fixed z-[45]"
        role="region"
        aria-label={spread ? "Decorating the whole spread" : "Decorating this page"}
        style={{ left: area.left, top: area.top, width: W * k, height: H * k, outline: dropping ? "3px dashed #f2b866" : "2px dashed rgba(201,72,122,.55)", outlineOffset: 4, borderRadius: 4 }}
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer.items).some((i) => i.kind === "file")) {
            e.preventDefault();
            setDropping(true);
          }
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDropping(false);
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          const at = { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
          Array.from(e.dataTransfer.files).forEach((f, i) => void addPhotoFile(f, { x: at.x + i * 24, y: at.y + i * 24 }));
        }}
      >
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

      {/* the drawer beside the dock */}
      <motion.aside
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        className="dd-drawer paper fixed z-[46] flex flex-col"
        aria-label={GROUP_TITLE[group]}
      >
        <div className="flex items-center justify-between gap-2 border-b border-ink/10 px-4 py-2">
          <h2 className="font-display text-xl italic text-ink">{GROUP_TITLE[group]}</h2>
          <div className="flex items-center gap-1 font-hand text-lg">
            <button aria-label="Undo" title="undo (Ctrl+Z)" disabled={at === 0} onClick={() => setAt((a) => Math.max(0, a - 1))} className="px-2 text-xl disabled:opacity-30">
              ↶
            </button>
            <button aria-label="Redo" title="redo (Ctrl+Shift+Z)" disabled={at >= history.length - 1} onClick={() => setAt((a) => Math.min(history.length - 1, a + 1))} className="px-2 text-xl disabled:opacity-30">
              ↷
            </button>
            <button
              onClick={async () => {
                await flush();
                onClose();
              }}
              className="ml-1 rounded-full bg-accent px-3 py-0.5 text-accent-ink"
            >
              done ✓
            </button>
          </div>
        </div>
        {/* One slim row on phones (the drawer is short there), two on bigger screens. */}
        <div className="flex items-center justify-between gap-2 border-b border-ink/10 px-4 py-1 md:block md:border-0 md:p-0">
          {header && <div className="min-w-0 md:border-b md:border-ink/10 md:px-4 md:py-2">{header}</div>}
          <p className="shrink-0 font-hand text-sm text-ink-soft md:px-4 md:pt-1" aria-live="polite">
            {busy ?? saved}
          </p>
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

        {tools.length > 1 && (
        <nav className="dd-row flex gap-1 overflow-x-auto px-3 pt-2 md:flex-wrap" aria-label="Tools">
          {tools.map(([t, label]) => (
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
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
          {tool === "stickers" && (
            <>
              <div className="dd-row mb-2 flex gap-1 overflow-x-auto pb-1 md:flex-wrap">
                {STICKER_PACKS.map((p) => (
                  <button key={p.id} onClick={() => setPack(p.id)} className={`shrink-0 whitespace-nowrap rounded-full px-2 font-hand text-base ${pack === p.id ? "bg-accent text-accent-ink" : "ring-1 ring-ink/15"}`}>
                    {p.name.toLowerCase()}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-2 md:grid-cols-4">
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

          {tool === "cutouts" && (
            <>
              <p className="mb-2 font-hand text-base text-ink-soft">paper scraps to write on, layer and tape down</p>
              <div className="grid grid-cols-3 gap-2">
                {CUTOUTS.map((c) => (
                  <button
                    key={c.id}
                    aria-label={`Add ${c.name.toLowerCase()} cutout`}
                    onClick={() => add({ id: newId(), type: "sticker", flat: true, src: c.src, w: c.w, h: c.h, scale: 0.8, ...center() })}
                    className="grid aspect-square place-items-center rounded-lg hover:bg-ink/5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.src} alt="" className="h-full w-full object-contain p-1" />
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
            <div className="space-y-3 font-hand text-lg text-ink">
              <label className="block cursor-pointer rounded-xl border-2 border-dashed border-ink/25 p-4 text-center hover:bg-ink/5">
                {busy ?? "📷 add photos from your gallery or computer"}
                <span className="mt-1 block font-sans text-xs text-ink-soft">or drag them onto the page · or paste with Ctrl/⌘+V</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    files.forEach((f, i) => void addPhotoFile(f, { x: W / 2 + i * 24, y: H / 2 + i * 24 }));
                  }}
                />
              </label>
              {sel?.type === "photo" ? (
                <>
                  <p className="text-ink-soft">shape</p>
                  <div className="flex flex-wrap gap-2">
                    {PHOTO_FRAMES.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => patch(sel.id, { frame: f.id as PhotoFrame, ...(f.id === "circle" || f.id === "heart" ? { h: sel.w } : {}) })}
                        aria-pressed={(sel.frame ?? "polaroid") === f.id}
                        className={`rounded-full px-3 text-base ${(sel.frame ?? "polaroid") === f.id ? "bg-ink text-paper" : "ring-1 ring-ink/15"}`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {(sel.frame ?? "polaroid") === "polaroid" && (
                    <input
                      className="ink-input"
                      placeholder="caption"
                      maxLength={30}
                      value={sel.caption ?? ""}
                      onChange={(e) => patch(sel.id, { caption: e.target.value })}
                      aria-label="Polaroid caption"
                    />
                  )}
                </>
              ) : (
                <p className="text-base text-ink-soft">tap a photo on the page to change its shape: polaroid, circle or heart cutout, torn, taped…</p>
              )}
              <p className="text-sm leading-5 text-ink-soft">
                Photos are shrunk, their hidden details (location, camera) removed, and encrypted on this device before upload. Only you can see them.
              </p>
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
              {FRAMES.filter((f) => Boolean((f as { spread?: boolean }).spread) === spread).map((f) => (
                <button
                  key={f.id}
                  aria-label={`Use the ${f.name} border`}
                  onClick={() => commit([...els.filter((e) => e.type !== "frame"), { id: newId(), type: "frame", src: f.src }])}
                  title={f.name}
                  className={`${spread ? "col-span-2 aspect-[880/624]" : "aspect-[440/624]"} rounded-md bg-[var(--paper)] ring-1 ring-ink/10 hover:ring-ink/40`}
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
                  <span className="block font-sans text-xs text-ink-soft">{spread ? "replaces this spread's decorations" : "replaces this page's decorations"}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.aside>
    </>
  );
}

function ColorRow({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {INK_COLORS.map((c) => (
        <button key={c} aria-label={`colour ${c}`} onClick={() => onChange(c)} className={`h-7 w-7 rounded-full ${value === c ? "ring-2 ring-ink ring-offset-2" : ""}`} style={{ background: c }} />
      ))}
      <label
        className={`relative h-7 w-7 cursor-pointer overflow-hidden rounded-full ${INK_COLORS.includes(value) ? "" : "ring-2 ring-ink ring-offset-2"}`}
        title="any colour"
        style={{ background: INK_COLORS.includes(value) ? "conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)" : value }}
      >
        <input type="color" className="absolute inset-0 opacity-0" value={value.startsWith("#") ? value : "#3b2a4a"} onChange={(e) => onChange(e.target.value)} aria-label="Pick any colour" />
      </label>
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
