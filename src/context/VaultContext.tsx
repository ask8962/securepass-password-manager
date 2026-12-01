"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/context/AuthContext";
import {
  VaultConfigEnvelope,
  VaultSecretData,
  createVaultConfigEnvelope,
  unwrapVaultKey,
} from "@/lib/vaultCrypto";
import {
  DecryptedVaultItem,
  createEncryptedVaultItem,
  decryptVaultItemRecords,
  deleteEncryptedVaultItem,
  fetchEncryptedVaultItems,
  fetchVaultConfig,
  getFirestoreErrorMessage,
  saveVaultConfig,
  updateEncryptedVaultItem,
} from "@/lib/vaultService";

export type VaultStatus =
  | "unauthenticated"
  | "loading"
  | "needs_setup"
  | "locked"
  | "unlocked"
  | "error";

interface VaultContextType {
  status: VaultStatus;
  items: DecryptedVaultItem[];
  corruptedCount: number;
  error: string | null;
  isBusy: boolean;
  setupVault: (masterPassphrase: string) => Promise<void>;
  unlockVault: (masterPassphrase: string) => Promise<void>;
  lockVault: () => void;
  reloadVaultMetadata: () => Promise<void>;
  addCredential: (secret: VaultSecretData) => Promise<DecryptedVaultItem>;
  updateCredential: (
    id: string,
    secret: VaultSecretData
  ) => Promise<DecryptedVaultItem>;
  deleteCredential: (id: string) => Promise<void>;
  importCredentials: (
    records: VaultSecretData[]
  ) => Promise<{ added: number; skipped: number }>;
}

