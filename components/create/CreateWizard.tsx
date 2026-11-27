"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { rememberCurrentDiary } from "@/components/desk/DeskRoom";
import { SIZE_LABEL, type DiarySize } from "@/lib/book/geometry";
import {
  COVER_LABEL,
  FONT_LABEL,
  INKS,
  lookFromTheme,
  resolveLook,
  TINTS,
  type CoverStyle,
  type DiaryLook,
  type Edge,
  type Foil,
  type InkColor,
  type PaperTint,
} from "@/lib/diaries/look";
import { useDiaries, useDiaryActions } from "@/lib/diaries/useDiaries";
import { fontVar, themes, type FontKey } from "@/themes";
import { Book3D } from "./Book3D";
import { CoverFront } from "@/components/book/covers";
import { DESIGNS } from "@/lib/diaries/designs";
import { applyPreset, PRESETS } from "@/lib/diaries/presets";
import { ClosurePicker, CoverStylePicker, PaperPicker, PresetRow, RibbonPicker } from "./Pickers";

const STEPS = ["vibe", "cover", "size", "paper", "ink", "ribbon"] as const;
type Step = (typeof STEPS)[number];
const STEP_LABEL: Record<Step, string> = {
  vibe: "design",
  cover: "cover",
  size: "size",
  paper: "paper",
  ink: "ink",
  ribbon: "ribbon & closure",
};

const COVER_COLORS = ["#6b3f24", "#8e1f2b", "#1f3a2e", "#2b2f5a", "#c9b3f0", "#f4b6c8", "#e7b9a8", "#b48a5a", "#3d2a4a", "#e9e2d3", "#7f9b84", "#1c1c22"];
const RIBBONS = ["#8e1f2b", "#f7a8c8", "#6d1f2a", "#6f8f5a", "#7ee8fa", "#c9b48f", "#3b2a4a", "#f2c14e"];

function useStudioVars() {
  // The wizard room borrows the chosen theme's colours (see the preview).
  return {};
}

