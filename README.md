# Dear Diary

A private, end-to-end encrypted diary for overthinkers. Next.js 16 + Convex.

## Run it locally

Two terminals:

```powershell
npm run convex   # Convex backend (local deployment on :3210)
```

```powershell
npm run dev      # the app on http://localhost:3000
```

The first `npm run convex` asks you to log in to Convex or use a local
deployment, and writes `NEXT_PUBLIC_CONVEX_URL` into `.env.local`.

### Convex env vars (required)

Set them on your deployment (`npx convex env set NAME value`):

| Name | What |
| --- | --- |
| `SITE_URL` | where the app runs, e.g. `http://localhost:3000` |
| `RESEND_API_KEY` | from resend.com, sends verify / magic-link / reset emails |
| `AUTH_EMAIL_FROM` | e.g. `Dear Diary <onboarding@resend.dev>` (Resend's test sender only delivers to your own Resend email) |
| `AUTH_GOOGLE_CLIENT_ID` / `AUTH_GOOGLE_CLIENT_SECRET` | Google OAuth client (see below) |

### Google sign-in

1. Google Cloud Console → APIs & Services → Credentials → *Create OAuth client ID* → Web application.
2. Authorized redirect URI: `<NEXT_PUBLIC_CONVEX_SITE_URL>/oauth/google/callback`
   (local: `http://127.0.0.1:3211/oauth/google/callback`).
3. Put the client id and secret in the two env vars above.

## How privacy is split

- **Account login** (Convex Auth, email+password / magic link / Google): only
  decides who can sync. The refresh token lives in an httpOnly cookie.
- **Diary key** (Phase 2): a passphrase that never leaves the device. Every
  word is encrypted before it reaches Convex.
- Convex has no row-level security, so every function goes through
  `convex/lib/owner.ts` (`requireUserId` + `getOwned`).
- `proxy.ts` sets a strict nonce-based CSP, `no-store` caching and
  no-referrer on every page.

## Layout

```
app/            routes: (auth) login/signup/links, (private) desk/setup, /auth/* session routes
components/     auth screens, desk…
convex/         schema, auth, owner-checked functions
lib/auth/       Convex Auth Next.js wiring, friendly error messages
themes/         design tokens for all 6 themes
proxy.ts        CSP + session refresh + private-route redirects
```
