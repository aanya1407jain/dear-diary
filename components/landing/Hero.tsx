"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CoverFront } from "@/components/book/covers";
import { Endpaper } from "@/components/book/pages";
import { LIGHT, SceneProps, SURFACE } from "@/components/desk/scenes";
import { gsap, prefersReducedMotion } from "./motion";

const W = 440;
const H = 624;

/** One side of a paper sheet in the hero book. */
function Leaf({ children, side }: { children: ReactNode; side: "front" | "back" }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: "var(--paper)",
        backgroundImage:
          "var(--grain), repeating-linear-gradient(to bottom, transparent 0, transparent 31px, var(--rule) 31px, var(--rule) 32px)",
        backgroundPosition: "0 0, 0 24px",
        backfaceVisibility: "hidden",
        transform: side === "back" ? "rotateY(180deg)" : undefined,
        boxShadow: side === "front" ? "inset 14px 0 18px -14px rgba(60,40,20,.4)" : "inset -14px 0 18px -14px rgba(60,40,20,.4)",
      }}
    >
      <div className="absolute inset-0 flex flex-col justify-center px-12 text-ink">{children}</div>
    </div>
  );
}

const Feature = ({ kicker, title, note }: { kicker: string; title: string; note: string }) => (
  <>
    <p className="font-heading text-lg text-ink-soft">{kicker}</p>
    <p className="mt-2 font-display text-[44px] italic leading-[1.05]">{title}</p>
    <p className="mt-5 font-hand text-[26px] leading-8 text-ink/80">{note}</p>
  </>
);

/** A sheet that turns over around the spine. */
function Sheet({ front, back, depth, sheetRef }: { front: ReactNode; back: ReactNode; depth: number; sheetRef: (el: HTMLDivElement | null) => void }) {
  return (
    <div ref={sheetRef} className="absolute top-0" style={{ left: W, width: W, height: H, transformOrigin: "0% 50%", transformStyle: "preserve-3d" }}>
      <div className="absolute inset-0" style={{ transform: `translateZ(${depth}px)`, transformStyle: "preserve-3d" }}>
        {front}
        {back}
      </div>
    </div>
  );
}

