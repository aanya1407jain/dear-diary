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
| `BREVO_API_KEY` | from brevo.com (SMTP & API → API keys, transactional email only); sends verify / magic-link / reset emails |
| `AUTH_EMAIL_FROM` | e.g. `Dear Diary <you@example.com>`; the address must be a verified sender in Brevo |
| `AUTH_GOOGLE_CLIENT_ID` / `AUTH_GOOGLE_CLIENT_SECRET` | Google OAuth client (see below) |

### Google sign-in

1. Google Cloud Console → APIs & Services → Credentials → *Create OAuth client ID* → Web application.
2. Authorized redirect URI: `<NEXT_PUBLIC_CONVEX_SITE_URL>/oauth/google/callback`
   (local: `http://127.0.0.1:3211/oauth/google/callback`).
3. Put the client id and secret in the two env vars above.

## How privacy is split

- **Account login** (Convex Auth, email+password / magic link / Google): only
  decides who can sync. The refresh token lives in an httpOnly cookie.
- **Diary key** (`lib/crypto`): passphrase → Argon2id (64 MiB, 3 passes) →
  wraps a random master key (XChaCha20-Poly1305). A 24-word BIP39 recovery
  phrase wraps the same master key. Convex stores only the salt, the two
  wrapped keys and a SHA-256 "proof hash" (needed to change the passphrase).
- **Quick lock** (`lib/vault/device.ts`): PIN (Argon2id) or fingerprint/face
  (WebAuthn PRF) wraps a local copy of the master key, wrapped again by a
  non-extractable WebCrypto key in IndexedDB. 10 wrong PINs wipe it.
- **Auto-lock / panic** (`lib/vault`): locks on tab hide, after idle minutes
  (default 2), and on Esc Esc / triple-tap / double-tap top-right corner,
  which also swaps to a plain to-do list at `/notes`.

Run the crypto tests with `npm test`.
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
