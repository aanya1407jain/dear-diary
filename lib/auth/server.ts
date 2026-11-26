import "server-only";
import { setupConvexAuthNextjs } from "@convex-dev/auth/ssr/nextjs";
import { setupConvexAuthServer } from "@convex-dev/auth/ssr";
import { api } from "@/convex/_generated/api";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL!;

/**
 * Session tokens: the refresh token lives only in an httpOnly cookie, so page
 * JavaScript (and any injected script) can never read it.
 */
export const {
  convexAuthNextjsProxy,
  nextjsProxyRedirect,
  isAuthenticatedNextjs,
  ConvexAuthNextjsServerProvider,
} = setupConvexAuthNextjs({
  convexUrl,
  refreshSession: api.auth.refreshSession,
  isAuthenticated: api.auth.isAuthenticated,
});

/** Route handlers mounted under /auth/* (signin, refresh, signout). */
export const authRoutes = setupConvexAuthServer({
  convexUrl,
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  // The only functions the sign-in proxy will forward. Anything else is refused.
  signIn: [
    api.auth.signInWithEmailPassword,
    api.auth.completeSignUpWithEmailPassword,
    api.auth.completePasswordRecovery,
    api.auth.signInWithEmailMagicLink,
    api.auth.completeSignInWithGoogle,
  ],
  cookieOptions: { secure: process.env.NODE_ENV === "production" },
});
