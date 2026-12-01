# 05 — Security and Hacking Scenarios

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Answer the supervisor’s real-world “what if” questions without exaggeration

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## How to answer any incident question

Use this pattern: **Threat → Current defense → What still fails → User response → Future control**. A secure system should not claim zero risk.

### 1. Firestore database exfiltrated

- **What happens:** Attacker downloads ciphertext and metadata.
- **Existing protection:** Browser-side AES-256-GCM record encryption; passphrase-wrapped DEK.
- **Residual risk:** Attacker can attempt offline passphrase guessing; compromised frontend may expose keys.
- **What to do:** Rotate account password, investigate exposure, advise high-entropy master passphrase; restore only after verifying backup integrity.
- **Future improvement:** Independent audit, strong CSP/XSS protections, incident playbooks.

### 2. Firebase account password stolen

- **What happens:** Attacker authenticates and may fetch victim ciphertext.
- **Existing protection:** Separate master passphrase needed to unwrap DEK.
- **Residual risk:** Weak or reused master passphrase; stolen open session.
- **What to do:** Change Firebase password, inspect sessions, notify service; rotate affected website passwords if vault exposure suspected.
- **Future improvement:** Official TOTP MFA and server-side token revocation.

### 3. Locked laptop stolen

- **What happens:** Thief gets physical device.
- **Existing protection:** Master passphrase gate and inactivity lock reduce exposure.
- **Residual risk:** Device malware, browser session persistence, stored keys in OS/browser artifacts.
- **What to do:** Remote OS/device lock if available, change Firebase password, monitor accounts.
- **Future improvement:** Trusted device management and forced account reauthentication.

### 4. Unlocked laptop stolen

- **What happens:** Attacker accesses current unlocked session.
- **Existing protection:** Automatic idle lock may eventually close vault.
- **Residual risk:** Before lock, attacker may view/copy passwords; no claim of full protection.
- **What to do:** Revoke accounts where possible, change critical website passwords, secure device.
- **Future improvement:** Shorter user-configurable auto-lock and reauthentication for reveal/export.

### 5. Firestore outage

- **What happens:** Database operations temporarily fail.
- **Existing protection:** Friendly error handling; previously exported encrypted backup remains independently usable where supported.
- **Residual risk:** Cloud writes/reads unavailable; local memory does not equal durable backup.
- **What to do:** Do not show false save success; wait for service recovery or use safely stored backup.
- **Future improvement:** Managed resilience, availability monitoring and separate backup copies.

### 6. Permanent cloud deletion

- **What happens:** Vault items or metadata irretrievably deleted.
- **Existing protection:** Verified export/restore flow if an independent valid backup exists.
- **Residual risk:** Without off-device backup and correct secret, permanent loss likely.
- **What to do:** Restore from last valid exported backup; review data deletion incident.
- **Future improvement:** Scheduled encrypted snapshots and tested point-in-time restore.

### 7. Master passphrase forgotten

- **What happens:** Correct KEK cannot be derived.
- **Existing protection:** Encryption prevents server-side secret reset bypass.
- **Residual risk:** A backup may require the same passphrase; Firebase reset will not unlock vault.
- **What to do:** Use any existing valid independent recovery mechanism; otherwise data may be unrecoverable.
- **Future improvement:** High-entropy offline recovery key that wraps DEK separately.

### 8. Encrypted backup stolen

- **What happens:** Attacker copies JSON file.
- **Existing protection:** Backup ciphertext and authenticated encryption.
- **Residual risk:** Offline passphrase-guessing remains possible.
- **What to do:** Use a strong independent backup secret; move backup to safe location; treat stolen backup as potential future exposure.
- **Future improvement:** Recovery key architecture and password breach response.

### 9. Backup corrupted

- **What happens:** Truncated or changed JSON/ciphertext.
- **Existing protection:** Schema, size and AES-GCM integrity validation reported.
- **Residual risk:** No valid restore if no other backup survives.
- **What to do:** Reject corrupted import; use another verified backup; do not overwrite current vault.
- **Future improvement:** Redundant encrypted backups and restore drills.

### 10. Ciphertext tampering

