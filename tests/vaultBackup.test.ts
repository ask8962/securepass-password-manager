import assert from "node:assert/strict";
import test from "node:test";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  MAX_BACKUP_FILE_BYTES,
  createEncryptedBackup,
  decryptEncryptedBackup,
  parseEncryptedBackupJson,
} from "../src/lib/vaultBackup.ts";
import type { VaultSecretData } from "../src/lib/vaultCrypto.ts";

const BACKUP_PASSPHRASE = "BackupRecoveryPassphrase#2026";
const SAMPLE_RECORDS: VaultSecretData[] = [
  {
    title: "GitHub",
    url: "https://github.com",
    username: "dev@gla.ac.in",
    password: "GitHubPassword!88",
    notes: "2FA enabled account",
  },
  {
    title: "GLA Portal",
    url: "https://glauniversity.in",
    username: "2115000780",
    password: "PortalSecret#99",
    notes: "",
  },
];

test("encrypted backup exports zero plaintext passwords or passphrases", async () => {
  const backup = await createEncryptedBackup(SAMPLE_RECORDS, BACKUP_PASSPHRASE);
  const rawJson = JSON.stringify(backup);

  assert.equal(backup.format, BACKUP_FORMAT);
  assert.equal(backup.version, BACKUP_VERSION);
  assert.equal(backup.itemCount, 2);
  assert.equal(rawJson.includes(BACKUP_PASSPHRASE), false);
  assert.equal(rawJson.includes("GitHubPassword!88"), false);
  assert.equal(rawJson.includes("PortalSecret#99"), false);
});

test("full restore recovers exact records after simulated vault data loss", async () => {
  const backup = await createEncryptedBackup(SAMPLE_RECORDS, BACKUP_PASSPHRASE);
  const rawJson = JSON.stringify(backup, null, 2);

  // Simulated data loss: original array cleared, restore purely from JSON file
  const parsed = parseEncryptedBackupJson(rawJson);
  const restored = await decryptEncryptedBackup(parsed, BACKUP_PASSPHRASE);

  assert.deepEqual(restored, SAMPLE_RECORDS);
});

test("rejects wrong backup passphrase", async () => {
  const backup = await createEncryptedBackup(SAMPLE_RECORDS, BACKUP_PASSPHRASE);
  const parsed = parseEncryptedBackupJson(JSON.stringify(backup));

  await assert.rejects(
    () => decryptEncryptedBackup(parsed, "WrongBackupPassphrase!1"),
    /Incorrect backup passphrase or corrupted backup file/
  );
});

test("rejects tampered backup payload ciphertext", async () => {
  const backup = await createEncryptedBackup(SAMPLE_RECORDS, BACKUP_PASSPHRASE);
  const firstChar = backup.payload.ciphertext[0];
  const tampered = {
    ...backup,
    payload: {
      ...backup.payload,
      ciphertext: (firstChar === "A" ? "B" : "A") + backup.payload.ciphertext.slice(1),
    },
  };

  const parsed = parseEncryptedBackupJson(JSON.stringify(tampered));
  await assert.rejects(
    () => decryptEncryptedBackup(parsed, BACKUP_PASSPHRASE),
    /Backup integrity verification failed/
  );
});

test("rejects unsupported format, wrong version, and oversized files", async () => {
  const backup = await createEncryptedBackup(SAMPLE_RECORDS, BACKUP_PASSPHRASE);

  assert.throws(
    () =>
      parseEncryptedBackupJson(
        JSON.stringify({ ...backup, format: "other-app" })
      ),
    /Unsupported backup file format/
  );

  assert.throws(
    () => parseEncryptedBackupJson(JSON.stringify({ ...backup, version: 99 })),
    /Unsupported backup file version/
  );

  const oversized = "x".repeat(MAX_BACKUP_FILE_BYTES + 10);
  assert.throws(
    () => parseEncryptedBackupJson(oversized),
    /exceeds the 5 MB safety limit/
  );
});
