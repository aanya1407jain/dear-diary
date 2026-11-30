import Link from "next/link";

export const metadata = { title: "How we keep it private" };

/** Short version for now; the full page (and PRIVACY.md) lands in phase 9. */
export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-paper">
      <Link href="/" className="font-hand text-xl text-paper/60 hover:text-paper">
        ← dear diary
      </Link>
      <h1 className="mt-6 font-display text-5xl italic">How we keep your diary private</h1>
      <ul className="mt-8 space-y-4 font-display text-lg text-paper/85">
        <li>Your words, stickers, photos, dates and moods are encrypted on your device before they&apos;re uploaded.</li>
        <li>Only your diary passphrase (or your 24 recovery words) can unlock them. We never see either.</li>
        <li>Our servers only hold scrambled data, plus things like when something was saved.</li>
        <li>No ads, no trackers on your diary, and nothing ever reads what you write.</li>
        <li>On the public pages only (home, log in, sign up, this page) we count anonymous visits with Vercel Analytics: no cookies, and nothing from inside your diary.</li>
      </ul>
    </main>
  );
}
