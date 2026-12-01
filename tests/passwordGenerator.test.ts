import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  DEFAULT_GENERATOR_OPTIONS,
  MAX_GENERATED_PASSWORD_LENGTH,
  MIN_GENERATED_PASSWORD_LENGTH,
  evaluatePasswordStrength,
  generateCryptographicPassword,
  getUnbiasedRandomInt,
} from "../src/lib/passwordGenerator.ts";

test("generates passwords within valid bounds 8..128", () => {
  const minRes = generateCryptographicPassword(MIN_GENERATED_PASSWORD_LENGTH);
  const maxRes = generateCryptographicPassword(MAX_GENERATED_PASSWORD_LENGTH);

  assert.equal(minRes.error, "");
  assert.equal(minRes.password.length, 8);
  assert.equal(maxRes.error, "");
  assert.equal(maxRes.password.length, 128);
});

test("rejects lengths outside documented bounds or empty character sets", () => {
  const tooShort = generateCryptographicPassword(4);
  const tooLong = generateCryptographicPassword(200);
  const emptySet = generateCryptographicPassword(16, {
    uppercase: false,
    lowercase: false,
    numbers: false,
    special: false,
    excludeAmbiguous: false,
  });

  assert.ok(tooShort.error.length > 0);
  assert.ok(tooLong.error.length > 0);
  assert.equal(emptySet.error, "Please select at least one character type.");
});

test("includes at least one character from each enabled set", () => {
  for (let i = 0; i < 25; i++) {
    const { password, error } = generateCryptographicPassword(
      12,
      DEFAULT_GENERATOR_OPTIONS
    );
    assert.equal(error, "");
    assert.match(password, /[A-Z]/);
    assert.match(password, /[a-z]/);
    assert.match(password, /[0-9]/);
    assert.match(password, /[^A-Za-z0-9]/);
  }
});

test("excludes ambiguous characters (0, O, 1, l, I) when enabled", () => {
  for (let i = 0; i < 30; i++) {
    const { password, error } = generateCryptographicPassword(64, {
      ...DEFAULT_GENERATOR_OPTIONS,
      excludeAmbiguous: true,
    });
    assert.equal(error, "");
    assert.equal(/[0O1lI]/.test(password), false);
  }
});

test("unbiased random integer stays strictly within [0, max)", () => {
  for (let i = 0; i < 500; i++) {
    const val = getUnbiasedRandomInt(26);
    assert.ok(Number.isInteger(val) && val >= 0 && val < 26);
  }
});

test("strength meter classifies weak vs strong passwords sensibly", () => {
  assert.equal(evaluatePasswordStrength("abc").label, "Weak");
  assert.equal(
    evaluatePasswordStrength("X9!kP2@mR7#vL4$qW8").label,
    "Strong"
  );
});

test("generator module does not call Math.random()", () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), "src/lib/passwordGenerator.ts"),
    "utf8"
  );
  const codeWithoutComments = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  assert.equal(/Math\.random/.test(codeWithoutComments), false);
});
