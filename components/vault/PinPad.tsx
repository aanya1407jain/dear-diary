"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useAnimationControls } from "motion/react";

/**
 * A soft, hand-drawn PIN pad. Works with taps and the keyboard.
 * `length` fixed → submits automatically; omitted → 4–6 digits + "done".
 */
export function PinPad({
  length,
  onSubmit,
  busy,
  error,
  label = "PIN",
}: {
  length?: number;
  onSubmit: (pin: string) => void | Promise<void>;
  busy?: boolean;
  /** Changing this value shakes the dots and clears them. */
  error?: string | null;
  label?: string;
}) {
  const [pin, setPinState] = useState("");
  // Mirror in a ref so fast typing never reads a stale value between renders.
  const pinRef = useRef("");
  const lockedRef = useRef(false);
  const setPin = useCallback((v: string) => {
    pinRef.current = v;
    setPinState(v);
  }, []);
  const shake = useAnimationControls();
  const max = length ?? 6;

  const submit = useCallback(
    async (value: string) => {
      if (lockedRef.current) return;
      lockedRef.current = true;
      try {
        await onSubmit(value);
      } finally {
        lockedRef.current = false;
        setPin("");
      }
    },
    [onSubmit, setPin],
  );

  const press = useCallback(
    (d: string) => {
      const cur = pinRef.current;
      if (busy || lockedRef.current || cur.length >= max) return;
      const next = cur + d;
      setPin(next);
      if (length && next.length === length) void submit(next);
    },
    [busy, max, length, submit, setPin],
  );

  const back = useCallback(() => setPin(pinRef.current.slice(0, -1)), [setPin]);

  const done = useCallback(() => {
    if (pinRef.current.length >= 4) void submit(pinRef.current);
  }, [submit]);

  useEffect(() => {
    if (error) void shake.start({ x: [0, -10, 9, -6, 4, 0], transition: { duration: 0.4 } });
  }, [error, shake]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") back();
      else if (e.key === "Enter" && !length) done();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, back, done, length]);

  const slots = length ?? Math.max(4, pin.length);

  return (
    <div className="mx-auto w-full max-w-[17rem]">
      <motion.div
        animate={shake}
        role="status"
        aria-label={`${label}: ${pin.length} digits entered`}
        className="mb-6 flex justify-center gap-4"
      >
        {Array.from({ length: slots }).map((_, i) => (
          <motion.span
            key={i}
            animate={{ scale: i < pin.length ? 1 : 0.55, opacity: i < pin.length ? 1 : 0.35 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="h-4 w-4 rounded-[45%_55%_50%_50%] bg-ink"
          />
        ))}
      </motion.div>

      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Key key={d} onClick={() => press(d)} label={d} />
        ))}
        <Key onClick={back} label="⌫" aria="delete" />
        <Key onClick={() => press("0")} label="0" />
        {length ? (
          <span />
        ) : (
          <Key onClick={done} label="done" disabled={pin.length < 4} />
        )}
      </div>
    </div>
  );
}

function Key({ label, onClick, aria, disabled }: { label: string; onClick: () => void; aria?: string; disabled?: boolean }) {
  return (
    <motion.button
      type="button"
      aria-label={aria ?? label}
      disabled={disabled}
      onClick={onClick}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 600, damping: 20 }}
      className="aspect-square rounded-full border-2 border-ink-soft/35 font-hand text-3xl text-ink transition hover:bg-ink/5 disabled:opacity-30"
    >
      {label}
    </motion.button>
  );
}
