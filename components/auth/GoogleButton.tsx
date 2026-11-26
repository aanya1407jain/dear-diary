"use client";

import { useState } from "react";
import { useOauth, useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { api } from "@/convex/_generated/api";
import { Alert, InkButton } from "./AuthShell";

export function GoogleButton() {
  const { signIn } = useSignInWithGoogle(api.auth);
  const { flowError } = useOauth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <InkButton
        type="button"
        variant="ghost"
        pending={pending}
        onClick={async () => {
          setError(null);
          setPending(true);
          // Come back to /login (public), which forwards to /desk once signed in.
          const result = await signIn({ redirectTo: `${window.location.origin}/login` });
          if (result.status === "error") {
            setPending(false);
            setError("Google sign-in isn't available right now.");
          }
        }}
      >
        continue with Google
      </InkButton>
      {(error || flowError) && <Alert>{error ?? "Google sign-in didn't finish. Try again?"}</Alert>}
    </div>
  );
}
