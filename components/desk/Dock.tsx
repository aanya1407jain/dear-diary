"use client";

import Link from "next/link";
import { useEffect, useReducer, type ReactNode } from "react";
import { motion } from "motion/react";
import type { Editor } from "@tiptap/react";
import { FONT_CHOICES, fontStack } from "@/lib/fonts";

export type DockTool = "text" | "decorate" | "photos" | "borders" | "templates" | "bookmarks";

/** `short` is the name used on phones, where eight buttons share one row. */
const ITEMS: { id: DockTool; icon: string; label: string; short: string; hint: string }[] = [
  { id: "text", icon: "Aa", label: "Text & fonts", short: "Text", hint: "fonts, ink colour, highlighter" },
  { id: "decorate", icon: "✿", label: "Decorate", short: "Decor", hint: "stickers, cutouts, washi, words, doodles" },
  { id: "photos", icon: "📷", label: "Photos", short: "Photos", hint: "add photos from your phone or computer" },
  { id: "borders", icon: "▢", label: "Borders", short: "Borders", hint: "page borders & frames" },
  { id: "templates", icon: "▤", label: "Templates", short: "Layouts", hint: "ready-made page layouts" },
  { id: "bookmarks", icon: "🔖", label: "Bookmarks", short: "Marks", hint: "make & find bookmarks" },
];

/**
 * The left-hand dock: every writing & decorating tool in one place, each with
 * its name on it. Picking one opens its drawer beside the dock; the diary
 * stays open and visible.
 */
export function Dock({ active, onPick, onNewPage, canNewPage, customiseHref }: { active: DockTool | null; onPick: (t: DockTool | null) => void; onNewPage: () => void; canNewPage: boolean; customiseHref: string }) {
  return (
    <motion.nav
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      aria-label="Writing and decorating tools"
      className={`dd-dock dd-glass fixed z-[44] flex gap-1 p-1.5 font-hand ${active ? "" : "is-idle"}`}
    >
      {ITEMS.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onPick(active === it.id ? null : it.id)}
          aria-pressed={active === it.id}
          aria-label={it.label}
          title={`${it.label}: ${it.hint}`}
          className={`dd-dock-btn ${active === it.id ? "is-on" : ""}`}
        >
          <span className="text-xl leading-none" aria-hidden>
            {it.icon}
          </span>
          <DockLabel full={it.label} short={it.short} />
        </button>
      ))}
      {canNewPage && (
        <button type="button" onClick={onNewPage} title="New page: start writing on a fresh page (Ctrl/⌘ + Enter)" className="dd-dock-btn">
          <span className="text-xl leading-none" aria-hidden>
            📄
          </span>
          <DockLabel full="New page" short="Page" />
        </button>
      )}
      <Link href={customiseHref} title="Diary look: cover, colours, paper, ink, ribbon" className="dd-dock-btn">
        <span className="text-xl leading-none" aria-hidden>
          🎨
        </span>
        <DockLabel full="Diary look" short="Look" />
      </Link>
    </motion.nav>
  );
}

function DockLabel({ full, short }: { full: string; short: string }) {
  return (
    <>
      <span className="text-[11.5px] leading-tight md:hidden">{short}</span>
      <span className="hidden text-[13px] leading-tight md:inline">{full}</span>
    </>
  );
}

/** The drawer next to the dock, for tools that aren't the decorator. */
export function ToolDrawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <motion.aside initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="dd-drawer paper fixed z-[46] flex flex-col" aria-label={title}>
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-2">
        <h2 className="font-display text-xl italic text-ink">{title}</h2>
        <button onClick={onClose} className="font-hand text-lg text-ink-soft hover:text-ink" aria-label={`Close ${title}`}>
          close ×
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
    </motion.aside>
  );
}

const INKS = ["#2b2233", "#23408e", "#3a6ea5", "#c9487a", "#d9435a", "#6a3d9a", "#8a5a3c", "#2f7a5a", "#b8892f", "#f08a5d"];
const MARKERS = ["#ffe25a", "#ffb3c7", "#b9f0c8", "#b8dcff", "#e2c9ff", "#ffd2a6"];

