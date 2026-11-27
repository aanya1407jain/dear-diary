"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { foilStyle } from "@/components/book/covers";
import { resolveLook } from "@/lib/diaries/look";
import { useDiaryActions, type Diary } from "@/lib/diaries/useDiaries";

const SPINE = { pocket: { w: 40, h: 170 }, classic: { w: 50, h: 220 }, journal: { w: 58, h: 250 } } as const;

type Menu = { id: Diary["id"]; x: number; y: number };

/**
 * All your diaries as spines on a wooden shelf. Tap one and it slides out
 * onto the desk. Each spine has a small "•••" menu for removing the diary
 * (always behind a confirmation).
 */
export function Bookshelf({
  diaries,
  currentId,
  onPick,
  onClose,
  onRemoved,
}: {
  diaries: Diary[];
  currentId: string;
  onPick: (id: string) => void;
  onClose: () => void;
  /** Called after the diary currently on the desk was removed. */
  onRemoved?: (id: string) => void;
}) {
  const { remove } = useDiaryActions();
  const [pulling, setPulling] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [confirming, setConfirming] = useState<Diary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  // Escape closes the innermost layer first.
  useEffect(() => {
    if (!menu && !confirming) return;
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (confirming && !busy) setConfirming(null);
      else setMenu(null);
    };
    window.addEventListener("keydown", on, true);
    return () => window.removeEventListener("keydown", on, true);
  }, [menu, confirming, busy]);

  const confirmRemove = async () => {
    if (!confirming || busy) return;
    const id = confirming.id;
    setBusy(true);
    setError(false);
    try {
      await remove(id);
      if (id === currentId) onRemoved?.(id);
      setConfirming(null);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[55] grid place-items-center bg-[rgba(10,6,3,.72)] px-4"
      role="dialog"
      aria-label="Your bookshelf"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-3xl">
        <div className="mb-3 flex items-center justify-between font-hand text-xl text-paper/80">
          <span>your bookshelf</span>
          <button onClick={onClose} className="hover:text-paper">
            close ×
          </button>
        </div>
        <div
          className="relative rounded-md px-6 pt-8"
          style={{
            background: "linear-gradient(180deg, #2a1a10, #1d120b)",
            boxShadow: "inset 0 10px 30px rgba(0,0,0,.6), 0 20px 40px rgba(0,0,0,.5)",
          }}
        >
          <div className="flex min-h-[260px] items-end gap-2 overflow-x-auto overflow-y-hidden pb-0" onScroll={() => setMenu(null)}>
            {diaries.map((d, i) => {
              const r = resolveLook(d.settings);
              const s = SPINE[d.settings.size] ?? SPINE.classic;
              const current = d.id === currentId;
              const open = menu?.id === d.id;
              return (
                <motion.div
                  key={d.id}
                  initial={false}
                  animate={pulling === d.id ? { y: -40, rotate: -8, opacity: 0 } : { y: 0, rotate: i % 3 === 2 ? -2 : 0, opacity: 1 }}
                  whileHover={{ y: -10 }}
                  transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  className="group relative shrink-0"
                  style={{ ...r.vars, width: s.w, height: s.h }}
                >
                  <button
                    onClick={() => {
                      setMenu(null);
                      setPulling(d.id);
                      setTimeout(() => onPick(d.id), 520);
                    }}
                    aria-label={`${d.settings.title}${current ? " (on your desk)" : ""}`}
                    aria-current={current}
                    className="relative flex h-full w-full items-center justify-center rounded-t-[4px]"
                    style={{
                      background: "linear-gradient(90deg, var(--cover-shade), var(--cover) 30%, color-mix(in oklab, var(--cover) 85%, white 12%) 50%, var(--cover) 70%, var(--cover-shade))",
                      boxShadow: current ? "0 0 0 2px var(--room-glow), 0 -2px 8px rgba(0,0,0,.4)" : "0 -2px 8px rgba(0,0,0,.4)",
                    }}
                  >
                    <span className="absolute inset-x-1 top-3 h-px" style={{ background: "var(--cover-accent)", opacity: 0.7 }} />
                    <span className="absolute inset-x-1 bottom-3 h-px" style={{ background: "var(--cover-accent)", opacity: 0.7 }} />
                    <span
                      className="max-h-[70%] overflow-hidden font-display text-[15px] italic"
                      style={{ writingMode: "vertical-rl", ...foilStyle(r.look.foil === "emboss" ? "gold" : r.look.foil) }}
                    >
                      {d.settings.title}
                    </span>
                    <span
                      className="absolute -bottom-3 left-1/2 w-2.5 -translate-x-1/2"
                      style={{ height: 22, background: "var(--ribbon)", clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }}
                    />
                  </button>
                  {/* A sibling of the spine button (never nested), so it can't pull the diary out. */}
                  <button
                    type="button"
                    aria-label={`More for ${d.settings.title}`}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (open) return setMenu(null);
                      const b = e.currentTarget.getBoundingClientRect();
                      setMenu({ id: d.id, x: b.left + b.width / 2, y: b.bottom + 4 });
                    }}
                    className={`absolute left-1/2 top-5 -translate-x-1/2 rounded-full px-1 text-[11px] leading-4 tracking-[1px] text-paper/90 transition-opacity hover:bg-black/40 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-paper/70 ${open ? "bg-black/40 opacity-100" : "bg-black/20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 [@media(hover:none)]:opacity-100"}`}
                  >
                    •••
                  </button>
                </motion.div>
              );
            })}
            <Link
              href="/create"
              className="grid h-[200px] w-[50px] shrink-0 place-items-center rounded-t-[4px] border-2 border-dashed border-paper/30 font-hand text-paper/60 hover:border-paper/60 hover:text-paper"
              aria-label="Start a new diary"
            >
              <span style={{ writingMode: "vertical-rl" }}>+ new diary</span>
            </Link>
          </div>
          {/* shelf board */}
          <div className="-mx-6 h-5 rounded-b-md" style={{ background: "linear-gradient(180deg, #5a3a22, #3a2414)", boxShadow: "0 6px 12px rgba(0,0,0,.5)" }} />
        </div>
        <p className="mt-3 text-center font-hand text-lg text-paper/60">tap a diary to take it down</p>
      </div>

      {/* The spine menu lives outside the scrolling shelf so it isn't clipped. */}
      {menu && (
        <div className="fixed inset-0 z-[56]" onClick={() => setMenu(null)}>
          <div
            role="menu"
            className="paper absolute -translate-x-1/2 rounded-md p-1"
            style={{ left: menu.x, top: menu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              role="menuitem"
              autoFocus
              onClick={() => {
                const d = diaries.find((x) => x.id === menu.id);
                setMenu(null);
                setError(false);
                if (d) setConfirming(d);
              }}
              className="whitespace-nowrap rounded px-3 py-0.5 font-hand text-lg text-[#9a3324] hover:bg-ink/10 focus-visible:bg-ink/10 focus-visible:outline-none"
            >
              remove diary
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {confirming && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[57] grid place-items-center bg-[rgba(10,6,3,.55)] px-4"
            onClick={(e) => e.target === e.currentTarget && !busy && setConfirming(null)}
          >
            <motion.div
              initial={{ y: 12, rotate: -1, opacity: 0 }}
              animate={{ y: 0, rotate: -0.5, opacity: 1 }}
              exit={{ y: 8, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="paper w-full max-w-sm rounded-lg px-6 py-5"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="dd-remove-title"
              aria-describedby="dd-remove-desc"
            >
              <h2 id="dd-remove-title" className="font-display text-2xl italic text-ink">
                Remove &quot;{confirming.settings.title}&quot;?
              </h2>
              <p id="dd-remove-desc" className="mt-2 font-hand text-xl leading-snug text-ink-soft">
                All pages and decorations in this diary will be deleted.
              </p>
              {error && <p className="mt-2 font-hand text-lg text-[#9a3324]">couldn&rsquo;t remove it, try again?</p>}
              <div className="mt-5 flex items-center justify-end gap-3">
                <button
                  autoFocus
                  disabled={busy}
                  onClick={() => setConfirming(null)}
                  className="rounded-[14px_18px_12px_20px] border-2 border-dashed border-ink-soft/50 px-4 py-1 font-hand text-xl text-ink disabled:opacity-60"
                >
                  keep it
                </button>
                <button
                  disabled={busy}
                  aria-busy={busy}
                  onClick={() => void confirmRemove()}
                  className="rounded-[14px_18px_12px_20px] bg-[#9a3324] px-4 py-1 font-hand text-xl text-[#fbf3e4] shadow-[0_4px_0_rgba(0,0,0,0.25)] disabled:opacity-60"
                >
                  {busy ? "removing…" : "remove"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
