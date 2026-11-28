"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AuthShell, Alert, Field, InkButton } from "@/components/auth/AuthShell";
import { useVault } from "@/lib/vault/VaultProvider";
import { PinPad } from "./PinPad";
import { SignedInAs } from "@/components/auth/AccountEmail";
import { SignOutButton } from "@/components/auth/SignOut";

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

export function UnlockScreen() {
  const vault = useVault();
  const ql = vault.quickLock;
  const [mode, setMode] = useState<"quick" | "passphrase">(ql ? "quick" : "passphrase");

  return mode === "quick" && ql ? (
    <QuickUnlock onUsePassphrase={() => setMode("passphrase")} />
  ) : (
    <PassphraseUnlock onUseQuick={ql ? () => setMode("quick") : undefined} />
  );
}

function QuickUnlock({ onUsePassphrase }: { onUsePassphrase: () => void }) {
  const vault = useVault();
  const ql = vault.quickLock!;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const triedBio = useRef(false);

  const bio = async () => {
    setBusy(true);
    const ok = await vault.unlockBiometrics();
    setBusy(false);
    if (!ok) setError("Couldn't confirm it's you. Try again or use your PIN.");
  };

  // Offer fingerprint/face straight away if that's set up and there's no PIN.
  useEffect(() => {
    if (ql.bio && !ql.pin && !triedBio.current) {
      triedBio.current = true;
      void bio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthShell title="It's you?" note="your diary's right here.">
      {ql.pin && (
        <PinPad
          length={ql.pin.length}
          busy={busy}
          error={error}
          onSubmit={async (pin) => {
            setBusy(true);
            await nextFrame();
            const r = await vault.unlockPin(pin);
            setBusy(false);
            if (r.ok) return;
            if (r.reason === "wrong") {
              setError(`Wrong PIN. ${r.remaining} ${r.remaining === 1 ? "try" : "tries"} left before this device forgets it. ·${Date.now()}`);
            } else {
              setError("Too many tries, so this device forgot its PIN. Your diary is safe; just use your passphrase.");
              onUsePassphrase();
            }
          }}
        />
      )}
      {error && (
        <div className="mt-4">
          <Alert>{error.split(" ·")[0]}</Alert>
        </div>
      )}
      <div className="mt-6 space-y-3">
        {ql.bio && (
          <InkButton variant="ghost" onClick={bio} pending={busy}>
            use fingerprint / face
          </InkButton>
        )}
        <button type="button" onClick={onUsePassphrase} className="block w-full text-center font-hand text-lg text-ink-soft hover:text-ink">
          use my passphrase instead
        </button>
        <div className="text-center font-hand text-lg text-ink-soft">
          <SignedInAs masked />
          not you? <SignOutButton compact />
        </div>
      </div>
    </AuthShell>
  );
}

function PassphraseUnlock({ onUseQuick }: { onUseQuick?: () => void }) {
  const vault = useVault();
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <AuthShell
      title="Open your diary"
      note="what's the magic sentence?"
      footer={
        <div>
          <p>
            forgot it?{" "}
            <Link href="/recover" className="underline decoration-wavy underline-offset-4">
              use your 24 recovery words
            </Link>
          </p>
          <div className="mt-2">
            <SignedInAs masked />
            not you? <SignOutButton compact />
          </div>
        </div>
      }
    >
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setBusy(true);
          await nextFrame();
          const ok = await vault.unlockPassphrase(passphrase);
          setBusy(false);
          if (!ok) setError("That's not it. Take your time.");
          else setPassphrase("");
        }}
      >
        <Field
          label="diary passphrase"
          type="password"
          autoComplete="current-password"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          required
        />
        {error && <Alert>{error}</Alert>}
        <InkButton type="submit" pending={busy}>
          {busy ? "unlocking…" : "unlock"}
        </InkButton>
        {onUseQuick && (
          <button type="button" onClick={onUseQuick} className="block w-full text-center font-hand text-lg text-ink-soft hover:text-ink">
            use my PIN
          </button>
        )}
      </form>
    </AuthShell>
  );
}
