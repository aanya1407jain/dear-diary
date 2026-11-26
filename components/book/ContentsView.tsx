"use client";

import { useGeometry } from "@/lib/book/geometry";
import type { EntryPlace } from "@/components/editor/DiaryWriting";
import type { TabMark } from "./Markers";

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${iso}T12:00:00`));

/**
 * The Contents page, written in the diary's own handwriting: tabs first,
 * then each day with its page number, one per ruled line. Tap a line to go.
 */
export function ContentsView({ entries, tabs, onJump }: { entries: EntryPlace[]; tabs: TabMark[]; onJump: (page: number) => void }) {
  const g = useGeometry();
  const rows = Math.floor((g.contentTop + g.contentH - g.headerH) / g.lineGap);
  const lines: { key: string; label: string; page: number; color?: string }[] = [
    ...tabs.map((t) => ({ key: `t-${t.id}`, label: t.name, page: t.page, color: t.color })),
    ...(tabs.length && entries.length ? [{ key: "gap", label: "", page: -1 }] : []),
  ];
  const room = rows - lines.length;
  const shown = entries.filter((e) => e.date).slice(-Math.max(0, room - (entries.length > room ? 1 : 0)));
  const hidden = entries.length - shown.length;
  if (hidden > 0) lines.push({ key: "more", label: `…${hidden} earlier day${hidden === 1 ? "" : "s"} (use the calendar)`, page: -1 });
  for (const e of shown) lines.push({ key: e.uid, label: shortDate(e.date), page: e.page });

  return (
    <nav aria-label="Contents" className="absolute" style={{ left: g.contentLeft - 4, right: g.contentRight, top: g.headerH }}>
      {lines.length === 0 && (
        <p className="font-hand text-ink-soft/70" style={{ lineHeight: `${g.lineGap}px`, fontSize: g.lineGap * 0.62 }}>
          your days will list themselves here ✿
        </p>
      )}
      {lines.map((l) =>
        l.page < 0 ? (
          <p key={l.key} className="truncate font-hand text-ink-soft/70" style={{ height: g.lineGap, lineHeight: `${g.lineGap}px`, fontSize: g.lineGap * 0.55 }}>
            {l.label}
          </p>
        ) : (
          <button
            key={l.key}
            type="button"
            onClick={() => onJump(l.page)}
            onPointerDown={(e) => e.stopPropagation()}
            className="group flex w-full items-end gap-2 text-left"
            style={{ height: g.lineGap, fontFamily: "var(--hand-font)", fontSize: g.lineGap * 0.66, color: "var(--ink)" }}
          >
            {l.color && <span className="mb-[7px] h-3 w-3 shrink-0 rounded-sm" style={{ background: l.color }} />}
            <span className="truncate pb-[3px] group-hover:underline group-hover:decoration-wavy">{l.label}</span>
            <span className="mb-[9px] flex-1 border-b-2 border-dotted border-ink-soft/40" />
            <span className="pb-[3px]">{l.page + 1}</span>
          </button>
        ),
      )}
    </nav>
  );
}
