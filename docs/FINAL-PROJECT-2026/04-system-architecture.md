# 04 — System Architecture & Trust Boundaries

**Project:** SecurePass — Secure Password Manager with Two-Factor Authentication  
**Team:** Group G195 · B.Tech CSE Final Year · GLA University, Mathura  

---

## 1. End-to-End Flow Summary

SecurePass V2 follows a **client-side zero-knowledge encryption architecture** built on **Next.js 16 (App Router)**, **React 19**, **Web Crypto API**, **Firebase Authentication**, and **Cloud Firestore**.

Core end-to-end execution path:

**Frontend UI (`Next.js / React`) → Firebase Authentication (`Email/Password` or `Google Sign-In`) → Vault Gate & Key Unwrapping (`PBKDF2-SHA-256` + `DEK/KEK`) → Client-Side Authenticated Encryption (`AES-256-GCM`) → Cloud Firestore (`users/{uid}/vaultMetadata` & `vaultItems`)**

```mermaid
flowchart LR
    UI["1. Frontend UI (Next.js 16 App Router)"] --> AUTH["2. Firebase Authentication (Email/Password or Google)"]
    AUTH -->|"Signed JWT + uid"| GATE["3. Vault Gate (Create or Unlock Vault)"]
    GATE -->|"Master Passphrase + 128-bit Salt"| KDF["4. PBKDF2-SHA-256 (600,000 rounds)"]
    KDF -->|"KEK unwraps DEK in Browser RAM"| CRYPTO["5. Client AES-256-GCM Engine (Web Crypto)"]
    CRYPTO -->|"Ciphertext + 96-bit IV + Auth Tag only"| DB["6. Cloud Firestore (users/uid Isolation)"]
    AUTH -.->|"Enforces uid ownership + schema"| RULES["Firestore Security Rules"]
    RULES -.-> DB
```

---

## 2. Detailed Data Flow Across Operations

### A. Sign-In & First-Time / Returning Vault Initialization

```mermaid
sequenceDiagram
    participant U as User Browser
    participant AuthCtx as AuthContext + SessionContext
    participant FBAuth as Firebase Auth (pass-c6c3a)
    participant VaultCtx as VaultContext (Browser RAM)
    participant FS as Cloud Firestore

    U->>FBAuth: Sign In (Email/Password or Continue with Google)
    FBAuth-->>AuthCtx: Authenticated User (uid, email, emailVerified)
    AuthCtx->>SessionCtx: Start wall-clock session (60s / 120s / 900s)
    VaultCtx->>FS: GET users/{uid}/vaultMetadata/config
    alt Config Missing (First-Time User)
        FS-->>VaultCtx: null
        VaultCtx-->>U: Show "Create Your Vault" (min 10 chars + warning checkbox)
        U->>VaultCtx: Submit Master Passphrase
        VaultCtx->>VaultCtx: Generate random 256-bit DEK + KEK wrap (PBKDF2 600k)
        VaultCtx->>FS: SET users/{uid}/vaultMetadata/config (wrappedKey envelope)
        VaultCtx-->>U: Keep non-extractable DEK in RAM (Vault Unlocked)
    else Config Exists (Returning User)
        FS-->>VaultCtx: VaultConfigEnvelope (version 2)
        VaultCtx-->>U: Show "Unlock Your Vault"
        U->>VaultCtx: Enter Master Passphrase
        VaultCtx->>VaultCtx: Derive KEK & unwrap DEK with UID AAD check
        VaultCtx->>FS: Query users/{uid}/vaultItems
        VaultCtx->>VaultCtx: Decrypt items in RAM with AES-256-GCM
        VaultCtx-->>U: Render CredentialList (passwords masked by default)
    end
```

### B. Credential Creation & Retrieval

1. User clicks **Add Password** inside `/dashboard` or `/dashboard/vault`.
2. Optional inline **Generate strong password** calls `generateCryptographicPassword()` (`crypto.getRandomValues()` + rejection sampling).
3. `createEncryptedVaultItem()` (`src/lib/vaultService.ts`) generates a client UUID (`itemId`) via `globalThis.crypto.randomUUID()`.
4. `encryptVaultItem()` (`src/lib/vaultCrypto.ts`) generates a fresh 96-bit IV (`randomBytes(12)`), binds AAD `securepass:vault-item:v2:{uid}:{itemId}`, and encrypts JSON `{ title, url, username, password, notes }` using the in-memory `extractable: false` DEK.
5. `setDoc` sends **only** `{ version: 2, iv, ciphertext, createdAt, updatedAt }` to Cloud Firestore.
6. `firestore.rules` verifies `request.auth.uid == userId`, validates exact schema keys via `hasOnly(...)`, and stores the encrypted document.

