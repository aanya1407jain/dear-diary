"use client";

import { useEffect, useRef, useState } from "react";
import { CoverFront } from "@/components/book/covers";
import { THEME_COVER } from "@/lib/diaries/look";
import { themes, themeVars, type ThemeId } from "@/themes";
import { RevealLines, Sticker } from "./bits";
import { gsap, prefersReducedMotion, ScrollTrigger } from "./motion";

const S = (pack: string, name: string) => `/stickers/packs/${pack}/${name}.svg`;

// ───────────────── for every kind of day ─────────────────

export function Overthinkers() {
  return (
    <section className="relative overflow-hidden bg-paper px-6 py-28 text-ink sm:py-40" style={{ backgroundImage: "var(--grain)" }}>
      <Sticker src={S("hearts", "puffy-heart")} label="puffy heart sticker" className="right-[4%] top-[4%] sm:left-[4%] sm:right-auto sm:top-[8%]" rotate={-12} size={72} />
      <Sticker src={S("butterflies", "pastel-butterfly")} label="butterfly sticker" className="right-[6%] top-[14%] hidden sm:block" rotate={10} size={104} />
      <Sticker src={S("moons", "sleepy-moon")} label="sleepy moon sticker" className="bottom-[10%] left-[10%] hidden sm:block" rotate={-6} size={96} />
      <Sticker src={S("cherries", "smiley-cherries")} label="cherries sticker" className="bottom-[6%] right-[12%]" rotate={14} size={82} />
      <div className="mx-auto max-w-4xl">
        <p className="font-hand text-2xl text-accent">for every kind of day</p>
        <RevealLines
          className="mt-4 font-display text-[clamp(1.9rem,8.5vw,5.6rem)] leading-[1.02]"
          lines={[
            "the good days",
            <span key="b" className="italic">you want to remember,</span>,
            "the messy ones",
            <span key="d" className="italic">you need to let out,</span>,
            "the plans, the crushes,",
            <span key="f">
              <span className="italic">the little wins</span>
              <span className="ml-4 inline-block -rotate-3 font-hand text-[0.45em] text-accent">(yaar, all of it.)</span>
            </span>,
          ]}
        />
        <p className="mt-10 max-w-xl font-hand text-[26px] leading-9 text-ink/80">
          A real-feeling diary for all of it. Pick one you love, decorate the front page, and write on paper that turns and ink that settles. Only you can ever open it.
        </p>
      </div>
    </section>
  );
}

// ───────────────── 3am ─────────────────

