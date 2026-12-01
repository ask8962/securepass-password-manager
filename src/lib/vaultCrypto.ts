/**
 * SecurePass V2 — Client-Side Vault Key Management & Authenticated Encryption
 *
 * Uses W3C Web Crypto API only (no custom cryptographic primitives):
 * - Random 256-bit AES-GCM Data Encryption Key (DEK) per vault
 * - PBKDF2-HMAC-SHA256 (600,000 iterations) + 128-bit random salt -> Key Encryption Key (KEK)
 * - AES-256-GCM key wrapping with explicit AAD context binding (uid / itemId)
 * - Fresh unique 96-bit random IV/nonce per encryption
 */

export const VAULT_CRYPTO_VERSION = 2 as const;
export const VAULT_KDF_ALGORITHM = "PBKDF2-SHA256" as const;
export const VAULT_KDF_ITERATIONS = 600_000;
export const MIN_KDF_ITERATIONS = 100_000;
export const MAX_KDF_ITERATIONS = 5_000_000;
export const SALT_LENGTH_BYTES = 16;
export const IV_LENGTH_BYTES = 12;
export const AES_KEY_BITS = 256;
export const AES_GCM_TAG_BYTES = 16;
export const MIN_MASTER_PASSPHRASE_LENGTH = 10;

export interface VaultKdfMetadata {
  algorithm: typeof VAULT_KDF_ALGORITHM;
  iterations: number;
  salt: string;
}

export interface VaultConfigEnvelope {
  version: typeof VAULT_CRYPTO_VERSION;
  kdf: VaultKdfMetadata;
  wrappedKey: string;
  iv: string;
}

export interface VaultSecretData {
  title: string;
  url: string;
  username: string;
  password: string;
  notes: string;
}

export interface EncryptedVaultItemPayload {
  version: typeof VAULT_CRYPTO_VERSION;
  iv: string;
  ciphertext: string;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function getWebCrypto(): Crypto {
  if (typeof globalThis === "undefined" || !globalThis.crypto?.subtle) {
    throw new Error(
      "Web Crypto API is unavailable. SecurePass requires HTTPS or http://localhost."
    );
  }
  return globalThis.crypto;
}

export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  if (typeof base64 !== "string" || base64.length === 0) {
    throw new Error("Invalid base64 payload.");
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    throw new Error("Malformed base64 encoding.");
  }
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const cryptoApi = getWebCrypto();
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  cryptoApi.getRandomValues(bytes);
  return bytes;
}

function encodeUtf8(value: string): Uint8Array<ArrayBuffer> {
  const encoded = textEncoder.encode(value);
  const buffer = new ArrayBuffer(encoded.byteLength);
  const copy = new Uint8Array(buffer);
  copy.set(encoded);
  return copy;
}

export function buildVaultConfigAad(uid: string): Uint8Array<ArrayBuffer> {
  if (!uid || !uid.trim()) {
    throw new Error("User ID is required for vault key context binding.");
  }
  return encodeUtf8(`securepass:vault-config:v${VAULT_CRYPTO_VERSION}:${uid}`);
}

export function buildVaultItemAad(
  uid: string,
  itemId: string
): Uint8Array<ArrayBuffer> {
  if (!uid || !uid.trim() || !itemId || !itemId.trim()) {
    throw new Error("User ID and item ID are required for item encryption.");
  }
  return encodeUtf8(
    `securepass:vault-item:v${VAULT_CRYPTO_VERSION}:${uid}:${itemId}`
  );
}

export async function deriveWrappingKey(
  passphrase: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number = VAULT_KDF_ITERATIONS
): Promise<CryptoKey> {
  if (!passphrase) {
    throw new Error("Master passphrase is required.");
  }
  if (
    !Number.isInteger(iterations) ||
    iterations < MIN_KDF_ITERATIONS ||
    iterations > MAX_KDF_ITERATIONS
  ) {
    throw new Error("Invalid KDF iteration count.");
  }
  if (salt.byteLength !== SALT_LENGTH_BYTES) {
    throw new Error("Invalid KDF salt length.");
  }

  const cryptoApi = getWebCrypto();
  const baseKey = await cryptoApi.subtle.importKey(
    "raw",
    encodeUtf8(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: AES_KEY_BITS },
    false,
    ["wrapKey", "unwrapKey"]
  );
}

/**
 * Generates a fresh 256-bit Vault DEK, wraps it using PBKDF2-derived KEK,
 * and immediately returns a non-extractable runtime CryptoKey handle alongside
 * the storable key envelope.
 */
