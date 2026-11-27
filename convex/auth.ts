/**
 * Layer A — account login. This only proves *who* is syncing; it can never
 * decrypt a diary (that needs the diary passphrase, Layer B, on the device).
 */
import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";
import { makeFunctionReference } from "convex/server";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupEmailPassword } from "@convex-dev/auth/methods/email-password/server";
import { setupEmailMagicLink } from "@convex-dev/auth/methods/email-magic-link/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";

const SITE_URL = env.SITE_URL;

// Emails go out through Brevo (see convex/email.ts). The auth library only
// knows the Resend component's shape, so our sender has the same arguments
// and stands in for it. The real API key is read inside the sender, never
// passed around.
const emailSender = {
  kind: "resend" as const,
  // Referenced by name: going through `internal` here would make the types circular.
  sendEmail: makeFunctionReference("email:sendEmail") as unknown as typeof components.resend.lib.sendEmail,
  apiKey: "brevo",
  from: env.AUTH_EMAIL_FROM,
};

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const {
  signUpWithEmailPassword,
  completeSignUpWithEmailPassword,
  signInWithEmailPassword,
  changePassword,
  startPasswordRecovery,
  checkPasswordRecovery,
  completePasswordRecovery,
  startChangeEmail,
  completeChangeEmail,
} = setupEmailPassword(auth, {
  component: components.authEmail,
  passwordComponent: components.authPassword,
  emailSender,
  urls: {
    signUp: `${SITE_URL}/verify-email`,
    changeEmail: `${SITE_URL}/confirm-email`,
    recovery: `${SITE_URL}/reset-password`,
  },
}).attachUserCallbacks({
  createUser: internal.users.createUserEmailPassword,
});

export const { sendEmailMagicLink, signInWithEmailMagicLink } =
  setupEmailMagicLink(auth, {
    component: components.authEmail,
    emailSender,
    url: `${SITE_URL}/magic-link`,
  }).attachUserCallbacks({
    createUser: internal.users.createUserEmailMagicLink,
  });

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(
  auth,
  {
    component: components.authGoogle,
    allowedRedirectOrigins: [SITE_URL],
  },
).attachUserCallbacks({ createUser: internal.users.createUserGoogle });
