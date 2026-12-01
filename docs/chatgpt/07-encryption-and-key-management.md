# 07 — Encryption and Key Management

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Explain AES-GCM, PBKDF2, two-key design and memory handling

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## The one-minute explanation

"Firebase login identifies the user. The master passphrase is transformed into a Key Encryption Key (KEK) using PBKDF2 and a unique salt. The KEK unwraps a randomly created Data Encryption Key (DEK). The DEK encrypts each credential before it is uploaded to Firestore. Only an authorized user who can unlock the wrapped DEK can read the saved records."

## Terms

| Term | Meaning | SecurePass role |
|---|---|---|
| Plaintext | Readable credential | Exists in form / unlocked UI temporarily |
| Ciphertext | Encrypted bytes | Stored in Firestore |
| AES-256-GCM | Authenticated encryption with 256-bit key | Encrypts records and wraps DEK |
| DEK | Data Encryption Key | Random vault key that encrypts user records |
| KEK | Key Encryption Key | Derived from master passphrase; unwraps DEK |
| PBKDF2-HMAC-SHA-256 | Password-based key derivation | Makes each passphrase guess more expensive |
| Salt | Nonsecret per-user random value | Diversifies KDF output |
| Nonce/IV | Distinct encryption input for a key | 96-bit for AES-GCM in reported design |
| Auth tag | Cryptographic integrity check | Decryption fails on wrong key or tampering |
| AAD | Additional Authenticated Data | Binds context such as owner/record to ciphertext |

## Reported key creation process

```mermaid
flowchart TD
    P[Master Passphrase] --> KDF[PBKDF2-SHA-256, reported 600,000 rounds]
    S[Random User Salt] --> KDF
    KDF --> KEK[Wrapping Key / KEK]
    RANDOM[Random 256-bit Vault Key / DEK] --> WRAP[AES-GCM Key Wrap]
    KEK --> WRAP
    WRAP --> FIRE[(Firestore: encrypted/wrapped DEK + metadata)]
    RANDOM --> ENC[AES-GCM encrypt credential with fresh nonce]
    ENC --> FIRE
```

**Returning user:** Read wrapped DEK → derive KEK locally from entered passphrase and stored salt → authenticate unwrap → decrypt encrypted items in memory.

## Why 600,000 PBKDF2 iterations?

The development report says PBKDF2-HMAC-SHA-256 was configured at **600,000** rounds and benchmarked around **407.89 ms** in its environment. More iterations slow both legitimate unlock and offline brute-force guesses. It is a work-factor decision, **not a guarantee**; test latency on actual target devices. OWASP guidance includes PBKDF2-HMAC-SHA256 600,000 as a reference work factor; Argon2id may be preferable in other architectures.

## Why AES-GCM and what can go wrong?

- Confidentiality: someone seeing stored ciphertext should not directly read the credential.
- Integrity: modified ciphertext typically fails the authentication check.
- **Never reuse a nonce under the same GCM key.**
- Validate record format/version, AAD and lengths on every decrypt.
- Do not log plaintext passphrases, derived keys or credentials.
- Compromised JS/XSS/malicious extensions can observe secrets **while unlocked**.

## Encryption vs hashing vs encoding

- **Encryption:** Reversible with authorized key; needed because password manager must reveal website passwords to user.
- **Hashing:** Generally one-way; good for verifying login passwords, not for retrieving them.
- **Encoding:** Changes representation (e.g., Base64), does not protect secrecy.

## Lock behavior

When vault locks, the app should clear unlocked credential state and drop JS references to cryptographic keys. Browser runtimes do not provide guaranteed secure memory zeroization. Auto-lock mitigates exposure; it is not magic protection on a compromised unlocked machine.

## Master passphrase recovery truth

Resetting the **Firebase account password** is separate from unlocking the vault. Unless a separately designed recovery wrapping key exists, losing the master passphrase may make encrypted data irrecoverable — even if the user still controls their email account.

## Reference

https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
