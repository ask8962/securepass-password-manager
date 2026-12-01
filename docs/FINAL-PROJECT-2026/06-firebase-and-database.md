# 06 — Firebase Configuration, Firestore Schema & Security Rules

**Firebase Project ID:** `pass-c6c3a` (`SecurePass`)  
**SDK Version:** `firebase` `^13.4.0` (Modular Web SDK)

---

## 1. Client Initialization (`src/lib/firebase.ts`)

- Initializes a single client instance (`getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)`) strictly when `typeof window !== "undefined"` and required env variables exist (`isFirebaseConfigured()`).
- Exports `{ app, auth, db }`.
- Supports optional local Firebase Emulator connection when `NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true"` (`127.0.0.1:9099` Auth, `127.0.0.1:8080` Firestore).

### Public Client Config vs Private Secrets

| Variable Name | Visibility | Purpose | Included in Git? |
|---|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public client identifier | Identifies Firebase Web App | `.env.example` (empty), `.env.local` (never committed) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Public client identifier | Firebase Auth OAuth redirect domain | `.env.example` (empty), `.env.local` (never committed) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Public client identifier | `pass-c6c3a` | `.env.example` (empty), `.env.local` (never committed) |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Public client identifier | Project storage bucket name | `.env.example` (empty), `.env.local` (never committed) |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Public client identifier | Firebase messaging sender ID | `.env.example` (empty), `.env.local` (never committed) |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Public client identifier | Registered Web App ID | `.env.example` (empty), `.env.local` (never committed) |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Optional public analytics ID | Optional analytics tag | `.env.example` (commented) |
| Firebase Admin Service Account Key | **Strictly Private** | Privileged server Admin access | **NOT used in client; NEVER in repository** |

---

## 2. Cloud Firestore Collection Schema

SecurePass V2 strictly stores encrypted key envelopes and ciphertext records scoped by `uid`:

### Collection A: `users/{uid}/vaultMetadata/config` (Single Envelope Document)

| Field | Type | Validation / Constraint | Contents |
|---|---|---|---|
| `version` | `number` (`int`) | Strictly `2` | Vault envelope format version |
| `kdf` | `map` | `{ algorithm, iterations, salt }` | `PBKDF2-SHA256`, `600000` (`100k–5M`), 16B Base64 salt |
| `wrappedKey` | `string` | `48–256` chars | AES-256-GCM wrapped 256-bit DEK + 16B GCM auth tag |
| `iv` | `string` | `12–32` chars | 96-bit (`12`-byte) Base64 nonce used to wrap the DEK |
| `createdAt` | `timestamp` | `serverTimestamp()`, immutable | Creation time |
| `updatedAt` | `timestamp` | `serverTimestamp()` | Last update time |

### Collection B: `users/{uid}/vaultItems/{itemId}` (Encrypted Credential Documents)

Each `itemId` is generated client-side using `globalThis.crypto.randomUUID()`.

| Field | Type | Validation / Constraint | Contents |
|---|---|---|---|
| `version` | `number` (`int`) | Strictly `2` | Item payload format version |
| `iv` | `string` | `12–32` chars | Fresh 96-bit random nonce per save/edit |
| `ciphertext` | `string` | `16–32768` chars | AES-256-GCM Base64 payload of `{ title, url, username, password, notes }` |
| `createdAt` | `timestamp` | `serverTimestamp()`, immutable | Creation time |
| `updatedAt` | `timestamp` | `serverTimestamp()` | Last modification time |

---

## 3. Firestore Security Rules (`firestore.rules`)

`firestore.rules` uses a **deny-by-default** design deployed on live project `pass-c6c3a` (verified via `firebase_get_security_rules`) and tested locally against Firestore Emulator `v1.18.2`:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    ...
    match /users/{userId}/vaultMetadata/{docId} {
      allow read: if isOwner(userId) && docId == 'config';
      allow create: if isOwner(userId) && docId == 'config' && isValidVaultConfig(request.resource.data);
      allow update: if isOwner(userId) && docId == 'config' && isValidVaultConfig(request.resource.data)
        && request.resource.data.createdAt == resource.data.createdAt;
      allow delete: if false; // Prevents orphaning vaultItems by deleting wrapped DEK
    }

    match /users/{userId}/vaultItems/{itemId} {
      allow read: if isOwner(userId);
      allow create: if isOwner(userId) && itemId.size() >= 8 && itemId.size() <= 128 && isValidVaultItem(request.resource.data);
      allow update: if isOwner(userId) && isValidVaultItem(request.resource.data)
        && request.resource.data.createdAt == resource.data.createdAt;
      allow delete: if isOwner(userId);
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### Security Highlights Enforced Server-Side
1. **Cross-user UID isolation:** `request.auth != null && request.auth.uid == userId` guarantees User A receives HTTP `403 PERMISSION_DENIED` on any read/write/delete under `users/UserB/...`.
2. **Ciphertext-only schema (`hasOnly`):** Rejects extra fields such as `password`, `username`, `title`, `masterPassphrase`, or arbitrary keys so a tampered client cannot store plaintext.
3. **Immutable `createdAt` & protected `config`:** Blocks deletion of `vaultMetadata/config` and prevents arbitrary document names inside `vaultMetadata/`.

---

## 4. Network & Service Error Handling (`src/lib/vaultService.ts`)

`getFirestoreErrorMessage()` translates Firestore errors cleanly:
- `permission-denied` → Rules rejection message.
- `unauthenticated` → Session expiration notice prompting sign-in.
- `unavailable` → Honest offline error (`"your changes were not saved to the cloud"`) without fake saves or insecure plaintext caching.
- `failed-precondition` / `not-found` → Missing database/resource check referencing project `pass-c6c3a`.
