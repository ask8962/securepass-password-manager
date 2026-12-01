"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shield, Lock, LogOut, CheckCircle2, Clock } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";

export default function SecurityCenterPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <DashboardShell
      title="Security Center"
      subtitle="Account protection and session status"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Account Session Status */}
        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Firebase Account Session
                </h2>
                <p className="text-xs text-muted">
                  {user ? user.email : "Not signed in"}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted-light px-2.5 py-0.5 text-[11px] font-medium text-foreground">
              {user ? (
                <>
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  <span>Active</span>
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3 text-amber-600" />
                  <span>Signed Out</span>
                </>
              )}
            </span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted">
            Signing out clears the Firebase authentication session on this browser. Revoking sessions across other devices requires backend token revocation.
          </p>

          {user && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>
                  {isLoggingOut ? "Signing out..." : "Logout This Device"}
                </span>
              </button>
            </div>
          )}
        </section>

        {/* Vault & 2FA Honest Status */}
        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Vault &amp; Two-Factor Status
                </h2>
                <p className="text-xs text-muted">
                  Current implementation stage
                </p>
              </div>
            </div>
          </div>

          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between border-b border-card-border pb-2">
              <dt className="text-muted">Email verification</dt>
              <dd className="font-medium text-foreground">
                {user?.emailVerified ? "Verified" : "Not verified"}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-card-border pb-2">
              <dt className="text-muted">Master passphrase vault</dt>
              <dd className="font-medium text-muted">Pending (Milestone 3)</dd>
            </div>
            <div className="flex items-center justify-between border-b border-card-border pb-2">
              <dt className="text-muted">Auto-lock &amp; idle timeout</dt>
              <dd className="font-medium text-muted">Pending (Milestone 5)</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Authenticator TOTP MFA</dt>
              <dd className="font-medium text-muted">Pending (Milestone 7)</dd>
            </div>
          </dl>
        </section>
      </div>
    </DashboardShell>
  );
}
