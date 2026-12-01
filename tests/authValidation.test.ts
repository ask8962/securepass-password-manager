import assert from "node:assert/strict";
import test from "node:test";
import {
  MIN_LOGIN_PASSWORD_LENGTH,
  MIN_REGISTER_PASSWORD_LENGTH,
  getFirebaseAuthErrorMessage,
  validateEmailField,
  validateNameField,
  validatePasswordField,
} from "../src/lib/authValidation.ts";

test("validates name, email, and login/registration password bounds", () => {
  assert.equal(validateNameField("   "), "Full name is required.");
  assert.equal(validateNameField("Anukalp Gupta"), undefined);

  assert.equal(validateEmailField("invalid-email"), "Please enter a valid email address.");
  assert.equal(validateEmailField("student@gla.ac.in"), undefined);

  assert.equal(validatePasswordField("12345", MIN_LOGIN_PASSWORD_LENGTH) !== undefined, true);
  assert.equal(validatePasswordField("123456", MIN_LOGIN_PASSWORD_LENGTH), undefined);
  assert.equal(validatePasswordField("1234567", MIN_REGISTER_PASSWORD_LENGTH) !== undefined, true);
  assert.equal(validatePasswordField("StrongPass8", MIN_REGISTER_PASSWORD_LENGTH), undefined);
});

test("maps Google Sign-In popup, configuration, and provider-conflict errors cleanly", () => {
  assert.match(
    getFirebaseAuthErrorMessage({ code: "auth/popup-closed-by-user" }, "fallback"),
    /cancelled before completing/i
  );
  assert.match(
    getFirebaseAuthErrorMessage({ code: "auth/popup-blocked" }, "fallback"),
    /blocked the Google sign-in popup/i
  );
  assert.match(
    getFirebaseAuthErrorMessage({ code: "auth/unauthorized-domain" }, "fallback"),
    /not authorized for Google Sign-In/i
  );
  assert.match(
    getFirebaseAuthErrorMessage({ code: "auth/operation-not-allowed" }, "fallback"),
    /not enabled in Firebase Authentication/i
  );
  assert.match(
    getFirebaseAuthErrorMessage(
      { code: "auth/account-exists-with-different-credential" },
      "fallback"
    ),
    /never merges separate encrypted vaults/i
  );
  assert.match(
    getFirebaseAuthErrorMessage(
      { code: "auth/credential-already-in-use" },
      "fallback"
    ),
    /cannot be merged automatically/i
  );
  assert.match(
    getFirebaseAuthErrorMessage({ code: "auth/network-request-failed" }, "fallback"),
    /network error/i
  );
});
