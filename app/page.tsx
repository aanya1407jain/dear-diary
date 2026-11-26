import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: { absolute: "Dear Diary · a private diary for overthinkers" },
  description: "Write at 3am. A real-feeling diary with pages that turn, end-to-end encrypted so nobody can read it. Not even us.",
  // The landing page is public; diary screens stay out of search engines (see layout).
  robots: { index: true, follow: true },
};

export default function Home() {
  return <Landing />;
}
