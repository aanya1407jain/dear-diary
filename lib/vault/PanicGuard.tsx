"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useVault } from "./VaultProvider";

const DECOY = "/notes";
const CORNER = 64; // px hot zone in the top-right corner
/** Screens with nothing to hide yet: leaving them mid-way only breaks them. */
const OFF = ["/setup", "/unlock", "/recover"];
/** A tap is short and stays put; anything else is a swipe, scroll or hold. */
const TAP_MS = 350;
const TAP_MOVE = 12;

/**
 * Panic / quick hide. Any of these locks the diary and swaps to a boring
 * to-do list, replacing history so "Back" doesn't return to the diary:
 *   • Esc Esc (within 0.6 s)
 *   • triple-tap anywhere (within 0.6 s)
 *   • double-tap the top-right corner
 *
 * Only real one-finger taps count. Phone gestures that put several fingers
 * down at once (three-finger screenshot, pinch) and swipes never trigger it.
 */
export function PanicGuard() {
  const { lock } = useVault();
  const path = usePathname();
  const off = OFF.includes(path);
  const escAt = useRef(0);
  const taps = useRef<number[]>([]);
  const cornerAt = useRef(0);

  useEffect(() => {
    if (off) return;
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

    const fingers = new Set<number>();
    let multi = false;
    let start: { x: number; y: number; t: number; busy: boolean } | null = null;
    const forget = () => {
      taps.current = [];
      cornerAt.current = 0;
    };

    const onDown = (e: PointerEvent) => {
      fingers.add(e.pointerId);
      if (!e.isPrimary || fingers.size > 1) {
        // A second finger landed: this is a gesture, not a tap.
        multi = true;
        start = null;
        forget();
        return;
      }
      multi = false;
      // Taps on buttons, keypads, fields or the writing don't count: typing a PIN
      // quickly or triple-clicking a sentence must never trigger the panic hide.
      const el = e.target as HTMLElement | null;
      const busy = !!el?.closest("button, a, input, textarea, select, label, [contenteditable='true'], [role='toolbar']");
      start = { x: e.clientX, y: e.clientY, t: performance.now(), busy };
    };

    const onUp = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      const s = start;
      if (!e.isPrimary) return;
      start = null;
      if (!s || multi) return;
      const now = performance.now();
      const moved = Math.hypot(e.clientX - s.x, e.clientY - s.y);
      if (moved > TAP_MOVE || now - s.t > TAP_MS) return forget();

      if (s.busy) {
        taps.current = [];
      } else {
        taps.current = [...taps.current.filter((t) => now - t < 600), now];
        if (taps.current.length >= 3) return void hide();
      }

      const inCorner = s.x > window.innerWidth - CORNER && s.y < CORNER;
      if (inCorner) {
        if (now - cornerAt.current < 400) return void hide();
        cornerAt.current = now;
      }
    };

    // The browser took the touch over (scrolling, a system gesture).
    const onCancel = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      start = null;
      forget();
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onCancel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [lock, off]);

  return null;
}