---

## 3. Architectural Layers & Module Boundaries

| Layer | Responsibility | Key Files |
|---|---|---|
| **Presentation & Routing** | Minimal light UI, accessible forms, sidebar navigation, search, password reveal/copy | `src/app/**/page.tsx`, `src/components/DashboardShell.tsx`, `src/components/CredentialList.tsx`, `src/components/CredentialModal.tsx`, `src/components/VaultGate.tsx`, `src/components/GoogleSignInButton.tsx` |
| **Authentication Layer** | Firebase modular auth, Google popup sign-in, password reset, email verification, UID switch cleanup | `src/lib/firebase.ts`, `src/lib/authValidation.ts`, `src/context/AuthContext.tsx` |
| **Vault State Layer** | Volatile RAM lifecycle (`vaultKeyRef`, `items`), setup/unlock/lock, Firestore sync, backup restore dedup | `src/context/VaultContext.tsx`, `src/lib/vaultService.ts` |
| **Cryptographic Core** | Web Crypto PBKDF2-SHA-256 (600k), DEK generation/wrapping, AES-256-GCM encryption/decryption, AAD binding | `src/lib/vaultCrypto.ts`, `src/lib/vaultBackup.ts`, `src/lib/passwordGenerator.ts`, `src/lib/crypto.ts` (educational demo) |
| **Session & Auto-Lock** | Configurable wall-clock idle lock (`60s`), idle logout (`120s` + `15s` warning), max cap (`900s`), multi-tab sync | `src/lib/sessionConfig.ts`, `src/context/SessionContext.tsx`, `src/components/SessionWarningModal.tsx` |
| **Database Enforcement** | Server-side per-UID path ownership and ciphertext-only schema validation | `firestore.rules`, `firestore.indexes.json` |

---

## 4. Trust Boundaries

Understanding where trust begins and ends is essential for defending zero-knowledge claims accurately:

```mermaid
flowchart TB
    subgraph T1["Trust Boundary 1: User Device & Browser Execution Context (Trusted While Clean)"]
        MEM["Browser RAM: Plaintext Passwords + Unwrapped Non-Extractable DEK"]
        LS["localStorage: Non-Secret Session Timestamps Only"]
        WC["Web Crypto API: PBKDF2 + AES-256-GCM"]
    end

    subgraph T2["Trust Boundary 2: Network Transport (HTTPS / TLS)"]
        TLS["Signed Firebase JWTs + Base64 Ciphertext + AuthMetadata Only"]
    end

    subgraph T3["Trust Boundary 3: Google Firebase Infrastructure (Auth & Storage Trusted, Plaintext Untrusted)"]
        FBA["Firebase Authentication: Verifies Identity, Password Reset, Email Verification, Google OAuth"]
        FSR["Firestore Security Rules: Enforces uid Isolation & Ciphertext Schema"]
        FSDB["Cloud Firestore: Stores Wrapped DEKs & Encrypted Vault Payloads"]
    end

    MEM --> WC
    WC -->|"Zero plaintext leaves browser"| TLS
    TLS --> FBA
    TLS --> FSR
    FSR --> FSDB
```

### What Each Boundary Guarantees — and Cannot Guarantee

1. **Boundary 1 (Browser Context):**
   - **Protected against disk recovery:** Decrypted items and `vaultKeyRef` live strictly in React RAM and never touch `localStorage`, `sessionStorage`, or `IndexedDB`. Page refresh (`F5`), lock (`60s`), or logout (`120s`/`900s`) discards them immediately.
   - **Not protected against local compromise:** Active OS keyloggers, malicious browser extensions, XSS vulnerabilities, or an attacker stealing an already-unlocked laptop can observe DOM inputs or typed passphrases inside the live browser context.
2. **Boundary 2 (HTTPS / TLS):**
   - Master passphrases and plaintext site credentials never traverse the network—even HTTPS admins or proxies only see opaque ciphertexts and Firebase Auth flows.
3. **Boundary 3 (Cloud / Server):**
   - Firebase is trusted to authenticate users (`uid`), isolate documents per user via `firestore.rules`, and preserve timestamps.
   - Firebase is **not** trusted with plaintext passwords or vault keys: even full read access to Cloud Firestore exposes zero plaintext website titles, usernames, URLs, passwords, or notes (subject to user master-passphrase strength).
4. **Separate Identity Providers:**
   - Each Firebase `uid` maps cleanly to its own Firestore path `users/{uid}/...` and AAD tag (`securepass:vault-config:v2:{uid}`). Even if two different Firebase accounts share an email address, SecurePass **never merges encrypted vaults** across UIDs.
