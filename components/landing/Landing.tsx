"use client";

import Link from "next/link";
import { useEffect } from "react";
import { InkCursor, Marquee, RevealLines, Sticker } from "./bits";
import { Hero } from "./Hero";
import { ScrollTrigger, useSmoothScroll } from "./motion";
import { Faq, Letters, Overthinkers, Privacy, ThreeAM, Themes } from "./Sections";

const PHRASES_A = ["dear diary…", "today was a good day", "note to self", "nobody will read this", "things I'm grateful for", "it's 3am and I can't sleep"];
const PHRASES_B = ["plans, dreams & rants", "soft day", "little wins", "main character energy (sometimes)", "I'm proud of me", "things I'll never text him"];

/** The public landing page. */
export function Landing() {
  useSmoothScroll();
  // Re-measure scroll positions once fonts (which change text heights) are ready.
  useEffect(() => {
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }, []);

  return (
    <div className="relative overflow-x-clip bg-room text-paper">
      <InkCursor />
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 px-4 pb-6 pt-3 sm:px-8 sm:pt-4"
        style={{ background: "linear-gradient(to bottom, rgba(20,12,8,.82), rgba(20,12,8,.45) 60%, transparent)" }}
      >
        <Link href="/" className="pointer-events-auto whitespace-nowrap font-display text-lg italic text-paper/90 sm:text-xl">
          dear diary
        </Link>
        <nav className="pointer-events-auto flex items-center gap-3 whitespace-nowrap font-hand text-lg sm:gap-4 sm:text-xl">
          <Link href="/login" className="text-paper/80 hover:text-paper">
            log in
          </Link>
          <Link href="/signup" className="rounded-[12px_16px_10px_18px] bg-accent px-4 py-1 text-accent-ink shadow-[0_3px_0_rgba(0,0,0,.3)]">
            start writing
          </Link>
        </nav>
      </header>

      <main>
        <Hero />
        <div className="relative z-10 -my-6">
          <Marquee phrases={PHRASES_A} />
        </div>
        <Overthinkers />
        <div className="relative z-10 -my-6">
          <Marquee phrases={PHRASES_B} reverse tone="ink" />
        </div>
        <ThreeAM />
        <Privacy />
        <Themes />
        <Letters />
        <Faq />

        {/* the last page */}
        <section className="relative overflow-hidden px-6 py-32 text-center sm:py-44" style={{ background: "radial-gradient(ellipse 60% 60% at 50% 40%, rgba(242,184,102,.22), transparent 70%), var(--room)" }}>
          <Sticker src="/stickers/packs/stars/twinkle-cluster.svg" label="twinkling stars sticker" className="left-[8%] top-[14%]" rotate={-10} size={90} />
          <Sticker src="/stickers/packs/bows/classic-bow.svg" label="bow sticker" className="bottom-[12%] right-[10%]" rotate={12} size={84} />
          <RevealLines
            className="mx-auto max-w-3xl font-display text-[clamp(2.6rem,8vw,6rem)] italic leading-[0.98]"
            lines={["your thoughts deserve", "a beautiful place to live."]}
          />
          <p className="mx-auto mt-6 max-w-md font-hand text-2xl text-paper/75">free to start. takes a minute. pick a diary you love, decorate it, and it&apos;s yours.</p>
          <Link
            href="/signup"
            className="mt-10 inline-block rotate-[-1.5deg] rounded-[16px_22px_14px_24px] bg-accent px-9 py-3 font-hand text-4xl text-accent-ink shadow-[0_6px_0_rgba(0,0,0,.35)] transition hover:-translate-y-1"
          >
            start writing tonight
          </Link>
        </section>
      </main>

      <footer className="border-t border-paper/10 px-6 py-10 text-center font-hand text-lg text-paper/50">
        <p>made softly, for everyone who keeps a diary. 🤍</p>
        <p className="mt-2 flex justify-center gap-5">
          <Link href="/privacy" className="hover:text-paper">
            how we keep it private
          </Link>
          <Link href="/login" className="hover:text-paper">
            log in
          </Link>
        </p>
        <p className="mt-4 text-base text-paper/35">
          If you&apos;re struggling, you can talk to someone free, any time: Tele-MANAS 14416.
        </p>
      </footer>
    </div>
  );
}