export function ThreeAM() {
  const ref = useRef<HTMLElement>(null);
  const [time, setTime] = useState("2:59");
  useEffect(() => {
    if (!ref.current) return;
    const reduce = prefersReducedMotion();
    const ctx = gsap.context(() => {
      if (reduce) return;
      ScrollTrigger.create({ trigger: ref.current, start: "top 55%", onEnter: () => setTime("3:00"), onLeaveBack: () => setTime("2:59") });
      gsap.fromTo("[data-ink]", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "none", scrollTrigger: { trigger: "[data-ink]", start: "top 80%", end: "top 35%", scrub: 0.6 } });
      gsap.fromTo("[data-lamp]", { opacity: 0.2, scale: 0.8 }, { opacity: 1, scale: 1, scrollTrigger: { trigger: ref.current, start: "top 70%", end: "top 20%", scrub: true } });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={ref} className="relative overflow-hidden bg-[#0b0705] px-6 py-28 text-paper sm:py-40">
      <div data-lamp aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-[90vmin] w-[90vmin] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(255,180,100,.28), rgba(255,150,70,.08) 55%, transparent 75%)" }} />
      <div className="relative mx-auto grid max-w-5xl items-center gap-14 md:grid-cols-2">
        <div>
          <p className="font-hand text-2xl text-room-glow">and when it&apos;s late…</p>
          <p className="mt-2 font-display text-[clamp(5rem,16vw,10rem)] leading-none tabular-nums" aria-label={`the clock says ${time}`}>
            {time}
            <span className="ml-2 align-top font-hand text-3xl text-paper/50">am</span>
          </p>
          <p data-ink className="mt-6 font-hand text-[clamp(1.6rem,4vw,2.4rem)] leading-tight text-[#f2d6a8]">
            it&apos;s 3am and I can&apos;t sleep, so hi diary 🤍
          </p>
        </div>
        <ul className="space-y-5 font-display text-xl text-paper/85">
          <li>
            <span className="font-hand text-2xl text-room-glow">the room goes dark.</span> A warm lamp falls on your page, and the buttons fade away.
          </li>
          <li>
            <span className="font-hand text-2xl text-room-glow">PIN, and you&apos;re in.</span> Straight to your last page in under two seconds.
          </li>
          <li>
            <span className="font-hand text-2xl text-room-glow">rain on the window,</span> a soft fan, or slow lo-fi, if you want company.
          </li>
          <li>
            <span className="font-hand text-2xl text-room-glow">Esc Esc.</span> Someone walks in? It instantly turns into a boring to-do list.
          </li>
        </ul>
      </div>
    </section>
  );
}

// ───────────────── nobody can read it ─────────────────

const SECRET = "I think I still love him.";
const GLYPHS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=";

export function Privacy() {
  const ref = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    if (prefersReducedMotion()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setP(1);
      return;
    }
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: "top top",
      end: "+=140%",
      pin: true,
      scrub: true,
      onUpdate: (s) => setP(s.progress),
    });
    return () => st.kill();
  }, []);
  // Scramble the secret progressively into "ciphertext" as you scroll.
  const n = Math.round(Math.min(1, p * 1.6) * SECRET.length);
  const scrambled = SECRET.split("")
    .map((c, i) => (i < n ? GLYPHS[(i * 31 + c.charCodeAt(0) * 7) % GLYPHS.length] : c))
    .join("");
  const locked = p > 0.62;

  return (
    <section ref={ref} className="relative grid min-h-dvh items-center overflow-hidden bg-[#141019] px-6 py-20 text-paper">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1fr_1.1fr]">
        <div className="text-center">
          {/* padlock */}
          <svg className="mx-auto" width="150" height="190" viewBox="0 0 150 190" aria-hidden>
            <path
              d="M38 86 V56 a37 37 0 0 1 74 0 V86"
              fill="none"
              stroke="#c9cbd6"
              strokeWidth="14"
              strokeLinecap="round"
              style={{ transform: `translateY(${locked ? 0 : -26}px)`, transition: "transform .5s cubic-bezier(.3,1.6,.5,1)" }}
            />
            <rect x="14" y="82" width="122" height="98" rx="22" fill="url(#lockg)" />
            <defs>
              <radialGradient id="lockg" cx="35%" cy="30%">
                <stop offset="0%" stopColor="#fff1c2" />
                <stop offset="45%" stopColor="#d9ad55" />
                <stop offset="100%" stopColor="#6b4b14" />
              </radialGradient>
            </defs>
            <circle cx="75" cy="124" r="11" fill="#3a2a10" />
            <rect x="71" y="128" width="8" height="24" rx="4" fill="#3a2a10" />
          </svg>
          <p className="mt-6 font-mono text-[clamp(1rem,2.6vw,1.4rem)] tracking-wide" style={{ color: locked ? "#9ff3ff" : "#f2d6a8", fontFamily: locked ? "ui-monospace, monospace" : "var(--font-caveat)" }} aria-label={locked ? "encrypted text" : SECRET}>
            {scrambled}
          </p>
          <p className="mt-2 font-hand text-lg text-paper/50">{locked ? "what we see on our servers" : "what you write"}</p>
        </div>
        <div>
          <h2 className="font-display text-[clamp(2.4rem,6vw,4.4rem)] italic leading-[1.02]">Nobody can read it. Not even us.</h2>
          <ol className="mt-8 space-y-5 font-display text-lg text-paper/85">
            <li>
              <span className="font-hand text-2xl text-[#f6b8c8]">1. a passphrase only you know.</span> It never leaves your phone. We can&apos;t see it, reset it, or guess it.
            </li>
            <li>
              <span className="font-hand text-2xl text-[#f6b8c8]">2. locked before it leaves.</span> Every word, sticker and photo is encrypted on your device first.
            </li>
            <li>
              <span className="font-hand text-2xl text-[#f6b8c8]">3. we only ever hold the scramble.</span> Not mummy, not your bhai, not your boyfriend, not your friends, not a hacker, not us.
            </li>
          </ol>
          <p className="mt-8 font-hand text-xl leading-7 text-paper/60">
            the honest bit: if you forget your passphrase <em>and</em> lose your 24 spare-key words, nobody can open it again. that&apos;s the price of nobody else being able to either.
          </p>
        </div>
      </div>
    </section>
  );
}

