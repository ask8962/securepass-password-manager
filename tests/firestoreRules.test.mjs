import assert from "node:assert/strict";
import test from "node:test";

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "pass-c6c3a";
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const BASE_URL = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

function createUnsignedEmulatorJwt(uid) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: "none", typ: "JWT" })
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: `https://securetoken.google.com/${PROJECT_ID}`,
      aud: PROJECT_ID,
      auth_time: nowSec,
      user_id: uid,
      sub: uid,
      iat: nowSec,
      exp: nowSec + 3600,
      email: `${uid}@test.local`,
      email_verified: true,
      firebase: {
        identities: {},
        sign_in_provider: "password",
      },
    })
  ).toString("base64url");

  return `${header}.${payload}.`;
}

async function firestoreRequest(method, docPath, uid, fields = null) {
  const url = `${BASE_URL}/${docPath}`;
  const headers = { "Content-Type": "application/json" };
  if (uid) {
    headers.Authorization = `Bearer ${createUnsignedEmulatorJwt(uid)}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: fields ? JSON.stringify({ fields }) : undefined,
  });

  const text = await res.text();
  return { status: res.status, body: text };
}

function validVaultConfigFields() {
  const nowIso = new Date().toISOString();
  return {
    version: { integerValue: "2" },
    kdf: {
      mapValue: {
        fields: {
          algorithm: { stringValue: "PBKDF2-SHA256" },
          iterations: { integerValue: "600000" },
          salt: { stringValue: "AAAAAAAAAAAAAAAAAAAAAA==" },
        },
      },
    },
    wrappedKey: {
      stringValue: "A".repeat(64),
    },
    iv: { stringValue: "BBBBBBBBBBBBBBBB" },
    createdAt: { timestampValue: nowIso },
    updatedAt: { timestampValue: nowIso },
  };
}

function validVaultItemFields(createdIso = new Date().toISOString()) {
  const nowIso = new Date().toISOString();
  return {
    version: { integerValue: "2" },
    iv: { stringValue: "CCCCCCCCCCCCCCCC" },
    ciphertext: { stringValue: "CiphertextBase64Payload==" },
    createdAt: { timestampValue: createdIso },
    updatedAt: { timestampValue: nowIso },
  };
}

test("unauthenticated requests are denied on vaultMetadata and vaultItems", async () => {
  const readRes = await firestoreRequest(
    "GET",
    "users/userA/vaultMetadata/config",
    null
  );
  assert.equal(readRes.status, 403);

  const writeRes = await firestoreRequest(
    "PATCH",
    "users/userA/vaultItems/item-12345678",
    null,
    validVaultItemFields()
  );
  assert.equal(writeRes.status, 403);
});

test("User A can write and read their own vaultMetadata and vaultItems", async () => {
  const configWrite = await firestoreRequest(
    "PATCH",
    "users/userA/vaultMetadata/config",
    "userA",
    validVaultConfigFields()
  );
  assert.equal(configWrite.status, 200, configWrite.body);

  const configRead = await firestoreRequest(
    "GET",
    "users/userA/vaultMetadata/config",
    "userA"
  );
  assert.equal(configRead.status, 200, configRead.body);

  const itemFields = validVaultItemFields();
  const itemWrite = await firestoreRequest(
    "PATCH",
    "users/userA/vaultItems/item-12345678",
    "userA",
    itemFields
  );
  assert.equal(itemWrite.status, 200, itemWrite.body);

  const itemRead = await firestoreRequest(
    "GET",
    "users/userA/vaultItems/item-12345678",
    "userA"
  );
  assert.equal(itemRead.status, 200, itemRead.body);
});

test("User A cannot read, overwrite, or delete User B vault documents", async () => {
  const bConfigWrite = await firestoreRequest(
    "PATCH",
    "users/userB/vaultMetadata/config",
    "userB",
    validVaultConfigFields()
  );
  assert.equal(bConfigWrite.status, 200);

  const bItemWrite = await firestoreRequest(
    "PATCH",
    "users/userB/vaultItems/item-bbbbbbbb",
    "userB",
    validVaultItemFields()
  );
  assert.equal(bItemWrite.status, 200);

  const aReadB = await firestoreRequest(
    "GET",
    "users/userB/vaultItems/item-bbbbbbbb",
    "userA"
  );
  assert.equal(aReadB.status, 403);

  const aWriteB = await firestoreRequest(
    "PATCH",
    "users/userB/vaultItems/item-bbbbbbbb",
    "userA",
    validVaultItemFields()
  );
  assert.equal(aWriteB.status, 403);

  const aDeleteB = await firestoreRequest(
    "DELETE",
    "users/userB/vaultItems/item-bbbbbbbb",
    "userA"
  );
  assert.equal(aDeleteB.status, 403);
});

test("invalid document shapes and plaintext credential fields are rejected by rules", async () => {
  // Attempt to store plaintext password field
  const plaintextWrite = await firestoreRequest(
    "PATCH",
    "users/userA/vaultItems/item-plaintext1",
    "userA",
    {
      ...validVaultItemFields(),
      password: { stringValue: "PlaintextSecret123!" },
    }
  );
  assert.equal(plaintextWrite.status, 403);

  // Attempt wrong version
  const badVersion = await firestoreRequest(
    "PATCH",
    "users/userA/vaultItems/item-badver123",
    "userA",
    {
      ...validVaultItemFields(),
      version: { integerValue: "1" },
    }
  );
  assert.equal(badVersion.status, 403);

  // Attempt invalid config docId (must only be 'config')
  const badConfigDoc = await firestoreRequest(
    "PATCH",
    "users/userA/vaultMetadata/otherDoc",
    "userA",
    validVaultConfigFields()
  );
  assert.equal(badConfigDoc.status, 403);

  // Attempt arbitrary top-level collection
  const badCollection = await firestoreRequest(
    "PATCH",
    "passwords/leak-1234",
    "userA",
    validVaultItemFields()
  );
  assert.equal(badCollection.status, 403);
});
