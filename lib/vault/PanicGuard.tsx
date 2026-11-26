"use client";

import { useEffect, useRef } from "react";
import { useVault } from "./VaultProvider";

const DECOY = "/notes";
const CORNER = 64; // px hot zone in the top-right corner

/**
 * Panic / quick hide. Any of these locks the diary and swaps to a boring
 * to-do list, replacing history so "Back" doesn't return to the diary:
 *   • Esc Esc (within 0.6 s)
 *   • triple-tap anywhere (within 0.6 s)
 *   • double-tap the top-right corner
 */
export function PanicGuard() {
  const { lock } = useVault();
  const escAt = useRef(0);
  const taps = useRef<number[]>([]);
  const cornerAt = useRef(0);

  useEffect(() => {
    const hide = async () => {
      // Vanish instantly, then give the last words a moment to reach the disk (encrypted).
      document.documentElement.style.visibility = "hidden";
      document.title = "Notes";
      await lock();
      window.location.replace(DECOY);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const now = performance.now();
      if (now - escAt.current < 600) void hide();
      escAt.current = now;
    };

    const onPointer = (e: PointerEvent) => {
      const now = performance.now();
      // Taps on buttons, keypads, fields or the writing don't count: typing a PIN
      // quickly or triple-clicking a sentence must never trigger the panic hide.
      const el = e.target as HTMLElement | null;
      const busy = !!el?.closest("button, a, input, textarea, select, label, [contenteditable='true'], [role='toolbar']");
      if (busy) {
        taps.current = [];
      } else {
        taps.current = [...taps.current.filter((t) => now - t < 600), now];
        if (taps.current.length >= 3) return void hide();
      }

      const inCorner = e.clientX > window.innerWidth - CORNER && e.clientY < CORNER;
      if (inCorner) {
        if (now - cornerAt.current < 400) return void hide();
        cornerAt.current = now;
      }
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [lock]);

  return null;
}
