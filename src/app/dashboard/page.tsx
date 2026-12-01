"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Lock,
  Unlock,
  KeyRound,
  Plus,
  Search,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import VaultGate from "@/components/VaultGate";
import CredentialList from "@/components/CredentialList";
import CredentialModal from "@/components/CredentialModal";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import { useSession } from "@/context/SessionContext";
import { DecryptedVaultItem } from "@/lib/vaultService";
import { VaultSecretData } from "@/lib/vaultCrypto";

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    status,
    items,
    isBusy,
    lockVault,
    addCredential,
    updateCredential,
    deleteCredential,
  } = useVault();
  const {
    config,
    idleRemainingSeconds,
    maxSessionRemainingSeconds,
    vaultRemainingSeconds,
  } = useSession();

  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DecryptedVaultItem | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DecryptedVaultItem | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const recentCredentials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.url.toLowerCase().includes(q) ||
            item.username.toLowerCase().includes(q)
        )
      : items;
    return filtered.slice(0, 5);
  }, [items, searchQuery]);

  function showSuccess(message: string) {
    setActionError(null);
    setNotice(message);
    setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 3500);
  }

  async function handleSaveCredential(data: VaultSecretData) {
    if (editingItem) {
      await updateCredential(editingItem.id, data);
      showSuccess(`Updated "${data.title}".`);
    } else {
      await addCredential(data);
      showSuccess(`Saved "${data.title}" to your vault.`);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      const deletedTitle = deleteTarget.title;
      await deleteCredential(deleteTarget.id);
      setDeleteTarget(null);
      showSuccess(`Deleted "${deletedTitle}".`);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete credential."
      );
      setDeleteTarget(null);
    }
  }

  const vaultBadge =
    status === "unlocked"
      ? {
          label: "Vault Unlocked",
          classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
          Icon: Unlock,
        }
      : status === "needs_setup"
        ? {
            label: "Vault Setup Needed",
            classes: "border-amber-200 bg-amber-50 text-amber-800",
            Icon: Lock,
          }
        : {
            label: "Vault Locked",
            classes: "border-card-border bg-muted-light text-foreground",
            Icon: Lock,
          };

  const BadgeIcon = vaultBadge.Icon;

  return (
    <DashboardShell
      title="Dashboard"
      subtitle={user ? `Signed in as ${user.email}` : "Account not signed in"}
      headerActions={
        status === "unlocked" ? (
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Password</span>
          </button>
        ) : undefined
      }
    >
      {/* Welcome & Status Card */}
      <section className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {user
                ? `Welcome back, ${user.displayName || user.email}`
                : "Welcome to SecurePass"}
            </h2>
            <p className="mt-1 text-xs text-muted">
              {status === "unlocked"
                ? `You have ${items.length} saved ${items.length === 1 ? "credential" : "credentials"} in your encrypted vault.`
                : "Unlock your vault with your master passphrase to access saved passwords."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${vaultBadge.classes}`}
            >
              <BadgeIcon className="h-3.5 w-3.5" />
              <span>{vaultBadge.label}</span>
            </span>

            {status === "unlocked" && (
              <button
                type="button"
                onClick={lockVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
              >
                <Lock className="h-3.5 w-3.5 text-muted" />
                <span>Lock Vault</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section
        aria-label="Account summary"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-card-border bg-card-bg p-4 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Saved Passwords
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {status === "unlocked" ? items.length : "Locked"}
          </p>
          <Link
            href="/dashboard/vault"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <span>Open My Passwords</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-xl border border-card-border bg-card-bg p-4 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Session Status
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Clock className="h-4 w-4 text-accent" />
            <span>
              {user
                ? `Idle ${idleRemainingSeconds}s · Max ${maxSessionRemainingSeconds}s`
                : "Signed out"}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            {status === "unlocked"
              ? `Vault auto-lock in ${vaultRemainingSeconds}s`
              : `Vault auto-lock: ${config.vaultAutoLockSeconds}s when unlocked`}
          </p>
        </div>

        <div className="rounded-xl border border-card-border bg-card-bg p-4 shadow-xs">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Password Generator
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            Create Strong Passwords
          </p>
          <Link
            href="/generator"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Open Generator</span>
          </Link>
        </div>
      </section>

      {/* Notifications */}
      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {actionError && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Vault Gate or Recent Credentials */}
      {status !== "unlocked" ? (
        <VaultGate />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Recent Credentials
            </h3>

            <div className="flex flex-1 items-center gap-2 sm:max-w-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search recent passwords..."
                  aria-label="Search recent credentials"
                  className="w-full rounded-lg border border-card-border bg-white py-1.5 pl-8 pr-3 text-xs text-foreground outline-none focus:border-accent"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-card-border bg-card-bg p-8 text-center shadow-xs">
              <p className="text-xs text-muted">
                No saved passwords yet. Click &ldquo;Add Password&rdquo; to save your first encrypted credential.
              </p>
            </div>
          ) : recentCredentials.length === 0 ? (
            <div className="rounded-xl border border-card-border bg-card-bg p-6 text-center shadow-xs">
              <p className="text-xs text-muted">
                No recent credentials match &ldquo;{searchQuery}&rdquo;.
              </p>
            </div>
          ) : (
            <>
              <CredentialList
                items={recentCredentials}
                onEdit={(item) => {
                  setEditingItem(item);
                  setModalOpen(true);
                }}
                onDeleteRequest={setDeleteTarget}
                onNotify={showSuccess}
              />
              {items.length > 5 && (
                <div className="text-right">
                  <Link
                    href="/dashboard/vault"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    <span>View all {items.length} passwords</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </>
          )}
        </section>
      )}

      <CredentialModal
        open={modalOpen}
        initialItem={editingItem}
        isSaving={isBusy}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveCredential}
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        itemTitle={deleteTarget?.title ?? ""}
        isDeleting={isBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </DashboardShell>
  );
}
