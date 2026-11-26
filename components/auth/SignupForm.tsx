"use client";

import Link from "next/link";
import { useState } from "react";
import { useSignUpWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
import { api } from "@/convex/_generated/api";
import { friendlyAuthError } from "@/lib/auth/messages";
import { Alert, AuthShell, Field, InkButton } from "./AuthShell";
import { GoogleButton } from "./GoogleButton";

export function SignupForm() {
  const { signUp, pending } = useSignUpWithEmailPassword(api.auth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <AuthShell
      title="Make an account"
      note="just to sync. it can't open your diary."
      footer={
        <p>
          already have one? <Link href="/login" className="underline decoration-wavy underline-offset-4">log in</Link>
        </p>
      }
    >
      {sent ? (
        <p className="font-hand text-2xl leading-[var(--line-gap)] text-ink">
          Almost there! We sent a link to confirm your email. Open it in this browser and your diary will be waiting ✿
        </p>
      ) : (
        <>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              const result = await signUp({ email, password });
              if (result.success) setSent(true);
              else setError(friendlyAuthError(result.userError.error));
            }}
          >
            <Field label="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <Field
              label="account password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="font-hand text-lg leading-6 text-ink-soft">
              Next you&apos;ll pick a separate <em>diary passphrase</em>. That one locks the words. We never see it.
            </p>
            {error && <Alert>{error}</Alert>}
            <InkButton type="submit" pending={pending}>
              create account
            </InkButton>
          </form>
          <div className="my-6 flex items-center gap-3 font-hand text-lg text-ink-soft/80">
            <span className="h-px flex-1 bg-ink-soft/30" /> or <span className="h-px flex-1 bg-ink-soft/30" />
          </div>
          <GoogleButton />
        </>
      )}
    </AuthShell>
  );
}
