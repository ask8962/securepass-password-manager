/**
 * SecurePass V2 — Encrypted Vault Backup Export & Restore
 *
 * Exports vault credentials inside an authenticated AES-256-GCM envelope
 * protected by PBKDF2-SHA256 (600,000 iterations) and a fresh random 256-bit
 * backup key. Never exports plaintext master passphrases or unwrapped keys.
 */

import {
  AES_GCM_TAG_BYTES,
  AES_KEY_BITS,
  IV_LENGTH_BYTES,
  MAX_KDF_ITERATIONS,
  MIN_KDF_ITERATIONS,
  SALT_LENGTH_BYTES,
  VAULT_KDF_ALGORITHM,
  base64ToBytes,
  bytesToBase64,
  deriveWrappingKey,
  getWebCrypto,
  randomBytes,
} from "./vaultCrypto.ts";
import type { VaultSecretData } from "./vaultCrypto.ts";

export const BACKUP_FORMAT = "securepass-backup" as const;
export const BACKUP_VERSION = 2 as const;
export const BACKUP_KDF_ITERATIONS = 600_000;
export const MIN_BACKUP_PASSPHRASE_LENGTH = 10;
export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function buildBackupAad(): Uint8Array<ArrayBuffer> {
  const encoded = textEncoder.encode(`${BACKUP_FORMAT}:v${BACKUP_VERSION}`);
  const buffer = new ArrayBuffer(encoded.byteLength);
  const copy = new Uint8Array(buffer);
  copy.set(encoded);
  return copy;
}

function encodeUtf8(value: string): Uint8Array<ArrayBuffer> {
  const encoded = textEncoder.encode(value);
  const buffer = new ArrayBuffer(encoded.byteLength);
  const copy = new Uint8Array(buffer);
  copy.set(encoded);
  return copy;
}

export interface EncryptedVaultBackupFile {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  itemCount: number;
  kdf: {
    algorithm: typeof VAULT_KDF_ALGORITHM;
    iterations: number;
    salt: string;
  };
  wrappedKey: {
    iv: string;
    ciphertext: string;
  };
  payload: {
    iv: string;
    ciphertext: string;
  };
}

export async function createEncryptedBackup(
  records: VaultSecretData[],
  backupPassphrase: string,
  iterations: number = BACKUP_KDF_ITERATIONS
): Promise<EncryptedVaultBackupFile> {
  if (backupPassphrase.length < MIN_BACKUP_PASSPHRASE_LENGTH) {
    throw new Error(
      `Backup passphrase must be at least ${MIN_BACKUP_PASSPHRASE_LENGTH} characters.`
    );
  }

  const cryptoApi = getWebCrypto();
  const salt = randomBytes(SALT_LENGTH_BYTES);
  const wrapIv = randomBytes(IV_LENGTH_BYTES);
  const payloadIv = randomBytes(IV_LENGTH_BYTES);
  const aad = buildBackupAad();

  const backupDek = await cryptoApi.subtle.generateKey(
    { name: "AES-GCM", length: AES_KEY_BITS },
    true,
    ["encrypt", "decrypt"]
  );

  const wrappingKey = await deriveWrappingKey(
    backupPassphrase,
    salt,
    iterations
  );

  const wrappedKeyBuffer = await cryptoApi.subtle.wrapKey(
    "raw",
    backupDek,
    wrappingKey,
    {
      name: "AES-GCM",
      iv: wrapIv,
      additionalData: aad,
    }
  );

  const normalizedRecords: VaultSecretData[] = records.map((item) => ({
    title: String(item.title ?? ""),
    url: String(item.url ?? ""),
    username: String(item.username ?? ""),
    password: String(item.password ?? ""),
    notes: String(item.notes ?? ""),
  }));

  const plaintextBytes = encodeUtf8(
    JSON.stringify({ records: normalizedRecords })
  );

  const encryptedPayloadBuffer = await cryptoApi.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: payloadIv,
      additionalData: aad,
    },
    backupDek,
    plaintextBytes
  );

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    itemCount: normalizedRecords.length,
    kdf: {
      algorithm: VAULT_KDF_ALGORITHM,
      iterations,
      salt: bytesToBase64(salt),
    },
    wrappedKey: {
      iv: bytesToBase64(wrapIv),
      ciphertext: bytesToBase64(new Uint8Array(wrappedKeyBuffer)),
    },
    payload: {
      iv: bytesToBase64(payloadIv),
      ciphertext: bytesToBase64(new Uint8Array(encryptedPayloadBuffer)),
    },
  };
}

