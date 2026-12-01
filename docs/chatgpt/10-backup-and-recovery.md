# 10 — Encrypted Backup and Recovery

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Explain a working export/import and the conditions for actual recovery

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## User-visible workflow (reported as successfully browser tested)

1. Unlock the vault with the master passphrase.
2. Choose **Export Encrypted Backup** in Security Center.
3. Download a versioned JSON file containing only encrypted vault records and necessary metadata.
4. Save the file somewhere independent of the laptop or primary cloud data.
5. To restore, select the encrypted file and complete its required authentication/decryption step.
6. Validate file schema, version, allowed size and AES-GCM authentication.
7. Restore only after validation; avoid silent overwrites.
8. Confirm records can be unlocked and read after restoring.

The development report calls the format **`securepass-backup` v2**, cites **PBKDF2-SHA-256 at 600,000 iterations** and **AES-256-GCM**, and reports a **5 MB size limit**. Verify exact format fields in `vaultBackup.ts` before sharing external specification details.

## Critical recovery distinction

- **Browser crash:** Reload app, sign in and unlock existing cloud records if cloud data survived.
- **Temporary Firestore outage:** Wait for recovery; do not assume unsaved edits are durable.
- **Deleted cloud records:** Restore from an earlier independent valid backup if available.
- **Stolen device:** An encrypted backup saved only on that device is not enough.
- **Forgotten master passphrase:** The backup cannot necessarily help; if it requires the lost secret and there is no alternate recovery key, data stays inaccessible.
- **Backup stolen:** Encryption reduces disclosure, but attacker can attempt offline secret guessing.
- **Backup corrupted:** Reject and use another validated backup.

## What is NOT claimed

- No evidence of automated nightly backups, geographic redundancy, Firestore point-in-time restore or a recover-with-email-only system.
- No guarantee that a single exported backup survives hardware loss.
- No ability to recover arbitrary deleted records without a prior intact backup/version.
- No claim that a Firebase password reset decrypts the vault.

## Recovery rehearsal using synthetic data

| Step | Expected result |
|---|---|
| Export | Versioned encrypted file downloaded; no plaintext credential fields |
| Check content | File contains ciphertext and crypto metadata |
| Import invalid JSON | Rejected safely |
| Import tampered ciphertext | Authenticated decryption fails |
| Import with wrong secret | Rejected |
| Import valid file | User records restored without unintended overwrites |
| Unlock restored vault | Original synthetic credentials available |

## Future implementation

An independent high-entropy **recovery key** could wrap the same vault DEK separately from the master passphrase. A safe design needs enrollment, secure storage guidance, recovery testing and a plan for recovery-key theft or loss. Do not silently weaken encryption by enabling email-only decryption.

## Examiner answer

> "Our backup is encrypted JSON, not a plaintext CSV. A valid backup and its decryption secret are required. We verified restore with test records, but backup durability depends on independently retaining that file; server encryption does not itself prevent data loss."
