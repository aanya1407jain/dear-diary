"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Book, type BookHandle } from "@/components/book/Book";
import { CoverFront, Endpaper, FIRST_WRITING_PAGE, PAGE_H, PAGE_W, type PageModel } from "@/components/book/pages";
import { DiaryWriting, ReadOnlyColumn, type WritingHandle } from "@/components/editor/DiaryWriting";
import { useDiaries } from "@/lib/diaries/useDiaries";
import { docFromEntries, entriesFromDoc, withToday } from "@/lib/editor/doc";
import { playClick, playCreak, playScratch, setSoundEnabled } from "@/lib/sound/sfx";
import { useEntrySync, type Entry } from "@/lib/sync/useEntrySync";
import { useVault } from "@/lib/vault/VaultProvider";
import { DeskScene } from "./DeskScene";

type Phase = "closed" | "lifted" | "unclasped" | "opening" | "open" | "closing";

const W = PAGE_W;
const H = PAGE_H;
const OPEN_MS = 1150;

function useViewport() {
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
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
  for (let i = 0; i < n; i++) pages.push({ kind: "entry", number: FIRST_WRITING_PAGE + 1 + i });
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
  const vault = useVault();
  const diaries = useDiaries();
  const path = usePathname();
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const vp = useViewport();

  const routeOpen = path.startsWith("/diary/");
  const diary = diaries?.find((d) => d.id === params.id) ?? diaries?.[0];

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
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const openedAtEnd = useRef(false);

  const single = vp.w < 768;
  const mode = single ? "single" : "spread";
  const stageW = single ? W : 2 * W;
  const scale = Math.min(
    single ? (vp.w * 0.9) / W : (vp.w * 0.92) / stageW,
    (vp.h * (single ? 0.76 : 0.8)) / H,
    1.35,
  );
  const pos = single ? pageIdx : Math.ceil(pageIdx / 2);
  const setPos = (p: number) => setPageIdx(single ? p : p === 0 ? 0 : 2 * p - 1);
  const visiblePages = single ? [pageIdx] : pos === 0 ? [0] : [2 * pos - 1, 2 * pos];
  const showsWriting = visiblePages.some((p) => p >= FIRST_WRITING_PAGE);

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

  // Edits made on another device show up here (unless you're mid-sentence).
  useEffect(
    () =>
      subscribe((remote: Entry[]) => {
        const ed = writingRef.current?.editor();
        if (!ed || typingRef.current) return;
        const local = entriesFromDoc(ed.getJSON());
        const known = new Set(remote.map((e) => e.uid));
        const merged = withToday([...remote, ...local.filter((e) => !known.has(e.uid))]);
        const head = ed.state.selection.head;
        ed.chain()
          .command(({ tr }) => {
            tr.setMeta("allowDateline", true).setMeta("addToHistory", false);
            return true;
          })
          .setContent(docFromEntries(merged), { emitUpdate: false })
          .run();
        ed.commands.setTextSelection(Math.min(head, ed.state.doc.content.size - 1));
      }),
    [subscribe],
  );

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
    }, 1400);
  }, [penSounds]);

  // When the diary opens, go straight to where you last wrote.
  useEffect(() => {
    if (phase !== "open") {
      openedAtEnd.current = false;
      return;
    }
    if (openedAtEnd.current || !sync.initial) return;
    const t = setTimeout(() => {
      openedAtEnd.current = true;
      setPageIdx(FIRST_WRITING_PAGE + writingPages - 1);
      if (!single) setTimeout(() => writingRef.current?.focusEnd(), 60);
    }, 300);
    return () => clearTimeout(t);
  }, [phase, sync.initial, writingPages, single]);

  // Browser back/forward between /desk and /diary/[id].
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (routeOpen && (phase === "closed" || phase === "lifted")) setPhase("open");
    if (!routeOpen && phase === "open") setPhase("closing");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeOpen]);

  useEffect(() => {
    if (phase === "unclasped") {
      const t = setTimeout(() => {
        playCreak();
        setPhase("opening");
      }, reduce ? 0 : 260);
      return () => clearTimeout(t);
    }
    if (phase === "opening") {
      const t = setTimeout(() => {
        setPhase("open");
        if (diary) router.push(`/diary/${diary.id}`);
      }, reduce ? 50 : OPEN_MS);
      return () => clearTimeout(t);
    }
    if (phase === "closing") {
      const t = setTimeout(() => {
        setPhase("closed");
        setPageIdx(0);
      }, reduce ? 50 : OPEN_MS);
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

  if (!diary) {
    return (
      <DeskScene>
        <div className="grid h-full place-items-center">
          <p className="font-hand text-2xl text-paper/50">finding your diary…</p>
        </div>
      </DeskScene>
    );
  }

  return (
    <DeskScene dim={phase === "open"}>
      {/* chrome */}
      <AnimatePresence>
        {phase === "open" && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-3 font-hand text-lg text-paper/70 sm:px-6 sm:text-xl"
          >
            <button onClick={close} className="rounded px-2 hover:text-paper">
              ← close
            </button>
            <div className="flex items-center gap-1 sm:gap-4">
              <span className="hidden min-w-36 text-right text-base text-paper/50 sm:inline" aria-live="polite">
                {typing ? STATUS_TEXT.writing : STATUS_TEXT[sync.status]}
              </span>
              <button onClick={() => bookRef.current?.prev()} aria-label="Previous page" className="px-2 hover:text-paper">
                ‹
              </button>
              <button onClick={() => bookRef.current?.next()} aria-label="Next page" className="px-2 hover:text-paper">
                ›
              </button>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              <Link href="/settings" className="hover:text-paper">
                settings
              </Link>
              <button onClick={() => vault.lock()} className="hover:text-paper">
                lock
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {(phase === "closed" || phase === "lifted") && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[3%] z-40 text-center font-hand text-xl text-paper/70" aria-live="polite">
          {phase === "closed" ? "tap your diary" : "slide the clasp to open →"}
        </div>
      )}

      <div className="absolute inset-0 grid place-items-center" style={{ perspective: 2200 }}>
        <motion.div
          initial={false}
          animate={{
            x: shiftX * scale,
            y: phase === "lifted" || phase === "unclasped" ? -12 : 0,
            rotate: phase === "closed" ? -3.5 : 0,
            scale: phase === "lifted" || phase === "unclasped" ? scale * 1.03 : scale,
          }}
          transition={{ type: "spring", stiffness: 90, damping: 18, mass: 1 }}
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
            disabled={phase !== "open"}
            hideLeft={phase !== "open"}
            pageContent={(i) => (turning && snapshot ? <ReadOnlyColumn html={snapshot} pageIndex={i} /> : null)}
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
                    initial={sync.initial}
                    spineX={spineX}
                    visiblePages={visiblePages}
                    scale={scale}
                    hidden={turning || !showsWriting}
                    onChange={sync.save}
                    onCaretPage={onCaretPage}
                    onPageCount={setWritingPages}
                    onType={onType}
                  />
                )}
                <Cover
                  spineX={spineX}
                  angle={coverAngle}
                  phase={phase}
                  single={single}
                  title={diary.settings.title}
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
    </DeskScene>
  );
}

