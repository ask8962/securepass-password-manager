"use client";

import { useMemo, useState } from "react";
import {
  Lock,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import VaultGate from "@/components/VaultGate";
import CredentialList from "@/components/CredentialList";
import CredentialModal from "@/components/CredentialModal";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import { useVault } from "@/context/VaultContext";
import { DecryptedVaultItem } from "@/lib/vaultService";
import { VaultSecretData } from "@/lib/vaultCrypto";

export default function VaultPage() {
  const {
    status,
    items,
    corruptedCount,
    isBusy,
    lockVault,
    addCredential,
    updateCredential,
    deleteCredential,
  } = useVault();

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

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  function showSuccess(message: string) {
    setActionError(null);
    setNotice(message);
    setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 3500);
  }

  function openAddModal() {
    setEditingItem(null);
    setModalOpen(true);
  }

  function openEditModal(item: DecryptedVaultItem) {
    setEditingItem(item);
    setModalOpen(true);
  }

  async function handleSaveCredential(data: VaultSecretData) {
    if (editingItem) {
      await updateCredential(editingItem.id, data);
      showSuccess(`Updated "${data.title}" in your encrypted vault.`);
    } else {
      await addCredential(data);
      showSuccess(`Saved "${data.title}" to your encrypted vault.`);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      const deletedTitle = deleteTarget.title;
      await deleteCredential(deleteTarget.id);
      setDeleteTarget(null);
      showSuccess(`Deleted "${deletedTitle}" from your vault.`);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete credential."
      );
      setDeleteTarget(null);
    }
  }

  return (
    <DashboardShell
      title="My Passwords"
      subtitle={
        status === "unlocked"
          ? `${items.length} encrypted ${items.length === 1 ? "credential" : "credentials"} unlocked`
          : "Encrypted credential vault"
      }
      headerActions={
        status === "unlocked" ? (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Password</span>
          </button>
        ) : undefined
      }
    >
      {status !== "unlocked" ? (
        <VaultGate />
      ) : (
        <div className="space-y-4">
          {/* Status notifications */}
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

          {corruptedCount > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                {corruptedCount} stored record(s) failed authentication tag verification and were skipped to protect data integrity.
              </span>
            </div>
          )}

          {/* Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by website, URL, or username..."
                aria-label="Search saved credentials"
                className="w-full rounded-lg border border-card-border bg-white py-2 pl-9 pr-3 text-xs text-foreground outline-none focus:border-accent"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Password</span>
              </button>
              <button
                type="button"
                onClick={lockVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
              >
                <Lock className="h-3.5 w-3.5 text-muted" />
                <span>Lock Vault</span>
              </button>
            </div>
          </div>

          {/* Empty State or Credential List */}
          {items.length === 0 ? (
            <section className="rounded-xl border border-card-border bg-card-bg p-10 text-center shadow-xs">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted-light text-accent">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-foreground">
                Your vault is empty
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                Save your first password. All sensitive fields are encrypted on your device before being stored in Cloud Firestore.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add First Password</span>
              </button>
            </section>
          ) : filteredItems.length === 0 ? (
            <section className="rounded-xl border border-card-border bg-card-bg p-8 text-center shadow-xs">
              <p className="text-xs text-muted">
                No credentials match &ldquo;{searchQuery}&rdquo;.
              </p>
            </section>
          ) : (
            <CredentialList
              items={filteredItems}
              onEdit={openEditModal}
              onDeleteRequest={setDeleteTarget}
              onNotify={showSuccess}
            />
          )}
        </div>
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
