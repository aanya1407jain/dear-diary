import { defineApp } from "convex/server";
import { v } from "convex/values";
import auth from "@convex-dev/auth/convex.config";
import authEmail from "@convex-dev/auth/components/email/convex.config";
import authPassword from "@convex-dev/auth/components/password/convex.config";
import authGoogle from "@convex-dev/auth/components/google/convex.config";
import resend from "@convex-dev/resend/convex.config";

/**
 * Deployment env vars. Set them with `npx convex env set NAME value`.
 * None of these can read a diary: they only run login and email.
 */
const app = defineApp({
  env: {
    /** Public origin of the Next.js app, used in emailed links. */
    SITE_URL: v.string(),
    /** Brevo API key for verification / magic-link / reset emails. */
    BREVO_API_KEY: v.string(),
    /** "Dear Diary <you@example.com>" — the address must be a verified Brevo sender. */
    AUTH_EMAIL_FROM: v.string(),
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
  },
});

app.use(auth);
app.use(authEmail);
app.use(authPassword);
app.use(authGoogle, {
  httpPrefix: "/oauth/google",
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
});
app.use(resend);

export default app;
