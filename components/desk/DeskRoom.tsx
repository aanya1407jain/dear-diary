"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { DecorView } from "@/components/decor/DecorView";
import { ContentsView } from "@/components/book/ContentsView";
import { FindPanel } from "@/components/book/FindPanel";
import {
  RibbonMarker,
  StickyTabs,
  type TabMark,
} from "@/components/book/Markers";
import { useBookmarks } from "@/lib/diaries/useBookmarks";
import { findInEntry } from "@/lib/editor/find";
import { Bookshelf } from "./Bookshelf";
import { SignOutDialog } from "@/components/auth/SignOut";
import { LettersPocket } from "@/components/letters/LettersPocket";
import { TearOutDialog } from "@/components/letgo/TearOutDialog";
import {
  MoodPicker,
  OnThisDay,
  SupportCard,
} from "@/components/feelings/Feelings";
import { moodEmoji, shouldOfferSupport } from "@/lib/mood";
import { entryText } from "@/lib/search/search";
import { isNight } from "@/lib/vault/device";
import {
  playAmbient,
  setAmbientVolume,
  stopAmbient,
} from "@/lib/sound/ambient";
import { clearPhotoCache } from "@/lib/decor/assets";
import { pageKeyFor, type DecorEl } from "@/lib/decor/types";
import type { BookmarkLook } from "@/components/bookmarks/BookmarkArt";
import { useDecorations } from "@/lib/decor/useDecorations";
import { Book, type BookHandle } from "@/components/book/Book";
import {
  CoverFront,
  Endpaper,
  FIRST_WRITING_PAGE,
  PaperPage,
  PaperStyleProvider,
  type PageModel,
} from "@/components/book/pages";

// Konva needs the browser; load the decorator only when it's opened.
const Decorator = dynamic(
  () => import("@/components/decor/Decorator").then((m) => m.Decorator),
  { ssr: false },
);
import { ClosureView } from "@/components/book/closures";
import { GeometryProvider, useGeometry } from "@/lib/book/geometry";
import { resolveLook, type ResolvedLook } from "@/lib/diaries/look";
import {
  DiaryWriting,
  ReadOnlyColumn,
  type WritingHandle,
  type DiaryLayout,
} from "@/components/editor/DiaryWriting";
import { useDiaries, type Diary } from "@/lib/diaries/useDiaries";
import { docFromEntries, entriesFromDoc, withToday } from "@/lib/editor/doc";
import {
  playClick,
  playCreak,
  playScratch,
  setSoundEnabled,
} from "@/lib/sound/sfx";
import { useEntrySync, type Entry } from "@/lib/sync/useEntrySync";
import { useVault } from "@/lib/vault/VaultProvider";
import { Above, DeskScene } from "./DeskScene";
import type { Editor } from "@tiptap/react";
import type { DecorArea, DecorGroup } from "@/components/decor/Decorator";
import { Dock, TextTools, ToolDrawer, type DockTool } from "./Dock";
import { BookmarksPanel } from "@/components/bookmarks/BookmarksPanel";

type Phase = "closed" | "lifted" | "unclasped" | "opening" | "open" | "closing";

const OPEN_MS = 1150;
const CURRENT_KEY = "dd-current-diary";

export function rememberCurrentDiary(id: string) {
  try {
    localStorage.setItem(CURRENT_KEY, id);
  } catch {}
}

function useViewport() {
  // Read the real size on the very first render (this only renders in the browser,
  // after unlock), so the book never starts at a wrong size and animates from it.
  const [vp, setVp] = useState(() =>
    typeof window === "undefined"
      ? { w: 1280, h: 800, kb: 0 }
      : { w: window.innerWidth, h: window.innerHeight, kb: 0 },
  );
  useEffect(() => {
    const vv = window.visualViewport;
    const on = () => {
      // How much of the screen the on-screen keyboard covers (0 when it's
      // down, or when the page is pinch-zoomed and the numbers mean nothing).
      const kb =
        vv && Math.abs(vv.scale - 1) < 0.01
          ? Math.max(0, Math.round(window.innerHeight - vv.height))
          : 0;
      setVp((p) =>
        p.w === window.innerWidth && p.h === window.innerHeight && p.kb === kb
          ? p
          : { w: window.innerWidth, h: window.innerHeight, kb },
      );
    };
    on();
    window.addEventListener("resize", on);
    vv?.addEventListener("resize", on);
    return () => {
      window.removeEventListener("resize", on);
      vv?.removeEventListener("resize", on);
    };
  }, []);
  return vp;
}

/** Front page, contents, then enough writing pages for the text plus some blank ones ahead. */
function buildPages(writingPages: number): PageModel[] {
  let n = Math.max(writingPages + 2, 22);
  if ((FIRST_WRITING_PAGE + n) % 2) n++;
  const pages: PageModel[] = [
    { kind: "front", number: 1 },
    { kind: "contents", number: 2 },
  ];
  for (let i = 0; i < n; i++)
    pages.push({ kind: "entry", number: FIRST_WRITING_PAGE + 1 + i });
  return pages;
}

const STATUS_TEXT = {
  writing: "writing…",
  saving: "ink drying…",
  saved: "ink dried ✓",
  offline: "kept on this device ✓",
  error: "couldn't sync, will retry",
  idle: "",
} as const;

/**
 * Lives in the shared (room) layout, so moving between /desk and
 * /diary/[id] never remounts the scene: the cover animation is continuous.
 */
