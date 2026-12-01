import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  EncryptedVaultItemPayload,
  VaultConfigEnvelope,
  VaultSecretData,
  decryptVaultItem,
  encryptVaultItem,
  validateVaultConfigEnvelope,
} from "@/lib/vaultCrypto";

export interface EncryptedVaultItemRecord extends EncryptedVaultItemPayload {
  id: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DecryptedVaultItem extends VaultSecretData {
  id: string;
  createdAtMs: number;
  updatedAtMs: number;
}

function getFirestoreDb() {
  if (!db) {
    throw new Error(
      "Cloud Firestore is not initialized. Check your Firebase configuration in .env.local."
    );
  }
  return db;
}

function toMillis(value: unknown, fallback: number): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return fallback;
}

export function getFirestoreErrorMessage(
  err: unknown,
  fallbackMessage: string
): string {
  const error = err as { code?: string; message?: string };

  switch (error?.code) {
    case "permission-denied":
      return "Access denied by Firestore Security Rules. Please verify you are signed in with the owning account.";
    case "unauthenticated":
      return "Authentication session expired. Please sign in again.";
    case "unavailable":
      return "Cannot reach Cloud Firestore right now. Check your internet connection — your changes were not saved to the cloud.";
    case "failed-precondition":
    case "not-found":
      return "Cloud Firestore is not enabled or the requested database resource was not found for project pass-c6c3a.";
    case "resource-exhausted":
      return "Firestore quota limit reached temporarily. Please try again shortly.";
    default:
      if (
        typeof error?.message === "string" &&
        error.message.toLowerCase().includes("database") &&
        error.message.toLowerCase().includes("does not exist")
      ) {
        return "Cloud Firestore database has not been created yet in Firebase Console for project pass-c6c3a.";
      }
      return error?.message || fallbackMessage;
  }
}

export async function fetchVaultConfig(
  uid: string
): Promise<VaultConfigEnvelope | null> {
  const firestore = getFirestoreDb();
  const configRef = doc(firestore, "users", uid, "vaultMetadata", "config");
  const snap = await getDoc(configRef);

  if (!snap.exists()) {
    return null;
  }

  return validateVaultConfigEnvelope(snap.data());
}

export async function saveVaultConfig(
  uid: string,
  envelope: VaultConfigEnvelope
): Promise<void> {
  const firestore = getFirestoreDb();
  const configRef = doc(firestore, "users", uid, "vaultMetadata", "config");

  await setDoc(configRef, {
    version: envelope.version,
    kdf: {
      algorithm: envelope.kdf.algorithm,
      iterations: envelope.kdf.iterations,
      salt: envelope.kdf.salt,
    },
    wrappedKey: envelope.wrappedKey,
    iv: envelope.iv,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function fetchEncryptedVaultItems(
  uid: string
): Promise<EncryptedVaultItemRecord[]> {
  const firestore = getFirestoreDb();
  const itemsRef = collection(firestore, "users", uid, "vaultItems");
  const q = query(itemsRef, orderBy("updatedAt", "desc"));
  const snapshot = await getDocs(q);

  const now = Date.now();
  return snapshot.docs.map((itemSnap) => {
    const data = itemSnap.data();
    return {
      id: itemSnap.id,
      version: data.version,
      iv: data.iv,
      ciphertext: data.ciphertext,
      createdAtMs: toMillis(data.createdAt, now),
      updatedAtMs: toMillis(data.updatedAt, now),
    };
  });
}

export async function decryptVaultItemRecords(
  vaultKey: CryptoKey,
  uid: string,
  records: EncryptedVaultItemRecord[]
): Promise<{ items: DecryptedVaultItem[]; corruptedCount: number }> {
  const items: DecryptedVaultItem[] = [];
  let corruptedCount = 0;

  for (const record of records) {
    try {
      const secret = await decryptVaultItem(vaultKey, uid, record.id, {
        version: record.version,
        iv: record.iv,
        ciphertext: record.ciphertext,
      });
      items.push({
        id: record.id,
        ...secret,
        createdAtMs: record.createdAtMs,
        updatedAtMs: record.updatedAtMs,
      });
    } catch (err) {
      console.error(`Failed to decrypt item ${record.id}:`, err);
      corruptedCount += 1;
    }
  }

  return { items, corruptedCount };
}

export async function createEncryptedVaultItem(
  uid: string,
  vaultKey: CryptoKey,
  secret: VaultSecretData
): Promise<DecryptedVaultItem> {
  const firestore = getFirestoreDb();
  const itemId = globalThis.crypto.randomUUID();
  const encrypted = await encryptVaultItem(vaultKey, uid, itemId, secret);
  const itemRef = doc(firestore, "users", uid, "vaultItems", itemId);

  await setDoc(itemRef, {
    version: encrypted.version,
    iv: encrypted.iv,
    ciphertext: encrypted.ciphertext,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const now = Date.now();
  return {
    id: itemId,
    title: secret.title.trim(),
    url: secret.url.trim(),
    username: secret.username.trim(),
    password: secret.password,
    notes: secret.notes,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function updateEncryptedVaultItem(
  uid: string,
  vaultKey: CryptoKey,
  itemId: string,
  secret: VaultSecretData,
  createdAtMs: number
): Promise<DecryptedVaultItem> {
  const firestore = getFirestoreDb();
  const encrypted = await encryptVaultItem(vaultKey, uid, itemId, secret);
  const itemRef = doc(firestore, "users", uid, "vaultItems", itemId);

  await updateDoc(itemRef, {
    version: encrypted.version,
    iv: encrypted.iv,
    ciphertext: encrypted.ciphertext,
    updatedAt: serverTimestamp(),
  });

  return {
    id: itemId,
    title: secret.title.trim(),
    url: secret.url.trim(),
    username: secret.username.trim(),
    password: secret.password,
    notes: secret.notes,
    createdAtMs,
    updatedAtMs: Date.now(),
  };
}

export async function deleteEncryptedVaultItem(
  uid: string,
  itemId: string
): Promise<void> {
  const firestore = getFirestoreDb();
  const itemRef = doc(firestore, "users", uid, "vaultItems", itemId);
  await deleteDoc(itemRef);
}
