# 10 — Encrypted Backup Export, Restore & Disaster Recovery

**Source Files:** `src/lib/vaultBackup.ts`, `src/context/VaultContext.tsx` (`importCredentials`), `src/app/dashboard/security/page.tsx`

---

## 1. Why Encrypted Backups Exist

Zero-knowledge encryption introduces two practical recovery threats:
1. **Permanent Cloud Outage / Account Deletion:** No local plaintext database cache exists (for security), so external backups preserve ownership independently of Firebase servers.
2. **Accidental / Malicious Record Deletion or Forgotten Master Passphrase:** Cloud Firestore has no free-tier trash bin, and forgotten Master Passphrases cannot be recovered by support. An off-device encrypted JSON backup exported under a separate **remembered Backup Passphrase** gives users an independent recovery path.

---

## 2. Backup Envelope Architecture (`securepass-backup` v2)

When an unlocked user clicks **Download Encrypted JSON** in Security Center:

```json
{
  "format": "securepass-backup",
  "version": 2,
  "exportedAt": "2026-12-01T...",
  "itemCount": 2,
  "kdf": {
    "algorithm": "PBKDF2-SHA256",
    "iterations": 600000,
    "salt": "<16-byte Base64 salt>"
  },
  "wrappedKey": {
    "iv": "<12-byte Base64 nonce>",
    "ciphertext": "<48-byte wrapped 256-bit backup DEK + GCM tag>"
  },
  "payload": {
    "iv": "<12-byte Base64 nonce>",
    "ciphertext": "<AES-256-GCM encrypted records array + GCM tag>"
  }
}
```

### Key Security Properties (`src/lib/vaultBackup.ts`)
- **Passphrase minimum:** Requires `MIN_BACKUP_PASSPHRASE_LENGTH = 10` characters.
- **Dedicated fresh backup DEK:** Generates a brand-new `256-bit` AES-GCM key exclusively for that backup file (`vaultBackup.ts`), never exporting the user's live Firestore vault DEK.
- **Two distinct 96-bit IVs + Context AAD:** Both `wrappedKey` and `payload` use fresh random 12-byte nonces and bind `additionalData: "securepass-backup:v2"`.
- **Zero plaintext leakage:** Neither credentials nor passphrases nor raw keys appear in JSON (`tests/vaultBackup.test.ts` #1).

---

## 3. Validation & Safe Restore Flow (`parseEncryptedBackupJson` + `importCredentials`)

Restoring a `.json` file inside **Security Center → Restore From Backup** requires an unlocked vault and runs strict validation *before* writing anything to Firestore:

1. **Size & Structure Guard (`parseEncryptedBackupJson`):**
   - Rejects empty strings or files larger than **5 MB** (`MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024`).
   - Validates JSON object structure, `format === "securepass-backup"`, `version === 2`, bounded integer `itemCount` (`0..10,000`), algorithm `PBKDF2-SHA256`, bounded iterations (`100k..5M`), and exact byte lengths for 16B salt, 12B IVs, and 48B wrapped key.
2. **Cryptographic Verification (`decryptEncryptedBackup`):**
   - Derives the wrapping KEK via PBKDF2-600k, unwraps the backup DEK (rejects wrong passphrase immediately), decrypts `payload` (verifying 128-bit GCM auth tag and AAD), and verifies `decryptedRecords.length === backup.itemCount` plus string types of every field (`title`, `url`, `username`, `password`, `notes`).
3. **Non-Destructive Duplicate Protection (`importCredentials`):**
   - Compares normalized `(title, url, username)` against current in-memory vault items.
   - Missing entries are freshly encrypted under the live vault DEK with new UUIDs and saved to Firestore (`added`), while matching entries are safely preserved (`skipped`) without overwriting newer edits.

---

## 4. Recovery Limitations

- **Forgotten Backup Passphrase:** If a user loses *both* their Vault Master Passphrase *and* their Backup Passphrase, the exported JSON file is permanently unreadable (no backdoor exists).
- **Backup Theft Risk:** Keep exported `.json` files off the primary laptop (e.g., encrypted USB drive) — although encrypted with `PBKDF2-600k`, a stolen file allows offline brute-force against weak user-chosen backup passphrases.