export function DeskRoom() {
  const diaries = useDiaries();
  const params = useParams<{ id?: string }>();
  const router = useRouter();

  const [current, setCurrent] = useState<string | null>(() => {
    try {
      return typeof window !== "undefined"
        ? localStorage.getItem(CURRENT_KEY)
        : null;
    } catch {
      return null;
    }
  });
  const pick = (id: string) => {
    rememberCurrentDiary(id);
    setCurrent(id);
    if (params.id && params.id !== id) router.push("/desk");
  };
  const diary =
    diaries?.find((d) => d.id === params.id) ??
    diaries?.find((d) => d.id === current) ??
    diaries?.[diaries.length - 1];
  const resolved = useMemo(
    () => (diary ? resolveLook(diary.settings) : null),
    [diary],
  );

  // No diary yet: make one.
  useEffect(() => {
    if (diaries && diaries.length === 0) router.replace("/create");
  }, [diaries, router]);

  if (!diary || !resolved) {
    return (
      <DeskScene>
        <div className="grid h-full place-items-center">
          <p className="dd-glass px-4 py-1 font-hand text-2xl">
            finding your diary…
          </p>
        </div>
      </DeskScene>
    );
  }

  const g = resolved.geometry;
  return (
    <div
      style={resolved.vars}
      className={resolved.look.ink === "glitter" ? "ink-glitter" : undefined}
    >
      <GeometryProvider value={g}>
        <PaperStyleProvider
          value={{ paper: resolved.look.paper, edge: resolved.look.edge }}
        >
          <Room
            key={`${diary.id}-${g.size}-${g.lineGap}`}
            diary={diary}
            resolved={resolved}
            diaries={diaries ?? []}
            onPickDiary={pick}
          />
        </PaperStyleProvider>
      </GeometryProvider>
    </div>
  );
}

