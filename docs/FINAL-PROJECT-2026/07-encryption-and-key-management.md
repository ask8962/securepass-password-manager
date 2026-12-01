# 07 — Encryption & Key Management (`vaultCrypto.ts`)

SecurePass uses only the native **W3C Web Crypto API** (`globalThis.crypto.subtle`) — no third-party cryptography shims or hardcoded secrets. All cryptographic operations execute strictly inside the user's browser (`src/lib/vaultCrypto.ts`).

---

## 1. Cryptographic Specifications

| Parameter | Exact Value / Algorithm | Purpose |
|---|---|---|
| **Symmetric Cipher** | `AES-256-GCM` | Confidentiality + 128-bit integrity tag + AAD verification |
| **Key Derivation Function** | `PBKDF2-HMAC-SHA256` | Stretches Master Passphrase into 256-bit Key Encryption Key (KEK) |
| **KDF Iterations** | **`600,000`** (`VAULT_KDF_ITERATIONS = 600_000`) | OWASP guideline (6× slower offline cracking than 100k prototype) |
| **Salt Size** | **`128-bit`** (`16` bytes) | Unique per-vault / per-backup random salt |
| **IV / Nonce Size** | **`96-bit`** (`12` bytes) | Freshly generated via `crypto.getRandomValues` on every write |
| **GCM Auth Tag Size** | **`128-bit`** (`16` bytes) | Rejects tampered ciphertext or wrong passphrase immediately |
| **Master Passphrase Rule** | Minimum **`10` characters** | Independent from Firebase login password |
| **Runtime Key Extractability** | `extractable: false` | Unwrapped DEK cannot be exported out of Web Crypto `CryptoKey` handle |

---

## 2. Two-Key Architecture: DEK & KEK

SecurePass separates the **Data Encryption Key (DEK)** from the **Key Encryption Key (KEK)**:

1. **KEK (Key Encryption Key):** Derived on demand from `(masterPassphrase, kdf.salt, 600,000 iterations)` using `deriveWrappingKey()`. Used *only* to wrap or unwrap the vault DEK. Never stored.
2. **DEK (Vault Data Encryption Key):** Randomly generated `256-bit` AES-GCM key created once during `Create Your Vault` (`createVaultConfigEnvelope`). Stored in Firestore solely as `wrappedKey` (`48` bytes = `32`B DEK + `16`B GCM tag) and held in React RAM strictly as an `extractable: false` handle while unlocked.

### Why Use Two Keys Instead of Encrypting Items Directly with PBKDF2?
- **Fast unlocking across large vaults:** Unlocking executes the expensive `600,000`-round KDF **once** (~`396–501 ms` measured in Node 22 Web Crypto), then decrypts all saved items almost instantaneously.
- **Future passphrase rotation:** Changing a Master Passphrase later requires re-wrapping only the 48-byte DEK envelope without re-encrypting every saved credential document.

---

## 3. Additional Authenticated Data (AAD) Context Binding

Every AES-GCM encryption passes context-bound AAD (`buildVaultConfigAad`, `buildVaultItemAad`) into `crypto.subtle`:

- **Vault Config AAD:** `securepass:vault-config:v2:{uid}`
- **Vault Item AAD:** `securepass:vault-item:v2:{uid}:{itemId}`

**Why this stops tampering & swapping:** Even if an attacker with raw database access copies an encrypted credential from `item-1` to `item-2` or between `userA` and `userB`, the 128-bit GCM authentication tag fails verification immediately during `unwrapVaultKey()` or `decryptVaultItem()`.

---

## 4. Salt vs Nonce (IV) vs Auth Tag

- **Salt (128-bit):** Mixed into `PBKDF2-SHA-256` so two users with the exact same Master Passphrase produce completely different KEKs, defeating rainbow tables. Stored alongside KDF metadata in `vaultMetadata/config`.
- **IV / Nonce (96-bit):** Freshly generated for every `encryptVaultItem()` and `wrapKey()` call so encrypting the exact same credential twice with the same DEK produces completely distinct Base64 ciphertexts (`tests/vaultCrypto.test.ts` #5). Never reused with the same key.
- **Authentication Tag (128-bit):** Automatically appended by `AES-GCM` to verify integrity and key correctness.

---

## 5. Volatile RAM Lifecycle & Master-Passphrase Verification

- **No passphrase hash stored:** Passphrase correctness is verified purely via `unwrapVaultKey()` succeeding the 128-bit GCM authentication tag check.
- **No disk persistence:** Neither the Master Passphrase, unwrapped DEK, nor decrypted items are ever written to `localStorage`, `sessionStorage`, or `IndexedDB`. Refreshing the browser (`F5`), locking the vault (`60s` idle or manual), switching accounts, or signing out wipes memory (`vaultKeyRef.current = null; setItems([])`).

---

## 6. Known Trade-Offs (Honest Evaluation)

- **PBKDF2 vs Argon2id:** Native browser Web Crypto (`crypto.subtle`) supports PBKDF2 hardware-accelerated without third-party WebAssembly cryptography. Argon2id offers stronger GPU/ASIC memory-hardness and remains a planned enhancement once a vetted WASM/native standard is adopted.
- **Educational Encryption Lab:** The legacy in-memory `100,000`-iteration demonstration (`src/lib/crypto.ts`) stays cleanly separated at `/dashboard/crypto-demo` for learning and viva walkthroughs only — never writing to Firestore.
