# 05 — Practical Security & Hacking Scenarios

**Project:** SecurePass V2  
**Audit Basis:** Real implementation in `src/lib/vaultCrypto.ts`, `src/lib/vaultService.ts`, `src/lib/vaultBackup.ts`, `src/context/AuthContext.tsx`, `src/context/VaultContext.tsx`, `src/context/SessionContext.tsx`, and `firestore.rules`.

Rather than claiming that SecurePass is "unhackable," this document analyzes **15 real-world attack and failure scenarios**, stating honestly what existing defenses stop, where residual risk remains, and how users recover.

---

## Scenario 1: Cloud Firestore Database Is Hacked or Leaked
- **What happens:** An attacker gains read access to Cloud Firestore backups or exports `users/{uid}/vaultMetadata/config` and `users/{uid}/vaultItems/*`.
- **Existing protections:** All credential fields (`title`, `url`, `username`, `password`, `notes`) are encrypted client-side with `AES-256-GCM` before leaving the browser (`src/lib/vaultCrypto.ts`). Firestore only contains Base64 ciphertext, 96-bit random IVs, 128-bit salts, and `wrappedKey` envelopes (`PBKDF2-SHA-256`, `600,000` iterations). `firestore.rules` uses `hasOnly(...)` to block accidental plaintext fields.
- **Remaining risks:** Offline dictionary/brute-force cracking against the leaked `wrappedKey` envelope is possible *if* the user selected a weak or predictable Master Passphrase.
- **Recovery options:** Users who maintained strong passphrases can export backups or rotate accounts; users with weak passphrases should change all stored site passwords immediately.
- **Future improvements:** Add Argon2id KDF (memory-hard against GPUs), master-passphrase rotation (`re-wrap DEK`), and HIBP breach screening.

## Scenario 2: Firebase Account Credentials (Email + Password) Are Stolen
- **What happens:** An attacker learns a victim's email and Firebase Auth password (e.g., due to credential reuse elsewhere) and signs into SecurePass `/login`.
- **Existing protections:** Signing into Firebase Auth only opens the authenticated dashboard UI; `VaultContext.tsx` keeps saved credentials in `"locked"` state behind `"Unlock Your Vault"`. Because Firebase login password and Vault Master Passphrase are strictly independent, the attacker still cannot decrypt stored passwords.
- **Remaining risks:** Until real TOTP MFA is enabled, an attacker with the victim's Firebase `uid` token satisfies `request.auth.uid == userId` in Firestore and could delete encrypted documents (denial of service) or reset the Firebase password.
- **Recovery options:** Restore deleted records from an off-device `securepass-backup` v2 JSON file exported beforehand (`src/lib/vaultBackup.ts`), change the Firebase login password, and re-secure the email inbox.
- **Future improvements:** Upgrade project `pass-c6c3a` to Identity Platform for real TOTP MFA, add login email notifications, and use Admin SDK token revocation.

## Scenario 3: Laptop or Phone Is Stolen While Locked / Logged Out
- **What happens:** A user's laptop or phone is lost or stolen while powered off, screen-locked, or inactive past `60–120` seconds.
- **Existing protections:** No decrypted passwords, Master Passphrases, or DEKs are ever persisted in `localStorage`, `sessionStorage`, or `IndexedDB` (`VaultContext.tsx`). Once `60s` inactivity triggers vault auto-lock or `120s` triggers automatic sign-out, RAM secrets are wiped (`vaultKeyRef.current = null`) and opening the browser shows `"Unlock Your Vault"` or `/login`.
- **Remaining risks:** Without OS-level full-disk encryption (BitLocker/FileVault) and an OS lock password, browser cache/swap/hibernation artifacts on disk could remain accessible to forensic tools if the device hibernated mid-session.
- **Recovery options:** Sign into SecurePass on a clean device with the Firebase account and Master Passphrase (all encrypted data stays in Firestore) or restore from off-device backup JSON.
- **Future improvements:** Server-side Firebase Admin SDK `revokeRefreshTokens(uid)` to invalidate any long-lived Firebase refresh tokens remaining on the stolen device.

