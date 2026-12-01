"use client";

import Link from "next/link";
import { useState } from "react";
import {
  UserCheck,
  Clock,
  Shield,
  Download,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";
import { useSession } from "@/context/SessionContext";
import { getFirebaseAuthErrorMessage } from "@/lib/authValidation";

export default function SettingsPage() {
  const { user, linkGoogleAccount } = useAuth();
  const { config } = useSession();

  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);
  const [linkMessage, setLinkMessage] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  const providerIds = user?.providerData.map((p) => p.providerId) ?? [];
  const hasGoogleLinked = providerIds.includes("google.com");

  function formatProviderLabel(id: string): string {
    switch (id) {
      case "password":
        return "Email / Password";
      case "google.com":
        return "Google";
      default:
        return id;
    }
  }

  async function handleLinkGoogle() {
    setLinkError(null);
    setLinkMessage(null);
    setIsLinkingGoogle(true);
    try {
      await linkGoogleAccount();
      setLinkMessage(
        "Google Sign-In is now linked to this Firebase user ID. Your vault master passphrase remains required."
      );
    } catch (err: unknown) {
      setLinkError(
        getFirebaseAuthErrorMessage(
          err,
          "Could not link Google Sign-In to this account."
        )
      );
    } finally {
      setIsLinkingGoogle(false);
    }
  }

  return (
    <DashboardShell
      title="Settings"
      subtitle="Account details and active timeout configuration"
    >
      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-card-border pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
            <UserCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Account Profile
            </h2>
            <p className="text-xs text-muted">
              Managed through Firebase Authentication
            </p>
          </div>
        </div>

        <dl className="mt-4 space-y-3 text-xs">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-muted">Full name</dt>
            <dd className="font-medium text-foreground">
              {user?.displayName || "Not set"}
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-muted">Email address</dt>
            <dd className="font-medium text-foreground">
              {user?.email || "Not signed in"}
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-muted">Email verification</dt>
            <dd className="font-medium text-foreground">
              {user ? (user.emailVerified ? "Verified" : "Unverified") : "N/A"}
            </dd>
          </div>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <dt className="text-muted">Sign-in methods</dt>
            <dd className="font-medium text-foreground">
              {providerIds.length > 0
                ? providerIds.map(formatProviderLabel).join(", ")
                : "N/A"}
            </dd>
          </div>
        </dl>

        {user && !hasGoogleLinked && (
          <div className="mt-4 border-t border-card-border pt-4">
            {linkError && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{linkError}</span>
              </div>
            )}
            {linkMessage && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{linkMessage}</span>
              </div>
            )}

            {user.emailVerified ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] leading-relaxed text-muted">
                  Link Google Sign-In to this verified account UID. Vault keys and existing data stay isolated per user ID.
                </p>
                <button
                  type="button"
                  onClick={() => void handleLinkGoogle()}
                  disabled={isLinkingGoogle}
                  className="shrink-0 rounded-lg border border-card-border bg-white px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted-light disabled:opacity-50"
                >
                  {isLinkingGoogle ? "Linking Google..." : "Link Google Sign-In"}
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-muted">
                Verify your email address before linking Google Sign-In to this account.
              </p>
            )}
          </div>
        )}

        {user && hasGoogleLinked && linkMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{linkMessage}</span>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-card-border pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Session &amp; Auto-Lock Timeouts
            </h2>
            <p className="text-xs text-muted">
              Configured via environment variables with validated defaults
            </p>
          </div>
        </div>

        <dl className="mt-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-muted">Vault auto-lock inactivity</dt>
            <dd className="font-mono font-medium text-foreground">
              {config.vaultAutoLockSeconds} seconds
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Automatic idle sign-out</dt>
            <dd className="font-mono font-medium text-foreground">
              {config.idleLogoutSeconds} seconds
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Pre-logout warning countdown</dt>
            <dd className="font-mono font-medium text-foreground">
              {config.warningSeconds} seconds before idle logout
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Maximum session duration</dt>
            <dd className="font-mono font-medium text-foreground">
              {config.maxSessionSeconds} seconds
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-foreground">
              Security &amp; MFA Controls
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Manage vault lock, email verification, and review TOTP MFA status inside the Security Center.
          </p>
          <Link
            href="/dashboard/security"
            className="mt-3 inline-block text-xs font-medium text-accent hover:underline"
          >
            Go to Security Center →
          </Link>
        </section>

        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-foreground">
              Encrypted Backup &amp; Restore
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Export an encrypted JSON vault backup or restore credentials safely in the Security Center.
          </p>
          <Link
            href="/dashboard/security"
            className="mt-3 inline-block text-xs font-medium text-accent hover:underline"
          >
            Open Backup Controls →
          </Link>
        </section>
      </div>
    </DashboardShell>
  );
}
