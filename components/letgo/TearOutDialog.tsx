"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { LetGo, type LetGoMode } from "./LetGo";

const nice = (iso: string) => new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${iso}T12:00:00`));

/**
 * For venting you don't want to keep. A gentle check first (this really is
 * forever), then the page is torn out and crumpled, or burned to ash.
 */
export function TearOutDialog({
  date,
  page,
  width,
  height,
  onLetGo,
  onCancel,
}: {
  date: string;
  /** The page as it looks now (paper + words), for the animation. */
  page: ReactNode;
  width: number;
  height: number;
  onLetGo: () => Promise<void>;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<LetGoMode | null>(null);
  const [done, setDone] = useState(false);
  const fit = typeof window === "undefined" ? 0.6 : Math.min((window.innerWidth - 32) / width, (window.innerHeight * 0.62) / height, 1);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[66] grid place-items-center bg-[rgba(10,6,3,.86)] px-4" role="dialog" aria-label="Let this page go">
      {!mode && (
        <div className="paper deckled max-w-sm px-7 py-7 text-center">
          <p className="font-display text-2xl italic text-ink">Let it go?</p>
          <p className="mt-3 font-hand text-xl leading-7 text-ink">
            This will remove everything you wrote on <b>{nice(date)}</b>. It&apos;s forever. Nobody can bring it back, not even you.
          </p>
          <p className="mt-2 font-hand text-lg text-ink-soft">sometimes that&apos;s exactly what it needs 🤍</p>
          <div className="mt-6 grid gap-2 font-hand text-xl">
            <button onClick={() => setMode("tear")} className="rounded-full bg-ink px-4 py-1.5 text-paper">
              tear it out
            </button>
            <button onClick={() => setMode("burn")} className="rounded-full bg-[#a2342f] px-4 py-1.5 text-white">
              burn it
            </button>
            <button onClick={onCancel} className="px-4 py-1 text-ink-soft hover:text-ink">
              keep it
            </button>
          </div>
        </div>
      )}
      {mode && !done && (
        <div style={{ width: width * fit, height: height * fit }}>
          <div style={{ width, height, transform: `scale(${fit})`, transformOrigin: "0 0" }}>
            <LetGo
              mode={mode}
              width={width}
              height={height}
              onDone={async () => {
                setDone(true);
                await onLetGo();
              }}
            >
              {page}
            </LetGo>
          </div>
        </div>
      )}
      {done && <p className="font-hand text-2xl text-paper/70">gone. you did good. 🤍</p>}
    </motion.div>
  );
}