/** Format the words you're writing: font, ink, highlighter, emphasis. */
export function TextTools({ editor }: { editor: Editor | null }) {
  // Re-render as the selection moves so the active states stay right.
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", bump);
    return () => {
      editor.off("transaction", bump);
    };
  }, [editor]);

  if (!editor) return <p className="font-hand text-lg text-ink-soft">open a writing page to style your words.</p>;
  const chain = () => editor.chain().focus();
  const hasSel = !editor.state.selection.empty;
  const curFont = editor.getAttributes("textStyle").fontFamily as string | undefined;
  const keep = (e: React.MouseEvent) => e.preventDefault(); // keep the selection in the diary

  return (
    <div className="space-y-5">
      <p className="rounded-lg bg-ink/5 px-3 py-2 font-hand text-base text-ink-soft">
        {hasSel ? "styling the words you selected ✓" : "select words in your diary to restyle them, or pick a style and keep typing."}
      </p>

      <section>
        <h3 className="font-hand text-lg text-ink">font</h3>
        <div className="mt-1 grid grid-cols-2 gap-1.5">
          <button onMouseDown={keep} onClick={() => chain().unsetFontFamily().run()} className={`rounded-md px-2 py-1 text-left font-hand text-base ring-1 ring-ink/15 ${!curFont ? "bg-accent text-accent-ink" : "hover:bg-ink/5"}`}>
            diary&apos;s own
          </button>
          {FONT_CHOICES.map((f) => {
            const stack = fontStack(f.key);
            const on = curFont === stack;
            return (
              <button
                key={f.key}
                onMouseDown={keep}
                onClick={() => chain().setFontFamily(stack).run()}
                title={`${f.label} (${f.kind})`}
                className={`truncate rounded-md px-2 py-1 text-left text-lg ring-1 ring-ink/15 ${on ? "bg-accent text-accent-ink" : "hover:bg-ink/5"}`}
                style={{ fontFamily: stack }}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="font-hand text-lg text-ink">ink colour</h3>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {INKS.map((c) => (
            <button key={c} onMouseDown={keep} onClick={() => chain().setColor(c).run()} aria-label={`ink ${c}`} className="h-7 w-7 rounded-full ring-1 ring-ink/20 hover:scale-110" style={{ background: c }} />
          ))}
          <label className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-full ring-1 ring-ink/20" title="any colour" style={{ background: "conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)" }}>
            <input type="color" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => chain().setColor(e.target.value).run()} aria-label="Any ink colour" />
          </label>
          <button onMouseDown={keep} onClick={() => chain().unsetColor().run()} className="ml-1 font-hand text-base text-ink-soft underline underline-offset-4">
            reset
          </button>
        </div>
      </section>

      <section>
        <h3 className="font-hand text-lg text-ink">highlighter</h3>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {MARKERS.map((c) => (
            <button key={c} onMouseDown={keep} onClick={() => chain().toggleHighlight({ color: c }).run()} aria-label={`highlight ${c}`} className="h-7 w-10 rounded-[3px_8px_3px_8px] ring-1 ring-ink/10 hover:scale-105" style={{ background: c }} />
          ))}
          <button onMouseDown={keep} onClick={() => chain().unsetHighlight().run()} className="ml-1 font-hand text-base text-ink-soft underline underline-offset-4">
            none
          </button>
        </div>
      </section>

      <section>
        <h3 className="font-hand text-lg text-ink">emphasis</h3>
        <div className="mt-1 flex flex-wrap gap-1.5 font-hand text-lg">
          {(
            [
              ["bold", () => chain().toggleBold().run(), editor.isActive("bold"), "font-bold"],
              ["italic", () => chain().toggleItalic().run(), editor.isActive("italic"), "italic"],
              ["underline", () => chain().toggleUnderline().run(), editor.isActive("underline"), "underline"],
              ["strike", () => chain().toggleStrike().run(), editor.isActive("strike"), "line-through"],
            ] as const
          ).map(([label, run, on, cls]) => (
            <button key={label} onMouseDown={keep} onClick={run} aria-pressed={on} className={`rounded-md px-3 py-0.5 ring-1 ring-ink/15 ${cls} ${on ? "bg-accent text-accent-ink" : "hover:bg-ink/5"}`}>
              {label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