/**
 * The opening scene: a closed diary on a desk at night, lamp on. Scroll and
 * the cover opens, then the pages turn through what the diary does.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const book = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const sheets = useRef<(HTMLDivElement | null)[]>([]);
  const [scale, setScale] = useState(0.7);
  // Sit the book below the big intro words.
  const narrowTop = "63%";

  useEffect(() => {
    const fit = () =>
      setScale(
        innerWidth < 768
          ? Math.min((innerHeight * 0.5) / H, (innerWidth * 0.78) / W)
          : Math.min((innerHeight * 0.6) / H, (innerWidth * 0.92) / (2 * W)),
      );
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!section.current || !book.current) return;
    const reduce = prefersReducedMotion();
    const narrow = innerWidth < 768;
    const ctx = gsap.context(() => {
      const leaves = sheets.current.filter(Boolean) as HTMLDivElement[];
      if (reduce) {
        // No scroll choreography: show the book open on its first feature.
        gsap.set(book.current, { x: 0 });
        gsap.set(leaves[0], { rotationY: -180 });
        return;
      }
      gsap.set(book.current, { x: -W / 2, rotate: -4 });
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: section.current, start: "top top", end: "+=320%", scrub: 0.8, pin: true, anticipatePin: 1 },
      });
      tl.to(intro.current, { autoAlpha: 0, y: -60, duration: 0.6 }, 0)
        .to(book.current, { rotate: 0, y: -10, duration: 0.5 }, 0)
        .to(book.current, { x: narrow ? -W / 2 : 0, duration: 1 }, 0.4)
        .to(leaves[0], { rotationY: -180, duration: 1.1 }, 0.4);
      leaves.slice(1).forEach((leaf, i) => {
        tl.to(leaf, { rotationY: -180, duration: 1 }, 1.9 + i * 1.15);
      });
      tl.to({}, { duration: 0.6 }); // linger on the last spread
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={section} className="relative h-dvh overflow-hidden" aria-label="Dear Diary">
      {/* the desk at night */}
      <div className="absolute inset-0" style={SURFACE["wood-desk"]} />
      <div className="absolute inset-0" style={{ background: LIGHT["wood-desk"] }} />
      <div className="pointer-events-none absolute inset-0">
        <SceneProps scene="wood-desk" />
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 70% 65% at 45% 50%, transparent 40%, rgba(6,3,1,.7) 80%, rgba(3,1,0,.92) 100%)" }} />

      {/* the diary */}
      <div className="absolute inset-0" style={{ perspective: 2400 }}>
        <div className="absolute" style={{ width: 2 * W * scale, height: H * scale, left: `calc(50% - ${W * scale}px)`, top: `calc(${narrowTop} - ${(H * scale) / 2}px)` }}>
          <div style={{ width: 2 * W, height: H, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
            <div ref={book} className="relative" style={{ width: 2 * W, height: H, transformStyle: "preserve-3d" }}>
              {/* right base page (the cover's back becomes the left page as it opens) */}
              <div className="absolute top-0" style={{ left: W, width: W, height: H, boxShadow: "0 30px 60px -20px rgba(0,0,0,.6)" }}>
                <Leaf side="front">
                  <p className="font-display text-[46px] italic leading-tight">nobody will read this.</p>
                  <p className="mt-4 font-hand text-[28px] leading-8 text-ink/80">not your mummy, not your bhai, not your boyfriend, not your friends. not even us.</p>
                  <Link href="/signup" className="mt-8 self-start rounded-[14px_18px_12px_20px] bg-accent px-6 py-2 font-hand text-3xl text-accent-ink shadow-[0_4px_0_rgba(0,0,0,.25)]">
                    start writing
                  </Link>
                </Leaf>
              </div>
              {/* sheets, last one first (bottom of the stack) */}
              <Sheet
                depth={1}
                sheetRef={(el) => (sheets.current[3] = el)}
                front={<Leaf side="front"><Feature kicker="the pocket at the back" title="letters you'll never send" note="write it, seal it with wax, keep it. or burn it and let it go." /></Leaf>}
                back={<Leaf side="back"><Feature kicker="3 · whenever you're ready" title="dear diary," note="it's okay. you can tell me." /></Leaf>}
              />
              <Sheet
                depth={2}
                sheetRef={(el) => (sheets.current[2] = el)}
                front={<Leaf side="front"><Feature kicker="locked on your phone" title="nobody can read it" note="not us, not anyone. only your passphrase opens it." /></Leaf>}
                back={<Leaf side="back"><Feature kicker="6 themes · 8 covers" title="make it yours" note="stickers, washi, polaroids, your handwriting font." /></Leaf>}
              />
              <Sheet
                depth={3}
                sheetRef={(el) => (sheets.current[1] = el)}
                front={<Leaf side="front"><Feature kicker="for every kind of day" title="say it all" note="the good days, the messy days, the plans and the crushes." /></Leaf>}
                back={<Leaf side="back"><Feature kicker="morning, lunch break, 3am" title="write anytime" note="PIN, and you're on your page. a fresh page whenever you want." /></Leaf>}
              />
              {/* the cover */}
              <Sheet
                depth={4}
                sheetRef={(el) => (sheets.current[0] = el)}
                front={
                  <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
                    <CoverFront title="Dear Diary" style="leather" foil="gold" />
                  </div>
                }
                back={
                  <div className="absolute inset-0" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
                    <Endpaper side="left" />
                  </div>
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* intro words */}
      <div ref={intro} className="pointer-events-none absolute inset-x-0 top-[13%] px-6 text-center sm:top-[10%]">
        <p className="-rotate-2 font-hand text-2xl text-room-glow/90 sm:text-3xl">for every thought, every day…</p>
        <h1 className="mt-1 font-display text-6xl italic leading-[0.9] text-paper sm:text-8xl">dear diary,</h1>
        <p className="mx-auto mt-4 max-w-md font-display text-lg text-paper/75 sm:text-xl">a private diary that feels like the real thing, locked so tight that not even we can read it.</p>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-5 text-center font-hand text-xl text-paper/60">scroll to open ↓</div>
    </section>
  );
}
