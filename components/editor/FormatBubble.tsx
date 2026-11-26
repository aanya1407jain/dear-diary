"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { Editor } from "@tiptap/react";

type Pos = { x: number; y: number };

const INKS = ["#23202a", "#23408e", "#5a3a24", "#c9487a", "#6a3d9a", "#2f7a5a", "#d9435a", "#b8862b"];
const MARKERS = ["rgba(255,226,90,.6)", "rgba(255,160,200,.55)", "rgba(150,230,170,.55)", "rgba(150,200,255,.55)", "rgba(200,170,255,.55)"];

/**
 * The only formatting a diary needs: highlighter, wobbly underline,
 * scribble-out, and a bigger handwritten heading. Appears above a selection.
 */
export function FormatBubble({ editor }: { editor: Editor }) {
  const [pos, setPos] = useState<Pos | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [, force] = useState(0);

  useEffect(() => {
    const update = () => {
      const { from, to, empty } = editor.state.selection;
      if (empty || (!editor.isFocused && !box.current?.contains(document.activeElement))) return setPos(null);
      // Nothing to format (e.g. a selected page break or date line): stay hidden.
      if (!editor.state.doc.textBetween(from, to, " ").trim()) return setPos(null);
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
  }, [editor]);

  const btn = (label: string, aria: string, active: boolean, run: () => void, style?: React.CSSProperties) => (
    <button
      type="button"
      aria-label={aria}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()} // keep the selection
      onClick={run}
      className={`min-w-9 rounded-full px-2.5 py-1 font-hand text-lg leading-none transition ${active ? "bg-ink text-paper" : "text-ink hover:bg-ink/10"}`}
      style={style}
    >
      {label}
    </button>
  );

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {pos && (
        <motion.div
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
          <div className="flex items-center gap-1">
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
            {btn("✕", "Clear colours and styles", false, () => editor.chain().focus().unsetAllMarks().run())}
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Ink colour">
            <span className="px-1 font-hand text-sm text-ink-soft">ink</span>
            {INKS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`ink colour ${c}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor.chain().focus().setColor(c).run()}
                className={`h-5 w-5 rounded-full ring-offset-1 ${editor.isActive("textStyle", { color: c }) ? "ring-2 ring-ink" : "ring-1 ring-black/10"}`}
                style={{ background: c }}
              />
            ))}
            <label className="relative h-5 w-5 cursor-pointer overflow-hidden rounded-full ring-1 ring-black/10" title="any colour" style={{ background: "conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)" }}>
              <input
                type="color"
                className="absolute inset-0 opacity-0"
                aria-label="Pick any ink colour"
                onMouseDown={(e) => e.stopPropagation()}
                onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
              />
            </label>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Highlighter colour">
            <span className="px-1 font-hand text-sm text-ink-soft">🖍</span>
            {MARKERS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`highlighter ${c}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor.chain().focus().toggleHighlight({ color: c }).run()}
                className={`h-5 w-5 rounded-[4px] ${editor.isActive("highlight", { color: c }) ? "ring-2 ring-ink" : "ring-1 ring-black/10"}`}
                style={{ background: c }}
              />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
