"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCompleteSignUpWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
import { useSignInWithEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import {
  useCompletePasswordRecovery,
  useStartPasswordRecovery,
} from "@convex-dev/auth/methods/email-password/react";
import { api } from "@/convex/_generated/api";
import { friendlyAuthError } from "@/lib/auth/messages";
import { Alert, AuthShell, Field, InkButton } from "./AuthShell";

type LinkState = { status: "loading" } | { status: "complete" } | { status: "error"; userError: { error: string } };

function LinkResult({ state, okTitle }: { state: LinkState; okTitle: string }) {
  const router = useRouter();
  useEffect(() => {
    if (state.status === "complete") router.replace("/desk");
  }, [state.status, router]);

  if (state.status === "error") {
    return (
      <AuthShell title="Hmm, that link" note="didn't work this time.">
        <Alert>{friendlyAuthError(state.userError.error)}</Alert>
        <p className="mt-6 font-hand text-xl">
          <Link href="/login" className="underline decoration-wavy underline-offset-4">back to log in</Link>
        </p>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={state.status === "complete" ? okTitle : "One moment…"} note="checking your link">
      <p className="font-hand text-2xl text-ink-soft" aria-live="polite">
        {state.status === "complete" ? "opening your desk…" : "…"}
      </p>
    </AuthShell>
  );
}

export function VerifyEmail({ code }: { code: string }) {
  const state = useCompleteSignUpWithEmailPassword(api.auth, { emailCode: code });
  return <LinkResult state={state as LinkState} okTitle="Email confirmed ✓" />;
}

export function MagicLink({ code }: { code: string }) {
  const state = useSignInWithEmailMagicLink(api.auth, { emailCode: code });
  return <LinkResult state={state as LinkState} okTitle="You're in ✓" />;
}

/** /reset-password: ask for a link, or (with ?code=) set the new password. */
export function ResetPassword({ code }: { code?: string }) {
  return code ? <CompleteReset code={code} /> : <StartReset />;
}

function StartReset() {
  const { startPasswordRecovery, pending } = useStartPasswordRecovery(api.auth);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <AuthShell
      title="Forgot your password?"
      note="happens to everyone."
      footer={<p>this resets your <em>account</em> password only. your diary passphrase is separate.</p>}
    >
      {sentTo ? (
        <p className="font-hand text-2xl leading-[var(--line-gap)]">We sent a reset link to {sentTo}.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            const r = await startPasswordRecovery({ email });
            if (r.success) setSentTo(r.sentTo);
            else setError(friendlyAuthError(r.userError.error));
          }}
        >
          <Field label="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <InkButton type="submit" pending={pending}>
            send reset link
          </InkButton>
        </form>
      )}
    </AuthShell>
  );
}

function CompleteReset({ code }: { code: string }) {
  const state = useCompletePasswordRecovery(api.auth, { emailCode: code });
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (state.status !== "ready") return <LinkResult state={state as LinkState} okTitle="Password changed ✓" />;
  return (
    <AuthShell title="New password" note="something you'll remember.">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          const r = await state.completePasswordRecovery({ newPassword: password });
          if (r.status === "error") setError(friendlyAuthError(r.userError.error));
        }}
      >
        <Field
          label="new account password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <Alert>{error}</Alert>}
        <InkButton type="submit" pending={state.pending}>
          save &amp; log in
        </InkButton>
      </form>
    </AuthShell>
  );
}