## Scenario 4: Device Is Stolen While the Vault Is Actively Unlocked
- **What happens:** A thief snatches the laptop physically while the user already unlocked `/dashboard/vault` and before `60s` of inactivity has passed.
- **Existing protections:** Passwords in `CredentialList.tsx` are masked by default (`••••••••••••`) unless explicitly toggled via eye icon. `SessionContext.tsx` checks wall-clock `Date.now()` timestamps (`60s` vault auto-lock, `120s` idle logout after `15s` warning, and an unbypassable `900s` max session limit). Sleep/wakeup triggers `visibilitychange` and `focus` checks immediately.
- **Remaining risks:** During the active unlocked window (<60s or while the thief actively moves the mouse before 900s), plaintext items and `extractable: false` CryptoKey usage exist inside live JavaScript runtime memory and DevTools/screen visibility. No web application alone can defeat immediate physical theft of an unlocked machine.
- **Recovery options:** OS lock screen shortcuts (`Win + L`), immediate site-password rotation from another trusted device, and clearing cloud entries if needed.
- **Future improvements:** Remote `"Sign Out All Devices"` via backend Admin SDK, shorter configurable lock presets, and automatic clipboard wipe after copying.

## Scenario 5: Malicious Browser Extension Installed in Chrome/Edge
- **What happens:** A user installs a malicious browser extension granted `<all_urls>` host permissions or DOM/clipboard access.
- **Existing protections:** Keeping `vaultKey` `extractable: false` prevents JS/extensions from exporting raw AES key bytes via `subtle.exportKey()`, and passwords stay masked in DOM until revealed.
- **Remaining risks:** Any privileged extension can hook `input` events to log the typed Master Passphrase during setup/unlock, read decrypted text rendered into DOM nodes (`CredentialList`), or read clipboard contents right after `Copy`. Client-side cryptography cannot defeat compromised browser extensions.
- **Recovery options:** Remove suspicious extensions, audit browser profile, change the Master Passphrase (future feature) or migrate credentials to a clean browser profile/device, and rotate affected site passwords.
- **Future improvements:** Tight Content Security Policy (CSP) hardening, automatic clipboard clearing, and dedicated isolated browser extension/native app distribution.

## Scenario 6: Cross-Site Scripting (XSS) Attack
- **What happens:** An attacker attempts to inject malicious JavaScript into SecurePass (e.g., via credential URLs, notes, titles, or query params).
- **Existing protections:** React JSX automatically escapes rendered strings (`{item.title}`, `{item.notes}`, `{item.username}`), never using `dangerouslySetInnerHTML`. `CredentialList.tsx` validates `getSafeExternalUrl()` strictly for `http://` or `https://` prefixes to reject `javascript:` or `data:` URI XSS links, adding `rel="noopener noreferrer"`. No tokens or passwords sit in `localStorage`.
- **Remaining risks:** Currently `next.config.ts` does not enforce a strict nonce-based `Content-Security-Policy` HTTP header, so if a supply-chain package vulnerability ever introduced script execution, live decrypted React state could be exfiltrated.
- **Recovery options:** Rotate all vault credentials and investigate dependency integrity.
- **Future improvements:** Add strict HTTP `Content-Security-Policy` (blocking inline scripts and external exfiltration origins) alongside Subresource Integrity / dependency auditing.

## Scenario 7: Stolen Firebase Authentication Token
- **What happens:** An attacker extracts a valid Firebase ID token (short-lived, ~1h JWT) or refresh token from a compromised browser profile.
- **Existing protections:** A stolen Firebase token grants API access only to Firestore encrypted blobs (`version`, `iv`, `ciphertext`), **never** the decrypted credentials, because the Master Passphrase and DEK are absent from Firebase tokens. Vault UI still shows `"Unlock Your Vault"` without the Master Passphrase.
- **Remaining risks:** With an active ID/refresh token, an attacker can call Firestore directly as `uid` to read ciphertext blobs (for offline passphrase attacks) or delete/overwrite items—and frontend `signOut()` alone cannot revoke an already-copied refresh token elsewhere (`Logout This Device` limitation).
- **Recovery options:** Recover missing records from off-device encrypted JSON backups and move to a fresh Firebase UID if a refresh token compromise is suspected.
- **Future improvements:** Implement trusted backend endpoint calling Firebase Admin SDK `admin.auth().revokeRefreshTokens(uid)` + Firebase App Check.

## Scenario 8: Firebase Server Crash or Network Outage
- **What happens:** Cloud Firestore experiences an outage or the user loses Wi-Fi while opening `/dashboard/vault` or saving/editing/deleting a credential.
- **Existing protections:** `vaultService.ts` (`getFirestoreErrorMessage`) catches Firestore `unavailable` and `not-found` errors honestly, surfacing `"Cannot reach Cloud Firestore right now... your changes were not saved to the cloud"` without faking success messages or silently falling back to insecure plaintext `localStorage`. `VaultGate.tsx` offers a `"Retry Connection"` action (`reloadVaultMetadata()`). Standalone `/generator` and `/dashboard/crypto-demo` keep working offline locally.
- **Remaining risks:** Users cannot read or write cloud vault records during a live cloud outage unless they previously exported an offline encrypted backup.
- **Recovery options:** Retry when connectivity returns, or restore offline access cleanly from a previously exported `securepass-backup` v2 JSON file.
- **Future improvements:** Optional signed/encrypted local read-only cache with explicit staleness indicator if offline reading becomes required.

