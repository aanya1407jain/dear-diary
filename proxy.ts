import { NextResponse, type NextRequest } from "next/server";
import { convexAuthNextjsProxy, nextjsProxyRedirect } from "@/lib/auth/server";

/** Pages that need a signed-in account. */
const PRIVATE_PREFIXES = [
  "/desk",
  "/diary",
  "/setup",
  "/unlock",
  "/recover",
  "/settings",
  "/letters",
];
/** Pages a signed-in person shouldn't land on. */
const AUTH_PAGES = ["/login", "/signup"];

function convexOrigins(): string {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return "";
  const u = new URL(url);
  const ws = `${u.protocol === "https:" ? "wss:" : "ws:"}//${u.host}`;
  const site = process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? "";
  return `${u.origin} ${ws} ${site}`.trim();
}

/**
 * Strict Content-Security-Policy: scripts only from us, with a fresh nonce per
 * request (no third-party scripts, ever). Network only to us and Convex.
 * 'wasm-unsafe-eval' is for libsodium's WebAssembly (Argon2id, XChaCha20).
 */
function buildCsp(nonce: string): string {
  const dev = process.env.NODE_ENV !== "production";
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
    // React renders style="" attributes (animations); styles can't run code.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `font-src 'self'`,
    `media-src 'self' blob:`,
    `connect-src 'self' ${convexOrigins()}${dev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
    `worker-src 'self' blob:`,
    `manifest-src 'self'`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    dev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");
}

const withAuth = (nonce: string, csp: string) =>
  convexAuthNextjsProxy(async (request, ctx) => {
    const { pathname } = request.nextUrl;
    const isPrivate = PRIVATE_PREFIXES.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );
    const isAuthPage = AUTH_PAGES.includes(pathname);

    if (isPrivate || isAuthPage) {
      const signedIn = await ctx.isAuthenticated();
      if (isPrivate && !signedIn) return nextjsProxyRedirect(request, "/login");
      if (isAuthPage && signedIn) return nextjsProxyRedirect(request, "/desk");
    }

    // Hand the CSP to Next on the *request* so it nonces its own scripts.
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", csp);
    return NextResponse.next({ request: { headers } });
  });

export default async function proxy(request: NextRequest) {
  const nonce = Buffer.from(
    crypto.getRandomValues(new Uint8Array(16)),
  ).toString("base64");
  const csp = buildCsp(nonce);
  const response = await withAuth(nonce, csp)(request);
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  );
  // Never let a browser or proxy keep a copy of a diary page.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|icons/|sounds/|stickers/|textures/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
