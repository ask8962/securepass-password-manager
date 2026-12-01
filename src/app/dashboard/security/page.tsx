"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Shield,
  Lock,
  Unlock,
  LogOut,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Download,
  Upload,
  Mail,
  RefreshCw,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import { useSession } from "@/context/SessionContext";
import { getFirebaseAuthErrorMessage } from "@/lib/authValidation";
import {
  MIN_BACKUP_PASSPHRASE_LENGTH,
  createEncryptedBackup,
  decryptEncryptedBackup,
  parseEncryptedBackupJson,
} from "@/lib/vaultBackup";

export default function SecurityCenterPage() {
  const { user, sendVerificationEmail, refreshUser } = useAuth();
  const {
    status: vaultStatus,
    items,
    lockVault,
    importCredentials,
  } = useVault();
  const {
    config,
    idleRemainingSeconds,
    maxSessionRemainingSeconds,
    vaultRemainingSeconds,
    logoutNow,
  } = useSession();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isSendingVerify, setIsSendingVerify] = useState(false);

  // Backup Export State
  const [exportPassphrase, setExportPassphrase] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Backup Restore State
  const [restoreJson, setRestoreJson] = useState<string>("");
  const [restoreFileName, setRestoreFileName] = useState<string>("");
  const [restorePassphrase, setRestorePassphrase] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreSuccess, setRestoreSuccess] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logoutNow();
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleSendVerify() {
    setVerifyMessage(null);
    setVerifyError(null);
    setIsSendingVerify(true);
    try {
      await sendVerificationEmail();
      setVerifyMessage("Verification email sent. Check your inbox.");
    } catch (err: unknown) {
      setVerifyError(
        getFirebaseAuthErrorMessage(err, "Could not send verification email.")
      );
    } finally {
      setIsSendingVerify(false);
    }
  }

  async function handleExportBackup(e: React.FormEvent) {
    e.preventDefault();
    setExportError(null);
    setExportSuccess(null);

    if (vaultStatus !== "unlocked") {
      setExportError("Unlock your vault before exporting an encrypted backup.");
      return;
    }
    if (exportPassphrase.length < MIN_BACKUP_PASSPHRASE_LENGTH) {
      setExportError(
        `Backup passphrase must be at least ${MIN_BACKUP_PASSPHRASE_LENGTH} characters.`
      );
      return;
    }

    setIsExporting(true);
    try {
      const backupFile = await createEncryptedBackup(items, exportPassphrase);
      const blob = new Blob([JSON.stringify(backupFile, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const dateSlug = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `securepass-backup-${dateSlug}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportPassphrase("");
      setExportSuccess(
        `Exported ${backupFile.itemCount} encrypted ${backupFile.itemCount === 1 ? "record" : "records"}. Store this file outside this device.`
      );
    } catch (err: unknown) {
      setExportError(
        err instanceof Error ? err.message : "Failed to create backup file."
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setRestoreError(null);
    setRestoreSuccess(null);
    const file = e.target.files?.[0];
    if (!file) {
      setRestoreJson("");
      setRestoreFileName("");
      return;
    }
    setRestoreFileName(file.name);
    const text = await file.text();
    setRestoreJson(text);
  }

  async function handleRestoreBackup(e: React.FormEvent) {
    e.preventDefault();
    setRestoreError(null);
    setRestoreSuccess(null);

    if (vaultStatus !== "unlocked") {
      setRestoreError("Unlock your vault before restoring a backup.");
      return;
    }
    if (!restoreJson) {
      setRestoreError("Select a SecurePass encrypted backup JSON file first.");
      return;
    }
    if (!restorePassphrase) {
      setRestoreError("Enter the backup passphrase used when exporting.");
      return;
    }

    setIsRestoring(true);
    try {
      const parsedBackup = parseEncryptedBackupJson(restoreJson);
      const recoveredRecords = await decryptEncryptedBackup(
        parsedBackup,
        restorePassphrase
      );
      const result = await importCredentials(recoveredRecords);

      setRestorePassphrase("");
      setRestoreJson("");
      setRestoreFileName("");
      setRestoreSuccess(
        `Restore verified: added ${result.added} ${result.added === 1 ? "record" : "records"} (${result.skipped} existing duplicate(s) preserved without overwriting).`
      );
    } catch (err: unknown) {
      setRestoreError(
        err instanceof Error ? err.message : "Backup restoration failed."
      );
    } finally {
      setIsRestoring(false);
    }
  }

  return (
    <DashboardShell
      title="Security Center"
      subtitle="Vault protection, session limits, and backup recovery"
    >
      {/* Top Status Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Vault Lock Status */}
        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                {vaultStatus === "unlocked" ? (
                  <Unlock className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Vault Lock Status
                </h2>
                <p className="text-xs text-muted">
                  {vaultStatus === "unlocked"
                    ? `Unlocked (${items.length} records in RAM)`
                    : vaultStatus === "needs_setup"
                      ? "Not initialized yet"
                      : "Locked"}
                </p>
              </div>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                vaultStatus === "unlocked"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-card-border bg-muted-light text-foreground"
              }`}
            >
              {vaultStatus === "unlocked" ? "Unlocked" : "Locked"}
            </span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted">
            When locked, decrypted passwords and your unwrapped vault key are discarded from browser memory. Auto-lock triggers after{" "}
            <strong className="text-foreground">
              {config.vaultAutoLockSeconds}s
            </strong>{" "}
            of inactivity.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {vaultStatus === "unlocked" ? (
              <button
                type="button"
                onClick={lockVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
              >
                <Lock className="h-3.5 w-3.5 text-muted" />
                <span>Lock Vault</span>
              </button>
            ) : (
              <Link
                href="/dashboard/vault"
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>
                  {vaultStatus === "needs_setup"
                    ? "Create Vault"
                    : "Unlock Vault"}
                </span>
              </Link>
            )}
          </div>
        </section>

        {/* Session & Device Logout */}
        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Session &amp; Device Controls
                </h2>
                <p className="text-xs text-muted">
                  {user ? user.email : "Not signed in"}
                </p>
              </div>
            </div>
          </div>

          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-muted">Vault auto-lock timeout</dt>
              <dd className="font-mono font-medium text-foreground">
                {config.vaultAutoLockSeconds}s{" "}
                {vaultStatus === "unlocked"
                  ? `(${vaultRemainingSeconds}s left)`
                  : ""}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Idle logout timeout</dt>
              <dd className="font-mono font-medium text-foreground">
                {config.idleLogoutSeconds}s ({idleRemainingSeconds}s left)
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Maximum session limit</dt>
              <dd className="font-mono font-medium text-foreground">
                {config.maxSessionSeconds}s ({maxSessionRemainingSeconds}s left)
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Signing out ends the session on this browser. Revoking refresh tokens across other signed-in devices requires trusted backend Admin SDK support.
          </p>

          {user && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => void handleLogout()}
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
      </div>

      {/* Email Verification & Official MFA Status */}
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Email Verification
                </h2>
                <p className="text-xs text-muted">
                  {user?.emailVerified
                    ? "Verified via Firebase Auth"
                    : "Not yet verified"}
                </p>
              </div>
            </div>
            {user?.emailVerified && (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
          </div>

          {verifyMessage && (
            <p className="mt-3 text-xs text-emerald-700">{verifyMessage}</p>
          )}
          {verifyError && (
            <p className="mt-3 text-xs text-red-700">{verifyError}</p>
          )}

          {user && !user.emailVerified && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleSendVerify()}
                disabled={isSendingVerify}
                className="rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                {isSendingVerify ? "Sending..." : "Send Verification Email"}
              </button>
              <button
                type="button"
                onClick={() => void refreshUser()}
                className="inline-flex items-center gap-1 rounded-lg border border-card-border bg-white px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Two-Factor Authentication (TOTP)
                </h2>
                <p className="text-xs text-muted">
                  Requires Identity Platform upgrade
                </p>
              </div>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
              Prerequisite Pending
            </span>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted">
            Firebase TOTP MFA requires upgrading project{" "}
            <code className="rounded bg-muted-light px-1 py-0.5 font-mono">
              pass-c6c3a
            </code>{" "}
            to Firebase Authentication with Identity Platform and enabling TOTP MFA in project configuration. Fake frontend-only OTP is intentionally not used, and Google Sign-In is a login provider rather than two-factor authentication.
          </p>
        </section>
      </div>

      {/* Encrypted Backup & Restore */}
      <section className="space-y-4 rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="border-b border-card-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            Encrypted Backup &amp; Restore
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Export an encrypted JSON copy of your vault or restore from an exported backup. Keep backup files in a separate safe location from this device. Without your backup passphrase, exported files cannot be recovered.
          </p>
        </div>

        {vaultStatus !== "unlocked" && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Unlock your vault in{" "}
              <Link href="/dashboard/vault" className="font-medium underline">
                My Passwords
              </Link>{" "}
              before exporting or restoring encrypted backups.
            </span>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Export Backup */}
          <form onSubmit={handleExportBackup} className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Download className="h-4 w-4 text-accent" />
              <span>Export Encrypted Backup</span>
            </h3>
            <p className="text-xs text-muted">
              Choose a backup passphrase (at least {MIN_BACKUP_PASSPHRASE_LENGTH} characters). Plaintext passwords and keys are never written to the file.
            </p>

            {exportError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{exportError}</span>
              </div>
            )}
            {exportSuccess && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{exportSuccess}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="export-backup-passphrase"
                className="block text-xs font-medium text-foreground"
              >
                Backup passphrase
              </label>
              <input
                id="export-backup-passphrase"
                type="password"
                value={exportPassphrase}
                onChange={(e) => setExportPassphrase(e.target.value)}
                disabled={vaultStatus !== "unlocked"}
                placeholder={`At least ${MIN_BACKUP_PASSPHRASE_LENGTH} characters`}
                className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-xs text-foreground outline-none focus:border-accent disabled:bg-muted-light"
              />
            </div>

            <button
              type="submit"
              disabled={vaultStatus !== "unlocked" || isExporting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {isExporting ? "Encrypting backup..." : "Download Encrypted JSON"}
              </span>
            </button>
          </form>

          {/* Restore Backup */}
          <form onSubmit={handleRestoreBackup} className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Upload className="h-4 w-4 text-accent" />
              <span>Restore From Backup</span>
            </h3>
            <p className="text-xs text-muted">
              Validates format and authentication tag before restoring. Existing credentials are never overwritten.
            </p>

            {restoreError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{restoreError}</span>
              </div>
            )}
            {restoreSuccess && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{restoreSuccess}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="restore-backup-file"
                className="block text-xs font-medium text-foreground"
              >
                Encrypted backup file (.json)
              </label>
              <input
                id="restore-backup-file"
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleFileSelect(e)}
                disabled={vaultStatus !== "unlocked"}
                className="mt-1.5 block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border file:border-card-border file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted-light"
              />
              {restoreFileName && (
                <p className="mt-1 text-[11px] text-muted">
                  Selected: {restoreFileName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="restore-backup-passphrase"
                className="block text-xs font-medium text-foreground"
              >
                Backup passphrase
              </label>
              <input
                id="restore-backup-passphrase"
                type="password"
                value={restorePassphrase}
                onChange={(e) => setRestorePassphrase(e.target.value)}
                disabled={vaultStatus !== "unlocked"}
                placeholder="Enter backup passphrase"
                className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-xs text-foreground outline-none focus:border-accent disabled:bg-muted-light"
              />
            </div>

            <button
              type="submit"
              disabled={vaultStatus !== "unlocked" || isRestoring}
              className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {isRestoring ? "Verifying & restoring..." : "Verify & Restore"}
              </span>
            </button>
          </form>
        </div>
      </section>

      {/* Honest Failure Scenarios & Guidance */}
      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <h2 className="text-sm font-semibold text-foreground">
          Practical Security Guidance
        </h2>
        <div className="mt-3 grid gap-4 text-xs text-muted sm:grid-cols-3">
          <div>
            <h3 className="font-semibold text-foreground">If a device is stolen</h3>
            <p className="mt-1 leading-relaxed">
              Inactivity locks the vault after {config.vaultAutoLockSeconds}s and signs out Firebase Auth after {config.idleLogoutSeconds}s. However, an already-unlocked or malware-compromised device can expose keys held in active memory.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">If the database is breached</h3>
            <p className="mt-1 leading-relaxed">
              Firestore stores encrypted AES-256-GCM records rather than plaintext passwords. Attackers could still attempt offline guessing against weak master passphrases, so use a long unique passphrase.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">If you lose network or data</h3>
            <p className="mt-1 leading-relaxed">
              Cloud writes require network connectivity and never fake offline success. Keep encrypted JSON backups off-device, because forgotten master passphrases cannot be recovered by support.
            </p>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
