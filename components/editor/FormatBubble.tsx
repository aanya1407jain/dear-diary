"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import type { Editor } from "@tiptap/react";

type Pos = { x: number; y: number };

/**
 * The only formatting a diary needs: highlighter, wobbly underline,
 * scribble-out, and a bigger handwritten heading. Appears above a selection.
 */
export function FormatBubble({ editor }: { editor: Editor }) {
  const [pos, setPos] = useState<Pos | null>(null);
  const [, force] = useState(0);

  useEffect(() => {
    const update = () => {
      const { from, to, empty } = editor.state.selection;
      if (empty || !editor.isFocused) return setPos(null);
      try {
        const a = editor.view.coordsAtPos(from);
        const b = editor.view.coordsAtPos(to);
        const top = Math.min(a.top, b.top);
        // Selection spanning two pages: anchor on the start.
        const x = Math.abs(a.top - b.top) < 4 ? (a.left + b.right) / 2 : a.left + 40;
        setPos({ x, y: top });
      } catch {
        setPos(null);
      }
      force((n) => n + 1);
    };
    const hide = () => setTimeout(() => !editor.isFocused && setPos(null), 120);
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
          role="toolbar"
          aria-label="Ink styles"
          initial={{ opacity: 0, y: 6, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="fixed z-[60] flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-[18px_22px_16px_24px] px-2 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,.35)]"
          style={{ left: pos.x, top: pos.y - 10, background: "color-mix(in oklab, var(--paper) 96%, white)" }}
        >
          {btn("🖍", "Highlighter", editor.isActive("highlight"), () => editor.chain().focus().toggleHighlight().run())}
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
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
