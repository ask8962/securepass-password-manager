"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import {
  FIREBASE_NOT_CONFIGURED_MESSAGE,
  MIN_LOGIN_PASSWORD_LENGTH,
  getFirebaseAuthErrorMessage,
  validateEmailField,
  validatePasswordField,
} from "@/lib/authValidation";

function getReasonBanner(reason: string | null): string | null {
  switch (reason) {
    case "idle":
      return "You were signed out due to inactivity to keep your account safe.";
    case "max-session":
      return "Your session reached its maximum configured lifetime. Please sign in again.";
    case "signed-out":
      return "You have been signed out.";
    default:
      return null;
  }
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, sendPasswordReset, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);

  // Forgot password inline panel state
  const [showResetPanel, setShowResetPanel] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const reasonBanner = getReasonBanner(searchParams.get("reason"));

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  function validate(): boolean {
    const newErrors: { email?: string; password?: string } = {};

    const emailError = validateEmailField(email);
    if (emailError) {
      newErrors.email = emailError;
    }

    // Use Firebase's 6-character minimum on login so valid existing accounts are not rejected.
    const passwordError = validatePasswordField(password, MIN_LOGIN_PASSWORD_LENGTH);
    if (passwordError) {
      newErrors.password = passwordError;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (!validate()) return;

    if (!isFirebaseConfigured() || !auth) {
      setAuthError(FIREBASE_NOT_CONFIGURED_MESSAGE);
      return;
    }

    setIsSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.push("/dashboard");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "unknown";
      console.error("Firebase Login Error:", code);
      setAuthError(
        getFirebaseAuthErrorMessage(err, "Failed to sign in. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setAuthError(null);
    setErrors({});

    if (!isFirebaseConfigured() || !auth) {
      setAuthError(FIREBASE_NOT_CONFIGURED_MESSAGE);
      return;
    }

    setIsGoogleSubmitting(true);
    try {
      await signInWithGoogle();
      router.push("/dashboard");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "unknown";
      console.error("Firebase Google Sign-In Error:", code);
      setAuthError(
        getFirebaseAuthErrorMessage(
          err,
          "Failed to sign in with Google. Please try again."
        )
      );
    } finally {
      setIsGoogleSubmitting(false);
    }
  }

  function handleOpenReset() {
    setResetEmail(email.trim());
    setResetError(null);
    setResetSuccess(null);
    setShowResetPanel(true);
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    setResetError(null);
    setResetSuccess(null);

    const emailError = validateEmailField(resetEmail);
    if (emailError) {
      setResetError(emailError);
      return;
    }

    if (!isFirebaseConfigured() || !auth) {
      setResetError(FIREBASE_NOT_CONFIGURED_MESSAGE);
      return;
    }

    setIsSendingReset(true);
    try {
      await sendPasswordReset(resetEmail);
      setResetSuccess(
        "If an account exists for that email address, a password reset link has been sent. Please check your inbox and spam folder."
      );
    } catch (err: unknown) {
      console.error("Firebase Password Reset Error:", err);
      setResetError(
        getFirebaseAuthErrorMessage(
          err,
          "Could not send password reset email. Please try again."
        )
      );
    } finally {
      setIsSendingReset(false);
    }
  }

  if (loading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        {user ? "Redirecting to dashboard..." : "Checking session..."}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 sm:px-6">
      <div className="w-full max-w-sm">
        {/* Logo and heading */}
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-semibold text-foreground"
          >
            <ShieldCheck className="h-6 w-6 text-accent" />
            <span className="text-lg tracking-tight">SecurePass</span>
          </Link>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-foreground">
            Sign in to your account
          </h1>
          <p className="mt-1 text-xs text-muted">
            Enter your credentials to access your vault.
          </p>
        </div>

        {/* Session reason banner */}
        {reasonBanner && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{reasonBanner}</span>
          </div>
        )}

        {/* Card */}
        <div className="rounded-xl border border-card-border bg-card-bg p-6 shadow-xs sm:p-8">
          {!showResetPanel ? (
            <>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {authError && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div className="leading-relaxed">{authError}</div>
                </div>
              )}

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-foreground"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) {
                      setErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="you@example.com"
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-foreground outline-none transition-colors ${
                    errors.email
                      ? "border-red-500 focus:border-red-500"
                      : "border-card-border focus:border-accent"
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-foreground"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenReset}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) {
                        setErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="••••••••"
                    className={`w-full rounded-lg border bg-white px-3 py-2 pr-10 text-sm text-foreground outline-none transition-colors ${
                      errors.password
                        ? "border-red-500 focus:border-red-500"
                        : "border-card-border focus:border-accent"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password}</p>
                )}
              </div>

              {/* Submit button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting || isGoogleSubmitting}
                  className="w-full rounded-lg bg-accent py-2.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  {isSubmitting ? "Signing in..." : "Sign In"}
                </button>
              </div>
              </form>

              <GoogleSignInButton
                onClick={() => void handleGoogleSignIn()}
                disabled={isSubmitting}
                isLoading={isGoogleSubmitting}
              />
            </>
          ) : (
            <form onSubmit={handlePasswordReset} className="space-y-4" noValidate>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Reset Firebase account password
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  This resets your login password only. It does not reset or recover your vault master passphrase.
                </p>
              </div>

              {resetError && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{resetError}</span>
                </div>
              )}

              {resetSuccess && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{resetSuccess}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-medium text-foreground"
                >
                  Account email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isSendingReset}
                  className="w-full rounded-lg bg-accent py-2.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  {isSendingReset ? "Sending reset email..." : "Send Reset Link"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetPanel(false)}
                  className="w-full rounded-lg border border-card-border bg-white py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* Switch to Register */}
          <div className="mt-6 border-t border-card-border pt-4 text-center">
            <p className="text-xs text-muted">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-medium text-accent hover:underline"
              >
                Get started
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading sign in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
