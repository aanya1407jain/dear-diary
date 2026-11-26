"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell, Alert, Field, InkButton } from "@/components/auth/AuthShell";
import { DecryptError } from "@/lib/crypto/aead";
import { MIN_PASSPHRASE_LENGTH } from "@/lib/crypto/keys";
import { cleanPhrase, isValidPhrase, unknownWords } from "@/lib/crypto/recovery";
import { useVault } from "@/lib/vault/VaultProvider";

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

export function RecoverScreen() {
  const vault = useVault();
  const [text, setText] = useState("");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const words = cleanPhrase(text);
  const typos = unknownWords(words);

  return (
    <AuthShell
      title="Use your spare key"
      note="your 24 words, in order."
      footer={
        <Link href="/unlock" className="underline decoration-wavy underline-offset-4">
          ← I remember my passphrase
        </Link>
      }
    >
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          if (!isValidPhrase(words)) return setError("Those words don't form a valid recovery phrase. Check the spelling and order.");
          if (p1.length < MIN_PASSPHRASE_LENGTH) return setError(`New passphrase: at least ${MIN_PASSPHRASE_LENGTH} characters.`);
          if (p1 !== p2) return setError("The new passphrases don't match.");
          setBusy(true);
          await nextFrame();
          try {
            await vault.recover(words, p1);
          } catch (err) {
            setBusy(false);
            setError(
              err instanceof DecryptError
                ? "These words don't belong to this diary."
                : "Something went wrong. Check your connection and try again.",
            );
          }
        }}
      >
        <label className="block">
          <span className="font-hand text-lg text-ink-soft">recovery words ({words.length}/24)</span>
          <textarea
            className="ink-input min-h-[8rem] resize-none"
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {typos.length > 0 && <p className="font-hand text-lg text-[#a2342f]">not in the list: {typos.slice(0, 4).join(", ")}</p>}
        <Field label="new diary passphrase" type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} required />
        <Field label="once more" type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} required />
        {error && <Alert>{error}</Alert>}
        <InkButton type="submit" pending={busy}>
          {busy ? "opening…" : "open & set new passphrase"}
        </InkButton>
      </form>
    </AuthShell>
  );
}