## Scenario 9: Permanent Cloud Data Deletion (Accidental or Malicious)
- **What happens:** One or more credentials are deleted from `users/{uid}/vaultItems/*` (`deleteDoc()`), which has no cloud recycle bin in Firestore.
- **Existing protections:** `DeleteConfirmModal.tsx` requires explicit user confirmation naming the entry before deleting. In `firestore.rules`, `vaultMetadata/config` has `allow delete: if false;` so the wrapped vault DEK cannot be deleted accidentally to orphan remaining items. Users can export portable AES-256-GCM JSON backups (`src/lib/vaultBackup.ts`).
- **Remaining risks:** If a user deletes an item (or loses their Firebase project/account) without having exported a recent backup file, deleted Firestore documents cannot be restored from the app alone.
- **Recovery options:** Open **Security Center → Restore From Backup**, select the external `securepass-backup-*.json` file, enter the backup passphrase, and restore deleted records (`importCredentials` skips existing items so nothing live is overwritten).
- **Future improvements:** Soft-delete "Trash" status flag inside encrypted items (with 30-day retention) and paid Blaze-tier Firestore Point-in-Time Recovery (PITR).

## Scenario 10: Weak Master Passphrase Chosen by User
- **What happens:** A user sets a short, predictable, or common dictionary phrase (e.g. `password123`) as their Master Passphrase, then their `wrappedKey` envelope leaks.
- **Existing protections:** `MIN_MASTER_PASSPHRASE_LENGTH = 10` rejects <10 character inputs (`VaultGate.tsx`, `vaultCrypto.ts`), displays a live passphrase strength bar (`Too Short`, `Fair`, `Good`, `Strong`), and runs `600,000` PBKDF2-SHA-256 iterations with a unique 128-bit random salt per vault to slow offline brute-force guessing 6× over the 100k baseline.
- **Remaining risks:** Web Crypto PBKDF2 is CPU-bound rather than memory-hard like Argon2id, so a determined attacker with specialized GPU rigs can test common 10-character dictionary passwords faster than random passphrases. Also, a user *could* manually choose a 10-char passphrase matching their Firebase login password despite UI warnings.
- **Recovery options:** Build passphrase change/rotation (`re-wrap DEK`) and advise 14+ character multi-word diceware passphrases.
- **Future improvements:** Integrate client-side `zxcvbn` dictionary/pattern rejection at setup time, master passphrase rotation workflow, and Argon2id WASM KDF.

## Scenario 11: User Forgets Their Master Passphrase
- **What happens:** A user forgets their Vault Master Passphrase and attempts to unlock their vault or clicks `"Forgot password?"` on `/login`.
- **Existing protections:** `"Forgot password?"` only resets the Firebase login account password and explicitly warns the user it cannot reset or recover the Master Passphrase. `"Create Your Vault"` forces the user to check a mandatory recovery acknowledgment checkbox before initializing.
- **Remaining risks:** Under true zero-knowledge design, forgotten Master Passphrases **cannot** be recovered by administrators, support, or email links. Without an exported backup JSON + remembered backup passphrase, the Firestore vault is permanently unreadable.
- **Recovery options:** If the user previously exported an encrypted backup using a distinct remembered **Backup Passphrase**, they can recreate a fresh vault and import credentials cleanly via Security Center.
- **Future improvements:** Printable Emergency Recovery Kit (random 256-bit recovery key stored offline by the user to wrap a second copy of the DEK).