export async function createVaultConfigEnvelope(
  masterPassphrase: string,
  uid: string,
  iterations: number = VAULT_KDF_ITERATIONS
): Promise<{ envelope: VaultConfigEnvelope; vaultKey: CryptoKey }> {
  if (masterPassphrase.length < MIN_MASTER_PASSPHRASE_LENGTH) {
    throw new Error(
      `Master passphrase must be at least ${MIN_MASTER_PASSPHRASE_LENGTH} characters.`
    );
  }

  const cryptoApi = getWebCrypto();
  const salt = randomBytes(SALT_LENGTH_BYTES);
  const iv = randomBytes(IV_LENGTH_BYTES);
  const aad = buildVaultConfigAad(uid);

  const extractableDek = await cryptoApi.subtle.generateKey(
    { name: "AES-GCM", length: AES_KEY_BITS },
    true,
    ["encrypt", "decrypt"]
  );

  const wrappingKey = await deriveWrappingKey(
    masterPassphrase,
    salt,
    iterations
  );

  const wrappedBuffer = await cryptoApi.subtle.wrapKey(
    "raw",
    extractableDek,
    wrappingKey,
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
    }
  );

  const wrappedBytes = new Uint8Array(wrappedBuffer);
  const envelope: VaultConfigEnvelope = {
    version: VAULT_CRYPTO_VERSION,
    kdf: {
      algorithm: VAULT_KDF_ALGORITHM,
      iterations,
      salt: bytesToBase64(salt),
    },
    wrappedKey: bytesToBase64(wrappedBytes),
    iv: bytesToBase64(iv),
  };

  // Unwrap using the already-derived wrappingKey to avoid running KDF twice during setup
  const vaultKey = await cryptoApi.subtle.unwrapKey(
    "raw",
    wrappedBytes,
    wrappingKey,
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
    },
    { name: "AES-GCM", length: AES_KEY_BITS },
    false,
    ["encrypt", "decrypt"]
  );
  return { envelope, vaultKey };
}

export function validateVaultConfigEnvelope(envelope: unknown): VaultConfigEnvelope {
  if (!envelope || typeof envelope !== "object") {
    throw new Error("Vault configuration is missing or malformed.");
  }
  const candidate = envelope as Partial<VaultConfigEnvelope>;
  if (candidate.version !== VAULT_CRYPTO_VERSION) {
    throw new Error("Unsupported vault format version.");
  }
  if (!candidate.kdf || typeof candidate.kdf !== "object") {
    throw new Error("Vault KDF metadata is missing.");
  }
  if (candidate.kdf.algorithm !== VAULT_KDF_ALGORITHM) {
    throw new Error("Unsupported KDF algorithm in vault metadata.");
  }
  if (
    typeof candidate.kdf.iterations !== "number" ||
    !Number.isInteger(candidate.kdf.iterations) ||
    candidate.kdf.iterations < MIN_KDF_ITERATIONS ||
    candidate.kdf.iterations > MAX_KDF_ITERATIONS
  ) {
    throw new Error("Invalid KDF work factor in vault metadata.");
  }

  const salt = base64ToBytes(candidate.kdf.salt ?? "");
  if (salt.byteLength !== SALT_LENGTH_BYTES) {
    throw new Error("Invalid salt size in vault metadata.");
  }

  const iv = base64ToBytes(candidate.iv ?? "");
  if (iv.byteLength !== IV_LENGTH_BYTES) {
    throw new Error("Invalid nonce size in vault metadata.");
  }

  const wrapped = base64ToBytes(candidate.wrappedKey ?? "");
  // 256-bit DEK (32 bytes) + 128-bit GCM auth tag (16 bytes) = 48 bytes
  if (wrapped.byteLength !== AES_KEY_BITS / 8 + AES_GCM_TAG_BYTES) {
    throw new Error("Invalid wrapped vault key length.");
  }

  return {
    version: VAULT_CRYPTO_VERSION,
    kdf: {
      algorithm: VAULT_KDF_ALGORITHM,
      iterations: candidate.kdf.iterations,
      salt: candidate.kdf.salt as string,
    },
    wrappedKey: candidate.wrappedKey as string,
    iv: candidate.iv as string,
  };
}

/**
 * Unwraps the encrypted vault DEK into a non-extractable AES-256-GCM CryptoKey.
 * Rejects wrong passphrases or tampered envelopes/AAD via GCM tag verification.
 */