function Cover({
  spineX,
  angle,
  phase,
  single,
  title,
  reduce,
  onLift,
  onUnclasp,
}: {
  spineX: number;
  angle: number;
  phase: Phase;
  single: boolean;
  title: string;
  reduce: boolean;
  onLift: () => void;
  onUnclasp: () => void;
}) {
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
      animate={{ rotateY: angle, opacity: single && (phase === "opening" || phase === "closing") ? [1, 1, 0.9] : 1 }}
      transition={reduce ? { duration: 0.2 } : { rotateY: { duration: OPEN_MS / 1000, ease: [0.45, 0.05, 0.25, 1] } }}
    >
      {/* front face */}
      <button
        type="button"
        aria-label={shut ? "Your diary. Tap to pick it up" : "Diary cover"}
        disabled={!shut}
        onClick={() => phase === "closed" && onLift()}
        className="absolute inset-0 cursor-pointer"
        style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
      >
        <CoverFront title={title} />
        {/* lift shadow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 rounded-r-[14px] transition-shadow duration-500"
          style={{ boxShadow: phase === "lifted" ? "0 40px 70px -10px rgba(0,0,0,.7)" : "0 18px 30px -8px rgba(0,0,0,.6)" }}
        />
      </button>

      {/* back face: endpaper */}
      <div className="absolute inset-0" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
        <Endpaper side="left" />
      </div>

      {/* ribbon tail peeking from the bottom */}
      <div
        aria-hidden
        className="absolute"
        style={{ left: W * 0.62, top: H - 6, width: 14, height: 46, background: "var(--ribbon)", clipPath: "polygon(0 0,100% 0,100% 100%,50% 82%,0 100%)", backfaceVisibility: "hidden", transform: "translateZ(-1px)" }}
      />

      <Clasp phase={phase} onUnclasp={onUnclasp} />
    </motion.div>
  );
}

/** Brass clasp on a leather strap. Drag it right (or tap) to undo it. */
function Clasp({ phase, onUnclasp }: { phase: Phase; onUnclasp: () => void }) {
  const released = !(phase === "closed" || phase === "lifted");
  const canUse = phase === "lifted";
  return (
    <motion.button
      type="button"
      aria-label="Undo the clasp"
      disabled={!canUse}
      drag={canUse ? "x" : false}
      dragConstraints={{ left: 0, right: 140 }}
      dragElastic={0.15}
      dragSnapToOrigin={!released}
      onDragEnd={(_, info) => {
        if (info.offset.x > 45) onUnclasp();
      }}
      onClick={() => canUse && onUnclasp()}
      initial={false}
      animate={released ? { x: 120, rotate: 18, opacity: 0 } : { x: 0, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      className={`absolute top-1/2 flex -translate-y-1/2 items-center ${canUse ? "cursor-grab active:cursor-grabbing" : "cursor-default"}`}
      style={{ right: -26, height: 56, width: 120, backfaceVisibility: "hidden", touchAction: "none" }}
    >
      {/* strap */}
      <span
        className="absolute right-0 h-[44px] w-[112px] rounded-l-[22px]"
        style={{
          background: "linear-gradient(180deg, color-mix(in oklab, var(--cover-shade) 85%, white 8%), var(--cover-shade))",
          boxShadow: "0 6px 10px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.08)",
        }}
      >
        <span className="absolute inset-[5px] rounded-l-[18px] border-2 border-dashed" style={{ borderColor: "color-mix(in oklab, var(--cover-accent) 45%, transparent)" }} />
      </span>
      {/* brass snap */}
      <motion.span
        className="relative ml-3 block h-[34px] w-[34px] rounded-full"
        animate={canUse ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={canUse ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" } : {}}
        style={{
          background: "radial-gradient(circle at 35% 30%, #fff1c2, #d9ad55 35%, #8b6320 75%, #5a3f12)",
          boxShadow: "0 3px 5px rgba(0,0,0,.5), inset 0 -2px 3px rgba(0,0,0,.35)",
        }}
      />
    </motion.button>
  );
}
