import { GoogleAuthProvider } from "firebase/auth";

/**
 * Google OAuth: force account selector and request email scope.
 */
export function createGoogleAuthProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope("email");
  provider.addScope("profile");
  provider.setCustomParameters({
    prompt: "select_account",
  });
  return provider;
}

/**
 * Map Firebase Auth error codes to user-friendly messages.
 */
export function firebaseAuthMessage(code: string): string {
  const messages: Record<string, string> = {
    "auth/popup-closed-by-user":
      "Sign-in window was closed before completing. Please try again.",
    "auth/popup-blocked":
      "Your browser blocked the sign-in popup. Please allow popups for this site.",
    "auth/unauthorized-domain":
      "This domain is not authorised in Firebase. Go to Firebase Console → Authentication → Settings → Authorised domains and add this domain.",
    "auth/operation-not-allowed":
      "Google sign-in is not enabled. In Firebase Console → Authentication → Sign-in method, enable Google.",
    "auth/network-request-failed":
      "Network error. Please check your connection and try again.",
    "auth/cancelled-popup-request":
      "Only one sign-in window can be open at a time. Please wait and try again.",
    "auth/internal-error":
      "Internal authentication error. Try a different browser or try again later.",
  };
  return messages[code] ?? `Authentication error (${code}). Check browser console (F12) for details.`;
}