function Room({
  diary,
  resolved,
  diaries,
  onPickDiary,
}: {
  diary: Diary;
  resolved: ResolvedLook;
  diaries: Diary[];
  onPickDiary: (id: string) => void;
}) {
  const vault = useVault();
  const path = usePathname();
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const vp = useViewport();
  const { W, H } = useGeometry();

  const routeOpen = path.startsWith("/diary/");
  useEffect(() => rememberCurrentDiary(diary.id), [diary.id]);
  const decor = useDecorations(diary.id);
  const marks = useBookmarks(diary.id);
  const [layout, setLayout] = useState<DiaryLayout>({
    writingPages: 1,
    entries: [],
  });
  const [finding, setFinding] = useState(false);
  const [shelf, setShelf] = useState(false);
  /** The "sign out?" note on the desk. */
  const [leaving, setLeaving] = useState(false);
  const [letters, setLetters] = useState(false);
  const [moods, setMoods] = useState<Record<string, string>>({});
  const [tearing, setTearing] = useState<{
    uid: string;
    date: string;
    page: number;
    html: string;
  } | null>(null);
  const [moodAt, setMoodAt] = useState<{
    pos: number;
    mood?: string | null;
    x: number;
    y: number;
  } | null>(null);
  const [support, setSupport] = useState(false);
  const [memory, setMemory] = useState<{
    yearsAgo: number;
    snippet: string;
    page: number;
  } | null>(null);

  // 3am mode: re-check the clock every minute.
  const [night, setNight] = useState(() => isNight(vault.prefs));
  useEffect(() => {
    // Preferences changed (or first load): recompute now, then every minute.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNight(isNight(vault.prefs));
    const t = setInterval(() => setNight(isNight(vault.prefs)), 60_000);
    return () => clearInterval(t);
  }, [vault.prefs]);

  // Tapping a date opens the mood picker.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as {
        pos: number;
        mood?: string | null;
        x: number;
        y: number;
      };
      setMoodAt(d);
    };
    window.addEventListener("dd-mood", on);
    return () => window.removeEventListener("dd-mood", on);
  }, []);
  const pickMood = (mood: string | null) => {
    if (!moodAt) return;
    writingRef.current?.setMood(moodAt.pos, mood);
    setMoodAt(null);
    const today = new Date().toDateString();
    let dismissed = false;
    try {
      dismissed = localStorage.getItem("dd-support-dismissed") === today;
    } catch {}
    if (
      mood === "heavy" &&
      !dismissed &&
      shouldOfferSupport(writingRef.current?.entries() ?? [])
    )
      setSupport(true);
  };
  /** Which tool drawer is open beside the left dock (null = none). */
  const [dock, setDock] = useState<DockTool | null>(null);
  /** What the decorator works on in a two-page view. */
  const [target, setTarget] = useState<"left" | "right" | "spread">("right");
  const decorGroup: DecorGroup | null =
    dock === "decorate" || dock === "photos" || dock === "borders" || dock === "templates"
      ? dock
      : null;
  const openDecorator = () => {
    setTarget("right");
    setDock("decorate");
  };
  const stageBox = useRef<HTMLDivElement>(null);
  const [editorForTools, setEditorForTools] = useState<Editor | null>(null);
  const [area, setArea] = useState<DecorArea | null>(null);
  useEffect(() => vault.onBeforeLock(() => clearPhotoCache()), [vault]);

  const [phase, setPhase] = useState<Phase>(routeOpen ? "open" : "closed");
  // The page you're on (index into pages). Spread/single positions derive from it,
  // so rotating a tablet or resizing keeps you on the same page.
  const [pageIdx, setPageIdx] = useState(0);
  const bookRef = useRef<BookHandle>(null);
  const writingRef = useRef<WritingHandle>(null);
  const [writingPages, setWritingPages] = useState(1);
  const pages = useMemo(() => buildPages(writingPages), [writingPages]);
  const sync = useEntrySync(diary?.id);
  const [turning, setTurning] = useState(false);
  const [snapshot, setSnapshot] = useState("");
  const [typing, setTyping] = useState(false);
  const typingRef = useRef(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const openedAtEnd = useRef(false);

  const single = vp.w < 768;
  const mode = single ? "single" : "spread";
  const stageW = single ? W : 2 * W;
  // The dock (and its drawer) take the left edge on bigger screens, the
  // bottom on phones; the book makes room instead of hiding under them.
  const dockInset = single || phase !== "open" ? 0 : dock ? 466 : 100;
  const sheetUp = single && phase === "open" && dock !== null;
  // Phone with a drawer open: the page gets the gap between the top bar and
  // the toolbar that sits on top of the drawer (46dvh tall).
  const SHEET_TOP = 60;
  // Phone keyboard up: slide the page to the top so the line you're writing
  // on isn't hiding behind the keys.
  const keysUp = single && phase === "open" && dock === null && vp.kb > 120;
  const sheetRoom = Math.max(160, vp.h * 0.54 - 86 - SHEET_TOP);
  const scale = Math.min(
    single ? (vp.w * 0.9) / W : ((vp.w - dockInset) * 0.92) / stageW,
    single ? (sheetUp ? sheetRoom : vp.h * 0.7) / H : (vp.h * 0.8) / H,
    1.35,
  );
  const pos = single ? pageIdx : Math.ceil(pageIdx / 2);
  const setPos = (p: number) =>
    setPageIdx(single ? p : p === 0 ? 0 : 2 * p - 1);
  const visiblePages = single
    ? [pageIdx]
    : pos === 0
      ? [0]
      : [2 * pos - 1, 2 * pos];
  const showsWriting = visiblePages.some((p) => p >= FIRST_WRITING_PAGE);
  const canSpread = !single && pos >= 1;
  const tgt = single || pos === 0 ? "right" : target;
  const spreadOn = tgt === "spread" && canSpread;
  const decorPage = single
    ? pageIdx
    : tgt === "left"
      ? 2 * pos - 1
      : pos === 0
        ? 0
        : 2 * pos;
  const decorKey = spreadOn ? `spread:${2 * pos - 1}` : pageKeyFor(decorPage);
  const editingKey = decorGroup ? decorKey : null;
  const spreadKeyFor = (i: number) => (i % 2 === 1 ? `spread:${i}` : `spread:${i - 1}`);

  // Where the decorated page(s) sit on screen, so the canvas lines up exactly.
  useEffect(() => {
    if (!decorGroup) return;
    const measure = () => {
      const el = stageBox.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const sc = r.width / stageW;
      const offX = single || tgt !== "right" ? 0 : W;
      const next = { left: r.left + offX * sc, top: r.top, scale: sc };
      setArea((a) =>
        a &&
        Math.abs(a.left - next.left) < 0.5 &&
        Math.abs(a.top - next.top) < 0.5 &&
        Math.abs(a.scale - next.scale) < 0.001
          ? a
          : next,
      );
    };
    // Follow the book while it settles (it slides over when the drawer opens),
    // then stop: measuring every frame forever drains a phone.
    let raf = 0;
    const until = performance.now() + 1500;
    const loop = () => {
      measure();
      if (performance.now() < until) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [decorGroup, tgt, pos, single, stageW, W, scale, dockInset]);

  // Save the last words synchronously right before the diary locks.
  const { saveWithKey, subscribe } = sync;
  useEffect(
    () =>
      vault.onBeforeLock((key) => {
        const entries = writingRef.current?.entries();
        return entries?.length ? saveWithKey(entries, key) : undefined;
      }),
    [vault, saveWithKey],
  );

  // Edits made on another device show up here. Mid-sentence they wait: the
  // newer copy is put in as soon as you pause, never dropped.
  const { save: saveEntries, takeForEditor } = sync;
  const remoteWaiting = useRef(false);
  const applyRemote = useCallback(() => {
    const ed = writingRef.current?.editor();
    if (!ed) return; // diary shut: the editor takes the newest copy when it opens
    if (typingRef.current) {
      remoteWaiting.current = true;
      return;
    }
    remoteWaiting.current = false;
    // Hand over anything written since the last save first, so it is folded
    // into the newer copy instead of being replaced by it.
    const local = entriesFromDoc(ed.getJSON());
    saveEntries(local);
    const all = takeForEditor();
    const have = new Set(all.map((e) => e.uid));
    const days = new Set(all.map((e) => e.date));
    const blank = (e: Entry) => !e.mood && !JSON.stringify(e.blocks).includes('"text"');
    // Keep days only this device has, except its empty "today" when the other
    // device already started today (otherwise the date shows up twice).
    const mine = local.filter((e) => !have.has(e.uid) && !(blank(e) && days.has(e.date)));
    const next = docFromEntries(withToday([...all, ...mine]));
    if (JSON.stringify(next) === JSON.stringify(docFromEntries(local))) return;
    const head = ed.state.selection.head;
    ed.chain()
      .command(({ tr }) => {
        tr.setMeta("allowDateline", true).setMeta("addToHistory", false);
        return true;
      })
      .setContent(next, { emitUpdate: false })
      .run();
    ed.commands.setTextSelection(Math.min(head, ed.state.doc.content.size - 1));
  }, [saveEntries, takeForEditor]);
  useEffect(() => subscribe(() => applyRemote()), [subscribe, applyRemote]);

  const onCaretPage = useCallback(
    (page: number) => {
      if (turning) return;
      const target = single ? page : Math.ceil(page / 2);
      if (target === pos + 1) bookRef.current?.next();
      else if (target === pos - 1) bookRef.current?.prev();
      else setPageIdx(page);
    },
    [turning, single, pos],
  );

  const penSounds = vault.prefs.penSounds;
  useEffect(() => setSoundEnabled(vault.prefs.sounds), [vault.prefs.sounds]);
  const onType = useCallback(() => {
    typingRef.current = true;
    setTyping(true);
    if (penSounds) playScratch();
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      typingRef.current = false;
      setTyping(false);
      if (remoteWaiting.current) applyRemote();
    }, 1400);
  }, [penSounds, applyRemote]);

  // When the diary opens, go straight to where you last wrote.
  useEffect(() => {
    if (phase !== "open") {
      openedAtEnd.current = false;
      return;
    }
    if (openedAtEnd.current || !sync.initial || !marks.loaded || !decor.loaded)
      return;
    const t = setTimeout(() => {
      openedAtEnd.current = true;
      // Open at the ribbon if there is one, otherwise where you last wrote.
      // A brand-new diary (nothing written, front page not decorated yet) opens at the front page.
      if (!sync.initial?.length && !decor.pages.front?.elements.length) {
        setPageIdx(0);
        return;
      }
      const ribbon = night ? null : marks.bookmarks.ribbon;
      if (ribbon !== null) {
        setPageIdx(ribbon);
        return;
      }
      setPageIdx(FIRST_WRITING_PAGE + writingPages - 1);
      if (!single) setTimeout(() => writingRef.current?.focusEnd(), 60);
    }, 300);
    return () => clearTimeout(t);
  }, [
    phase,
    sync.initial,
    decor.loaded,
    decor.pages.front?.elements.length,
    night,
    writingPages,
    single,
    marks.loaded,
    marks.bookmarks.ribbon,
  ]);

  // "On this day" (opt-in): a note from the same date in earlier years.
  const onThisDay = vault.prefs.onThisDay;
  useEffect(() => {
    if (phase !== "open" || !onThisDay || !layout.entries.length) return;
    let dismissed = false;
    try {
      dismissed =
        localStorage.getItem("dd-otd-dismissed") === new Date().toDateString();
    } catch {}
    if (dismissed) return;
    const t = setTimeout(() => {
      const now = new Date();
      const md = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const all = writingRef.current?.entries() ?? [];
      const past = all
        .filter(
          (e) =>
            e.date.slice(5) === md &&
            Number(e.date.slice(0, 4)) < now.getFullYear(),
        )
        .at(-1);
      if (!past) return;
      const text = entryText(past.blocks).replace(/\s+/g, " ").trim();
      if (!text) return;
      const place = layout.entries.find((e) => e.uid === past.uid);
      setMemory({
        yearsAgo: now.getFullYear() - Number(past.date.slice(0, 4)),
        snippet: text.slice(0, 140),
        page: place?.page ?? FIRST_WRITING_PAGE,
      });
    }, 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, onThisDay, layout.entries.length]);

  // Ambient sound while the diary is open (fades in, stops on close/lock).
  const ambient = vault.prefs.ambient;
  const ambientVolume = vault.prefs.ambientVolume;
  useEffect(() => {
    if (phase === "open" && ambient !== "none")
      playAmbient(ambient, ambientVolume);
    else stopAmbient();
    return () => stopAmbient();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === "open", ambient]);
  useEffect(() => setAmbientVolume(ambientVolume), [ambientVolume]);

  // ── navigation helpers ──
  const currentPage = single ? pageIdx : pos === 0 ? 0 : 2 * pos;
  const jumpTo = (page: number) => {
    const p = Math.max(0, Math.min(pages.length - 1, page));
    bookRef.current?.flipTo(single ? p : Math.ceil(p / 2));
  };
  const entryStart = new Map(layout.entries.map((e) => [e.uid, e.page]));
  const tabMarks: TabMark[] = marks.bookmarks.tabs.map((t) => ({
    id: t.id,
    name: t.name,
    color: t.color,
    designId: t.designId,
    font: t.font,
    textColor: t.textColor,
    orientation: t.orientation,
    page: Math.min(
      pages.length - 1,
      t.entryUid && entryStart.has(t.entryUid)
        ? entryStart.get(t.entryUid)! + t.offset
        : t.page,
    ),
  }));
  const saveBookmark = (id: string | null, look: BookmarkLook) => {
    const fields = {
      name: look.message,
      color: look.color,
      designId: look.designId,
      font: look.font,
      textColor: look.ink,
      orientation: look.orientation,
    };
    if (id) {
      void marks.write({
        ...marks.bookmarks,
        tabs: marks.bookmarks.tabs.map((t) =>
          t.id === id ? { ...t, ...fields } : t,
        ),
      });
      return;
    }
    const host = layout.entries.filter((e) => e.page <= currentPage).at(-1);
    const tab = {
      id: Math.random().toString(36).slice(2, 10),
      ...fields,
      page: currentPage,
      entryUid: currentPage >= FIRST_WRITING_PAGE ? host?.uid : undefined,
      offset:
        host && currentPage >= FIRST_WRITING_PAGE ? currentPage - host.page : 0,
    };
    void marks.write({
      ...marks.bookmarks,
      tabs: [...marks.bookmarks.tabs, tab],
    });
  };
  const placeRibbon = (page: number) =>
    void marks.write({ ...marks.bookmarks, ribbon: page });
  const searchJump = (uid: string, query: string, nth: number) => {
    const ed = writingRef.current?.editor();
    if (!ed) return;
    const range = findInEntry(ed.state.doc, uid, query, nth);
    if (!range) return;
    if (single) setFinding(false);
    ed.chain().focus().setTextSelection(range).run();
    const page = writingRef.current?.pageOf(range.from);
    if (page != null && !visiblePages.includes(page)) jumpTo(page);
  };

  // Browser back/forward between /desk and /diary/[id].
  useEffect(() => {
    // Syncing with the URL (browser back/forward), so setting state here is intended.
    const next =
      routeOpen && (phase === "closed" || phase === "lifted")
        ? "open"
        : !routeOpen && phase === "open"
          ? "closing"
          : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (next) setPhase(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeOpen]);

  useEffect(() => {
    if (phase === "unclasped") {
      const t = setTimeout(
        () => {
          playCreak();
          setPhase("opening");
        },
        reduce ? 0 : 260,
      );
      return () => clearTimeout(t);
    }
    if (phase === "opening") {
      const t = setTimeout(
        () => {
          setPhase("open");
          if (diary) router.push(`/diary/${diary.id}`);
        },
        reduce ? 50 : OPEN_MS,
      );
      return () => clearTimeout(t);
    }
    if (phase === "closing") {
      const t = setTimeout(
        () => {
          setPhase("closed");
          setPageIdx(0);
        },
        reduce ? 50 : OPEN_MS,
      );
      return () => clearTimeout(t);
    }
  }, [phase, reduce, diary, router]);

  const close = () => {
    if (pageIdx !== 0) {
      setPageIdx(0);
      setTimeout(() => setPhase("closing"), 30);
    } else setPhase("closing");
    playCreak();
    router.push("/desk");
  };

  const isOpenish = phase === "opening" || phase === "open";
  const coverAngle = isOpenish ? -180 : 0;
  // Closed (spread): slide left so the cover, not the spine, is centred.
  const shiftX = single ? 0 : isOpenish ? 0 : -W / 2;

  const closureHint = {
    clasp: "slide the clasp to open →",
    elastic: "slide the elastic off →",
    ribbon: "untie the ribbon →",
    padlock: "tap the little padlock",
  }[resolved.look.closure];

  return (
    <div className={night ? "dd-night" : undefined}>
      <DeskScene dim={phase === "open"} night={night} scene={resolved.scene}>
        <Above>
          {/* chrome */}
          <AnimatePresence>
            {phase === "open" && (
              <motion.nav
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                aria-label="Diary"
                className="dd-chrome absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-2 py-2 font-hand text-lg sm:px-5 sm:py-3 sm:text-xl"
              >
                <div className="dd-glass flex items-center">
                  <button
                    onClick={close}
                    className="dd-glass-btn"
                    aria-label="Close the diary"
                  >
                    ←<span className="hidden sm:inline"> close</span>
                  </button>
                  <button
                    onClick={() => jumpTo(0)}
                    className="dd-glass-btn"
                    aria-label="Go to the front page"
                    title="front page"
                  >
                    ✿<span className="hidden sm:inline"> front page</span>
                  </button>
                </div>
                <div className="dd-glass flex items-center">
                  <button
                    onClick={() => bookRef.current?.prev()}
                    aria-label="Previous page"
                    className="dd-glass-btn"
                  >
                    ‹
                  </button>
                  <span
                    className="hidden min-w-32 text-center text-base opacity-75 md:inline"
                    aria-live="polite"
                  >
                    {typing ? STATUS_TEXT.writing : STATUS_TEXT[sync.status]}
                  </span>
                  <button
                    onClick={() => bookRef.current?.next()}
                    aria-label="Next page"
                    className="dd-glass-btn"
                  >
                    ›
                  </button>
                </div>
                <div className="dd-glass flex items-center">
                  <button
                    onClick={() => {
                      setMoods(
                        Object.fromEntries(
                          (writingRef.current?.entries() ?? [])
                            .filter((e) => e.mood)
                            .map((e) => [e.date, moodEmoji(e.mood)]),
                        ),
                      );
                      setFinding((f) => !f);
                    }}
                    className="dd-glass-btn"
                    aria-label="Find a page: calendar and search"
                    title="find"
                  >
                    🔍<span className="hidden lg:inline"> find</span>
                  </button>
                  <button
                    onClick={() => setLetters(true)}
                    className="dd-glass-btn"
                    aria-label="Unsent letters"
                    title="letters"
                  >
                    ✉<span className="hidden lg:inline"> letters</span>
                  </button>
                  {currentPage >= FIRST_WRITING_PAGE && (
                    <button
                      onClick={() => {
                        const host = layout.entries
                          .filter((e) => e.page <= currentPage)
                          .at(-1);
                        if (host)
                          setTearing({
                            uid: host.uid,
                            date: host.date,
                            page: currentPage,
                            html: writingRef.current?.html() ?? "",
                          });
                      }}
                      className="dd-glass-btn"
                      aria-label="Tear out or burn this day"
                      title="let go"
                    >
                      🔥<span className="hidden lg:inline"> let go</span>
                    </button>
                  )}
                  <Link
                    href="/settings"
                    className="dd-glass-btn"
                    aria-label="Settings"
                    title="settings"
                  >
                    ⚙<span className="hidden lg:inline"> settings</span>
                  </Link>
                  <button
                    onClick={() => vault.lock()}
                    className="dd-glass-btn"
                    aria-label="Lock the diary"
                    title="lock"
                  >
                    🔒<span className="hidden lg:inline"> lock</span>
                  </button>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>

          {phase === "closed" && (
            <nav
              aria-label="Desk"
              className="dd-glass absolute right-3 top-3 z-40 flex items-center font-hand text-lg sm:right-5 sm:top-4 sm:text-xl"
            >
              <button
                onClick={() => setShelf(true)}
                className="dd-glass-btn"
                aria-label="Open your bookshelf"
                title="bookshelf"
              >
                📚<span className="hidden sm:inline"> bookshelf</span>
              </button>
              <Link
                href="/settings"
                className="dd-glass-btn"
                aria-label="Settings"
                title="settings"
              >
                ⚙<span className="hidden sm:inline"> settings</span>
              </Link>
              <button
                onClick={() => vault.lock()}
                className="dd-glass-btn"
                aria-label="Lock the diary"
                title="lock"
              >
                🔒<span className="hidden sm:inline"> lock</span>
              </button>
              <button
                onClick={() => setLeaving(true)}
                className="dd-glass-btn"
                aria-label="Sign out of your account"
                title="sign out"
              >
                ⎋ sign out
              </button>
            </nav>
          )}
          {leaving && <SignOutDialog onClose={() => setLeaving(false)} />}
          <AnimatePresence>
            {shelf && (
              <Bookshelf
                diaries={diaries}
                currentId={diary.id}
                onPick={(id) => {
                  setShelf(false);
                  onPickDiary(id);
                }}
                onClose={() => setShelf(false)}
                onRemoved={(id) => {
                  const rest = diaries.filter((d) => d.id !== id);
                  if (rest.length) onPickDiary(rest[rest.length - 1].id);
                  else router.replace("/create");
                }}
              />
            )}
            {finding && phase === "open" && (
              <FindPanel
                entries={layout.entries}
                currentPage={currentPage}
                getText={() => writingRef.current?.entries() ?? []}
                moods={moods}
                onJump={(p) => {
                  if (single) setFinding(false);
                  jumpTo(p);
                }}
                onSearchJump={searchJump}
                onClose={() => setFinding(false)}
              />
            )}
          </AnimatePresence>
          {(phase === "closed" || phase === "lifted") && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-[3%] z-40 text-center"
              aria-live="polite"
            >
              <span className="dd-glass inline-block px-4 py-1 font-hand text-xl">
                {phase === "closed" ? "tap your diary" : closureHint}
              </span>
            </div>
          )}
        </Above>

        <div
          className="absolute inset-0 grid place-items-center"
          style={{ perspective: 2200 }}
        >
          {/* Fit-to-screen scale + centring: plain CSS (always applied, even on the first frame). */}
          <div
            ref={stageBox}
            style={{
              position: "absolute",
              left: `calc(50% - ${stageW / 2}px + ${shiftX * scale + dockInset / 2}px)`,
              top: `calc(50% - ${H / 2}px - ${sheetUp ? vp.h / 2 - (SHEET_TOP + sheetRoom / 2) : keysUp ? Math.max(30, vp.h / 2 - (SHEET_TOP + (H * scale) / 2)) : single && phase === "open" ? 30 : 0}px)`,
              width: stageW,
              height: H,
              transform: `scale(${scale})`,
              transformOrigin: "center",
              transition: reduce
                ? undefined
                : "left 1s cubic-bezier(.45,.05,.25,1), top .3s ease, transform .4s ease",
            }}
          >
            {/* The little lift / tilt when you pick the diary up. */}
            <motion.div
              initial={false}
              animate={{
                y:
                  phase === "lifted" || phase === "unclasped" ? -12 / scale : 0,
                rotate: phase === "closed" ? -3.5 : 0,
                scale: phase === "lifted" || phase === "unclasped" ? 1.03 : 1,
              }}
              transition={{
                type: "spring",
                stiffness: 90,
                damping: 18,
                mass: 1,
              }}
              style={{ width: stageW, height: H, transformOrigin: "center" }}
            >
              <Book
                ref={bookRef}
                pages={pages}
                mode={mode}
                scale={scale}
                pos={pos}
                onPosChange={setPos}
                reducedMotion={reduce}
                disabled={phase !== "open" || decorGroup !== null}
                hideLeft={phase !== "open"}
                pageContent={(i) => {
                  if (i === 0 && editingKey === "front") return null;
                  if (i === 0 && !decor.pages.front?.elements.length)
                    return (
                      <button
                        type="button"
                        onClick={openDecorator}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="dd-invite absolute inset-0 grid place-items-center text-center"
                        aria-label="Decorate your front page"
                      >
                        <span className="px-10">
                          <span className="block font-heading text-[22px] text-ink/45">
                            this page is all yours
                          </span>
                          <span className="mt-3 block font-hand text-[22px] text-accent">
                            ✿ tap to decorate ✿
                          </span>
                          <span className="mt-2 block font-hand text-[17px] text-ink/40">
                            stickers, photos, your name, washi…
                          </span>
                        </span>
                      </button>
                    );
                  if (i === 0)
                    return (
                      <button
                        type="button"
                        onClick={openDecorator}
                        onPointerDown={(e) => e.stopPropagation()}
                        className="group absolute inset-0 cursor-pointer text-left"
                        aria-label="Redecorate your front page"
                      >
                        <DecorView elements={decor.pages.front!.elements} />
                        <span className="dd-glass absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 font-hand text-lg opacity-90 transition-opacity group-hover:opacity-100">
                          ✿ tap to keep decorating
                        </span>
                      </button>
                    );
                  const spanEls =
                    i >= 1 && spreadKeyFor(i) !== editingKey
                      ? decor.pages[spreadKeyFor(i)]?.elements
                      : undefined;
                  const spanLayer = spanEls?.length ? (
                    <div
                      className="pointer-events-none absolute top-0"
                      style={{ left: i % 2 === 1 ? 0 : -W, width: 2 * W, height: H }}
                    >
                      <DecorView elements={spanEls} width={2 * W} />
                    </div>
                  ) : null;
                  if (i === 1)
                    return (
                      <>
                        {spanLayer}
                        <ContentsView
                          entries={layout.entries}
                          tabs={tabMarks}
                          onJump={jumpTo}
                        />
                      </>
                    );
                  const own = pageKeyFor(i) === editingKey ? undefined : decor.pages[pageKeyFor(i)]?.elements;
                  const els = own;
                  const text = turning && snapshot && i >= FIRST_WRITING_PAGE;
                  if (!els?.length && !spanLayer && !text) return null;
                  return (
                    <>
                      {spanLayer}
                      {els?.length ? <DecorView elements={els} /> : null}
                      {text ? (
                        <ReadOnlyColumn html={snapshot} pageIndex={i} />
                      ) : null}
                    </>
                  );
                }}
                onTurningChange={(t) => {
                  if (t) setSnapshot(writingRef.current?.html() ?? "");
                  setTurning(t);
                }}
              >
                {(spineX) => (
                  <>
                    {phase === "open" && sync.initial && (
                      <DiaryWriting
                        ref={writingRef}
                        getInitial={takeForEditor}
                        spineX={spineX}
                        visiblePages={visiblePages}
                        scale={scale}
                        hidden={turning || !showsWriting}
                        onChange={sync.save}
                        onCaretPage={onCaretPage}
                        newDayNewPage={resolved.look.newDayNewPage !== false}
                        writingPages={writingPages}
                        onLayout={(l) => {
                          setWritingPages(l.writingPages);
                          // Same layout as before (most keystrokes): don't redraw the whole desk.
                          setLayout((cur) =>
                            JSON.stringify(cur) === JSON.stringify(l) ? cur : l,
                          );
                        }}
                        onType={onType}
                      />
                    )}
                    {night && (
                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: "rgba(255,170,90,.10)",
                          mixBlendMode: "multiply",
                          zIndex: 6,
                        }}
                      />
                    )}
                    {phase === "open" && (
                      <>
                        <StickyTabs
                          tabs={tabMarks}
                          visiblePages={visiblePages}
                          spineX={spineX}
                          single={single}
                          onJump={jumpTo}
                        />
                        <RibbonMarker
                          page={marks.bookmarks.ribbon}
                          visiblePages={visiblePages}
                          spineX={spineX}
                          single={single}
                          scale={scale}
                          onPlace={placeRibbon}
                          onOpen={() =>
                            marks.bookmarks.ribbon !== null &&
                            jumpTo(marks.bookmarks.ribbon)
                          }
                        />
                      </>
                    )}
                    <Cover
                      spineX={spineX}
                      angle={coverAngle}
                      phase={phase}
                      single={single}
                      resolved={resolved}
                      reduce={reduce}
                      onLift={() => setPhase("lifted")}
                      onUnclasp={() => {
                        playClick();
                        setPhase("unclasped");
                      }}
                    />
                  </>
                )}
              </Book>
            </motion.div>
          </div>
        </div>
        <Above>
          {phase === "open" && (
            <Dock
              active={dock}
              onPick={(t) => {
                if (t === "text") setEditorForTools(writingRef.current?.editor() ?? null);
                setDock(t);
              }}
              canNewPage={currentPage >= FIRST_WRITING_PAGE}
              customiseHref={`/create?edit=${diary.id}`}
              onNewPage={() => writingRef.current?.newPage()}
            />
          )}
          {phase === "open" && decorGroup && area && decor.loaded && (
            <Decorator
              key={decorKey}
              group={decorGroup}
              area={area}
              width={spreadOn ? 2 * W : W}
              spread={spreadOn}
              initial={decor.pages[decorKey]?.elements ?? []}
              owner={resolved.look.owner}
              header={
                canSpread ? (
                  <div className="flex flex-wrap items-center gap-1 font-hand text-base" role="group" aria-label="What to decorate">
                    {(
                      [
                        ["left", "◧ left page"],
                        ["right", "right page ◨"],
                        ["spread", "▭▭ full spread"],
                      ] as const
                    ).map(([t, label]) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={tgt === t}
                        onClick={() => setTarget(t)}
                        className={`rounded-full px-3 py-0.5 ${tgt === t ? "bg-ink text-paper" : "ring-1 ring-ink/15 hover:bg-ink/5"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="font-hand text-base text-ink-soft">
                    {decorPage === 0 ? "decorating your front page" : `decorating page ${decorPage + 1}`}
                  </p>
                )
              }
              onSave={(els: DecorEl[]) => decor.save(decorKey, els)}
              onClose={() => setDock(null)}
            />
          )}
          <AnimatePresence>
            {phase === "open" && dock === "text" && (
              <ToolDrawer key="text" title="Text & fonts" onClose={() => setDock(null)}>
                <TextTools editor={editorForTools} />
              </ToolDrawer>
            )}
            {phase === "open" && dock === "bookmarks" && (
              <ToolDrawer key="bookmarks" title="Bookmarks" onClose={() => setDock(null)}>
                <BookmarksPanel
                  tabs={tabMarks}
                  ribbon={marks.bookmarks.ribbon}
                  currentPage={currentPage}
                  onJump={(p) => {
                    if (single) setDock(null);
                    jumpTo(p);
                  }}
                  onSave={saveBookmark}
                  onDelete={(id) =>
                    void marks.write({
                      ...marks.bookmarks,
                      tabs: marks.bookmarks.tabs.filter((t) => t.id !== id),
                    })
                  }
                  onRibbonHere={() => placeRibbon(currentPage)}
                />
              </ToolDrawer>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {letters && <LettersPocket onClose={() => setLetters(false)} />}
            {tearing && (
              <TearOutDialog
                date={tearing.date}
                width={W}
                height={H}
                page={
                  <PaperPage page={pages[tearing.page]} side="right">
                    <ReadOnlyColumn
                      html={tearing.html}
                      pageIndex={tearing.page}
                    />
                  </PaperPage>
                }
                onCancel={() => setTearing(null)}
                onLetGo={async () => {
                  writingRef.current?.removeEntry(tearing.uid);
                  await sync.removeEntry(tearing.uid);
                  setTimeout(() => setTearing(null), 1400);
                }}
              />
            )}
            {support && (
              <SupportCard
                onClose={() => {
                  try {
                    localStorage.setItem(
                      "dd-support-dismissed",
                      new Date().toDateString(),
                    );
                  } catch {}
                  setSupport(false);
                }}
              />
            )}
            {memory && phase === "open" && (
              <OnThisDay
                yearsAgo={memory.yearsAgo}
                snippet={memory.snippet}
                onRead={() => {
                  jumpTo(memory.page);
                  setMemory(null);
                }}
                onDismiss={() => {
                  try {
                    localStorage.setItem(
                      "dd-otd-dismissed",
                      new Date().toDateString(),
                    );
                  } catch {}
                  setMemory(null);
                }}
              />
            )}
          </AnimatePresence>
          {moodAt && (
            <MoodPicker
              x={moodAt.x}
              y={moodAt.y}
              current={moodAt.mood}
              onPick={pickMood}
              onClose={() => setMoodAt(null)}
            />
          )}
        </Above>
      </DeskScene>
    </div>
  );
}

function Cover({
  spineX,
  angle,
  phase,
  single,
  resolved,
  reduce,
  onLift,
  onUnclasp,
}: {
  spineX: number;
  angle: number;
  phase: Phase;
  single: boolean;
  resolved: ResolvedLook;
  reduce: boolean;
  onLift: () => void;
  onUnclasp: () => void;
}) {
  const { W, H } = useGeometry();
  const { look } = resolved;
  const shut = phase === "closed" || phase === "lifted";
  // Once open, the book itself draws the endpaper; the cover just waits (hidden) to close again.
  const parked = phase === "open";
  return (
    <motion.div
      className="absolute top-0"
      style={{
        left: spineX,
        width: W,
        height: H,
        transformOrigin: "0% 50%",
        transformStyle: "preserve-3d",
        zIndex: 30,
        visibility: parked ? "hidden" : "visible",
        pointerEvents: parked ? "none" : "auto",
      }}
      initial={false}
      animate={{
        rotateY: angle,
        opacity:
          single && (phase === "opening" || phase === "closing")
            ? [1, 1, 0.9]
            : 1,
      }}
      transition={
        reduce
          ? { duration: 0.2 }
          : {
              rotateY: {
                duration: OPEN_MS / 1000,
                ease: [0.45, 0.05, 0.25, 1],
              },
            }
      }
    >
      {/* front face */}
      <button
        type="button"
        aria-label={shut ? "Your diary. Tap to pick it up" : "Diary cover"}
        disabled={!shut}
        onClick={() => phase === "closed" && onLift()}
        className="absolute inset-0 cursor-pointer"
        style={{
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
        }}
      >
        <CoverFront
          title={look.title}
          owner={look.owner}
          style={look.cover}
          foil={look.foil}
        />
        {/* lift shadow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 rounded-r-[14px] transition-shadow duration-500"
          style={{
            boxShadow:
              phase === "lifted"
                ? "0 40px 70px -10px rgba(0,0,0,.7)"
                : "0 18px 30px -8px rgba(0,0,0,.6)",
          }}
        />
      </button>

      {/* back face: endpaper */}
      <div
        className="absolute inset-0"
        style={{
          transform: "rotateY(180deg)",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
        }}
      >
        <Endpaper side="left" />
      </div>

      {/* ribbon tail peeking from the bottom */}
      <div
        aria-hidden
        className="absolute"
        style={{
          left: W * 0.62,
          top: H - 6,
          width: 14,
          height: 46,
          background: "var(--ribbon)",
          clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)",
          backfaceVisibility: "hidden",
          transform: "translateZ(-1px)",
        }}
      />

      <ClosureView
        kind={look.closure}
        canUse={phase === "lifted"}
        released={!shut}
        onRelease={onUnclasp}
      />
    </motion.div>
  );
}
