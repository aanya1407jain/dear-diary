"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Anonymous visit counts (Vercel Web Analytics: no cookies) for the public
 * pages only. Nothing is ever sent from inside the diary, from the decoy notes
 * page, or from the email-link pages (their URLs carry one-time login tokens).
 */
const PUBLIC = new Set(["/", "/login", "/signup", "/privacy"]);

function publicOnly(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (!PUBLIC.has(url.pathname)) return null;
  // Never send query strings or fragments.
  return { ...event, url: url.origin + url.pathname };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={publicOnly} />;
}