## Scenario 12: Exported Encrypted Backup File Is Stolen
- **What happens:** An attacker copies `securepass-backup-YYYY-MM-DD.json` from a user's Downloads folder or USB drive.
- **Existing protections:** `vaultBackup.ts` generates a dedicated random 256-bit backup DEK (separate from the live Firestore vault DEK), protects it via PBKDF2-SHA-256 (`600,000` rounds) + 128-bit random salt + separate 96-bit IVs + AAD `"securepass-backup:v2"`. Zero plaintext passwords, usernames, URLs, or passphrases appear in the JSON (`tests/vaultBackup.test.ts` #1).
- **Remaining risks:** Just like the Firestore metadata envelope, if the user chose a weak backup passphrase (even >= 10 characters), the stolen JSON file allows offline cracking attempts without server rate-limiting.
- **Recovery options:** Rotate passwords for any credentials inside the backup if the backup passphrase was weak; keep backups stored encrypted offline and out of shared folders.
- **Future improvements:** Recommend dedicated diceware passphrases / hardware-backed recovery keys and Argon2id KDF in backup format v3.

## Scenario 13: Backup File Is Corrupted, Truncated, or Wrong Version
- **What happens:** A user uploads a corrupted JSON file, non-SecurePass JSON, modified header, unsupported version, or >5 MB malformed payload in Security Center Restore.
- **Existing protections:** `parseEncryptedBackupJson()` in `src/lib/vaultBackup.ts` strictly enforces <=5 MB file size, valid JSON object structure, `format === "securepass-backup"`, `version === 2`, bounded iterations, valid Base64 sizes for salt (16B), IVs (12B), and wrapped key (48B), plus `decryptEncryptedBackup()` verifies 128-bit GCM auth tags and `itemCount` **before** `importCredentials()` writes anything to Firestore.
- **Remaining risks:** If the backup JSON was physically corrupted on storage media with no second copy, that specific backup file cannot be partially recovered (AES-GCM intentionally rejects partial corrupted blocks).
- **Recovery options:** Use a secondary backup copy or live cloud vault; live vault records stay untouched on rejected restores.
- **Future improvements:** Keep redundant versioned backups (`3-2-1` rule) outside the primary laptop.

## Scenario 14: Firestore Ciphertext, IV, or Envelope Is Modified / Tampered
- **What happens:** Someone with direct database access modifies 1 byte of `wrappedKey`, swaps `ciphertext` between `item-1` and `item-2`, copies an item from `userA` into `userB`, or alters `iv`.
- **Existing protections:** Both key unwrapping and credential decryption use **AES-256-GCM (128-bit authentication tag)** bound with context **AAD** (`securepass:vault-config:v2:{uid}` and `securepass:vault-item:v2:{uid}:{itemId}`). Any bit flip or cross-document/cross-UID swap immediately fails authentication tag verification inside `unwrapVaultKey()` or `decryptVaultItem()`, verified in `tests/vaultCrypto.test.ts` (#4 & #6). `VaultContext` counts failed items (`corruptedCount`) and alerts the user without displaying tampered output.
- **Remaining risks:** Tampering in Firestore causes permanent unavailability (loss) of that corrupted document unless backed up offline.
- **Recovery options:** Delete the corrupted document from vault after inspecting warning, and restore missing entries from an off-device verified encrypted backup.
- **Future improvements:** Automated periodic backup reminders inside Security Center.

## Scenario 15: Different Authenticated User Attempts Unauthorized Vault Access
- **What happens:** User A (authenticated with valid Firebase Auth session, either Email/Password or Google) tries to read, overwrite, or delete User B's `users/userB/vaultMetadata` or `users/userB/vaultItems` via client code, DevTools console, or direct Firestore REST API—or tries signing in via Google when another user registered an account with the same email.
- **Existing protections:**
  1. Server-side `firestore.rules` enforces `request.auth != null && request.auth.uid == userId` (`isOwner(userId)`), rejecting cross-user `GET`, `PATCH`, and `DELETE` with HTTP `403 PERMISSION_DENIED` (`tests/firestoreRules.test.mjs` #3).
  2. Cryptographically, `vaultCrypto.ts` binds `uid` into `buildVaultConfigAad(uid)` and `buildVaultItemAad(uid, itemId)`, so User A cannot unwrap User B's envelope even with the same passphrase (`tests/vaultCrypto.test.ts` #4).
  3. In `AuthContext.tsx`, switching Firebase accounts runs `registerAccountCleanup()`, wiping previous RAM keys and decrypted items immediately.
  4. For email collisions across providers (`auth/account-exists-with-different-credential` / `auth/credential-already-in-use`), SecurePass blocks auto-merging vaults by email address and supports only verified explicit `linkWithPopup()` on the owning UID.
- **Remaining risks:** If two people physically share one browser session without logging out first, or one UID shares an account password, rules still treat that UID as authorized until signed out.
- **Recovery options:** Use separate Firebase accounts per individual, always log out or lock vault (`Win+L`), and enforce 60s/120s idle locks.
- **Future improvements:** Firebase App Check + TOTP MFA + server audit logs of sign-in events.
