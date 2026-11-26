"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@/convex/_generated/api";
import { AuthShell, InkButton } from "@/components/auth/AuthShell";

/** Phase 1 stand-in for the desk scene (built in Phase 3). */
export function DeskPlaceholder() {
  const me = useQuery(api.users.me);
  const { signOut } = useAuthActions();
  const router = useRouter();

  return (
    <AuthShell title="Your desk" note="(the real desk + diary arrive in phase 3)">
      <div className="space-y-5 font-hand text-2xl leading-[var(--line-gap)]">
        {me === undefined ? (
          <p className="text-ink-soft">…</p>
        ) : me?.hasDiaryKey ? (
          <p>Your diary key is set up. ✓</p>
        ) : (
          <p>
            You&apos;re logged in. Next: <Link className="underline decoration-wavy underline-offset-4" href="/setup">set your diary passphrase</Link>.
          </p>
        )}
        <InkButton
          variant="ghost"
          onClick={async () => {
            await signOut();
            router.replace("/login");
          }}
        >
          log out
        </InkButton>
      </div>
    </AuthShell>
  );
}
