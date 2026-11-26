"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/**
 * A dim room, a warm lamp pool, and one sheet of paper. Every auth screen sits
 * on this so even logging in feels like opening a notebook, not a website.
 */
export function AuthShell({
  title,
  note,
  children,
  footer,
}: {
  title: string;
  /** Handwritten line under the title. */
  note?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <main className="room-grain relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      {/* lamp pool */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[38%] h-[120vmin] w-[120vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--room-glow) 38%, transparent), transparent 72%)",
        }}
      />
      <Link
        href="/"
        className="absolute left-5 top-5 font-display text-lg italic text-paper/70 transition hover:text-paper"
      >
        dear diary
      </Link>

      <motion.section
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40, rotate: -4 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, rotate: -1.2 }}
        transition={{ type: "spring", stiffness: 120, damping: 16, mass: 0.9 }}
        className="paper paper-ruled deckled relative w-full max-w-md px-8 pb-10 pl-16 pt-12 sm:px-12 sm:pl-[4.5rem]"
      >
        {/* washi tape holding the sheet */}
        <span
          aria-hidden
          className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-[3deg] opacity-80"
          style={{
            background:
              "repeating-linear-gradient(45deg, color-mix(in oklab, var(--accent) 55%, white) 0 8px, color-mix(in oklab, var(--accent) 35%, white) 8px 16px)",
          }}
        />
        <h1 className="font-display text-4xl leading-tight text-ink italic">{title}</h1>
        {note && (
          <p className="mt-1 font-hand text-2xl leading-[var(--line-gap)] text-ink-soft">{note}</p>
        )}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-8 font-hand text-xl text-ink-soft">{footer}</div>}
      </motion.section>
    </main>
  );
}

export function InkButton({
  children,
  pending,
  variant = "solid",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  pending?: boolean;
  variant?: "solid" | "ghost";
}) {
  return (
    <motion.button
      whileHover={{ y: -2, rotate: -0.6 }}
      whileTap={{ scale: 0.97, y: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      disabled={pending || props.disabled}
      className={
        variant === "solid"
          ? "w-full rounded-[14px_18px_12px_20px] bg-accent px-5 py-2.5 font-hand text-2xl text-accent-ink shadow-[0_4px_0_rgba(0,0,0,0.25)] disabled:opacity-60"
          : "w-full rounded-[14px_18px_12px_20px] border-2 border-dashed border-ink-soft/50 px-5 py-2 font-hand text-2xl text-ink disabled:opacity-60"
      }
      {...(props as object)}
    >
      {pending ? "just a sec…" : children}
    </motion.button>
  );
}

export function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="font-hand text-lg text-ink-soft">{label}</span>
      <input className="ink-input" {...props} />
    </label>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="font-hand text-xl leading-7 text-[#a2342f]">
      {children}
    </p>
  );
}
