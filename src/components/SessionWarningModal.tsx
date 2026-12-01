"use client";

import { Clock, LogOut } from "lucide-react";
import { useSession } from "@/context/SessionContext";
import { useAuth } from "@/context/AuthContext";

export default function SessionWarningModal() {
  const { user } = useAuth();
  const {
    showWarning,
    warningRemainingSeconds,
    maxSessionRemainingSeconds,
    staySignedIn,
    logoutNow,
  } = useSession();

  if (!user || !showWarning) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-warning-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-card-border bg-card-bg p-6 shadow-md">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="session-warning-title"
              className="text-sm font-semibold text-foreground"
            >
              Session Expiring Soon
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Due to inactivity, you will be signed out in{" "}
              <strong className="font-mono text-foreground">
                {warningRemainingSeconds}s
              </strong>
              .
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Maximum session time remaining: {maxSessionRemainingSeconds}s
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => void logoutNow()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-card-border bg-white px-4 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout Now</span>
          </button>
          <button
            type="button"
            onClick={staySignedIn}
            className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            Stay Signed In
          </button>
        </div>
      </div>
    </div>
  );
}
