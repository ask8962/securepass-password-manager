"use client";

import { useEffect, useState } from "react";
import { X, Eye, EyeOff, RefreshCw, AlertCircle } from "lucide-react";
import { VaultSecretData } from "@/lib/vaultCrypto";
import { DecryptedVaultItem } from "@/lib/vaultService";
import {
  DEFAULT_GENERATED_PASSWORD_LENGTH,
  DEFAULT_GENERATOR_OPTIONS,
  evaluatePasswordStrength,
  generateCryptographicPassword,
} from "@/lib/passwordGenerator";

interface CredentialModalProps {
  open: boolean;
  initialItem?: DecryptedVaultItem | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (data: VaultSecretData) => Promise<void>;
}

interface CredentialFormBodyProps {
  initialItem?: DecryptedVaultItem | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (data: VaultSecretData) => Promise<void>;
}

function CredentialFormBody({
  initialItem,
  isSaving,
  onClose,
  onSave,
}: CredentialFormBodyProps) {
  const [title, setTitle] = useState(initialItem?.title ?? "");
  const [url, setUrl] = useState(initialItem?.url ?? "");
  const [username, setUsername] = useState(initialItem?.username ?? "");
  const [password, setPassword] = useState(initialItem?.password ?? "");
  const [notes, setNotes] = useState(initialItem?.notes ?? "");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSaving) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSaving, onClose]);

  function handleGenerateShortcut() {
    const result = generateCryptographicPassword(
      DEFAULT_GENERATED_PASSWORD_LENGTH,
      DEFAULT_GENERATOR_OPTIONS
    );
    if (result.password) {
      setPassword(result.password);
      setShowPassword(true);
      setFormError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError("Website or title is required.");
      return;
    }
    if (!username.trim()) {
      setFormError("Username or email is required.");
      return;
    }
    if (!password) {
      setFormError("Password is required.");
      return;
    }
    if (
      title.length > 200 ||
      url.length > 500 ||
      username.length > 320 ||
      password.length > 512 ||
      notes.length > 4000
    ) {
      setFormError("One or more fields exceed the allowed character limit.");
      return;
    }

    try {
      await onSave({
        title: title.trim(),
        url: url.trim(),
        username: username.trim(),
        password,
        notes,
      });
      onClose();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save password. Please try again."
      );
    }
  }

  const strength = evaluatePasswordStrength(password);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credential-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-card-border bg-card-bg p-6 shadow-md">
        <div className="mb-4 flex items-center justify-between border-b border-card-border pb-3">
          <h2
            id="credential-modal-title"
            className="text-base font-semibold text-foreground"
          >
            {initialItem ? "Edit Password" : "Add Password"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
            className="rounded-md p-1 text-muted hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="cred-title"
              className="block text-xs font-medium text-foreground"
            >
              Website / Title
            </label>
            <input
              id="cred-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. GitHub"
              className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="cred-url"
              className="block text-xs font-medium text-foreground"
            >
              Website URL (optional)
            </label>
            <input
              id="cred-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com"
              className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="cred-username"
              className="block text-xs font-medium text-foreground"
            >
              Username / Email
            </label>
            <input
              id="cred-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="cred-password"
                className="block text-xs font-medium text-foreground"
              >
                Password
              </label>
              <button
                type="button"
                onClick={handleGenerateShortcut}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Generate strong password</span>
              </button>
            </div>
            <div className="relative mt-1.5">
              <input
                id="cred-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter or generate password"
                className="w-full rounded-lg border border-card-border bg-white px-3 py-2 pr-10 font-mono text-sm text-foreground outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {password && (
              <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted-light">
                  <div
                    className={`h-full transition-all ${strength.color}`}
                    style={{ width: strength.width }}
                  />
                </div>
                <span className="text-muted">{strength.label}</span>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="cred-notes"
              className="block text-xs font-medium text-foreground"
            >
              Notes (optional)
            </label>
            <textarea
              id="cred-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Recovery hints or account notes"
              className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg border border-card-border bg-white px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CredentialModal({
  open,
  initialItem,
  isSaving,
  onClose,
  onSave,
}: CredentialModalProps) {
  if (!open) return null;

  return (
    <CredentialFormBody
      key={initialItem?.id ?? "new"}
      initialItem={initialItem}
      isSaving={isSaving}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
