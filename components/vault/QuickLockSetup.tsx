"use client";

import { useEffect, useState } from "react";
import { Alert, InkButton } from "@/components/auth/AuthShell";
import { biometricsAvailable, enableBiometrics, enablePin } from "@/lib/vault/device";
import { useVault } from "@/lib/vault/VaultProvider";
import { PinPad } from "./PinPad";

/** Set a 4–6 digit PIN (twice), and/or fingerprint / face unlock. */
export function QuickLockSetup({ onDone, allowSkip }: { onDone: () => void; allowSkip?: boolean }) {
  const vault = useVault();
  const [mode, setMode] = useState<"choose" | "pin" | "pin2">("choose");
  const [first, setFirst] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [bioOk, setBioOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void biometricsAvailable().then(setBioOk);
  }, []);

  if (mode === "pin" || mode === "pin2") {
    return (
      <div>
        <p className="mb-5 text-center font-hand text-2xl text-ink">
          {mode === "pin" ? "choose a 4–6 digit PIN" : "and once more"}
        </p>
        <PinPad
          length={mode === "pin2" ? first.length : undefined}
          busy={busy}
          error={error}
          onSubmit={async (pin) => {
            if (mode === "pin") {
              setFirst(pin);
              setError(null);
              setMode("pin2");
              return;
            }
            if (pin !== first) {
              setError(`didn't match · ${Date.now()}`);
              setMode("pin");
              return;
            }
            setBusy(true);
            await vault.withMasterKey((mk) => enablePin(vault.userId!, mk, pin));
            await vault.refreshDevice();
            setBusy(false);
            onDone();
          }}
        />
        {error && <p className="mt-4 text-center font-hand text-xl text-[#a2342f]">They didn&apos;t match. Try again?</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="font-hand text-[1.35rem] leading-[var(--line-gap)] text-ink">
        Typing your passphrase at 3am is a lot. Set a PIN for <em>this device</em>. After 10 wrong tries it forgets itself and you&apos;ll
        need your passphrase again.
      </p>
      <InkButton onClick={() => setMode("pin")}>set a PIN</InkButton>
      {bioOk && (
        <InkButton
          variant="ghost"
          pending={busy}
          onClick={async () => {
            setError(null);
            setBusy(true);
            try {
              await vault.withMasterKey((mk) => enableBiometrics(vault.userId!, mk));
              await vault.refreshDevice();
              onDone();
            } catch (e) {
              setError(
                (e as Error).message === "PRF_UNSUPPORTED"
                  ? "This device's fingerprint/face unlock can't hold a key. Use a PIN instead."
                  : "That didn't work. You can try again or use a PIN.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          use fingerprint / face
        </InkButton>
      )}
      {error && <Alert>{error}</Alert>}
      {allowSkip && (
        <button type="button" onClick={onDone} className="block w-full text-center font-hand text-lg text-ink-soft hover:text-ink">
          skip for now
        </button>
      )}
    </div>
  );
}
