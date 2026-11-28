"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AuthShell, Alert, Field, InkButton } from "@/components/auth/AuthShell";
import { MIN_PASSPHRASE_LENGTH } from "@/lib/crypto/keys";
import { useVault } from "@/lib/vault/VaultProvider";
import { QuickLockSetup } from "./QuickLockSetup";
import { useAccountEmail } from "@/components/auth/AccountEmail";

type Step = "intro" | "passphrase" | "words" | "confirm" | "quicklock";

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

export function SetupFlow() {
  const vault = useVault();
  const router = useRouter();
  const [step, setStep] = useState<Step>(vault.status === "unlocked" ? "quicklock" : "intro");
  const [words, setWords] = useState<string[]>([]);

  const go = (s: Step) => setStep(s);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step}
        initial={{ opacity: 0, rotateY: -12, x: 30 }}
        animate={{ opacity: 1, rotateY: 0, x: 0 }}
        exit={{ opacity: 0, rotateY: 12, x: -30 }}
        transition={{ type: "spring", stiffness: 140, damping: 20 }}
        style={{ transformPerspective: 1200 }}
      >
        {step === "intro" && <Intro onNext={() => go("passphrase")} />}
        {step === "passphrase" && (
          <ChoosePassphrase
            onDone={async (p) => {
              setWords(await vault.prepareSetup(p));
              go("words");
            }}
          />
        )}
        {step === "words" && <ShowWords words={words} onNext={() => go("confirm")} />}
        {step === "confirm" && (
          <ConfirmWords
            words={words}
            onBack={() => go("words")}
            onConfirmed={async () => {
              await vault.commitSetup();
              setWords([]);
              go("quicklock");
            }}
          />
        )}
        {step === "quicklock" && (
          <AuthShell title="One last thing" note="a quick way back in, on this device.">
            <QuickLockSetup onDone={() => router.replace("/desk")} allowSkip />
          </AuthShell>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function Intro({ onNext }: { onNext: () => void }) {
  return (
    <AuthShell title="Your diary key" note="this is the part that keeps it yours.">
      <div className="space-y-4 font-hand text-[1.35rem] leading-[var(--line-gap)] text-ink">
        <p>Your account just syncs. To lock the actual words, you&apos;ll pick a <b>diary passphrase</b>.</p>
        <p>It never leaves this device. We can&apos;t see it, reset it, or read your diary. Not even if someone asks us to.</p>
        <p>Then we&apos;ll give you 24 recovery words, your spare key.</p>
      </div>
      <div className="mt-6">
        <InkButton onClick={onNext}>okay, let&apos;s do it</InkButton>
      </div>
    </AuthShell>
  );
}

function strength(p: string): { label: string; score: number } {
  const words = p.trim().split(/\s+/).filter(Boolean).length;
  let score = 0;
  if (p.length >= MIN_PASSPHRASE_LENGTH) score++;
  if (p.length >= 14) score++;
  if (words >= 3 || /[^a-zA-Z]/.test(p)) score++;
  if (p.length >= 20) score++;
  return { score, label: ["too short", "okay-ish", "good", "strong", "really strong"][score] };
}

function ChoosePassphrase({ onDone }: { onDone: (p: string) => Promise<void> }) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const s = strength(p1);

  return (
    <AuthShell
      title="Pick a passphrase"
      note="a little sentence works best."
      footer={<p>e.g. “mango lassi on the terrace at 3am”. Don&apos;t reuse your account password.</p>}
    >
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          if (p1.length < MIN_PASSPHRASE_LENGTH) return setError(`At least ${MIN_PASSPHRASE_LENGTH} characters, please.`);
          if (p1 !== p2) return setError("The two don't match yet.");
          setBusy(true);
          await nextFrame(); // let "making your key…" paint before Argon2 runs
          try {
            await onDone(p1);
          } catch {
            setError("Something went wrong making your key. Try again?");
            setBusy(false);
          }
        }}
      >
        <Field
          label="diary passphrase"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="off"
          spellCheck={false}
          value={p1}
          onChange={(e) => setP1(e.target.value)}
          required
        />
        <div className="flex items-center gap-2" aria-live="polite">
          <div className="flex flex-1 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < s.score ? "bg-accent" : "bg-ink-soft/20"}`} />
            ))}
          </div>
          <span className="font-hand text-lg text-ink-soft">{p1 ? s.label : ""}</span>
        </div>
        <Field
          label="once more"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          autoCapitalize="off"
          spellCheck={false}
          value={p2}
          onChange={(e) => setP2(e.target.value)}
          required
        />
        <label className="flex items-center gap-2 font-hand text-lg text-ink-soft">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="accent-[var(--accent)]" />
          show it
        </label>
        {error && <Alert>{error}</Alert>}
        <InkButton type="submit" pending={busy}>
          {busy ? "making your key…" : "lock it with this"}
        </InkButton>
      </form>
    </AuthShell>
  );
}

