import assert from "node:assert/strict";
import test from "node:test";
import {
  VAULT_CRYPTO_VERSION,
  VAULT_KDF_ALGORITHM,
  VAULT_KDF_ITERATIONS,
  benchmarkKdfDerivation,
  createVaultConfigEnvelope,
  decryptVaultItem,
  encryptVaultItem,
  unwrapVaultKey,
  validateVaultConfigEnvelope,
} from "../src/lib/vaultCrypto.ts";

const TEST_UID = "user-test-uid-001";
const OTHER_UID = "user-test-uid-999";
const TEST_PASS = "CorrectHorseBatteryStaple#2026";

test("vault setup generates versioned key envelope and non-extractable runtime key", async () => {
  const { envelope, vaultKey } = await createVaultConfigEnvelope(TEST_PASS, TEST_UID);

  assert.equal(envelope.version, VAULT_CRYPTO_VERSION);
  assert.equal(envelope.kdf.algorithm, VAULT_KDF_ALGORITHM);
  assert.equal(envelope.kdf.iterations, VAULT_KDF_ITERATIONS);
  assert.equal(vaultKey.extractable, false);
  assert.equal(vaultKey.algorithm.name, "AES-GCM");
  assert.doesNotThrow(() => validateVaultConfigEnvelope(envelope));

  // Ensure plaintext master passphrase is never embedded in stored envelope
  const serialized = JSON.stringify(envelope);
  assert.equal(serialized.includes(TEST_PASS), false);
});

test("successful unlock unwraps DEK matching setup key", async () => {
  const { envelope, vaultKey } = await createVaultConfigEnvelope(TEST_PASS, TEST_UID);

  const encrypted = await encryptVaultItem(vaultKey, TEST_UID, "item-1", {
    title: "GitHub",
    url: "https://github.com",
    username: "anukalp@gla.ac.in",
    password: "MySuperSecretPassword!99",
    notes: "Primary developer account",
  });

  const unlockedKey = await unwrapVaultKey(envelope, TEST_PASS, TEST_UID);
  assert.equal(unlockedKey.extractable, false);

  const decrypted = await decryptVaultItem(unlockedKey, TEST_UID, "item-1", encrypted);
  assert.deepEqual(decrypted, {
    title: "GitHub",
    url: "https://github.com",
    username: "anukalp@gla.ac.in",
    password: "MySuperSecretPassword!99",
    notes: "Primary developer account",
  });
});

test("incorrect master passphrase is rejected during unlock", async () => {
  const { envelope } = await createVaultConfigEnvelope(TEST_PASS, TEST_UID);

  await assert.rejects(
    () => unwrapVaultKey(envelope, "WrongMasterPassphrase!123", TEST_UID),
    /Incorrect master passphrase or corrupted vault configuration/
  );
});

test("tampered key envelope or cross-user UID AAD mismatch fails safely", async () => {
  const { envelope } = await createVaultConfigEnvelope(TEST_PASS, TEST_UID);

  // Flip first Base64 character while keeping 48-byte length intact -> triggers GCM tag rejection
  const firstChar = envelope.wrappedKey[0];
  const tamperedChar = firstChar === "A" ? "B" : "A";
  const tamperedEnvelope = {
    ...envelope,
    wrappedKey: `${tamperedChar}${envelope.wrappedKey.slice(1)}`,
  };

  await assert.rejects(
    () => unwrapVaultKey(tamperedEnvelope, TEST_PASS, TEST_UID),
    /Incorrect master passphrase or corrupted vault configuration/
  );

  // Truncated wrappedKey fails envelope structural validation before unlock
  await assert.rejects(
    () =>
      unwrapVaultKey(
        { ...envelope, wrappedKey: envelope.wrappedKey.slice(0, 16) },
        TEST_PASS,
        TEST_UID
      ),
    /Invalid wrapped vault key length/
  );

  // AAD binds uid: another user cannot unwrap the same envelope even with same passphrase
  await assert.rejects(
    () => unwrapVaultKey(envelope, TEST_PASS, OTHER_UID),
    /Incorrect master passphrase or corrupted vault configuration/
  );
});

test("encrypting the same secret twice produces fresh unique 96-bit nonces and ciphertexts", async () => {
  const { vaultKey } = await createVaultConfigEnvelope(TEST_PASS, TEST_UID);
  const sample = {
    title: "Gmail",
    url: "https://mail.google.com",
    username: "student@gla.ac.in",
    password: "SamePasswordEveryTime#1",
    notes: "",
  };

  const first = await encryptVaultItem(vaultKey, TEST_UID, "item-a", sample);
  const second = await encryptVaultItem(vaultKey, TEST_UID, "item-a", sample);

  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test("tampered item ciphertext or swapped itemId AAD is rejected", async () => {
  const { vaultKey } = await createVaultConfigEnvelope(TEST_PASS, TEST_UID);
  const encrypted = await encryptVaultItem(vaultKey, TEST_UID, "item-1", {
    title: "Portal",
    url: "https://portal.gla.ac.in",
    username: "roll123",
    password: "SecretPortalPassword#2",
    notes: "Exam portal",
  });

  // Tamper ciphertext
  const flipped = encrypted.ciphertext[0] === "A" ? "B" : "A";
  const tamperedPayload = {
    ...encrypted,
    ciphertext: flipped + encrypted.ciphertext.slice(1),
  };

  await assert.rejects(
    () => decryptVaultItem(vaultKey, TEST_UID, "item-1", tamperedPayload),
    /Could not decrypt credential/
  );

  // Swapped itemId AAD
  await assert.rejects(
    () => decryptVaultItem(vaultKey, TEST_UID, "item-2", encrypted),
    /Could not decrypt credential/
  );
});

test("benchmark KDF work factor (PBKDF2-SHA256 600,000 iterations)", async () => {
  const elapsedMs = await benchmarkKdfDerivation(VAULT_KDF_ITERATIONS);
  console.log(
    `[KDF Benchmark] PBKDF2-SHA256 (${VAULT_KDF_ITERATIONS} iterations): ${elapsedMs} ms`
  );
  assert.ok(elapsedMs >= 0);
});
