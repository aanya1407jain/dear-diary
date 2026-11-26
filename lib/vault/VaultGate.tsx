"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useVault } from "./VaultProvider";

/** Screens that work while the diary is still locked. */
const LOCKED_OK = ["/unlock", "/recover"];

/**
 * Nothing inside the diary renders unless the vault is unlocked. When it
 * locks, the private screen unmounts, so decrypted text leaves the DOM.
 */
export function VaultGate({ children }: { children: ReactNode }) {
  const { status } = useVault();
  const path = usePathname();
  const router = useRouter();

  const target =
    status === "needs-setup" && path !== "/setup"
      ? "/setup"
      : status === "locked" && !LOCKED_OK.includes(path)
        ? "/unlock"
        : status === "unlocked" && (path === "/unlock" || path === "/recover")
          ? "/desk"
          : null;

  useEffect(() => {
    if (!target) return;
    // Remember which diary was open, so unlocking goes straight back to it
    // (the path holds only an opaque id, never content).
    if (target === "/unlock" && /^\/(diary\/|create|settings)/.test(path)) {
      try {
        sessionStorage.setItem("dd-return", path + window.location.search);
      } catch {}
    }
    let dest: string = target;
    if (target === "/desk") {
      try {
        dest = sessionStorage.getItem("dd-return") ?? "/desk";
        sessionStorage.removeItem("dd-return");
      } catch {}
    }
    router.replace(dest);
  }, [target, router, path]);

  const allowed =
    status === "unlocked" ||
    (status === "needs-setup" && path === "/setup") ||
    (status === "locked" && LOCKED_OK.includes(path));

  if (status === "loading" || !allowed || target) {
    return (
      <main className="grid min-h-dvh place-items-center">
        <p className="font-hand text-2xl text-paper/50" aria-live="polite">
          …
        </p>
      </main>
    );
  }
  return <>{children}</>;
}