function recoveryCardText(words: string[], email?: string | null) {
  const lines = words.map((w, i) => `${String(i + 1).padStart(2, " ")}. ${w}`);
  return [
    "DEAR DIARY — RECOVERY WORDS",
    "",
    "Keep this somewhere safe and private (not in your photos or email).",
    "With these words you can open your diary if you forget your passphrase.",
    "Without them and your passphrase, nobody can recover it. Not even us.",
    "",
    ...(email ? [`Account email (for logging in): ${email}`, ""] : []),
    ...lines,
    "",
  ].join("\n");
}

function ShowWords({ words, onNext }: { words: string[]; onNext: () => void }) {
  const [saved, setSaved] = useState(false);
  const email = useAccountEmail();

  const download = () => {
    const url = URL.createObjectURL(new Blob([recoveryCardText(words, email)], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "dear-diary-recovery-card.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <AuthShell title="Your 24 spare-key words" note="write them down. on real paper, ideally.">
      <ol className="grid grid-cols-2 gap-x-6 gap-y-0.5 font-hand text-[1.35rem] leading-[var(--line-gap)] text-ink sm:grid-cols-3 print:grid-cols-3">
        {words.map((w, i) => (
          <li key={i} className="flex gap-2">
            <span className="w-6 text-right text-ink-soft/70">{i + 1}.</span>
            <span>{w}</span>
          </li>
        ))}
      </ol>
      {email && (
        <p className="mt-4 font-hand text-lg leading-6 text-ink-soft">
          your account email: <span className="break-all font-sans text-[0.8em] text-ink">{email}</span>
        </p>
      )}
      <div className="mt-5 flex gap-4 font-hand text-lg print:hidden">
        <button type="button" onClick={download} className="text-ink-soft underline decoration-wavy underline-offset-4 hover:text-ink">
          download card
        </button>
        <button type="button" onClick={() => window.print()} className="text-ink-soft underline decoration-wavy underline-offset-4 hover:text-ink">
          print
        </button>
      </div>
      <p className="mt-5 font-hand text-lg leading-6 text-ink-soft">
        If you forget your passphrase <em>and</em> lose these words, nobody can open your diary again. Not even us. That&apos;s the price of
        nobody else being able to read it either. 🤍
      </p>
      <label className="mt-4 flex items-start gap-2 font-hand text-xl text-ink print:hidden">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-1.5 accent-[var(--accent)]" />
        I&apos;ve saved them somewhere safe
      </label>
      <div className="mt-5 print:hidden">
        <InkButton onClick={onNext} disabled={!saved}>
          next
        </InkButton>
      </div>
    </AuthShell>
  );
}

function ConfirmWords({
  words,
  onBack,
  onConfirmed,
}: {
  words: string[];
  onBack: () => void;
  onConfirmed: () => Promise<void>;
}) {
  // Ask for three random positions.
  const asks = useMemo(() => {
    const picks = new Set<number>();
    const r = new Uint32Array(8);
    crypto.getRandomValues(r);
    for (const n of r) {
      picks.add(n % 24);
      if (picks.size === 3) break;
    }
    return [...picks].sort((a, b) => a - b);
  }, []);
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <AuthShell title="Quick check" note="just making sure they're saved.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = asks.every((pos, i) => answers[i].trim().toLowerCase() === words[pos]);
          if (!ok) return setError("Not quite. Peek at your words again?");
          setError(null);
          setBusy(true);
          try {
            await onConfirmed();
          } catch {
            setBusy(false);
            setError("Couldn't save your key. Check your connection and try again.");
          }
        }}
      >
        {asks.map((pos, i) => (
          <Field
            key={pos}
            label={`word #${pos + 1}`}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={answers[i]}
            onChange={(e) => setAnswers((a) => a.map((v, j) => (j === i ? e.target.value : v)))}
            required
          />
        ))}
        {error && <Alert>{error}</Alert>}
        <InkButton type="submit" pending={busy}>
          that&apos;s them
        </InkButton>
        <button type="button" onClick={onBack} className="block w-full text-center font-hand text-lg text-ink-soft hover:text-ink">
          ← show the words again
        </button>
      </form>
    </AuthShell>
  );
}
