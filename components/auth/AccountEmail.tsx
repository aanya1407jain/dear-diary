"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

/** The email this account signs in with (undefined while loading, null if there is none). */
export const useAccountEmail = () => useQuery(api.users.myEmail);

/** "j•••••7@gmail.com": enough to recognise your own address, not enough for someone glancing at the screen. */
export function maskEmail(email: string) {
  const at = email.lastIndexOf("@");
  if (at < 1) return email;
  const name = email.slice(0, at);
  const shown = name.length <= 2 ? name[0] : name[0] + "•".repeat(Math.min(6, name.length - 2)) + name[name.length - 1];
  return shown + email.slice(at);
}

/** One line saying which account this is. Renders nothing until the address is known. */
export function SignedInAs({ masked = false, className = "" }: { masked?: boolean; className?: string }) {
  const email = useAccountEmail();
  if (!email) return null;
  return (
    <p className={className}>
      signed in as <span className="break-all font-sans text-[0.8em] text-ink">{masked ? maskEmail(email) : email}</span>
    </p>
  );
}
