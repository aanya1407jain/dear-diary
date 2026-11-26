import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: { absolute: "Dear Diary · a private diary that feels real" },
  description: "Pick a diary you love, decorate it, and write anything: pages that turn, ink that settles, and end-to-end encryption so nobody can read it. Not even us.",
  // The landing page is public; diary screens stay out of search engines (see layout).
  robots: { index: true, follow: true },
};

export default function Home() {
  return <Landing />;
}