const VaultContext = createContext<VaultContextType>({
  status: "unauthenticated",
  items: [],
  corruptedCount: 0,
  error: null,
  isBusy: false,
  setupVault: async () => {},
  unlockVault: async () => {},
  lockVault: () => {},
  reloadVaultMetadata: async () => {},
  addCredential: async () => {
    throw new Error("Vault provider not ready.");
  },
  updateCredential: async () => {
    throw new Error("Vault provider not ready.");
  },
  deleteCredential: async () => {},
  importCredentials: async () => ({ added: 0, skipped: 0 }),
});

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, isConfigured, registerAccountCleanup } =
    useAuth();

  const [status, setStatus] = useState<VaultStatus>("unauthenticated");
  const [items, setItems] = useState<DecryptedVaultItem[]>([]);
  const [corruptedCount, setCorruptedCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Runtime key and metadata live strictly in browser RAM while active
  const vaultKeyRef = useRef<CryptoKey | null>(null);
  const configEnvelopeRef = useRef<VaultConfigEnvelope | null>(null);
  const activeUidRef = useRef<string | null>(null);

  const wipeMemory = useCallback((nextStatus: VaultStatus) => {
    vaultKeyRef.current = null;
    setItems([]);
    setCorruptedCount(0);
    setStatus(nextStatus);
  }, []);

  const loadMetadataForUser = useCallback(
    async (uid: string) => {
      setStatus("loading");
      setError(null);
      try {
        const envelope = await fetchVaultConfig(uid);
        if (activeUidRef.current !== uid) return;

        configEnvelopeRef.current = envelope;
        vaultKeyRef.current = null;
        setItems([]);
        setCorruptedCount(0);
        setStatus(envelope ? "locked" : "needs_setup");
      } catch (err: unknown) {
        if (activeUidRef.current !== uid) return;
        console.error("Failed to fetch vault metadata:", err);
        setError(
          getFirestoreErrorMessage(
            err,
            "Unable to check vault status in Cloud Firestore."
          )
        );
        setStatus("error");
      }
    },
    []
  );

  // Register synchronous wipe whenever user logs out or switches Firebase accounts
  useEffect(() => {
    return registerAccountCleanup(() => {
      configEnvelopeRef.current = null;
      activeUidRef.current = null;
      wipeMemory("unauthenticated");
      setError(null);
    });
  }, [registerAccountCleanup, wipeMemory]);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!isConfigured || !user) {
      activeUidRef.current = null;
      configEnvelopeRef.current = null;
      vaultKeyRef.current = null;
      return;
    }

    if (activeUidRef.current !== user.uid) {
      activeUidRef.current = user.uid;
      void loadMetadataForUser(user.uid);
    }
  }, [authLoading, isConfigured, user, loadMetadataForUser]);

  const reloadVaultMetadata = useCallback(async () => {
    if (!user) return;
    await loadMetadataForUser(user.uid);
  }, [user, loadMetadataForUser]);

  const setupVault = useCallback(
    async (masterPassphrase: string) => {
      if (!user) {
        throw new Error("You must be signed in before creating a vault.");
      }

      setIsBusy(true);
      setError(null);
      try {
        // Re-check cloud first to avoid overwriting an existing config
        const existing = await fetchVaultConfig(user.uid);
        if (existing) {
          configEnvelopeRef.current = existing;
          setStatus("locked");
          throw new Error(
            "A vault is already configured for this account. Please unlock it with your master passphrase."
          );
        }

        const { envelope, vaultKey } = await createVaultConfigEnvelope(
          masterPassphrase,
          user.uid
        );
        await saveVaultConfig(user.uid, envelope);

        configEnvelopeRef.current = envelope;
        vaultKeyRef.current = vaultKey;
        setItems([]);
        setCorruptedCount(0);
        setStatus("unlocked");
      } catch (err: unknown) {
        const message = getFirestoreErrorMessage(
          err,
          "Failed to initialize encrypted vault."
        );
        setError(message);
        throw new Error(message);
      } finally {
        setIsBusy(false);
      }
    },
    [user]
  );

  const unlockVault = useCallback(
    async (masterPassphrase: string) => {
      if (!user) {
        throw new Error("You must be signed in to unlock your vault.");
      }

      setIsBusy(true);
      setError(null);
      try {
        const envelope =
          configEnvelopeRef.current ?? (await fetchVaultConfig(user.uid));
        if (!envelope) {
          setStatus("needs_setup");
          throw new Error("Vault is not initialized yet. Create a master passphrase first.");
        }
        configEnvelopeRef.current = envelope;

        const unwrappedKey = await unwrapVaultKey(
          envelope,
          masterPassphrase,
          user.uid
        );

        const encryptedRecords = await fetchEncryptedVaultItems(user.uid);
        const { items: decrypted, corruptedCount: badCount } =
          await decryptVaultItemRecords(unwrappedKey, user.uid, encryptedRecords);

        if (activeUidRef.current !== user.uid) {
          return;
        }

        vaultKeyRef.current = unwrappedKey;
        setItems(decrypted);
        setCorruptedCount(badCount);
        setStatus("unlocked");
      } catch (err: unknown) {
        vaultKeyRef.current = null;
        setItems([]);
        const message = getFirestoreErrorMessage(
          err,
          "Unable to unlock vault."
        );
        throw new Error(message);
      } finally {
        setIsBusy(false);
      }
    },
    [user]
  );

  const lockVault = useCallback(() => {
    if (!user) {
      wipeMemory("unauthenticated");
      return;
    }
    wipeMemory(configEnvelopeRef.current ? "locked" : "needs_setup");
  }, [user, wipeMemory]);

  const requireUnlockedKey = useCallback((): {
    uid: string;
    vaultKey: CryptoKey;
  } => {
    if (!user) {
      throw new Error("Authentication session expired. Please sign in again.");
    }
    if (!vaultKeyRef.current || status !== "unlocked") {
      throw new Error("Your vault is locked. Please unlock it first.");
    }
    return { uid: user.uid, vaultKey: vaultKeyRef.current };
  }, [user, status]);

  const addCredential = useCallback(
    async (secret: VaultSecretData): Promise<DecryptedVaultItem> => {
      const { uid, vaultKey } = requireUnlockedKey();
      setIsBusy(true);
      try {
        const created = await createEncryptedVaultItem(uid, vaultKey, secret);
        setItems((prev) => [created, ...prev]);
        return created;
      } catch (err: unknown) {
        throw new Error(
          getFirestoreErrorMessage(err, "Failed to save encrypted credential.")
        );
      } finally {
        setIsBusy(false);
      }
    },
    [requireUnlockedKey]
  );

  const updateCredential = useCallback(
    async (
      id: string,
      secret: VaultSecretData
    ): Promise<DecryptedVaultItem> => {
      const { uid, vaultKey } = requireUnlockedKey();
      const existing = items.find((item) => item.id === id);
      if (!existing) {
        throw new Error("Credential record could not be found in memory.");
      }

      setIsBusy(true);
      try {
        const updated = await updateEncryptedVaultItem(
          uid,
          vaultKey,
          id,
          secret,
          existing.createdAtMs
        );
        setItems((prev) =>
          prev
            .map((item) => (item.id === id ? updated : item))
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
        );
        return updated;
      } catch (err: unknown) {
        throw new Error(
          getFirestoreErrorMessage(
            err,
            "Failed to update encrypted credential."
          )
        );
      } finally {
        setIsBusy(false);
      }
    },
    [requireUnlockedKey, items]
  );

  const deleteCredential = useCallback(
    async (id: string): Promise<void> => {
      const { uid } = requireUnlockedKey();
      setIsBusy(true);
      try {
        await deleteEncryptedVaultItem(uid, id);
        setItems((prev) => prev.filter((item) => item.id !== id));
      } catch (err: unknown) {
        throw new Error(
          getFirestoreErrorMessage(
            err,
            "Failed to delete credential from Firestore."
          )
        );
      } finally {
        setIsBusy(false);
      }
    },
    [requireUnlockedKey]
  );

  const importCredentials = useCallback(
    async (
      records: VaultSecretData[]
    ): Promise<{ added: number; skipped: number }> => {
      const { uid, vaultKey } = requireUnlockedKey();
      setIsBusy(true);
      try {
        const existingKeys = new Set(
          items.map(
            (item) =>
              `${item.title.trim().toLowerCase()}|${item.url.trim().toLowerCase()}|${item.username.trim().toLowerCase()}`
          )
        );

        let added = 0;
        let skipped = 0;
        const newlyAdded: DecryptedVaultItem[] = [];

        for (const record of records) {
          const dedupKey = `${record.title.trim().toLowerCase()}|${record.url.trim().toLowerCase()}|${record.username.trim().toLowerCase()}`;
          if (existingKeys.has(dedupKey)) {
            skipped += 1;
            continue;
          }

          const created = await createEncryptedVaultItem(uid, vaultKey, record);
          newlyAdded.push(created);
          existingKeys.add(dedupKey);
          added += 1;
        }

        if (newlyAdded.length > 0) {
          setItems((prev) => [...newlyAdded, ...prev]);
        }

        return { added, skipped };
      } catch (err: unknown) {
        throw new Error(
          getFirestoreErrorMessage(
            err,
            "Failed to restore encrypted backup records."
          )
        );
      } finally {
        setIsBusy(false);
      }
    },
    [requireUnlockedKey, items]
  );

  const effectiveStatus: VaultStatus = !isConfigured || !user ? "unauthenticated" : status;
  const effectiveItems = effectiveStatus === "unlocked" ? items : [];

  return (
    <VaultContext.Provider
      value={{
        status: effectiveStatus,
        items: effectiveItems,
        corruptedCount,
        error,
        isBusy,
        setupVault,
        unlockVault,
        lockVault,
        reloadVaultMetadata,
        addCredential,
        updateCredential,
        deleteCredential,
        importCredentials,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  return useContext(VaultContext);
}
