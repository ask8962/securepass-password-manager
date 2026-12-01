"use client";

import { UserCheck } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <DashboardShell
      title="Settings"
      subtitle="Account profile and workspace preferences"
    >
      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2.5 border-b border-card-border pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
            <UserCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Account Details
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
        </dl>
      </section>

      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">
          Upcoming Preferences
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Session timeout details (Milestone 5) and encrypted backup export/restore tools (Milestone 8) will appear here once those features are implemented and verified.
        </p>
      </section>
    </DashboardShell>
  );
}
