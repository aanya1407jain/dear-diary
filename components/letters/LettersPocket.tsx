"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LetGo } from "@/components/letgo/LetGo";
import { useLetters, type Letter, type LetterBody, type Stamp } from "@/lib/letters/useLetters";
import { playStamp } from "@/lib/sound/sfx";

const WAX = ["#9e1b2f", "#6d1f4a", "#2b4a7a", "#3f6b4a", "#b8862b", "#5a3a6e"];
const STAMPS: Stamp[] = ["heart", "moon", "star", "flower"];

function StampIcon({ stamp, size = 20 }: { stamp: Stamp; size?: number }) {
  const p = {
    heart: "M12 20 C4 13 2 9 5 6 C8 3 11 5 12 7 C13 5 16 3 19 6 C22 9 20 13 12 20 Z",
    moon: "M15 3 A9 9 0 1 0 21 15 A7 7 0 1 1 15 3 Z",
    star: "M12 2 L14.6 9 L22 9.3 L16 14 L18.2 21.5 L12 17.2 L5.8 21.5 L8 14 L2 9.3 L9.4 9 Z",
    flower: "M12 9 A3 3 0 1 1 12 15 A3 3 0 1 1 12 9 M12 2 C14 5 14 7 12 9 C10 7 10 5 12 2 M12 22 C10 19 10 17 12 15 C14 17 14 19 12 22 M2 12 C5 10 7 10 9 12 C7 14 5 14 2 12 M22 12 C19 14 17 14 15 12 C17 10 19 10 22 12",
  }[stamp];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d={p} fill="rgba(0,0,0,.28)" stroke="rgba(255,255,255,.25)" strokeWidth="1" />
    </svg>
  );
}

/** A blob of sealing wax with the stamp pressed in. */
function Wax({ color, stamp, size = 46, cracked }: { color: string; stamp: Stamp; size?: number; cracked?: boolean }) {
  const blob = (
    <span
      className="grid place-items-center"
      style={{
        width: size,
        height: size,
        borderRadius: "48% 52% 46% 54% / 52% 46% 54% 48%",
        background: `radial-gradient(circle at 35% 30%, color-mix(in oklab, ${color} 70%, white), ${color} 45%, color-mix(in oklab, ${color} 70%, black))`,
        boxShadow: "0 3px 6px rgba(0,0,0,.4), inset 0 -3px 5px rgba(0,0,0,.3)",
      }}
    >
      <span className="grid place-items-center rounded-full" style={{ width: size * 0.66, height: size * 0.66, boxShadow: "inset 0 0 0 2px rgba(0,0,0,.18)" }}>
        <StampIcon stamp={stamp} size={size * 0.42} />
      </span>
    </span>
  );
  if (!cracked) return blob;
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      <motion.span className="absolute inset-0" style={{ clipPath: "polygon(0 0, 55% 0, 45% 40%, 58% 60%, 48% 100%, 0 100%)" }} animate={{ x: -8, rotate: -18, y: 6 }}>
        {blob}
      </motion.span>
      <motion.span className="absolute inset-0" style={{ clipPath: "polygon(55% 0, 100% 0, 100% 100%, 48% 100%, 58% 60%, 45% 40%)" }} animate={{ x: 8, rotate: 16, y: 4 }}>
        {blob}
      </motion.span>
    </span>
  );
}

