"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell, Alert, Field, InkButton } from "@/components/auth/AuthShell";
import { MIN_PASSPHRASE_LENGTH } from "@/lib/crypto/keys";
import { forgetDevice, removeBiometrics, removePin, setPrefs } from "@/lib/vault/device";
import { useVault } from "@/lib/vault/VaultProvider";
import { QuickLockSetup } from "./QuickLockSetup";
import { SignOutButton } from "@/components/auth/SignOut";
import { SignedInAs } from "@/components/auth/AccountEmail";

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="font-heading text-2xl text-ink">{title}</h2>
      <div className="mt-3 space-y-3 font-hand text-xl leading-[var(--line-gap)] text-ink">{children}</div>
    </section>
  );
}

export function SecuritySettings() {
  const vault = useVault();
  const [addingQuick, setAddingQuick] = useState(false);
  const ql = vault.quickLock;
  const uid = vault.userId!;

  return (
    <AuthShell title="Lock & key" note="how your diary stays yours." footer={<Link href="/desk">← back to desk</Link>}>
      <Section title="On this device">
        {addingQuick ? (
          <QuickLockSetup onDone={() => setAddingQuick(false)} allowSkip />
        ) : (
          <>
            <p>
              {ql?.pin ? `PIN: on (${ql.pin.length} digits)` : "PIN: off"}
              {ql?.bio ? " · fingerprint/face: on" : ""}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-lg">
              <button className="underline decoration-wavy underline-offset-4" onClick={() => setAddingQuick(true)}>
                {ql ? "add / change" : "set up quick unlock"}
              </button>
              {ql?.pin && (
                <button className="text-ink-soft underline underline-offset-4" onClick={async () => (await removePin(uid), vault.refreshDevice())}>
                  remove PIN
                </button>
              )}
              {ql?.bio && (
                <button
                  className="text-ink-soft underline underline-offset-4"
                  onClick={async () => (await removeBiometrics(uid), vault.refreshDevice())}
                >
                  remove fingerprint/face
                </button>
              )}
              {ql && (
                <button className="text-ink-soft underline underline-offset-4" onClick={async () => (await forgetDevice(uid), vault.refreshDevice())}>
                  forget this device
                </button>
              )}
            </div>
          </>
        )}
      </Section>

      <Section title="Auto-lock">
        <label className="flex items-center justify-between gap-3">
          <span>lock after</span>
          <select
            className="ink-input w-auto text-xl"
            value={vault.prefs.autoLockMinutes}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, autoLockMinutes: Number(e.target.value) });
              await vault.refreshDevice();
            }}
          >
            {[1, 2, 5, 10, 30].map((m) => (
              <option key={m} value={m}>
                {m} min idle
              </option>
            ))}
            <option value={0}>never (not recommended)</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={vault.prefs.lockOnHide}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, lockOnHide: e.target.checked });
              await vault.refreshDevice();
            }}
          />
          lock when I switch apps or tabs
        </label>
        <p className="text-lg text-ink-soft">
          Panic hide: press <kbd>Esc</kbd> twice, triple-tap anywhere, or double-tap the top-right corner.
        </p>
      </Section>

      <Section title="Sounds">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={vault.prefs.sounds}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, sounds: e.target.checked });
              await vault.refreshDevice();
            }}
          />
          page turns &amp; cover sounds
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={vault.prefs.penSounds}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, penSounds: e.target.checked });
              await vault.refreshDevice();
            }}
          />
          soft pen scratch while I type
        </label>
      </Section>

      <Section title="3am mode">
        <label className="flex items-center justify-between gap-3">
          <span>dim the room</span>
          <select
            className="ink-input w-auto text-xl"
            value={vault.prefs.night}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, night: e.target.value as "auto" | "on" | "off" });
              await vault.refreshDevice();
            }}
          >
            <option value="auto">automatically at night</option>
            <option value="on">always</option>
            <option value="off">never</option>
          </select>
        </label>
        {vault.prefs.night === "auto" && (
          <div className="flex flex-wrap items-center gap-2 text-lg">
            from
            <select
              className="ink-input w-auto text-xl"
              value={vault.prefs.nightFrom}
              onChange={async (e) => {
                await setPrefs(uid, { ...vault.prefs, nightFrom: Number(e.target.value) });
                await vault.refreshDevice();
              }}
            >
              {[20, 21, 22, 23, 0].map((h) => (
                <option key={h} value={h}>
                  {h === 0 ? "midnight" : `${h - 12} pm`}
                </option>
              ))}
            </select>
            to
            <select
              className="ink-input w-auto text-xl"
              value={vault.prefs.nightTo}
              onChange={async (e) => {
                await setPrefs(uid, { ...vault.prefs, nightTo: Number(e.target.value) });
                await vault.refreshDevice();
              }}
            >
              {[4, 5, 6, 7].map((h) => (
                <option key={h} value={h}>
                  {h} am
                </option>
              ))}
            </select>
          </div>
        )}
        <label className="flex items-center justify-between gap-3">
          <span>background sound</span>
          <select
            className="ink-input w-auto text-xl"
            value={vault.prefs.ambient}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, ambient: e.target.value as "none" | "rain" | "fan" | "lofi" });
              await vault.refreshDevice();
            }}
          >
            <option value="none">silence</option>
            <option value="rain">rain on the window</option>
            <option value="fan">soft fan</option>
            <option value="lofi">slow lo-fi</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-lg">
          volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={vault.prefs.ambientVolume}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, ambientVolume: Number(e.target.value) });
              await vault.refreshDevice();
            }}
            className="accent-[var(--accent)]"
          />
        </label>
      </Section>

      <Section title="Memories">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={vault.prefs.onThisDay}
            onChange={async (e) => {
              await setPrefs(uid, { ...vault.prefs, onThisDay: e.target.checked });
              await vault.refreshDevice();
            }}
          />
          show &ldquo;on this day&rdquo; notes from past years
        </label>
      </Section>

      <Section title="Diary passphrase">
        <ChangePassphrase />
      </Section>

      <Section title="Account">
        <SignedInAs className="text-xl text-ink-soft" />
        <p className="text-lg text-ink-soft">Your account only syncs your diary. It can&apos;t open it; only your passphrase can.</p>
        <SignOutButton />
      </Section>
    </AuthShell>
  );
}

function ChangePassphrase() {
  const vault = useVault();
  const [cur, setCur] = useState("");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setMsg(null);
        if (p1.length < MIN_PASSPHRASE_LENGTH) return setMsg({ ok: false, text: `At least ${MIN_PASSPHRASE_LENGTH} characters.` });
        if (p1 !== p2) return setMsg({ ok: false, text: "The new ones don't match." });
        setBusy(true);
        await nextFrame();
        try {
          const ok = await vault.changePassphrase(cur, p1);
          setMsg(ok ? { ok, text: "Changed ✓ Your recovery words still work." } : { ok, text: "Your current passphrase isn't right." });
          if (ok) [setCur, setP1, setP2].forEach((f) => f(""));
        } catch {
          setMsg({ ok: false, text: "Couldn't save. Check your connection." });
        }
        setBusy(false);
      }}
    >
      <Field label="current passphrase" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
      <Field label="new passphrase" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} required />
      <Field label="once more" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} required />
      {msg && (msg.ok ? <p className="font-hand text-xl text-[#3f7a4a]">{msg.text}</p> : <Alert>{msg.text}</Alert>)}
      <InkButton type="submit" pending={busy} variant="ghost">
        change passphrase
      </InkButton>
    </form>
  );
}
