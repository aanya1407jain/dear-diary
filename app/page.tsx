import Link from "next/link";

/** Temporary home. The cinematic landing page is Phase 8. */
export default function Home() {
  return (
    <main className="room-grain relative grid min-h-dvh place-items-center overflow-hidden px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[110vmin] w-[110vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--room-glow) 35%, transparent), transparent 70%)" }}
      />
      <div className="relative text-center">
        <p className="font-hand text-2xl text-room-glow/80 -rotate-2">it&apos;s 3am and I can&apos;t sleep…</p>
        <h1 className="mt-2 font-display text-6xl italic leading-none text-paper sm:text-8xl">dear diary</h1>
        <p className="mx-auto mt-5 max-w-sm font-display text-lg text-paper/70">
          A private diary for overthinkers. Nobody can read it. Not even us.
        </p>
        <div className="mt-9 flex items-center justify-center gap-6 font-hand text-2xl">
          <Link href="/signup" className="rounded-[14px_18px_12px_20px] bg-accent px-6 py-2 text-accent-ink shadow-[0_4px_0_rgba(0,0,0,0.3)] transition hover:-translate-y-0.5">
            start writing
          </Link>
          <Link href="/login" className="text-paper/80 underline decoration-wavy underline-offset-4 hover:text-paper">
            log in
          </Link>
        </div>
      </div>
    </main>
  );
}
