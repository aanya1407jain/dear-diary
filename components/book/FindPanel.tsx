"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import type { EntryPlace } from "@/components/editor/DiaryWriting";
import { searchEntries, type SearchableEntry } from "@/lib/search/search";

type Tab = "calendar" | "search";

const MONTH = (y: number, m: number) => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(y, m, 1));
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/**
 * Find your way around: a calendar of the days you wrote, search (in memory
 * only). Bookmarks have their own panel.
 */
export function FindPanel({
  entries,
  currentPage,
  getText,
  onJump,
  onSearchJump,
  onClose,
  moods,
}: {
  entries: EntryPlace[];
  currentPage: number;
  getText: () => SearchableEntry[];
  onJump: (page: number) => void;
  onSearchJump: (uid: string, query: string, nth: number) => void;
  onClose: () => void;
  /** date → mood sticker, for the mood calendar. */
  moods?: Record<string, string>;
}) {
  const [tab, setTab] = useState<Tab>("calendar");
  const last = entries[entries.length - 1]?.date ?? iso(new Date().getFullYear(), new Date().getMonth(), 1);
  const [ym, setYm] = useState(() => ({ y: Number(last.slice(0, 4)), m: Number(last.slice(5, 7)) - 1 }));
  const [q, setQ] = useState("");

  const byDate = useMemo(() => new Map(entries.map((e) => [e.date, e])), [entries]);
  // Search over the decrypted text in memory; recomputed only when the query changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hits = useMemo(() => (q.trim().length >= 2 ? searchEntries(getText(), q) : []), [q]);

  const first = new Date(ym.y, ym.m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const shift = (d: number) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  return (
    <motion.aside
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="paper fixed inset-x-2 bottom-2 z-[60] flex max-h-[70dvh] flex-col rounded-lg sm:left-auto sm:bottom-auto sm:right-4 sm:top-16 sm:w-[340px]"
      role="dialog"
      aria-label="Find a page"
    >
      <div className="flex items-center justify-between px-4 pt-3">
        <nav className="flex gap-1">
          {(["calendar", "search"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={`rounded-[6px_10px_8px_12px] px-2.5 py-0.5 font-hand text-lg ${tab === t ? "bg-ink text-paper" : "text-ink hover:bg-ink/10"}`}
            >
              {t}
            </button>
          ))}
        </nav>
        <button onClick={onClose} aria-label="Close" className="px-1 font-hand text-2xl text-ink-soft">
          ×
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
        {tab === "calendar" && (
          <div>
            <div className="mb-2 flex items-center justify-between font-hand text-xl text-ink">
              <button onClick={() => shift(-1)} aria-label="Previous month" className="px-2">
                ‹
              </button>
              <span>{MONTH(ym.y, ym.m)}</span>
              <button onClick={() => shift(1)} aria-label="Next month" className="px-2">
                ›
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center font-hand text-base">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <span key={i} className="text-ink-soft">
                  {d}
                </span>
              ))}
              {Array.from({ length: lead }).map((_, i) => (
                <span key={`l${i}`} />
              ))}
              {Array.from({ length: days }).map((_, i) => {
                const e = byDate.get(iso(ym.y, ym.m, i + 1));
                return (
                  <button
                    key={i}
                    disabled={!e}
                    onClick={() => e && onJump(e.page)}
                    aria-label={e ? `${i + 1}: go to page ${e.page + 1}` : `${i + 1}: nothing written`}
                    className={`relative aspect-square rounded-full text-lg ${e ? "text-ink hover:bg-accent/20" : "text-ink-soft/40"}`}
                  >
                    {moods?.[iso(ym.y, ym.m, i + 1)] ? (
                      <span className="text-xl leading-none">{moods[iso(ym.y, ym.m, i + 1)]}</span>
                    ) : (
                      i + 1
                    )}
                    {e && !moods?.[iso(ym.y, ym.m, i + 1)] && <span className="absolute bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-accent" />}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 font-hand text-base text-ink-soft">dots are days you wrote, stickers are how they felt. tap one to flip there.</p>
          </div>
        )}

        {tab === "search" && (
          <div>
            <input
              autoFocus
              className="ink-input"
              placeholder="search your diary…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search your diary"
            />
            <p className="mt-1 font-hand text-sm text-ink-soft">searches only on this device, in memory. nothing is saved or sent.</p>
            <ul className="mt-3 space-y-2">
              {hits.map((h) => (
                <li key={`${h.uid}-${h.nth}`}>
                  <button onClick={() => onSearchJump(h.uid, q, h.nth)} className="w-full rounded-lg p-2 text-left hover:bg-ink/5">
                    <span className="block font-hand text-base text-ink-soft">{new Date(`${h.date}T12:00:00`).toDateString()}</span>
                    <span className="font-hand text-lg leading-6 text-ink">
                      …{h.before}
                      <mark className="rounded bg-[rgba(255,226,90,.6)] px-0.5 text-ink">{h.match}</mark>
                      {h.after}…
                    </span>
                  </button>
                </li>
              ))}
              {q.trim().length >= 2 && hits.length === 0 && <li className="font-hand text-lg text-ink-soft">nothing found</li>}
            </ul>
          </div>
        )}

      </div>
    </motion.aside>
  );
}
