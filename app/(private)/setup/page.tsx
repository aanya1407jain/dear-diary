import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata = { title: "Set up" };

/** Phase 2 builds the passphrase + recovery-phrase flow here. */
export default function Page() {
  return (
    <AuthShell title="Your diary key" note="coming in phase 2 ✿">
      <p className="font-hand text-2xl leading-[var(--line-gap)]">
        This is where you&apos;ll choose a diary passphrase and get your 24-word recovery phrase.{" "}
        <Link href="/desk" className="underline decoration-wavy underline-offset-4">back to desk</Link>
      </p>
    </AuthShell>
  );
}
