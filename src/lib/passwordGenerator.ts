/**
 * SecurePass V2 — Unbiased CSPRNG Password Generator
 *
 * Uses W3C Web Crypto CSPRNG (globalThis.crypto.getRandomValues) with
 * rejection sampling and Fisher-Yates shuffling to prevent modulo bias.
 * Never uses Math.random() and never stores generated passwords automatically.
 */

export const MIN_GENERATED_PASSWORD_LENGTH = 8;
export const MAX_GENERATED_PASSWORD_LENGTH = 128;
export const DEFAULT_GENERATED_PASSWORD_LENGTH = 16;

export const CHAR_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  special: "!@#$%^&*()_+-=[]{}|;:,.<>?",
} as const;

export const AMBIGUOUS_CHARS_REGEX = /[0O1lI]/g;

export interface GeneratorOptions {
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  special: boolean;
  excludeAmbiguous: boolean;
}

export const DEFAULT_GENERATOR_OPTIONS: GeneratorOptions = {
  uppercase: true,
  lowercase: true,
  numbers: true,
  special: true,
  excludeAmbiguous: false,
};

function getCryptoApi(): Crypto {
  if (typeof globalThis === "undefined" || !globalThis.crypto?.getRandomValues) {
    throw new Error("Cryptographically secure random generator is unavailable.");
  }
  return globalThis.crypto;
}

/**
 * Generates an unbiased random integer in [0, max) using rejection sampling
 * over 32-bit unsigned integers.
 */
export function getUnbiasedRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
    throw new Error("Invalid random bound.");
  }
  if (max === 1) return 0;

  const cryptoApi = getCryptoApi();
  const range = 0x100000000;
  const limit = Math.floor(range / max) * max;
  const buf = new Uint32Array(1);

  while (true) {
    cryptoApi.getRandomValues(buf);
    const value = buf[0];
    if (value < limit) {
      return value % max;
    }
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = getUnbiasedRandomInt(i + 1);
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function generateCryptographicPassword(
  length: number,
  options: GeneratorOptions = DEFAULT_GENERATOR_OPTIONS
): { password: string; error: string } {
  const filterAmbiguous = (chars: string) =>
    options.excludeAmbiguous ? chars.replace(AMBIGUOUS_CHARS_REGEX, "") : chars;

  const activeSets = {
    uppercase: filterAmbiguous(CHAR_SETS.uppercase),
    lowercase: filterAmbiguous(CHAR_SETS.lowercase),
    numbers: filterAmbiguous(CHAR_SETS.numbers),
    special: filterAmbiguous(CHAR_SETS.special),
  };

  let pool = "";
  const requiredSets: string[] = [];

  if (options.uppercase && activeSets.uppercase.length > 0) {
    pool += activeSets.uppercase;
    requiredSets.push(activeSets.uppercase);
  }
  if (options.lowercase && activeSets.lowercase.length > 0) {
    pool += activeSets.lowercase;
    requiredSets.push(activeSets.lowercase);
  }
  if (options.numbers && activeSets.numbers.length > 0) {
    pool += activeSets.numbers;
    requiredSets.push(activeSets.numbers);
  }
  if (options.special && activeSets.special.length > 0) {
    pool += activeSets.special;
    requiredSets.push(activeSets.special);
  }

  if (pool.length === 0) {
    return {
      password: "",
      error: "Please select at least one character type.",
    };
  }

  if (
    !Number.isInteger(length) ||
    length < MIN_GENERATED_PASSWORD_LENGTH ||
    length > MAX_GENERATED_PASSWORD_LENGTH
  ) {
    return {
      password: "",
      error: `Password length must be between ${MIN_GENERATED_PASSWORD_LENGTH} and ${MAX_GENERATED_PASSWORD_LENGTH}.`,
    };
  }

  const chars: string[] = [];

  // Guarantee one random character from each selected character class
  for (const requiredSet of requiredSets) {
    if (chars.length < length) {
      chars.push(requiredSet[getUnbiasedRandomInt(requiredSet.length)]);
    }
  }

  // Fill remaining characters uniformly from the full combined pool
  while (chars.length < length) {
    chars.push(pool[getUnbiasedRandomInt(pool.length)]);
  }

  // Unbiased Fisher-Yates shuffle eliminates positional predictability
  return {
    password: shuffleArray(chars).join(""),
    error: "",
  };
}

export function evaluatePasswordStrength(password: string): {
  label: string;
  color: string;
  width: string;
} {
  if (!password) return { label: "", color: "", width: "0%" };

  let score = 0;
  if (password.length >= 10) score++;
  if (password.length >= 14) score++;
  if (password.length >= 18) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { label: "Weak", color: "bg-red-500", width: "25%" };
  if (score <= 4) return { label: "Fair", color: "bg-amber-500", width: "50%" };
  if (score <= 5) return { label: "Good", color: "bg-blue-600", width: "75%" };
  return { label: "Strong", color: "bg-emerald-600", width: "100%" };
}
