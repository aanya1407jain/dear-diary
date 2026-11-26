"use client";

import { motion } from "motion/react";
import { MOODS } from "@/lib/mood";

/** Pick how the day felt. Shows next to the date as a little sticker. */
export function MoodPicker({ x, y, current, onPick, onClose }: { x: number; y: number; current?: string | null; onPick: (mood: string | null) => void; onClose: () => void }) {
  const left = typeof window === "undefined" ? x : Math.max(8, Math.min(x, window.innerWidth - 268));
  const top = typeof window === "undefined" ? y : Math.min(y + 6, window.innerHeight - 170);
  return (
    <>
      <div className="fixed inset-0 z-[61]" onClick={onClose} aria-hidden />
      <motion.div
        initial={{ opacity: 0, y: -6, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="paper fixed z-[62] w-[260px] rounded-xl p-3"
        style={{ left, top }}
        role="dialog"
        aria-label="How did today feel?"
      >
        <p className="mb-2 font-hand text-lg text-ink">how did today feel?</p>
        <div className="grid grid-cols-5 gap-1">
          {MOODS.map((m) => (
            <button
              key={m.id}
              onClick={() => onPick(m.id)}
              aria-label={m.label}
              aria-pressed={current === m.id}
              title={m.label}
              className={`grid aspect-square place-items-center rounded-lg text-2xl transition hover:scale-110 ${current === m.id ? "bg-accent/25 ring-2 ring-accent" : ""}`}
            >
              {m.e}
            </button>
          ))}
        </div>
        {current && (
          <button onClick={() => onPick(null)} className="mt-2 font-hand text-base text-ink-soft underline underline-offset-4">
            remove sticker
          </button>
        )}
      </motion.div>
    </>
  );
}

/**
 * Offered (never forced) after several heavy days you marked yourself.
 * Nothing is sent anywhere; this card is decided on your device.
 */
export function SupportCard({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ type: "spring", stiffness: 200, damping: 24 }}
      className="paper fixed inset-x-3 bottom-3 z-[63] mx-auto max-w-md rounded-xl px-6 py-5 sm:bottom-6"
      role="dialog"
      aria-label="A little support, if you want it"
    >
      <p className="font-display text-xl italic text-ink">a few heavy days in a row</p>
      <p className="mt-2 font-hand text-lg leading-6 text-ink">
        That sounds like a lot to carry. You don&apos;t have to carry it alone. If talking to someone would help, these are free and private:
      </p>
      <ul className="mt-3 space-y-2 font-hand text-lg text-ink">
        <li>
          <b>Tele-MANAS</b> (Govt. of India, 24×7, many languages):{" "}
          <a className="underline decoration-wavy underline-offset-4" href="tel:14416">
            14416
          </a>{" "}
          or{" "}
          <a className="underline underline-offset-4" href="tel:18008914416">
            1-800-891-4416
          </a>
        </li>
        <li>
          <b>iCALL</b> (TISS, trained counsellors, Mon–Sat 10am–8pm):{" "}
          <a className="underline decoration-wavy underline-offset-4" href="tel:+919152987821">
            9152987821
          </a>
        </li>
      </ul>
      <p className="mt-3 font-hand text-base leading-5 text-ink-soft">
        If you&apos;re in danger right now, please call 112. This card only appears because of the mood stickers you picked. Your words are never read.
      </p>
      <div className="mt-4 text-right">
        <button onClick={onClose} className="rounded-full bg-ink px-4 py-1 font-hand text-lg text-paper">
          not now 🤍
        </button>
      </div>
    </motion.div>
  );
}

/** "A year ago you wrote…", a folded note that opens if you want it to. */
export function OnThisDay({ yearsAgo, snippet, onRead, onDismiss }: { yearsAgo: number; snippet: string; onRead: () => void; onDismiss: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, rotate: -6, y: 30 }}
      animate={{ opacity: 1, rotate: -2, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-4 left-4 z-[58] w-[280px]"
      style={{ perspective: 800 }}
      role="dialog"
      aria-label="On this day"
    >
      <motion.div
        initial={{ rotateX: -80 }}
        animate={{ rotateX: 0 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 120, damping: 14 }}
        className="paper rounded-sm px-5 py-4"
        style={{ transformOrigin: "50% 0%" }}
      >
        <p className="font-heading text-lg text-ink">{yearsAgo === 1 ? "a year ago" : `${yearsAgo} years ago`} you wrote…</p>
        <p className="mt-1 line-clamp-3 font-hand text-lg leading-6 text-ink-soft">“{snippet}”</p>
        <div className="mt-3 flex justify-between font-hand text-lg">
          <button onClick={onDismiss} className="text-ink-soft hover:text-ink">
            I&apos;m not in the mood
          </button>
          <button onClick={onRead} className="text-accent underline decoration-wavy underline-offset-4">
            read it
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
