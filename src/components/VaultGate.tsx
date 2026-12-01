"use client";

import { useState } from "react";
import {
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { useVault } from "@/context/VaultContext";
import {
  MIN_MASTER_PASSPHRASE_LENGTH,
  evaluateMasterPassphraseStrength,
} from "@/lib/vaultCrypto";

export default function VaultGate() {
  const { status, error, isBusy, setupVault, unlockVault, reloadVaultMetadata } =
    useVault();

  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [acknowledgedWarning, setAcknowledgedWarning] = useState(false);
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (status === "loading") {
    return (
      <section className="rounded-xl border border-card-border bg-card-bg p-8 text-center shadow-xs">
        <p className="text-xs text-muted">Checking vault status...</p>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="space-y-2 text-xs text-amber-900">
            <h2 className="text-sm font-semibold">
              Unable to connect to your cloud vault
            </h2>
            <p className="leading-relaxed text-amber-800">
              {error || "Could not load your vault metadata from Cloud Firestore."}
            </p>
            <p className="leading-relaxed text-amber-800">
              If this is a new setup for project{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                pass-c6c3a
              </code>
              , verify Cloud Firestore Database is enabled and Firestore Security Rules are published in Firebase Console.
            </p>
            <button
              type="button"
              onClick={() => void reloadVaultMetadata()}
              className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Connection</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (status === "needs_setup") {
    const strength = evaluateMasterPassphraseStrength(passphrase);

    async function handleSetupSubmit(e: React.FormEvent) {
      e.preventDefault();
      setFormError(null);

      if (passphrase.length < MIN_MASTER_PASSPHRASE_LENGTH) {
        setFormError(
          `Master passphrase must be at least ${MIN_MASTER_PASSPHRASE_LENGTH} characters.`
        );
        return;
      }
      if (passphrase !== confirmPassphrase) {
        setFormError("Master passphrases do not match.");
        return;
      }
      if (!acknowledgedWarning) {
        setFormError(
          "Please confirm that you understand your master passphrase cannot be reset by email."
        );
        return;
      }

      try {
        await setupVault(passphrase);
        setPassphrase("");
        setConfirmPassphrase("");
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Failed to initialize vault.";
        setFormError(message);
      }
    }

    return (
      <section className="mx-auto max-w-lg rounded-xl border border-card-border bg-card-bg p-6 shadow-xs sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted-light text-accent">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Create Your Vault
            </h2>
            <p className="text-xs text-muted">
              Choose a separate master passphrase to protect your saved passwords.
            </p>
          </div>
        </div>

        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-semibold">Important recovery notice</p>
            <p className="text-amber-800">
              Your master passphrase is never stored on our servers and cannot be reset using Forgot Password. If you forget it without an external encrypted backup, your vault records may become permanently inaccessible.
            </p>
          </div>
        </div>

        <form onSubmit={handleSetupSubmit} className="space-y-4" noValidate>
          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="setup-master-passphrase"
              className="block text-xs font-medium text-foreground"
            >
              Master passphrase
            </label>
            <div className="relative mt-1.5">
              <input
                id="setup-master-passphrase"
                type={showPassphrase ? "text" : "password"}
                autoComplete="new-password"
                value={passphrase}
                onChange={(e) => {
                  setPassphrase(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder={`At least ${MIN_MASTER_PASSPHRASE_LENGTH} characters`}
                className="w-full rounded-lg border border-card-border bg-white px-3 py-2 pr-10 text-sm text-foreground outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassphrase(!showPassphrase)}
                aria-label={
                  showPassphrase ? "Hide master passphrase" : "Show master passphrase"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
              >
                {showPassphrase ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {passphrase && (
              <div className="mt-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted">Passphrase strength:</span>
                  <span className="font-medium text-foreground">
                    {strength.label}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted-light">
                  <div
                    className={`h-full transition-all duration-150 ${strength.color}`}
                    style={{ width: strength.width }}
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="confirm-master-passphrase"
              className="block text-xs font-medium text-foreground"
            >
              Confirm master passphrase
            </label>
            <input
              id="confirm-master-passphrase"
              type={showPassphrase ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassphrase}
              onChange={(e) => {
                setConfirmPassphrase(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Re-enter your master passphrase"
              className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-card-border p-3 text-xs text-foreground">
            <input
              type="checkbox"
              checked={acknowledgedWarning}
              onChange={(e) => {
                setAcknowledgedWarning(e.target.checked);
                if (formError) setFormError(null);
              }}
              className="mt-0.5 h-4 w-4 rounded accent-accent"
            />
            <span className="leading-relaxed text-muted">
              I understand that my master passphrase stays on my device and cannot be recovered by SecurePass if forgotten.
            </span>
          </label>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full rounded-lg bg-accent py-2.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {isBusy ? "Initializing encrypted vault..." : "Create Encrypted Vault"}
          </button>
        </form>
      </section>
    );
  }

  // Default locked state ("locked")
  async function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!passphrase) {
      setFormError("Please enter your master passphrase.");
      return;
    }

    try {
      await unlockVault(passphrase);
      setPassphrase("");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Incorrect master passphrase or corrupted vault data.";
      setFormError(message);
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-card-border bg-card-bg p-6 shadow-xs sm:p-8">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted-light text-accent">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Unlock Your Vault
          </h2>
          <p className="text-xs text-muted">
            Enter your master passphrase to view and manage saved passwords.
          </p>
        </div>
      </div>

      <form onSubmit={handleUnlockSubmit} className="space-y-4" noValidate>
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="unlock-master-passphrase"
            className="block text-xs font-medium text-foreground"
          >
            Master passphrase
          </label>
          <div className="relative mt-1.5">
            <input
              id="unlock-master-passphrase"
              type={showPassphrase ? "text" : "password"}
              autoComplete="off"
              value={passphrase}
              onChange={(e) => {
                setPassphrase(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Enter master passphrase"
              className="w-full rounded-lg border border-card-border bg-white px-3 py-2 pr-10 text-sm text-foreground outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={() => setShowPassphrase(!showPassphrase)}
              aria-label={
                showPassphrase ? "Hide master passphrase" : "Show master passphrase"
              }
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
            >
              {showPassphrase ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isBusy}
          className="w-full rounded-lg bg-accent py-2.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          {isBusy ? "Unlocking vault..." : "Unlock Vault"}
        </button>
      </form>
    </section>
  );
}