function Envelope({ l, onOpen }: { l: Letter; onOpen: () => void }) {
  return (
    <motion.button
      layout
      onClick={onOpen}
      whileHover={{ y: -4, rotate: -1 }}
      className="relative h-[120px] w-[200px] shrink-0 text-left"
      aria-label={`Letter to ${l.to || "someone"}${l.sealed ? ", sealed" : ", draft"}`}
    >
      <span className="absolute inset-0 rounded-[4px]" style={{ background: "#f3ead6", boxShadow: "0 6px 14px rgba(0,0,0,.35)" }} />
      <span className="absolute inset-x-0 top-0 h-[64px]" style={{ background: "#e8dcc0", clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
      <span className="absolute bottom-3 left-4 right-4 truncate font-hand text-xl text-[#3b2a4a]">to: {l.to || "…"}</span>
      <span className="absolute left-1/2 top-[44px] -translate-x-1/2 -translate-y-1/2">
        {l.sealed ? <Wax color={l.wax} stamp={l.stamp} size={38} /> : <span className="font-hand text-sm text-[#8a5a3c]">draft</span>}
      </span>
    </motion.button>
  );
}

type View = { kind: "pocket" } | { kind: "write"; letter?: Letter } | { kind: "sealing"; body: LetterBody; letter?: Letter } | { kind: "burning"; letter: Letter };

/**
 * The pocket at the back of the diary: letters you'll never send.
 * Write one, seal it with wax, open it again someday, or let it go.
 */
export function LettersPocket({ onClose }: { onClose: () => void }) {
  const { letters, create, save, remove } = useLetters();
  const [view, setView] = useState<View>({ kind: "pocket" });
  const [cracking, setCracking] = useState<string | null>(null);

  const openLetter = (l: Letter) => {
    if (!l.sealed) return setView({ kind: "write", letter: l });
    setCracking(l.id);
    setTimeout(() => {
      setCracking(null);
      setView({ kind: "write", letter: l });
    }, 700);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[65] overflow-y-auto bg-[rgba(14,8,5,.88)] px-4 py-6" role="dialog" aria-label="Unsent letters">
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between font-hand text-xl text-paper/80">
          <span>✉ unsent letters</span>
          <button onClick={onClose} className="hover:text-paper">
            close ×
          </button>
        </div>

        <AnimatePresence mode="wait">
          {view.kind === "pocket" && (
            <motion.div key="pocket" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="relative rounded-b-[18px] rounded-t-md px-5 pb-6 pt-8" style={{ background: "linear-gradient(180deg,#c9a77a,#b48a5a)", boxShadow: "inset 0 8px 16px rgba(0,0,0,.25)" }}>
                <p className="mb-4 font-hand text-lg text-[#3e2a18]">things you wanted to say. they stay here, sealed, just for you.</p>
                <div className="flex flex-wrap gap-4">
                  {letters === undefined && <p className="font-hand text-xl text-[#3e2a18]/70">…</p>}
                  {letters?.map((l) =>
                    cracking === l.id ? (
                      <div key={l.id} className="relative grid h-[120px] w-[200px] place-items-center rounded-[4px] bg-[#f3ead6]">
                        <Wax color={l.wax} stamp={l.stamp} size={38} cracked />
                      </div>
                    ) : (
                      <Envelope key={l.id} l={l} onOpen={() => openLetter(l)} />
                    ),
                  )}
                  <button
                    onClick={() => setView({ kind: "write" })}
                    className="grid h-[120px] w-[200px] place-items-center rounded-[4px] border-2 border-dashed border-[#3e2a18]/40 font-hand text-xl text-[#3e2a18]/80 hover:bg-white/10"
                  >
                    + write a letter
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {view.kind === "write" && (
            <Writer
              key="write"
              letter={view.letter}
              onCancel={() => setView({ kind: "pocket" })}
              onSeal={(body) => setView({ kind: "sealing", body, letter: view.letter })}
              onDraft={async (body) => {
                if (view.letter) await save(view.letter, { ...body, sealed: false });
                else await create({ ...body, sealed: false });
                setView({ kind: "pocket" });
              }}
              onLetGo={view.letter ? () => setView({ kind: "burning", letter: view.letter! }) : undefined}
            />
          )}

          {view.kind === "sealing" && (
            <Sealing
              key="sealing"
              body={view.body}
              onDone={async () => {
                if (view.letter) await save(view.letter, { ...view.body, sealed: true });
                else await create({ ...view.body, sealed: true });
                setView({ kind: "pocket" });
              }}
            />
          )}

          {view.kind === "burning" && (
            <motion.div key="burn" className="grid place-items-center pt-6">
              <LetGo
                mode="burn"
                width={Math.min(520, typeof window !== "undefined" ? window.innerWidth - 32 : 520)}
                height={420}
                onDone={async () => {
                  await remove(view.letter.id);
                  setView({ kind: "pocket" });
                }}
              >
                <LetterPaper to={view.letter.to} body={view.letter.body} readOnly />
              </LetGo>
              <p className="mt-6 font-hand text-xl text-paper/70">letting it go… 🤍</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function LetterPaper({ to, body, readOnly, onTo, onBody }: { to: string; body: string; readOnly?: boolean; onTo?: (v: string) => void; onBody?: (v: string) => void }) {
  return (
    <div
      className="paper h-full w-full rounded-sm px-6 pb-6 pt-5"
      style={{
        backgroundImage:
          "var(--grain), repeating-linear-gradient(to bottom, transparent 0, transparent 31px, var(--rule) 31px, var(--rule) 32px)",
        backgroundPosition: "0 0, 0 14px",
      }}
    >
      <p className="font-hand text-2xl leading-8 text-ink">
        Dear{" "}
        {readOnly ? (
          <span>{to}</span>
        ) : (
          <input className="ink-input inline w-48 text-2xl" value={to} onChange={(e) => onTo?.(e.target.value)} placeholder="…" aria-label="Who is this letter to?" maxLength={40} />
        )}
        ,
      </p>
      {readOnly ? (
        <p className="mt-1 whitespace-pre-wrap font-hand text-[22px] leading-8 text-ink">{body}</p>
      ) : (
        <textarea
          className="mt-1 h-[260px] w-full resize-none bg-transparent font-hand text-[22px] leading-8 text-ink outline-none"
          value={body}
          onChange={(e) => onBody?.(e.target.value)}
          placeholder="say everything you never got to say…"
          aria-label="Your letter"
          autoFocus
        />
      )}
    </div>
  );
}

function Writer({
  letter,
  onCancel,
  onSeal,
  onDraft,
  onLetGo,
}: {
  letter?: Letter;
  onCancel: () => void;
  onSeal: (b: LetterBody) => void;
  onDraft: (b: LetterBody) => void;
  onLetGo?: () => void;
}) {
  const [to, setTo] = useState(letter?.to ?? "");
  const [body, setBody] = useState(letter?.body ?? "");
  const [wax, setWax] = useState(letter?.wax ?? WAX[0]);
  const [stamp, setStamp] = useState<Stamp>(letter?.stamp ?? "heart");
  const make = (): LetterBody => ({ to: to.trim(), body, sealed: false, wax, stamp, writtenAt: letter?.writtenAt ?? new Date().toISOString() });

  return (
    <motion.div initial={{ opacity: 0, y: 20, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0 }}>
      <div className="mx-auto h-[420px] max-w-[520px]">
        <LetterPaper to={to} body={body} onTo={setTo} onBody={setBody} />
      </div>
      <div className="mx-auto mt-4 flex max-w-[520px] flex-wrap items-center gap-3 font-hand text-lg text-paper/80">
        <span>wax</span>
        {WAX.map((c) => (
          <button key={c} aria-label={`wax colour ${c}`} aria-pressed={wax === c} onClick={() => setWax(c)} className={`h-6 w-6 rounded-full ${wax === c ? "ring-2 ring-paper ring-offset-2 ring-offset-black" : ""}`} style={{ background: c }} />
        ))}
        <span className="ml-2">stamp</span>
        {STAMPS.map((s) => (
          <button key={s} aria-label={`${s} stamp`} aria-pressed={stamp === s} onClick={() => setStamp(s)} className={`rounded-full bg-paper/80 p-0.5 ${stamp === s ? "ring-2 ring-paper" : ""}`}>
            <StampIcon stamp={s} />
          </button>
        ))}
      </div>
      <div className="mx-auto mt-4 flex max-w-[520px] flex-wrap items-center justify-between gap-3 font-hand text-xl">
        <button onClick={onCancel} className="text-paper/60 hover:text-paper">
          ← pocket
        </button>
        <div className="flex flex-wrap items-center gap-4">
          {onLetGo && (
            <button onClick={onLetGo} className="text-[#ffb08a] hover:text-[#ffd0b8]">
              🔥 let it go
            </button>
          )}
          <button onClick={() => onDraft(make())} disabled={!body.trim()} className="text-paper/70 hover:text-paper disabled:opacity-40">
            keep as draft
          </button>
          <button onClick={() => onSeal(make())} disabled={!body.trim()} className="rounded-full bg-accent px-4 py-1 text-accent-ink disabled:opacity-40">
            seal it
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/** Fold the letter into its envelope and press the wax. */
function Sealing({ body, onDone }: { body: LetterBody; onDone: () => void }) {
  const [step, setStep] = useState(0);
  return (
    <motion.div className="grid place-items-center pt-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="relative h-[240px]" style={{ perspective: 900, width: "min(360px, calc(100vw - 32px))" }}>
        {/* envelope back */}
        <div className="absolute inset-0 rounded-[6px]" style={{ background: "#f3ead6", boxShadow: "0 12px 30px rgba(0,0,0,.45)" }} />
        {/* the letter sliding in */}
        <motion.div
          className="absolute left-6 right-6 top-6 h-[180px] rounded-sm bg-[var(--paper)] p-4 font-hand text-lg leading-6 text-ink"
          initial={{ y: -180, opacity: 1 }}
          animate={{ y: 30, opacity: 0.9 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
          onAnimationComplete={() => setStep(1)}
        >
          Dear {body.to || "…"},<br />
          <span className="line-clamp-4">{body.body}</span>
        </motion.div>
        {/* front pocket */}
        <div className="absolute inset-x-0 bottom-0 h-[150px] rounded-b-[6px]" style={{ background: "#efe3c8", clipPath: "polygon(0 0, 50% 45%, 100% 0, 100% 100%, 0 100%)" }} />
        {/* flap closing */}
        <motion.div
          className="absolute inset-x-0 top-0 h-[130px]"
          style={{ background: "#e8dcc0", clipPath: "polygon(0 0, 100% 0, 50% 100%)", transformOrigin: "50% 0%", backfaceVisibility: "visible" }}
          initial={{ rotateX: 180 }}
          animate={step >= 1 ? { rotateX: 0 } : { rotateX: 180 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          onAnimationComplete={() => {
            if (step === 1) {
              setStep(2);
              playStamp();
            }
          }}
        />
        {/* wax drop */}
        {step >= 2 && (
          <motion.div
            className="absolute left-1/2 top-[130px] -translate-x-1/2 -translate-y-1/2"
            initial={{ scale: 2.4, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 14 }}
            onAnimationComplete={() => setTimeout(onDone, 700)}
          >
            <Wax color={body.wax} stamp={body.stamp} size={56} />
          </motion.div>
        )}
        <p className="absolute -bottom-12 left-0 right-0 text-center font-hand text-xl text-paper/70">{step >= 2 ? "sealed 🤍" : "folding it up…"}</p>
      </div>
    </motion.div>
  );
}
