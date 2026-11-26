"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useConvexAuth } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import { useSignInWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
import { useSendEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/react";
import { api } from "@/convex/_generated/api";
import { friendlyAuthError } from "@/lib/auth/messages";
import { Alert, AuthShell, Field, InkButton } from "./AuthShell";
import { GoogleButton } from "./GoogleButton";

type Mode = "password" | "link";

export function LoginForm() {
  const router = useRouter();
  const { isAuthenticated } = useConvexAuth();
  const [mode, setMode] = useState<Mode>("password");

  // Also catches the return from Google, which lands back on this page.
  useEffect(() => {
    if (isAuthenticated) router.replace("/desk");
  }, [isAuthenticated, router]);

  return (
    <AuthShell
      title="Welcome back"
      note="your diary missed you."
      footer={
        <p>
          new here? <Link href="/signup" className="underline decoration-wavy underline-offset-4">make an account</Link>
        </p>
      }
    >
      <div role="tablist" aria-label="How to log in" className="mb-5 flex gap-5 font-hand text-xl">
        {(["password", "link"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`relative pb-1 transition ${mode === m ? "text-ink" : "text-ink-soft/70 hover:text-ink-soft"}`}
          >
            {m === "password" ? "with password" : "email me a link"}
            {mode === m && (
              <motion.span
                layoutId="tab-underline"
                className="absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-accent"
                style={{ rotate: -1 }}
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.18 }}
        >
          {mode === "password" ? <PasswordLogin /> : <MagicLinkLogin />}
        </motion.div>
      </AnimatePresence>

      <div className="my-6 flex items-center gap-3 font-hand text-lg text-ink-soft/80">
        <span className="h-px flex-1 bg-ink-soft/30" /> or <span className="h-px flex-1 bg-ink-soft/30" />
      </div>
      <GoogleButton />
    </AuthShell>
  );
}

function PasswordLogin() {
  const { signIn, pending } = useSignInWithEmailPassword(api.auth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const result = await signIn({ email, password });
        if (result.status === "error") setError(friendlyAuthError(result.userError.error));
      }}
    >
      <Field label="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field
        label="account password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <Alert>{error}</Alert>}
      <InkButton type="submit" pending={pending}>
        open my diary
      </InkButton>
      <p className="text-right font-hand text-lg">
        <Link href="/reset-password" className="text-ink-soft underline-offset-4 hover:underline">
          forgot password?
        </Link>
      </p>
    </form>
  );
}

function MagicLinkLogin() {
  const { sendMagicLink, pending } = useSendEmailMagicLink(api.auth);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) {
    return (
      <p className="font-hand text-2xl leading-[var(--line-gap)] text-ink">
        Check your inbox ✉ — the link works for 10 minutes, in this browser only.
      </p>
    );
  }
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const result = await sendMagicLink({ email });
        if (result.success) setSent(true);
        else setError(friendlyAuthError(result.userError.error));
      }}
    >
      <Field label="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      {error && <Alert>{error}</Alert>}
      <InkButton type="submit" pending={pending}>
        send me a link
      </InkButton>
    </form>
  );
}
