"use client";

import Link from "next/link";
import {
  Lock,
  KeyRound,
  Shield,
  FlaskConical,
  ArrowRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();

  const displayIdentity = user?.displayName
    ? `${user.displayName} (${user.email})`
    : user?.email || "Account not signed in";

  return (
    <DashboardShell
      title="Dashboard"
      subtitle={
        user ? `Signed in as ${user.email}` : "Firebase authentication pending"
      }
    >
      {/* Welcome Card */}
      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {user
                ? `Welcome back, ${user.displayName || user.email}`
                : "Welcome to SecurePass"}
            </h2>
            <p className="mt-1 text-xs text-muted">{displayIdentity}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Account Signed In</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                <Clock className="h-3.5 w-3.5" />
                <span>Sign In Required</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Honest Module Overview */}
      <section aria-label="Workspace modules" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Password Vault */}
        <div className="flex flex-col justify-between rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Lock className="h-4 w-4" />
              </div>
              <span className="rounded-full bg-muted-light px-2.5 py-0.5 text-[11px] font-medium text-muted">
                Setup Pending
              </span>
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              My Passwords
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Encrypted vault storage and master passphrase unlock will be added in the next milestones.
            </p>
          </div>
          <div className="mt-4 pt-2">
            <Link
              href="/dashboard/vault"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <span>Open My Passwords</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Password Generator */}
        <div className="flex flex-col justify-between rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <KeyRound className="h-4 w-4" />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                Available
              </span>
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              Password Generator
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Generate strong random passwords locally using the browser Web Crypto CSPRNG.
            </p>
          </div>
          <div className="mt-4 pt-2">
            <Link
              href="/generator"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <span>Generate a password</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Security Center */}
        <div className="flex flex-col justify-between rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Shield className="h-4 w-4" />
              </div>
              <span className="rounded-full bg-muted-light px-2.5 py-0.5 text-[11px] font-medium text-muted">
                Basic Status
              </span>
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              Security Center
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Review your account session, security guidance, and upcoming protection controls.
            </p>
          </div>
          <div className="mt-4 pt-2">
            <Link
              href="/dashboard/security"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <span>View Security Center</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Optional Educational Lab Card */}
      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted-light text-accent">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Educational Encryption Lab
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Inspect how client-side AES-256-GCM encryption and authentication tag verification work in browser memory.
              </p>
            </div>
          </div>

          <Link
            href="/dashboard/crypto-demo"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-card-border bg-white px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
          >
            <span>Open Lab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </DashboardShell>
  );
}