export function CreateWizard() {
  const router = useRouter();
  const search = useSearchParams();
  const editId = search.get("edit");
  const diaries = useDiaries();
  const { create, update } = useDiaryActions();
  const editing = editId ? diaries?.find((d) => d.id === editId) : undefined;

  const [look, setLook] = useState<DiaryLook>(() => lookFromTheme("vintage-leather"));
  const [step, setStep] = useState<Step>("vibe");
  const [designId, setDesignId] = useState<string>("vintage");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadedEdit, setLoadedEdit] = useState(false);
  void useStudioVars;

  // Editing: start from the diary's current look.
  useEffect(() => {
    if (editing && !loadedEdit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLook({ ...editing.settings });
      setLoadedEdit(true);
      setStep("cover");
    }
  }, [editing, loadedEdit]);

  const resolved = useMemo(() => resolveLook(look), [look]);
  const set = <K extends keyof DiaryLook>(k: K, v: DiaryLook[K]) => setLook((l) => ({ ...l, [k]: v }));
  const idx = STEPS.indexOf(step);

  const [previewH, setPreviewH] = useState(360);
  useEffect(() => {
    const on = () => setPreviewH(Math.max(220, Math.min(window.innerWidth < 768 ? window.innerHeight * 0.32 : window.innerHeight * 0.62, 520)));
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const res = await update(editing, look);
        if (res.status === "conflict") throw new Error("conflict");
        rememberCurrentDiary(editing.id);
      } else {
        const last = diaries?.length ? diaries[diaries.length - 1].orderKey : null;
        const id = await create(look, last);
        rememberCurrentDiary(id);
      }
      router.push("/desk");
    } catch {
      setSaving(false);
      setError("Couldn't save. Check your connection and try again.");
    }
  };

  return (
    <main className="room-grain relative min-h-dvh overflow-x-hidden" style={{ ...resolved.vars, background: "var(--room)" }}>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background: "radial-gradient(ellipse 60% 55% at 30% 40%, color-mix(in oklab, var(--room-glow) 24%, transparent), transparent 70%)",
        }}
      />
      <div className="relative mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[1fr_minmax(360px,460px)] md:items-start md:py-6">
        <section className="sticky top-0 z-10 -mx-4 bg-[var(--room)]/80 px-4 pb-3 pt-2 backdrop-blur-sm md:top-6 md:m-0 md:bg-transparent md:p-0 md:backdrop-blur-0">
          <div className="flex items-center justify-between font-hand text-lg text-paper/70">
            <Link href="/desk" className="hover:text-paper">
              ← desk
            </Link>
            <span>{editing ? "customise your diary" : "make your diary"}</span>
          </div>
          <div className="mt-2 grid place-items-center">
            <Book3D resolved={resolved} height={previewH} />
          </div>
          <p className="mt-2 text-center font-hand text-base text-paper/50">drag to turn it ↻</p>
        </section>

        <section className="paper deckled relative flex flex-col px-5 pt-6 sm:px-7 md:sticky md:top-6 md:max-h-[calc(100dvh-3rem)]">
          <div className="shrink-0 space-y-2 border-b border-dashed border-ink/15 pb-2">
            {/* step tabs, like sticky notes */}
            <nav aria-label="Steps" className="-mt-2 flex flex-wrap gap-x-1 gap-y-1">
              {STEPS.map((s, i) => (
                <button
                  key={s}
                  onClick={() => setStep(s)}
                  aria-current={s === step}
                  className={`whitespace-nowrap rounded-[6px_10px_8px_12px] px-2 py-0.5 font-hand text-lg transition ${s === step ? "bg-accent text-accent-ink" : i < idx ? "bg-ink/10 text-ink" : "text-ink-soft hover:bg-ink/5"}`}
                  style={{ rotate: `${((i % 3) - 1) * 1.5}deg` }}
                >
                  {STEP_LABEL[s]}
                </button>
              ))}
            </nav>
            <PresetRow
              presets={PRESETS}
              look={look}
              onApply={(p) => {
                setDesignId("");
                setLook((l) => applyPreset(l, p));
              }}
            />
          </div>

          <div className="-mx-3 px-3 pb-2 pt-4 md:min-h-0 md:flex-1 md:overflow-y-auto md:overflow-x-hidden md:overscroll-contain md:[scrollbar-width:thin]">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
              >
                {step === "vibe" && (
                  <Group title="Pick your diary" note="tap one you love. you can change every little detail after, or just start decorating.">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {DESIGNS.map((dsg) => {
                        const r = resolveLook({
                          ...dsg.look,
                          title: look.title,
                        });
                        const on = designId === dsg.id;
                        return (
                          <button
                            key={dsg.id}
                            onClick={() => {
                              setDesignId(dsg.id);
                              setLook((l) => ({
                                ...dsg.look,
                                title: l.title,
                                owner: l.owner,
                                size: l.size,
                              }));
                            }}
                            aria-pressed={on}
                            className={`rounded-xl p-2 text-left transition ${on ? "bg-accent/10 ring-2 ring-accent" : "ring-1 ring-ink/10 hover:ring-ink/30"}`}
                          >
                            <div
                              className="mx-auto overflow-hidden rounded-md"
                              style={{
                                width: 440 * 0.24,
                                height: 624 * 0.24,
                                ...r.vars,
                              }}
                            >
                              <div
                                style={{
                                  width: 440,
                                  height: 624,
                                  transform: "scale(.24)",
                                  transformOrigin: "0 0",
                                  position: "relative",
                                }}
                              >
                                <CoverFront title={look.title || "Dear Diary"} style={dsg.look.cover} foil={dsg.look.foil} />
                              </div>
                            </div>
                            <p className="mt-1.5 font-hand text-lg leading-5 text-ink">{dsg.name}</p>
                            <p className="font-hand text-sm leading-4 text-ink-soft">{dsg.note}</p>
                          </button>
                        );
                      })}
                    </div>
                    <p className="pt-2 font-hand text-base text-ink-soft">have a diary you love in real life? send us a photo and we&apos;ll add it here ✿</p>
                  </Group>
                )}

                {step === "cover" && (
                  <Group title="The cover">
                    <CoverStylePicker
                      value={look.cover}
                      options={Object.keys(COVER_LABEL) as CoverStyle[]}
                      label={(c) => COVER_LABEL[c]}
                      look={look}
                      onChange={(v) => set("cover", v)}
                    />
                    <Label>colour</Label>
                    <Swatches
                      value={look.coverColor ?? themes[look.theme].colors.cover}
                      colors={COVER_COLORS}
                      onChange={(c) => set("coverColor", c)}
                      onReset={look.coverColor ? () => set("coverColor", undefined) : undefined}
                    />
                    <Label>title (foil)</Label>
                    <input className="ink-input" maxLength={24} value={look.title} onChange={(e) => set("title", e.target.value)} aria-label="Cover title" />
                    <Chips<Foil>
                      value={look.foil}
                      options={["gold", "silver", "rose", "emboss"]}
                      label={(f) => (f === "emboss" ? "embossed" : `${f} foil`)}
                      onChange={(v) => set("foil", v)}
                    />
                    <Label>your name (optional)</Label>
                    <input
                      className="ink-input"
                      maxLength={28}
                      value={look.owner ?? ""}
                      placeholder="it stays encrypted"
                      onChange={(e) => set("owner", e.target.value || undefined)}
                      aria-label="Your name on the cover"
                    />
                  </Group>
                )}

                {step === "size" && (
                  <Group title="How big?" note="bigger pages hold more words before turning">
                    <div className="grid grid-cols-3 gap-3">
                      {(["pocket", "classic", "journal"] as DiarySize[]).map((s) => {
                        const scale = {
                          pocket: 0.62,
                          classic: 0.8,
                          journal: 0.92,
                        }[s];
                        return (
                          <button
                            key={s}
                            onClick={() => set("size", s)}
                            aria-pressed={look.size === s}
                            className={`grid place-items-center rounded-xl p-3 ${look.size === s ? "ring-2 ring-accent" : "ring-1 ring-ink/10"}`}
                          >
                            <span
                              className="block rounded-r-md"
                              style={{
                                width: 70 * scale,
                                height: 100 * scale,
                                background: "var(--cover)",
                                boxShadow: "3px 3px 0 var(--paper-shade)",
                              }}
                            />
                            <span className="mt-2 font-hand text-lg text-ink">{SIZE_LABEL[s]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </Group>
                )}

                {step === "paper" && (
                  <Group title="Paper">
                    <PaperPicker value={look.paper} onChange={(v) => set("paper", v)} />
                    <Label>tint</Label>
                    <div className="flex flex-wrap gap-2">
                      {(["theme", ...Object.keys(TINTS)] as PaperTint[]).map((t) => (
                        <button
                          key={t}
                          onClick={() => set("tint", t)}
                          aria-pressed={look.tint === t}
                          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-hand text-lg ${look.tint === t ? "ring-2 ring-accent" : "ring-1 ring-ink/15"}`}
                        >
                          <span
                            className="h-4 w-4 rounded-full ring-1 ring-ink/20"
                            style={{
                              background: t === "theme" ? themes[look.theme].colors.paper : TINTS[t].paper,
                            }}
                          />
                          {t === "theme" ? "theme" : TINTS[t].label}
                        </button>
                      ))}
                    </div>
                    <Label>edges</Label>
                    <Chips<Edge> value={look.edge} options={["plain", "deckled", "gilded"]} label={(e) => e} onChange={(v) => set("edge", v)} />
                    <label className="flex items-center gap-2 pt-2 font-hand text-lg text-ink">
                      <input
                        type="checkbox"
                        className="accent-[var(--accent)]"
                        checked={look.newDayNewPage !== false}
                        onChange={(e) => set("newDayNewPage", e.target.checked)}
                      />
                      start each new day on a fresh page
                    </label>
                    <PaperSample resolved={resolved} />
                  </Group>
                )}

                {step === "ink" && (
                  <Group title="Ink & handwriting">
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(INKS) as InkColor[]).map((c) => (
                        <button
                          key={c}
                          onClick={() => set("ink", c)}
                          aria-pressed={look.ink === c}
                          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 font-hand text-lg ${look.ink === c ? "ring-2 ring-accent" : "ring-1 ring-ink/15"}`}
                        >
                          <span
                            className="h-4 w-4 rounded-full"
                            style={{
                              background: c === "glitter" ? "linear-gradient(135deg,#8a4fd8,#e05fb8,#6fa8ff)" : INKS[c].color,
                            }}
                          />
                          {INKS[c].label}
                        </button>
                      ))}
                    </div>
                    <Label>handwriting</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(FONT_LABEL) as FontKey[]).map((f) => (
                        <button
                          key={f}
                          onClick={() => set("font", f)}
                          aria-pressed={look.font === f}
                          className={`rounded-xl px-3 py-2 text-left ${look.font === f ? "ring-2 ring-accent" : "ring-1 ring-ink/10"}`}
                        >
                          <span className="block truncate text-[20px] leading-7 text-ink" style={{ fontFamily: fontVar[f] }}>
                            dear diary…
                          </span>
                          <span className="font-sans text-xs text-ink-soft">{FONT_LABEL[f]}</span>
                        </button>
                      ))}
                    </div>
                    <PaperSample resolved={resolved} />
                  </Group>
                )}

                {step === "ribbon" && (
                  <Group title="Ribbon & closure">
                    <Label>ribbon bookmark</Label>
                    <RibbonPicker value={look.ribbon} colors={RIBBONS} onChange={(c) => set("ribbon", c)} />
                    <Label>keeps it shut with</Label>
                    <ClosurePicker value={look.closure} onChange={(v) => set("closure", v)} />
                  </Group>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="shrink-0 border-t border-dashed border-ink/15 pb-5 pt-3">
            {error && <p className="mb-2 font-hand text-xl text-[#a2342f]">{error}</p>}
            <div className="flex items-center justify-between gap-3">
              <button onClick={() => idx > 0 && setStep(STEPS[idx - 1])} disabled={idx === 0} className="whitespace-nowrap font-hand text-xl text-ink-soft disabled:opacity-0">
                ← back
              </button>
              {idx < STEPS.length - 1 && !editing && (
                <button
                  onClick={finish}
                  disabled={saving}
                  className="whitespace-nowrap font-hand text-base text-ink-soft underline decoration-wavy underline-offset-4 hover:text-ink disabled:opacity-50"
                >
                  {saving ? "binding it…" : "done, let me decorate ✿"}
                </button>
              )}
              {idx < STEPS.length - 1 ? (
                <button
                  onClick={() => setStep(STEPS[idx + 1])}
                  className="rounded-[14px_18px_12px_20px] whitespace-nowrap bg-accent px-5 py-2 font-hand text-2xl text-accent-ink shadow-[0_4px_0_rgba(0,0,0,0.25)]"
                >
                  next →
                </button>
              ) : (
                <button
                  onClick={finish}
                  disabled={saving}
                  className="rounded-[14px_18px_12px_20px] whitespace-nowrap bg-accent px-5 py-2 font-hand text-2xl text-accent-ink shadow-[0_4px_0_rgba(0,0,0,0.25)] disabled:opacity-60"
                >
                  {saving ? "binding it…" : editing ? "save changes" : "make my diary ✿"}
                </button>
              )}
            </div>
            {editing && (
              <p className="mt-2 font-hand text-base leading-5 text-ink-soft">
                changing the size or font re-flows your pages. your words stay exactly as they are.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="font-display text-3xl italic text-ink">{title}</h2>
      {note && <p className="-mt-2 font-hand text-lg text-ink-soft">{note}</p>}
      {children}
    </div>
  );
}

const Label = ({ children }: { children: ReactNode }) => <p className="pt-1 font-hand text-lg text-ink-soft">{children}</p>;

function Chips<T extends string>({ value, options, label, onChange }: { value: T; options: T[]; label: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => (
        <button
          key={o}
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`rounded-full px-3 py-1 font-hand text-lg transition ${value === o ? "bg-ink text-paper" : "text-ink ring-1 ring-ink/15 hover:ring-ink/35"}`}
        >
          {label(o)}
        </button>
      ))}
    </div>
  );
}

function Swatches({ value, colors, onChange, onReset }: { value: string; colors: string[]; onChange: (c: string) => void; onReset?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          aria-label={`colour ${c}`}
          aria-pressed={value.toLowerCase() === c.toLowerCase()}
          className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-[var(--paper)] ${value.toLowerCase() === c.toLowerCase() ? "ring-2 ring-ink" : "ring-1 ring-ink/20"}`}
          style={{ background: c }}
        />
      ))}
      <label
        className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full ring-1 ring-ink/20"
        title="pick any colour"
        style={{
          background: "conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)",
        }}
      >
        <input type="color" className="absolute inset-0 opacity-0" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Pick any colour" />
      </label>
      {onReset && (
        <button onClick={onReset} className="font-hand text-base text-ink-soft underline">
          theme colour
        </button>
      )}
    </div>
  );
}

function PaperSample({ resolved }: { resolved: ReturnType<typeof resolveLook> }) {
  const g = resolved.geometry;
  const { paper } = resolved.look;
  const bg =
    paper === "ruled"
      ? `repeating-linear-gradient(to bottom, transparent 0, transparent ${g.lineGap - 1}px, var(--rule) ${g.lineGap - 1}px, var(--rule) ${g.lineGap}px)`
      : paper === "grid"
        ? `repeating-linear-gradient(to bottom, transparent 0, transparent ${g.lineGap - 1}px, var(--rule) ${g.lineGap - 1}px, var(--rule) ${g.lineGap}px), repeating-linear-gradient(to right, transparent 0, transparent ${g.lineGap - 1}px, var(--rule) ${g.lineGap - 1}px, var(--rule) ${g.lineGap}px)`
        : paper === "dotted"
          ? `radial-gradient(circle at ${g.lineGap / 2}px ${g.lineGap - 1}px, var(--rule) 1.3px, transparent 1.8px)`
          : "none";
  return (
    <div
      className={`mt-2 overflow-hidden rounded-md px-4 ${resolved.look.ink === "glitter" ? "ink-glitter" : ""}`}
      style={{
        background: "var(--paper)",
        boxShadow: "inset 0 0 0 1px var(--paper-shade)",
        backgroundImage: bg,
        backgroundSize: paper === "dotted" ? `${g.lineGap}px ${g.lineGap}px` : undefined,
      }}
    >
      <div className="dd-flow" style={{ width: "100%", height: g.lineGap * 3, columnWidth: "auto" }}>
        <p>it&apos;s 3am and I can&apos;t sleep, so hi diary 🤍</p>
        <p>
          <mark>nobody</mark> will read this, right?
        </p>
      </div>
    </div>
  );
}
