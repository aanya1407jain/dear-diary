"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthActions } from "@convex-dev/auth/react";
import { AuthShell, InkButton } from "@/components/auth/AuthShell";
import { useVault } from "@/lib/vault/VaultProvider";

/** Phase 1–2 stand-in for the desk scene (built in Phase 3). */
export function DeskPlaceholder() {
  const vault = useVault();
  const { signOut } = useAuthActions();
  const router = useRouter();

  return (
    <AuthShell title="Your desk" note="(the real desk + diary arrive in phase 3)">
      <div className="space-y-4 font-hand text-2xl leading-[var(--line-gap)]">
        <p>Diary unlocked ✓ Your key is only in this tab&apos;s memory.</p>
        {!vault.quickLock && (
          <p className="text-xl text-ink-soft">
            Tip: <Link className="underline decoration-wavy underline-offset-4" href="/settings">set a PIN</Link> so 3am-you doesn&apos;t have to type the passphrase.
          </p>
        )}
        <InkButton onClick={() => vault.lock()}>lock now</InkButton>
        <div className="flex justify-between text-xl">
          <Link href="/settings" className="text-ink-soft underline-offset-4 hover:underline">
            lock &amp; key settings
          </Link>
          <button
            className="text-ink-soft underline-offset-4 hover:underline"
            onClick={async () => {
              vault.lock();
              await signOut();
              router.replace("/login");
            }}
          >
            log out
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