export async function unwrapVaultKey(
  envelope: VaultConfigEnvelope,
  masterPassphrase: string,
  uid: string
): Promise<CryptoKey> {
  if (!masterPassphrase) {
    throw new Error("Master passphrase is required to unlock the vault.");
  }

  const validated = validateVaultConfigEnvelope(envelope);
  const cryptoApi = getWebCrypto();

  const salt = base64ToBytes(validated.kdf.salt);
  const iv = base64ToBytes(validated.iv);
  const wrappedKeyBytes = base64ToBytes(validated.wrappedKey);
  const aad = buildVaultConfigAad(uid);

  const wrappingKey = await deriveWrappingKey(
    masterPassphrase,
    salt,
    validated.kdf.iterations
  );

  try {
    return await cryptoApi.subtle.unwrapKey(
      "raw",
      wrappedKeyBytes,
      wrappingKey,
      {
        name: "AES-GCM",
        iv,
        additionalData: aad,
      },
      { name: "AES-GCM", length: AES_KEY_BITS },
      false,
      ["encrypt", "decrypt"]
    );
  } catch {
    throw new Error(
      "Incorrect master passphrase or corrupted vault configuration."
    );
  }
}

export async function encryptVaultItem(
  vaultKey: CryptoKey,
  uid: string,
  itemId: string,
  secret: VaultSecretData
): Promise<EncryptedVaultItemPayload> {
  const cryptoApi = getWebCrypto();
  const iv = randomBytes(IV_LENGTH_BYTES);
  const aad = buildVaultItemAad(uid, itemId);

  const normalized: VaultSecretData = {
    title: secret.title.trim(),
    url: secret.url.trim(),
    username: secret.username.trim(),
    password: secret.password,
    notes: secret.notes,
  };

  const plaintextBytes = encodeUtf8(JSON.stringify(normalized));
  const ciphertextBuffer = await cryptoApi.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: aad,
    },
    vaultKey,
    plaintextBytes
  );

  return {
    version: VAULT_CRYPTO_VERSION,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertextBuffer)),
  };
}

export async function decryptVaultItem(
  vaultKey: CryptoKey,
  uid: string,
  itemId: string,
  payload: EncryptedVaultItemPayload
): Promise<VaultSecretData> {
  if (!payload || payload.version !== VAULT_CRYPTO_VERSION) {
    throw new Error("Unsupported encrypted credential version.");
  }

  const iv = base64ToBytes(payload.iv);
  if (iv.byteLength !== IV_LENGTH_BYTES) {
    throw new Error("Invalid credential nonce length.");
  }

  const ciphertext = base64ToBytes(payload.ciphertext);
  if (ciphertext.byteLength < AES_GCM_TAG_BYTES) {
    throw new Error("Corrupted credential ciphertext.");
  }

  const cryptoApi = getWebCrypto();
  const aad = buildVaultItemAad(uid, itemId);

  try {
    const plaintextBuffer = await cryptoApi.subtle.decrypt(
      {
        name: "AES-GCM",
        iv,
        additionalData: aad,
      },
      vaultKey,
      ciphertext
    );

    const parsed = JSON.parse(textDecoder.decode(plaintextBuffer)) as Partial<VaultSecretData>;
    if (
      !parsed ||
      typeof parsed.title !== "string" ||
      typeof parsed.url !== "string" ||
      typeof parsed.username !== "string" ||
      typeof parsed.password !== "string" ||
      typeof parsed.notes !== "string"
    ) {
      throw new Error("Malformed decrypted credential structure.");
    }

    return {
      title: parsed.title,
      url: parsed.url,
      username: parsed.username,
      password: parsed.password,
      notes: parsed.notes,
    };
  } catch {
    throw new Error(
      "Could not decrypt credential. The record may be corrupted or belong to another vault."
    );
  }
}

export function evaluateMasterPassphraseStrength(passphrase: string): {
  label: "Too Short" | "Fair" | "Good" | "Strong";
  color: string;
  width: string;
} {
  if (passphrase.length < MIN_MASTER_PASSPHRASE_LENGTH) {
    return { label: "Too Short", color: "bg-red-500", width: "25%" };
  }
  let score = 0;
  if (passphrase.length >= 12) score++;
  if (passphrase.length >= 16) score++;
  if (/[a-z]/.test(passphrase) && /[A-Z]/.test(passphrase)) score++;
  if (/[0-9]/.test(passphrase)) score++;
  if (/[^A-Za-z0-9]/.test(passphrase)) score++;

  if (score <= 1) return { label: "Fair", color: "bg-amber-500", width: "50%" };
  if (score <= 3) return { label: "Good", color: "bg-blue-600", width: "75%" };
  return { label: "Strong", color: "bg-emerald-600", width: "100%" };
}

export async function benchmarkKdfDerivation(
  iterations: number = VAULT_KDF_ITERATIONS
): Promise<number> {
  const salt = randomBytes(SALT_LENGTH_BYTES);
  const start = performance.now();
  await deriveWrappingKey("BenchmarkPassphrase#2026", salt, iterations);
  return Math.round((performance.now() - start) * 100) / 100;
}
