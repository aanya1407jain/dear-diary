import type { Metadata, Viewport } from "next";
import { ConvexAuthNextjsServerProvider } from "@/lib/auth/server";
import { defaultThemeId, themes, themeVars } from "@/themes";
import { fontVariables } from "./fonts";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Dear Diary", template: "%s · Dear Diary" },
  description: "A private diary that feels like the real thing. Nobody can read it. Not even us.",
  // Diary screens should never end up in a search engine.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  themeColor: "#1c130d",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body style={themeVars(themes[defaultThemeId])} className="min-h-dvh">
        <ConvexAuthNextjsServerProvider>{children}</ConvexAuthNextjsServerProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}