- **What happens:** Attacker changes encrypted field or authentication tag.
- **Existing protection:** AES-GCM authentication failure rejects altered data.
- **Residual risk:** Availability still impacted; attacker can delete data.
- **What to do:** Reject record and investigate; restore good version.
- **Future improvement:** Versioning, rollback protection and monitoring.

### 11. Cross-account data access

- **What happens:** User A requests User B's paths.
- **Existing protection:** Firestore Security Rules scope access to request.auth.uid.
- **Residual risk:** Misconfigured or stale published rules could still leak.
- **What to do:** Deploy reviewed rules; run emulator + live negative tests.
- **Future improvement:** Continuous authorization tests during releases.

### 12. Stolen Firebase token

- **What happens:** Attacker reuses valid identity token.
- **Existing protection:** Ciphertext still requires vault passphrase; client sign-out clears local state.
- **Residual risk:** Client signOut does not invalidate already stolen token across devices.
- **What to do:** Change account password, review incidents; trusted admin may revoke refresh tokens if deployed.
- **Future improvement:** Backend token revocation and revocation enforcement.

### 13. Malicious browser extension

- **What happens:** Extension reads webpage input or alters JS.
- **Existing protection:** None of browser-side encryption guarantees confidentiality against malicious client.
- **Residual risk:** Plaintext and passphrase can be stolen during use.
- **What to do:** Remove extension, secure device, rotate exposed passwords.
- **Future improvement:** Tight CSP, dependency audit and browser security guidance.

### 14. XSS / compromised frontend deployment

- **What happens:** Injected script runs in vault's origin.
- **Existing protection:** Encryption at rest does not prevent runtime extraction.
- **Residual risk:** Secrets and keys available while unlocked.
- **What to do:** Fix XSS, invalidate sessions where supported, notify users and rotate exposed credentials.
- **Future improvement:** Independent app security audit, CSP and sanitization.

### 15. Weak master passphrase

- **What happens:** Attacker guesses exported/wrapped keys offline.
- **Existing protection:** PBKDF2 600k slows each guess.
- **Residual risk:** Weak secrets remain guessable; KDF not a magic shield.
- **What to do:** Use a long, unique passphrase; rotate credentials if exposure suspected.
- **Future improvement:** Argon2id evaluation, stronger passphrase guidance and audit.

### 16. Lost authenticator phone

- **What happens:** Enrolled user loses MFA device.
- **Existing protection:** TOTP not yet implemented: no current authenticator recovery flow.
- **Residual risk:** Without a designed process, secure recovery can be difficult.
- **What to do:** For future implementation use verified backup factors/recovery codes.
- **Future improvement:** MFA recovery-code lifecycle and risk-aware support.

### 17. User deletes credential by mistake

- **What happens:** Saved item disappears.
- **Existing protection:** Manual encrypted backup restore when a prior version exists.
- **Residual risk:** No evidence of built-in trash/version history.
- **What to do:** Restore selected data from validated backup carefully.
- **Future improvement:** Encrypted history/versioning and 30-day recycle bin.

### 18. Browser crashes during edit

- **What happens:** UI operation may be interrupted.
- **Existing protection:** Firestore write outcome must be checked; unlock after restart.
- **Residual risk:** Unknown write status without read-back; unsaved edits can be lost.
- **What to do:** Reopen, unlock, check exact record, retry idempotently.
- **Future improvement:** Conflict handling and atomic write patterns.

## Three 30-second answers

**Q: Server hacked?**  
"Ma'am, Firestore records are encrypted on the client, so stealing the database does not immediately reveal plaintext passwords. But attackers can attempt offline passphrase guessing and a compromised client is a separate risk. Encryption protects confidentiality, while Security Rules restrict access; both are needed."

**Q: Laptop stolen?**  
"If the vault is locked, the thief still needs the master passphrase. Auto-lock helps after inactivity, but if the device is already unlocked or infected, passwords may be exposed. We would advise locking the device and changing important account credentials."

**Q: Server crash?**  
"A Firestore outage can temporarily prevent access and writes. We tested an encrypted export/restore workflow, so independent backups can help recovery. However, without an independently stored valid backup, we cannot promise recovery after permanent deletion."
