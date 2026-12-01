# 04 — System Architecture

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Explain browser, Firebase and encryption boundaries

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## High-level architecture

```mermaid
flowchart TD
    U[User] --> UI[Next.js 16 + React UI]
    UI --> AUTH[Firebase Authentication]
    AUTH -->|authenticated UID| RULES[Firestore Security Rules]
    UI --> V[Vault Context: LOCKED / UNLOCKED]
    U -->|master passphrase| KDF[PBKDF2-SHA-256]
    KDF -->|wrapping key / KEK| UNWRAP[Unwrap Vault Key / DEK]
    UNWRAP --> C[Web Crypto AES-256-GCM]
    UI --> C
    C -->|ciphertext + metadata only| RULES
    RULES --> DB[(Cloud Firestore)]
    DB -->|authorized ciphertext| C
    C -->|decrypted record only while unlocked| UI
```

### Explain in Hinglish

"Firebase account ko identify karta hai. Browser ke andar master passphrase se vault key unlock hoti hai. Credential ko AES-GCM se encrypt karke Firestore bhejte hain. Dusre user ko Security Rules rok deti hain. Returning user ko vault passphrase dobara chahiye."

## Trust boundaries

| Boundary | What is trusted? | Risk if it fails |
|---|---|---|
| Identity | Firebase-authenticated UID / valid auth context | Attacker may request victim's ciphertext if account compromised |
| Authorization | Published Firestore Security Rules | Cross-tenant read/write becomes possible |
| Key derivation / decryption | Local browser code and master passphrase | Weak secret or malicious client exposes key |
| Storage | Encrypted Firestore docs + metadata | Availability loss; ciphertext theft; malicious modification |
| Export | Locally generated encrypted backup file | Backup theft, tampering, lost file, wrong secret |
| Session | UI timer and Firebase client auth state | Background tab or token theft can defeat client-only assumptions |

## Setup / returning-user flow

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Browser
    participant Auth as Firebase Auth
    participant DB as Firestore
    User->>Web: Email/password login
    Web->>Auth: Sign in
    Auth-->>Web: Authenticated UID
    Web->>DB: Read own vaultMetadata/config
    DB-->>Web: Wrapped DEK, KDF config, salt, nonce
    User->>Web: Enter master passphrase
    Web->>Web: Derive KEK, unwrap DEK with AES-GCM
    alt Correct passphrase + valid envelope
        Web-->>User: Vault unlocked
    else Wrong passphrase or tampered envelope
        Web-->>User: Unlock rejected
    end
```

## Saving a credential

```mermaid
sequenceDiagram
    actor User
    participant UI as Credential Form
    participant Crypto as Web Crypto
    participant Rules as Firestore Rules
    participant DB as Firestore
    User->>UI: Website, username, password, notes
    UI->>Crypto: Encrypt record with vault DEK + fresh nonce
    Crypto-->>UI: ciphertext, nonce, version, metadata
    UI->>Rules: Write document under own UID
    alt Authorized + correct schema
        Rules->>DB: Store ciphertext
        DB-->>UI: Save success
    else Unauthorized / invalid schema
        Rules-->>UI: Permission denied
    end
```

## Proposed data structure (from implementation report)

```text
users/
  {uid}/
    vaultMetadata/
      config               # wrapped vault key, KDF/encryption metadata
    vaultItems/
      {itemId}             # encrypted item payload + nonce + format info
```

**Do not place plaintext website titles, usernames, notes, or passwords into other Firestore fields unintentionally.** Auth metadata and document identifiers can still reveal limited account/traffic information.

## Main source modules (reported)

- `src/lib/firebase.ts` — Firebase singletons, Auth and Firestore.
- `src/lib/vaultCrypto.ts` — key derivation, wrapping and record encryption.
- `src/lib/vaultService.ts` — encrypted Firestore CRUD.
- `src/context/VaultContext.tsx` — unlocked-key lifecycle.
- `src/context/AuthContext.tsx` — Firebase identity state.
- `src/context/SessionContext.tsx` — timeouts and session state.
- `src/components/VaultGate.tsx` — first-time setup / unlock UI.
- `src/components/CredentialModal.tsx` / `CredentialList.tsx` — user vault UX.
- `firestore.rules` — per-user authorization.

## Architecture design limits

- A frontend **is not a trusted security boundary** against someone running modified JS.
- True global session revocation needs trusted infrastructure; client `signOut()` alone is insufficient.
- Client-side encryption does not guarantee availability or immunity from a compromised website script, XSS or extension.
- This diagram reflects the development report and architecture, not an independent code audit.
