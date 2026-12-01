"use client";

import { useState } from "react";
import {
  Lock,
  Copy,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  ExternalLink,
  User,
} from "lucide-react";
import { DecryptedVaultItem } from "@/lib/vaultService";

interface CredentialListProps {
  items: DecryptedVaultItem[];
  onEdit: (item: DecryptedVaultItem) => void;
  onDeleteRequest: (item: DecryptedVaultItem) => void;
  onNotify?: (message: string) => void;
}

function getSafeExternalUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export default function CredentialList({
  items,
  onEdit,
  onDeleteRequest,
  onNotify,
}: CredentialListProps) {
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [copiedState, setCopiedState] = useState<{
    id: string;
    field: "username" | "password";
  } | null>(null);

  function toggleReveal(id: string) {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleCopy(
    id: string,
    field: "username" | "password",
    value: string
  ) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedState({ id, field });
      onNotify?.(
        field === "password"
          ? "Password copied to clipboard."
          : "Username copied to clipboard."
      );
      setTimeout(() => {
        setCopiedState((current) =>
          current?.id === id && current?.field === field ? null : current
        );
      }, 2000);
    } catch {
      onNotify?.("Unable to copy to clipboard in this browser context.");
    }
  }

  return (
    <div className="divide-y divide-card-border rounded-xl border border-card-border bg-card-bg shadow-xs">
      {items.map((item) => {
        const isRevealed = revealedIds.has(item.id);
        const safeUrl = getSafeExternalUrl(item.url);
        const copiedUser =
          copiedState?.id === item.id && copiedState?.field === "username";
        const copiedPass =
          copiedState?.id === item.id && copiedState?.field === "password";

        return (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
          >
            <div className="flex min-w-0 items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted-light text-accent">
                <Lock className="h-4 w-4" />
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                    >
                      <span className="max-w-[180px] truncate">{item.url}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="inline-flex items-center gap-1 truncate">
                    <User className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.username}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(item.id, "username", item.username)
                    }
                    className="inline-flex items-center gap-1 rounded border border-card-border px-1.5 py-0.5 text-[10px] font-medium text-muted transition-colors hover:bg-muted-light hover:text-foreground"
                    title="Copy username"
                  >
                    {copiedUser ? (
                      <>
                        <Check className="h-2.5 w-2.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        <span>Copy user</span>
                      </>
                    )}
                  </button>
                </div>

                {item.notes && (
                  <p className="line-clamp-2 text-[11px] text-muted">
                    {item.notes}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <div className="flex items-center gap-1.5 rounded-lg border border-card-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground">
                <span className="max-w-[160px] truncate">
                  {isRevealed ? item.password : "••••••••••••"}
                </span>
                <button
                  type="button"
                  onClick={() => toggleReveal(item.id)}
                  aria-label={isRevealed ? "Hide password" : "Show password"}
                  className="ml-1 text-muted hover:text-foreground"
                >
                  {isRevealed ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  void handleCopy(item.id, "password", item.password)
                }
                className="inline-flex items-center gap-1 rounded-lg border border-card-border bg-white px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
              >
                {copiedPass ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-muted" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`Edit ${item.title}`}
                className="inline-flex items-center gap-1 rounded-lg border border-card-border bg-white px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
              >
                <Pencil className="h-3.5 w-3.5 text-muted" />
                <span className="hidden sm:inline">Edit</span>
              </button>

              <button
                type="button"
                onClick={() => onDeleteRequest(item)}
                aria-label={`Delete ${item.title}`}
                className="inline-flex items-center gap-1 rounded-lg border border-card-border bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
