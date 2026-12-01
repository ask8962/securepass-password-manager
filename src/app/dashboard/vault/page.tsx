"use client";

import Link from "next/link";
import { Lock, KeyRound, FlaskConical, ArrowRight } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";

export default function VaultPage() {
  return (
    <DashboardShell
      title="My Passwords"
      subtitle="Encrypted credential vault"
    >
      <section className="rounded-xl border border-card-border bg-card-bg p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted-light text-accent">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Encrypted Vault Coming in Milestones 3 &amp; 4
        </h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
          To keep your credentials genuinely protected, vault setup requires the master passphrase key-wrapping architecture (Milestone 3) and strict Firestore Security Rules (Milestone 4). No mock or unencrypted password records are stored here.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/generator"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Try Password Generator</span>
          </Link>
          <Link
            href="/dashboard/crypto-demo"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-card-border bg-white px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
          >
            <FlaskConical className="h-3.5 w-3.5 text-accent" />
            <span>Open Encryption Lab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </DashboardShell>
  );
}
