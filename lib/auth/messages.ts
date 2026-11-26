/** Turn auth error codes into kind, human words. Never echo anything typed. */
const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "That email and password don't match. Try once more?",
  USER_NOT_FOUND: "We couldn't find that account.",
  RATE_LIMITED: "Too many tries, yaar. Take a breath and try again in a bit.",
  EMAIL_TAKEN: "There's already an account with that email. Try logging in.",
  EMAIL_ALREADY_REGISTERED: "There's already an account with that email. Try logging in.",
  INVALID_EMAIL: "That email doesn't look quite right.",
  PASSWORD_TOO_SHORT: "Your password needs to be a little longer.",
  PASSWORD_TOO_LONG: "That password is too long.",
  PASSWORD_TOO_WEAK: "Pick a stronger password, please.",
  PASSWORD_PWNED: "That password has shown up in a data leak. Please pick another.",
  MISSING_SECRET:
    "Open this link in the same browser you started from (it's a safety thing).",
  INVALID_CHALLENGE: "This link has expired or was already used. Ask for a new one.",
  INCORRECT_CODE: "This link has expired or was already used. Ask for a new one.",
  EMAIL_NOT_VERIFIED: "Check your inbox and confirm your email first.",
};

export function friendlyAuthError(code: string | undefined): string {
  return (code && MESSAGES[code]) || "Something went wrong. Please try again.";
}