export function parseEncryptedBackupJson(
  rawJson: string
): EncryptedVaultBackupFile {
  if (typeof rawJson !== "string" || rawJson.trim().length === 0) {
    throw new Error("Backup file is empty.");
  }
  if (rawJson.length > MAX_BACKUP_FILE_BYTES) {
    throw new Error("Backup file exceeds the 5 MB safety limit.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error("Backup file is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Backup file root must be a JSON object.");
  }

  const candidate = parsed as Partial<EncryptedVaultBackupFile>;
  if (candidate.format !== BACKUP_FORMAT) {
    throw new Error("Unsupported backup file format.");
  }
  if (candidate.version !== BACKUP_VERSION) {
    throw new Error("Unsupported backup file version.");
  }
  if (
    typeof candidate.itemCount !== "number" ||
    !Number.isInteger(candidate.itemCount) ||
    candidate.itemCount < 0 ||
    candidate.itemCount > 10_000
  ) {
    throw new Error("Invalid item count in backup header.");
  }
  if (typeof candidate.exportedAt !== "string") {
    throw new Error("Missing backup export timestamp.");
  }

  if (!candidate.kdf || typeof candidate.kdf !== "object") {
    throw new Error("Missing KDF metadata in backup file.");
  }
  if (candidate.kdf.algorithm !== VAULT_KDF_ALGORITHM) {
    throw new Error("Unsupported KDF algorithm in backup file.");
  }
  if (
    typeof candidate.kdf.iterations !== "number" ||
    !Number.isInteger(candidate.kdf.iterations) ||
    candidate.kdf.iterations < MIN_KDF_ITERATIONS ||
    candidate.kdf.iterations > MAX_KDF_ITERATIONS
  ) {
    throw new Error("Invalid KDF iterations in backup file.");
  }
  if (base64ToBytes(candidate.kdf.salt ?? "").byteLength !== SALT_LENGTH_BYTES) {
    throw new Error("Invalid KDF salt in backup file.");
  }

  if (!candidate.wrappedKey || typeof candidate.wrappedKey !== "object") {
    throw new Error("Missing wrapped key envelope in backup file.");
  }
  if (
    base64ToBytes(candidate.wrappedKey.iv ?? "").byteLength !== IV_LENGTH_BYTES
  ) {
    throw new Error("Invalid wrapped key nonce in backup file.");
  }
  if (
    base64ToBytes(candidate.wrappedKey.ciphertext ?? "").byteLength !==
    AES_KEY_BITS / 8 + AES_GCM_TAG_BYTES
  ) {
    throw new Error("Invalid wrapped key size in backup file.");
  }

  if (!candidate.payload || typeof candidate.payload !== "object") {
    throw new Error("Missing encrypted payload in backup file.");
  }
  if (
    base64ToBytes(candidate.payload.iv ?? "").byteLength !== IV_LENGTH_BYTES
  ) {
    throw new Error("Invalid payload nonce in backup file.");
  }
  if (
    base64ToBytes(candidate.payload.ciphertext ?? "").byteLength <
    AES_GCM_TAG_BYTES
  ) {
    throw new Error("Corrupted encrypted payload in backup file.");
  }

  return candidate as EncryptedVaultBackupFile;
}

export async function decryptEncryptedBackup(
  backup: EncryptedVaultBackupFile,
  backupPassphrase: string
): Promise<VaultSecretData[]> {
  if (!backupPassphrase) {
    throw new Error("Backup passphrase is required to restore credentials.");
  }

  const cryptoApi = getWebCrypto();
  const aad = buildBackupAad();
  const salt = base64ToBytes(backup.kdf.salt);
  const wrapIv = base64ToBytes(backup.wrappedKey.iv);
  const wrappedKeyBytes = base64ToBytes(backup.wrappedKey.ciphertext);
  const payloadIv = base64ToBytes(backup.payload.iv);
  const payloadCiphertext = base64ToBytes(backup.payload.ciphertext);

  const wrappingKey = await deriveWrappingKey(
    backupPassphrase,
    salt,
    backup.kdf.iterations
  );

  let backupDek: CryptoKey;
  try {
    backupDek = await cryptoApi.subtle.unwrapKey(
      "raw",
      wrappedKeyBytes,
      wrappingKey,
      {
        name: "AES-GCM",
        iv: wrapIv,
        additionalData: aad,
      },
      { name: "AES-GCM", length: AES_KEY_BITS },
      false,
      ["decrypt"]
    );
  } catch {
    throw new Error("Incorrect backup passphrase or corrupted backup file.");
  }

  let decryptedRecords: unknown;
  try {
    const plaintextBuffer = await cryptoApi.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: payloadIv,
        additionalData: aad,
      },
      backupDek,
      payloadCiphertext
    );

    const parsed = JSON.parse(textDecoder.decode(plaintextBuffer)) as {
      records?: unknown;
    };
    decryptedRecords = parsed?.records;
  } catch {
    throw new Error("Backup integrity verification failed. Data may be corrupted.");
  }

  if (!Array.isArray(decryptedRecords)) {
    throw new Error("Restored backup payload has an invalid record list.");
  }
  if (decryptedRecords.length !== backup.itemCount) {
    throw new Error("Backup item count mismatch; restore aborted.");
  }

  const verified: VaultSecretData[] = [];
  for (const item of decryptedRecords) {
    if (!item || typeof item !== "object") {
      throw new Error("Invalid credential entry inside backup payload.");
    }
    const candidate = item as Partial<VaultSecretData>;
    if (
      typeof candidate.title !== "string" ||
      typeof candidate.url !== "string" ||
      typeof candidate.username !== "string" ||
      typeof candidate.password !== "string" ||
      typeof candidate.notes !== "string"
    ) {
      throw new Error("Malformed credential fields inside backup payload.");
    }
    verified.push({
      title: candidate.title,
      url: candidate.url,
      username: candidate.username,
      password: candidate.password,
      notes: candidate.notes,
    });
  }

  return verified;
}
