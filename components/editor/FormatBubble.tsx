"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { Editor } from "@tiptap/react";

type Pos = { x: number; y: number };

const INKS = ["#23202a", "#23408e", "#5a3a24", "#c9487a", "#6a3d9a", "#2f7a5a", "#d9435a", "#b8862b"];
const MARKERS = ["rgba(255,226,90,.6)", "rgba(255,160,200,.55)", "rgba(150,230,170,.55)", "rgba(150,200,255,.55)", "rgba(200,170,255,.55)"];

/** Keep the selection (and the keyboard) when a button in the bubble is pressed. */
const keep = (e: React.SyntheticEvent) => e.preventDefault();

/**
 * The only formatting a diary needs: highlighter, wobbly underline,
 * scribble-out, and a bigger handwritten heading.
 *
 * With a mouse it floats above the selection. On a touch screen that spot
 * belongs to the phone's own cut / copy / paste menu, and the selection
 * handles keep moving, so there it sits still in one place: a bar along the
 * bottom of the screen, just above the keyboard.
 */
export function FormatBubble({ editor }: { editor: Editor }) {
  const [pos, setPos] = useState<Pos | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);
  const [touch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  /** Bottom edge of what's actually visible (the keyboard pushes it up). */
  const [floor, setFloor] = useState(0);
  /** The selection the bubble was closed on: it stays closed until you select something else. */
  const closedOn = useRef<string | null>(null);

  useEffect(() => {
    if (!touch) return;
    const vv = window.visualViewport;
    const on = () => setFloor(vv ? vv.offsetTop + vv.height : window.innerHeight);
    on();
    vv?.addEventListener("resize", on);
    vv?.addEventListener("scroll", on);
    window.addEventListener("resize", on);
    return () => {
      vv?.removeEventListener("resize", on);
      vv?.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [touch]);

  useEffect(() => {
    const docked: Pos = { x: 0, y: 0 };
    const update = () => {
      const { from, to, empty } = editor.state.selection;
      if (empty) closedOn.current = null;
      if (empty || (!editor.isFocused && !box.current?.contains(document.activeElement))) return setPos(null);
      if (closedOn.current === `${from}:${to}`) return setPos(null);
      // Nothing to format (e.g. a selected page break or date line): stay hidden.
      if (!editor.state.doc.textBetween(from, to, " ").trim()) return setPos(null);
      if (touch) {
        // One fixed place: it must not chase the selection handles around.
        setPos(docked);
      } else {
        try {
          const a = editor.view.coordsAtPos(from);
          const b = editor.view.coordsAtPos(to);
          const top = Math.min(a.top, b.top);
          // Selection spanning two pages: anchor on the start.
          const x = Math.abs(a.top - b.top) < 4 ? (a.left + b.right) / 2 : a.left + 40;
          // Keep it below the top bar and on screen.
          setPos({ x: Math.min(Math.max(x, 170), window.innerWidth - 170), y: Math.max(top, 150) });
        } catch {
          setPos(null);
        }
      }
      force((n) => n + 1);
    };
    // Stay open while you're using the bubble itself (e.g. the colour picker).
    const hide = () =>
      setTimeout(() => {
        if (editor.isFocused || box.current?.contains(document.activeElement)) return;
        setPos(null);
      }, 150);
    editor.on("selectionUpdate", update);
    editor.on("transaction", update);
    editor.on("blur", hide);
    return () => {
      editor.off("selectionUpdate", update);
      editor.off("transaction", update);
      editor.off("blur", hide);
    };
  }, [editor, touch]);

  const close = () => {
    const { from, to } = editor.state.selection;
    closedOn.current = `${from}:${to}`;
    setPos(null);
  };

  const btn = (label: string, aria: string, active: boolean, run: () => void, style?: React.CSSProperties) => (
    <button
      type="button"
      aria-label={aria}
      aria-pressed={active}
      onPointerDown={keep}
      onMouseDown={keep}
      onClick={run}
      className={`min-w-9 shrink-0 rounded-full px-2.5 py-1 font-hand text-lg leading-none transition ${active ? "bg-ink text-paper" : "text-ink hover:bg-ink/10"}`}
      style={style}
    >
      {label}
    </button>
  );

  const dot = touch ? "h-7 w-7" : "h-5 w-5";
  const inks = (
    <>
      <span className="shrink-0 px-1 font-hand text-sm text-ink-soft">ink</span>
      {INKS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`ink colour ${c}`}
          onPointerDown={keep}
          onMouseDown={keep}
          onClick={() => editor.chain().focus().setColor(c).run()}
          className={`${dot} shrink-0 rounded-full ring-offset-1 ${editor.isActive("textStyle", { color: c }) ? "ring-2 ring-ink" : "ring-1 ring-black/10"}`}
          style={{ background: c }}
        />
      ))}
      <label className={`relative ${dot} shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-black/10`} title="any colour" style={{ background: "conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)" }}>
        <input
          type="color"
          className="absolute inset-0 opacity-0"
          aria-label="Pick any ink colour"
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
        />
      </label>
    </>
  );
  const markers = (
    <>
      <span className="shrink-0 px-1 font-hand text-sm text-ink-soft">🖍</span>
      {MARKERS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`highlighter ${c}`}
          onPointerDown={keep}
          onMouseDown={keep}
          onClick={() => editor.chain().focus().toggleHighlight({ color: c }).run()}
          className={`${dot} shrink-0 rounded-[4px] ${editor.isActive("highlight", { color: c }) ? "ring-2 ring-ink" : "ring-1 ring-black/10"}`}
          style={{ background: c }}
        />
      ))}
    </>
  );
  const styles = (
    <>
      {btn("u", "Wavy underline", editor.isActive("underline"), () => editor.chain().focus().toggleUnderline().run(), {
        textDecoration: "underline wavy",
        textUnderlineOffset: 4,
      })}
      {btn("s", "Scribble out", editor.isActive("strike"), () => editor.chain().focus().toggleStrike().run(), {
        textDecoration: "line-through",
        textDecorationThickness: 2,
      })}
      {btn("H", "Big heading", editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), {
        fontFamily: "var(--heading-font)",
      })}
      {btn("plain", "Clear colours and styles", false, () => editor.chain().focus().unsetAllMarks().run())}
    </>
  );
  const closeBtn = (
    <button
      type="button"
      aria-label="Close ink styles"
      onPointerDown={keep}
      onMouseDown={keep}
      onClick={close}
      className="ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-full font-hand text-xl leading-none text-ink-soft hover:bg-ink/10 hover:text-ink"
    >
      ✕
    </button>
  );

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {pos &&
        (touch ? (
          <motion.div
            key="bar"
            ref={box}
            role="toolbar"
            aria-label="Ink styles"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-x-2 z-[60] -translate-y-full rounded-2xl px-2 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,.4)]"
            style={{ top: floor - 8, background: "color-mix(in oklab, var(--paper) 96%, white)" }}
          >
            <div className="flex items-center gap-1">
              {styles}
              {closeBtn}
            </div>
            <div className="dd-row mt-1 flex items-center gap-1.5 overflow-x-auto px-0.5 py-1">
              {inks}
              <span className="mx-1 h-5 w-px shrink-0 bg-ink/15" aria-hidden />
              {markers}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="bubble"
            ref={box}
            role="toolbar"
            aria-label="Ink styles"
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className="fixed z-[60] flex -translate-x-1/2 -translate-y-full flex-col items-start gap-1.5 rounded-[18px_22px_16px_24px] px-3 py-2 shadow-[0_8px_22px_rgba(0,0,0,.35)]"
            style={{ left: pos.x, top: pos.y - 10, background: "color-mix(in oklab, var(--paper) 96%, white)" }}
          >
            <div className="flex w-full items-center gap-1">
              {styles}
              {closeBtn}
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Ink colour">
              {inks}
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Highlighter colour">
              {markers}
            </div>
          </motion.div>
        ))}
    </AnimatePresence>,
    document.body,
  );
}
