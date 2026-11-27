"use client";

import { useState } from "react";
import { BOOKMARK_DESIGNS, BOOKMARK_FONTS, BOOKMARK_INKS, SATIN_COLORS, type BookmarkDesignId } from "@/lib/bookmarks/designs";
import type { TabMark } from "@/components/book/Markers";
import { BookmarkArt, lookOf, type BookmarkLook } from "./BookmarkArt";

const IDEAS = ["chapter one", "keep going ♡", "our 2nd anniversary", "the good days", "read again", "summer '26"];

const fresh = (): BookmarkLook => ({ designId: "coquette", message: "", font: "hand", ink: "rose", orientation: "vertical", color: "#f4a7bd" });

/**
 * Your bookmarks: pick a design, write your own words on it, stick it on a
 * page. Every bookmark keeps its own design and message.
 */
export function BookmarksPanel({
  tabs,
  ribbon,
  currentPage,
  onJump,
  onSave,
  onDelete,
  onRibbonHere,
}: {
  tabs: TabMark[];
  ribbon: number | null;
  currentPage: number;
  onJump: (page: number) => void;
  /** id null = new bookmark on the current page. */
  onSave: (id: string | null, look: BookmarkLook) => void;
  onDelete: (id: string) => void;
  onRibbonHere: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [look, setLook] = useState<BookmarkLook>(fresh);
  const set = (p: Partial<BookmarkLook>) => setLook((l) => ({ ...l, ...p }));

  const pickDesign = (id: BookmarkDesignId) => {
    const d = BOOKMARK_DESIGNS.find((x) => x.id === id)!;
    // Each design comes with ink & font that suit it; you can still change them.
    set({ designId: id, ink: d.ink, font: d.font, color: id === "satin" ? SATIN_COLORS[0] : id === "gingham" ? "#d9435a" : id === "coquette" ? "#f4a7bd" : look.color });
  };

  return (
    <div className="space-y-4 pb-6">
      {/* live preview + words */}
      <div className="flex gap-4">
        <div className="shrink-0 pt-4">
          <BookmarkArt look={look} width={78} uid="preview" />
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-hand text-lg text-ink">{editing ? "edit bookmark" : `new bookmark on page ${currentPage + 1}`}</p>
          <label className="block font-hand text-base text-ink-soft">
            your words
            <input
              className="ink-input mt-1"
              value={look.message}
              maxLength={40}
              placeholder="chapter one, keep going ♡…"
              onChange={(e) => set({ message: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap gap-1">
            {IDEAS.map((i) => (
              <button key={i} type="button" onClick={() => set({ message: i })} className="rounded-full px-2 font-hand text-sm text-ink-soft ring-1 ring-ink/15 hover:bg-ink/5">
                {i}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section>
        <h3 className="font-hand text-lg text-ink">design</h3>
        <div className="mt-1 grid grid-cols-4 gap-2">
          {BOOKMARK_DESIGNS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={look.designId === d.id}
              title={`${d.name}: ${d.note}`}
              onClick={() => pickDesign(d.id)}
              className={`flex flex-col items-center rounded-lg px-1 pb-1 pt-3 ${look.designId === d.id ? "bg-ink/5 ring-2 ring-accent" : "hover:bg-ink/5"}`}
            >
              <BookmarkArt look={{ ...look, designId: d.id, message: "", color: d.id === "satin" ? look.color : d.id === "gingham" ? "#d9435a" : d.id === "coquette" ? "#f4a7bd" : "#7a5a34" }} width={26} uid={`pick-${d.id}`} />
              <span className="mt-1 line-clamp-2 text-center font-hand text-[13px] leading-tight text-ink-soft">{d.name}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div>
          <h3 className="font-hand text-lg text-ink">font</h3>
          <div className="mt-1 flex flex-col gap-1">
            {BOOKMARK_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={look.font === f.id}
                onClick={() => set({ font: f.id })}
                className={`rounded-md px-2 py-0.5 text-left text-lg ${look.font === f.id ? "bg-accent text-accent-ink" : "ring-1 ring-ink/15 hover:bg-ink/5"}`}
                style={{ fontFamily: f.css }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h3 className="font-hand text-lg text-ink">ink</h3>
          <div className="mt-1 flex flex-col gap-1">
            {BOOKMARK_INKS.map((i) => (
              <button
                key={i.id}
                type="button"
                aria-pressed={look.ink === i.id}
                onClick={() => set({ ink: i.id })}
                className={`flex items-center gap-2 rounded-md px-2 py-0.5 font-hand text-base ${look.ink === i.id ? "ring-2 ring-accent" : "ring-1 ring-ink/15 hover:bg-ink/5"}`}
              >
                <span className="h-4 w-4 rounded-full ring-1 ring-ink/20" style={{ background: i.swatch }} />
                {i.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-3">
        <div className="flex overflow-hidden rounded-full font-hand text-base ring-1 ring-ink/15">
          {(["vertical", "horizontal"] as const).map((o) => (
            <button key={o} type="button" aria-pressed={look.orientation === o} onClick={() => set({ orientation: o })} className={`px-3 ${look.orientation === o ? "bg-accent text-accent-ink" : "hover:bg-ink/5"}`}>
              {o === "vertical" ? "↕ along the strip" : "↔ across"}
            </button>
          ))}
        </div>
        {(look.designId === "satin" || look.designId === "gingham" || look.designId === "coquette" || look.designId === "library") && (
          <div className="flex items-center gap-1" aria-label="Accent colour">
            {SATIN_COLORS.map((c) => (
              <button key={c} type="button" aria-label={`colour ${c}`} aria-pressed={look.color === c} onClick={() => set({ color: c })} className={`h-5 w-5 rounded-full ${look.color === c ? "ring-2 ring-ink ring-offset-1" : ""}`} style={{ background: c }} />
            ))}
            <input type="color" aria-label="Any colour" value={look.color} onChange={(e) => set({ color: e.target.value })} className="h-6 w-6 cursor-pointer rounded-full border-0 bg-transparent p-0" />
          </div>
        )}
      </section>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={!look.message.trim()}
          onClick={() => {
            onSave(editing, { ...look, message: look.message.trim() });
            setEditing(null);
            setLook(fresh());
          }}
          className="rounded-full bg-accent px-4 py-0.5 font-hand text-lg text-accent-ink disabled:opacity-50"
        >
          {editing ? "save changes" : "stick it here"}
        </button>
        {editing && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setLook(fresh());
            }}
            className="font-hand text-lg text-ink-soft underline underline-offset-4"
          >
            cancel
          </button>
        )}
      </div>

      <section className="border-t border-ink/10 pt-3">
        <h3 className="font-hand text-lg text-ink">your bookmarks</h3>
        <ul className="mt-2 space-y-2">
          {tabs.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-lg p-1 hover:bg-ink/5">
              <BookmarkArt look={lookOf(t)} width={16} uid={`list-${t.id}`} />
              <button className="min-w-0 flex-1 text-left" onClick={() => onJump(t.page)}>
                <span className="block truncate font-hand text-lg text-ink">{t.name}</span>
                <span className="font-hand text-sm text-ink-soft">page {t.page + 1} · tap to go</span>
              </button>
              <button
                className="font-hand text-base text-accent underline underline-offset-4"
                onClick={() => {
                  setEditing(t.id);
                  setLook(lookOf(t));
                }}
              >
                edit
              </button>
              <button aria-label={`Remove bookmark ${t.name}`} className="px-1 text-xl text-ink-soft hover:text-[#a2342f]" onClick={() => onDelete(t.id)}>
                ×
              </button>
            </li>
          ))}
          {tabs.length === 0 && <li className="font-hand text-base text-ink-soft">no bookmarks yet. make one above ✿</li>}
        </ul>
      </section>

      <section className="rounded-lg p-3 ring-1 ring-ink/10">
        <p className="font-hand text-lg text-ink">🎀 ribbon marker: {ribbon === null ? "not placed" : `page ${ribbon + 1}`}</p>
        <div className="mt-1 flex gap-3 font-hand text-lg">
          <button onClick={onRibbonHere} className="text-accent underline decoration-wavy underline-offset-4">
            put it on page {currentPage + 1}
          </button>
          {ribbon !== null && (
            <button onClick={() => onJump(ribbon)} className="text-ink-soft underline underline-offset-4">
              go there
            </button>
          )}
        </div>
        <p className="mt-1 font-hand text-sm text-ink-soft">the diary opens at the ribbon. you can also drag its tail onto a page.</p>
      </section>
    </div>
  );
}
