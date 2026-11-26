"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { foilStyle } from "@/components/book/covers";
import { resolveLook } from "@/lib/diaries/look";
import type { Diary } from "@/lib/diaries/useDiaries";

const SPINE = { pocket: { w: 40, h: 170 }, classic: { w: 50, h: 220 }, journal: { w: 58, h: 250 } } as const;

/**
 * All your diaries as spines on a wooden shelf. Tap one and it slides out
 * onto the desk.
 */
export function Bookshelf({ diaries, currentId, onPick, onClose }: { diaries: Diary[]; currentId: string; onPick: (id: string) => void; onClose: () => void }) {
  const [pulling, setPulling] = useState<string | null>(null);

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
          <div className="flex min-h-[260px] items-end gap-2 overflow-x-auto overflow-y-hidden pb-0">
            {diaries.map((d, i) => {
              const r = resolveLook(d.settings);
              const s = SPINE[d.settings.size] ?? SPINE.classic;
              const current = d.id === currentId;
              return (
                <motion.button
                  key={d.id}
                  onClick={() => {
                    setPulling(d.id);
                    setTimeout(() => onPick(d.id), 520);
                  }}
                  aria-label={`${d.settings.title}${current ? " (on your desk)" : ""}`}
                  aria-current={current}
                  initial={false}
                  animate={pulling === d.id ? { y: -40, rotate: -8, opacity: 0 } : { y: 0, rotate: i % 3 === 2 ? -2 : 0, opacity: 1 }}
                  whileHover={{ y: -10 }}
                  transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  className="relative flex shrink-0 items-center justify-center rounded-t-[4px]"
                  style={{
                    ...r.vars,
                    width: s.w,
                    height: s.h,
                    background: "linear-gradient(90deg, var(--cover-shade), var(--cover) 30%, color-mix(in oklab, var(--cover) 85%, white 12%) 50%, var(--cover) 70%, var(--cover-shade))",
                    boxShadow: current ? "0 0 0 2px var(--room-glow), 0 -2px 8px rgba(0,0,0,.4)" : "0 -2px 8px rgba(0,0,0,.4)",
                  }}
                >
                  <span className="absolute inset-x-1 top-3 h-px" style={{ background: "var(--cover-accent)", opacity: 0.7 }} />
                  <span className="absolute inset-x-1 bottom-3 h-px" style={{ background: "var(--cover-accent)", opacity: 0.7 }} />
                  <span
                    className="max-h-[80%] overflow-hidden font-display text-[15px] italic"
                    style={{ writingMode: "vertical-rl", ...foilStyle(r.look.foil === "emboss" ? "gold" : r.look.foil) }}
                  >
                    {d.settings.title}
                  </span>
                  <span
                    className="absolute -bottom-3 left-1/2 w-2.5 -translate-x-1/2"
                    style={{ height: 22, background: "var(--ribbon)", clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }}
                  />
                </motion.button>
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
    </motion.div>
  );
}