// ───────────────── make it yours ─────────────────

export function Themes() {
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current || !track.current || prefersReducedMotion()) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const distance = () => track.current!.scrollWidth - window.innerWidth + 64;
      gsap.to(track.current, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top top", end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      });
    });
    return () => mm.revert();
  }, []);
  const ids = Object.keys(themes) as ThemeId[];
  return (
    <section ref={ref} className="relative overflow-hidden bg-paper py-24 text-ink md:flex md:min-h-dvh md:flex-col md:justify-center" style={{ backgroundImage: "var(--grain)" }}>
      <div className="px-6 md:px-16">
        <p className="font-hand text-2xl text-accent">make it yours</p>
        <h2 className="mt-1 font-display text-[clamp(2.4rem,6vw,4.4rem)] italic leading-none">pick a diary you love.</h2>
        <p className="mt-3 max-w-lg font-hand text-xl text-ink/70">coquette lace, gingham, cherries, starry night, leather, denim and more. then decorate the front page with your own photos, stickers and washi.</p>
      </div>
      <div ref={track} className="mt-12 flex snap-x snap-mandatory gap-8 overflow-x-auto px-6 pb-6 md:w-max md:overflow-visible md:px-16">
        {ids.map((id, i) => {
          const t = themes[id];
          return (
            <figure key={id} className="w-[240px] shrink-0 snap-center md:w-[300px]" style={{ rotate: `${(i % 3) - 1}deg` }}>
              <div className="relative overflow-hidden rounded-xl p-6" style={{ background: t.colors.room, ...themeVars(t) }}>
                <div className="mx-auto" style={{ width: 440 * 0.42, height: 624 * 0.42 }}>
                  <div style={{ width: 440, height: 624, transform: "scale(.42)", transformOrigin: "0 0", position: "relative", boxShadow: "0 20px 40px rgba(0,0,0,.5)" }}>
                    <CoverFront title="Dear Diary" style={THEME_COVER[id]} foil={id === "scrapbook-kraft" ? "emboss" : id === "floral-garden" ? "rose" : id === "pastel-dream" || id === "y2k-glitter" ? "silver" : "gold"} />
                  </div>
                </div>
              </div>
              <figcaption className="mt-4">
                <p className="font-display text-2xl italic">{t.name}</p>
                <p className="font-hand text-lg leading-6 text-ink/70">{t.tagline}</p>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

// ───────────────── unsent letters ─────────────────

export function Letters() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: "top 65%", end: "center 50%", scrub: 0.8 } });
      tl.fromTo("[data-letter]", { y: -160, rotate: -6 }, { y: 40, rotate: 0 })
        .fromTo("[data-flap]", { rotateX: 180 }, { rotateX: 0 }, ">-0.1")
        .fromTo("[data-wax]", { scale: 2.6, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: 0, ease: "back.out(2)" });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={ref} className="relative overflow-hidden bg-[#2a1a10] px-6 py-28 text-paper sm:py-40" style={{ backgroundImage: SURFACE_WOOD }}>
      <div className="mx-auto grid max-w-5xl items-center gap-16 md:grid-cols-2">
        <div className="relative mx-auto h-[230px] w-[min(340px,86vw)]" style={{ perspective: 900 }}>
          <div className="absolute inset-0 rounded-md" style={{ background: "#f3ead6", boxShadow: "0 16px 34px rgba(0,0,0,.5)" }} />
          <div data-letter className="absolute left-6 right-6 top-4 h-[170px] rounded-sm px-4 py-3 font-hand text-xl leading-6 text-ink" style={{ background: "var(--paper)" }}>
            Dear Nani,
            <br />I still make your adrak chai on Sundays. It never tastes the same…
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[140px] rounded-b-md" style={{ background: "#efe3c8", clipPath: "polygon(0 0, 50% 45%, 100% 0, 100% 100%, 0 100%)" }} />
          <div data-flap className="absolute inset-x-0 top-0 h-[124px]" style={{ background: "#e8dcc0", clipPath: "polygon(0 0, 100% 0, 50% 100%)", transformOrigin: "50% 0" }} />
          <div data-wax className="absolute left-1/2 top-[124px] -ml-7 -mt-7 grid h-14 w-14 place-items-center" style={{ borderRadius: "48% 52% 46% 54%", background: "radial-gradient(circle at 35% 30%, #d0566a, #9e1b2f 45%, #5a0f1b)", boxShadow: "0 3px 6px rgba(0,0,0,.45)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <path d="M12 20 C4 13 2 9 5 6 C8 3 11 5 12 7 C13 5 16 3 19 6 C22 9 20 13 12 20 Z" fill="rgba(0,0,0,.3)" />
            </svg>
          </div>
        </div>
        <div>
          <p className="font-hand text-2xl text-room-glow">unsent letters</p>
          <h2 className="mt-1 font-display text-[clamp(2.2rem,5.5vw,4rem)] italic leading-[1.05]">to the people you can&apos;t (or won&apos;t) text.</h2>
          <p className="mt-6 font-hand text-[24px] leading-8 text-paper/80">
            write the letter. seal it with wax. keep it in the pocket at the back of your diary. open it someday, or burn it and let it go. 🔥
          </p>
        </div>
      </div>
    </section>
  );
}

const SURFACE_WOOD =
  "linear-gradient(180deg, rgba(20,10,5,.55), rgba(20,10,5,.75)), repeating-linear-gradient(180deg, rgba(0,0,0,.25) 0 2px, transparent 2px 120px)";

// ───────────────── FAQ ─────────────────

const FAQ: [string, string][] = [
  ["Can my family (or you) read my diary?", "No. Your words are locked on your phone with a passphrase only you know, before they're uploaded. We store scrambled data we have no key for. Not your family, not us, not anyone."],
  ["What if I forget my passphrase?", "Use your 24 spare-key words (we show them once when you start). If you lose both, the diary can't be opened by anyone, including us. That's what makes it truly private."],
  ["Someone just walked in!", "Press Esc twice, triple-tap empty space, or double-tap the top-right corner. It locks and turns into a plain to-do list instantly."],
  ["Does it work offline?", "Yes. Write on the metro, in a dead zone, wherever. Your words are kept locked on your phone and sync when you're back online."],
  ["Will it ever read my entries or show me ads?", "Never. No ads, no tracking on your diary, nothing scans what you write, ever. We literally can't."],
  ["Can I make it look like mine?", "Six themes, eight covers, paper, ink colours, handwriting fonts, stickers, washi tape, polaroids, doodles. Go full Pinterest."],
];

export function Faq() {
  return (
    <section className="bg-paper px-6 py-24 text-ink" style={{ backgroundImage: "var(--grain)" }}>
      <div className="mx-auto max-w-3xl">
        <p className="font-hand text-2xl text-accent">questions, softly answered</p>
        <h2 className="mt-1 font-display text-[clamp(2.2rem,5vw,3.6rem)] italic">FAQ</h2>
        <div className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl">
                {q}
                <span className="font-hand text-3xl text-accent transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 font-hand text-[22px] leading-8 text-ink/80">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
