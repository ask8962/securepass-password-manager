export const MIN_LOGIN_PASSWORD_LENGTH = 6;
export const MIN_REGISTER_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const FIREBASE_NOT_CONFIGURED_MESSAGE =
  "Firebase is not configured yet. Please add your Firebase credentials to .env.local to enable authentication. (See docs/FINAL-PROJECT-2026/06-firebase-and-database.md)";

export function validateNameField(name: string): string | undefined {
  if (!name.trim()) {
    return "Full name is required.";
  }
  if (name.trim().length > 100) {
    return "Full name must be 100 characters or fewer.";
  }
  return undefined;
}

export function validateEmailField(email: string): string | undefined {
  if (!email.trim()) {
    return "Email address is required.";
  }
  if (!EMAIL_PATTERN.test(email.trim())) {
    return "Please enter a valid email address.";
  }
  return undefined;
}

export function validatePasswordField(
  password: string,
  minLength: number
): string | undefined {
  if (!password) {
    return "Password is required.";
  }
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return undefined;
}

export function getFirebaseAuthErrorMessage(
  err: unknown,
  fallbackMessage: string
): string {
  const error = err as { code?: string; message?: string };

  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Invalid email or password. Please check your credentials.";
    case "auth/email-already-in-use":
      return "This email address is already registered. Please sign in instead.";
    case "auth/invalid-email":
    case "auth/missing-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return `Password is too weak. Please use at least ${MIN_REGISTER_PASSWORD_LENGTH} characters.`;
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";
    case "auth/requires-recent-login":
      return "For your security, please sign out and sign in again before completing this action.";
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "This verification or reset link has expired or was already used. Please request a new one.";
    case "auth/popup-closed-by-user":
      return "Google sign-in was cancelled before completing.";
    case "auth/cancelled-popup-request":
      return "Sign-in popup request was cancelled by a newer attempt. Please try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Allow popups for this site and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google Sign-In in Firebase Console (Authentication → Settings → Authorized domains).";
    case "auth/operation-not-allowed":
      return "Google Sign-In is not enabled in Firebase Authentication yet. Enable Google under Sign-in method in Firebase Console.";
    case "auth/account-exists-with-different-credential":
      return "An account with this email already exists using another sign-in method. Sign in with your original method first; SecurePass never merges separate encrypted vaults automatically.";
    case "auth/credential-already-in-use":
      return "This Google account is already associated with another user ID. Separate encrypted vaults cannot be merged automatically.";
    case "auth/provider-already-linked":
      return "Google Sign-In is already linked to this account.";
    case "auth/web-storage-unsupported":
      return "Browser storage settings prevented Google Sign-In from completing. Enable cookies/storage and try again.";
    case "auth/multi-factor-auth-required":
      return "Two-factor authentication is required for this account.";
    case "auth/invalid-verification-code":
      return "The verification code is invalid. Please check your authenticator app and try again.";
    case "auth/totp-challenge-timeout":
      return "The verification challenge timed out. Please sign in again.";
    default:
      return error?.message || fallbackMessage;
  }
}
