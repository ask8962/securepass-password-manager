"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Lock,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  Check,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import {
  encryptPassword,
  decryptPassword,
  EncryptedPayload,
} from "@/lib/crypto";

export default function CryptoDemoPage() {
  const [website, setWebsite] = useState("");
  const [username, setUsername] = useState("");
  const [samplePassword, setSamplePassword] = useState("");
  const [encryptPassphrase, setEncryptPassphrase] = useState("");
  const [encryptedRecord, setEncryptedRecord] =
    useState<EncryptedPayload | null>(null);
  const [encryptError, setEncryptError] = useState<string | null>(null);

  const [decryptPassphrase, setDecryptPassphrase] = useState("");
  const [decryptedPassword, setDecryptedPassword] = useState<string | null>(
    null
  );
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [showSamplePass, setShowSamplePass] = useState(false);
  const [showEncryptPass, setShowEncryptPass] = useState(false);
  const [showDecryptPass, setShowDecryptPass] = useState(false);
  const [copiedCipher, setCopiedCipher] = useState(false);

  async function handleEncrypt(e: React.FormEvent) {
    e.preventDefault();
    setEncryptError(null);
    setDecryptError(null);
    setDecryptedPassword(null);

    if (!samplePassword || !encryptPassphrase) {
      setEncryptError(
        "Please enter both a sample password and a passphrase to run the demonstration."
      );
      return;
    }

    setIsProcessing(true);
    try {
      const payload = await encryptPassword(samplePassword, encryptPassphrase);
      setEncryptedRecord(payload);
      setDecryptPassphrase("");
    } catch (err: unknown) {
      const error = err as Error;
      setEncryptError(error.message);
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleDecrypt(e: React.FormEvent) {
    e.preventDefault();
    if (!encryptedRecord) return;

    setDecryptError(null);
    setDecryptedPassword(null);
    setIsProcessing(true);

    try {
      const result = await decryptPassword(encryptedRecord, decryptPassphrase);
      setDecryptedPassword(result);
    } catch (err: unknown) {
      const error = err as Error;
      setDecryptError(error.message);
    } finally {
      setIsProcessing(false);
    }
  }

  function handleResetDemo() {
    setEncryptedRecord(null);
    setDecryptedPassword(null);
    setEncryptError(null);
    setDecryptError(null);
    setDecryptPassphrase("");
    setSamplePassword("");
    setEncryptPassphrase("");
  }

  async function handleCopyCipher() {
    if (!encryptedRecord) return;
    try {
      await navigator.clipboard.writeText(encryptedRecord.ciphertext);
      setCopiedCipher(true);
      setTimeout(() => setCopiedCipher(false), 2000);
    } catch {
      setEncryptError("Unable to copy ciphertext to clipboard.");
    }
  }

  return (
    <DashboardShell
      title="Encryption Lab"
      subtitle="Educational in-memory Web Crypto demonstration"
    >
      <section className="space-y-6 rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-card-border pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">
                Local Encryption Demonstration
              </h2>
              <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                AES-256-GCM + PBKDF2
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Optional educational view showing how salt, nonce (IV), and ciphertext work in browser memory only. Nothing here is saved to Firestore.
            </p>
          </div>

          {encryptedRecord && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1 self-start text-xs text-muted hover:text-foreground sm:self-auto"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Reset Lab</span>
            </button>
          )}
        </div>

        <form onSubmit={handleEncrypt} className="space-y-4">
          {encryptError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{encryptError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="demo-website"
                className="block text-xs font-medium text-foreground"
              >
                Sample Service / Website
              </label>
              <input
                id="demo-website"
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="e.g. example.com"
                className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="demo-username"
                className="block text-xs font-medium text-foreground"
              >
                Sample Username / Email
              </label>
              <input
                id="demo-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. student@gla.ac.in"
                className="mt-1.5 w-full rounded-lg border border-card-border bg-white px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="demo-sample-password"
                  className="block text-xs font-medium text-foreground"
                >
                  Sample Password to Encrypt
                </label>
                <Link
                  href="/generator"
                  className="text-[11px] text-accent hover:underline"
                >
                  Use Generator →
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="demo-sample-password"
                  type={showSamplePass ? "text" : "password"}
                  value={samplePassword}
                  onChange={(e) => setSamplePassword(e.target.value)}
                  placeholder="Enter any test password"
                  className="w-full rounded-lg border border-card-border bg-white px-3 py-2 pr-9 text-xs text-foreground outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowSamplePass(!showSamplePass)}
                  aria-label={
                    showSamplePass ? "Hide sample password" : "Show sample password"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                >
                  {showSamplePass ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="demo-encrypt-passphrase"
                className="block text-xs font-medium text-foreground"
              >
                Demo Passphrase (Key)
              </label>
              <div className="relative mt-1.5">
                <input
                  id="demo-encrypt-passphrase"
                  type={showEncryptPass ? "text" : "password"}
                  value={encryptPassphrase}
                  onChange={(e) => setEncryptPassphrase(e.target.value)}
                  placeholder="Enter a demo passphrase"
                  className="w-full rounded-lg border border-card-border bg-white px-3 py-2 pr-9 text-xs text-foreground outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowEncryptPass(!showEncryptPass)}
                  aria-label={
                    showEncryptPass
                      ? "Hide demo passphrase"
                      : "Show demo passphrase"
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                >
                  {showEncryptPass ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Encrypt with AES-256-GCM</span>
          </button>
        </form>

        {encryptedRecord && (
          <div className="space-y-3 rounded-lg border border-card-border bg-muted-light/50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Encrypted Locally in Memory</span>
              </div>
              <span className="font-mono text-[11px] text-muted">
                {encryptedRecord.timestamp}
              </span>
            </div>

            <div className="space-y-2 font-mono text-xs">
              <div>
                <span className="block text-[11px] text-muted">
                  PBKDF2 Salt (128-bit):
                </span>
                <span className="block break-all rounded border border-card-border bg-white px-2 py-0.5 text-foreground">
                  {encryptedRecord.salt}
                </span>
              </div>

              <div>
                <span className="block text-[11px] text-muted">
                  AES-GCM Random IV / Nonce (96-bit):
                </span>
                <span className="block break-all rounded border border-card-border bg-white px-2 py-0.5 text-foreground">
                  {encryptedRecord.iv}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="block text-[11px] text-muted">
                    AES-256-GCM Ciphertext + Auth Tag:
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCipher}
                    className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                  >
                    {copiedCipher ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCipher ? "Copied" : "Copy Ciphertext"}</span>
                  </button>
                </div>
                <span className="block break-all rounded border border-card-border bg-white px-2 py-1 font-bold text-blue-900">
                  {encryptedRecord.ciphertext}
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-card-border pt-4">
              <h3 className="mb-2 text-xs font-semibold text-foreground">
                Test Decryption
              </h3>
              <p className="mb-3 text-[11px] text-muted">
                Enter the matching passphrase to verify decryption, or test an incorrect passphrase to inspect the GCM authentication tag failure.
              </p>

              <form onSubmit={handleDecrypt} className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <input
                      type={showDecryptPass ? "text" : "password"}
                      value={decryptPassphrase}
                      onChange={(e) => setDecryptPassphrase(e.target.value)}
                      placeholder="Enter demo passphrase to decrypt"
                      aria-label="Enter demo passphrase to decrypt"
                      className="w-full rounded-lg border border-card-border bg-white px-3 py-2 pr-9 text-xs text-foreground outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDecryptPass(!showDecryptPass)}
                      aria-label={
                        showDecryptPass
                          ? "Hide decryption passphrase"
                          : "Show decryption passphrase"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                    >
                      {showDecryptPass ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <span>Decrypt</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                {decryptedPassword !== null && (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <div>
                      <strong>Decryption Successful:</strong>
                      <span className="ml-2 rounded border border-emerald-200 bg-white px-2 py-0.5 font-mono font-bold text-emerald-800">
                        {decryptedPassword}
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-700">
                      Auth Tag Verified
                    </span>
                  </div>
                )}

                {decryptError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <strong>Authentication Tag Rejected:</strong>
                      <p className="mt-0.5 text-red-700">{decryptError}</p>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
