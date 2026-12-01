"use client";

import { useState, useCallback } from "react";
import { Copy, Check, RefreshCw } from "lucide-react";
import {
  DEFAULT_GENERATED_PASSWORD_LENGTH,
  DEFAULT_GENERATOR_OPTIONS,
  GeneratorOptions,
  MAX_GENERATED_PASSWORD_LENGTH,
  MIN_GENERATED_PASSWORD_LENGTH,
  evaluatePasswordStrength,
  generateCryptographicPassword,
} from "@/lib/passwordGenerator";

export default function PasswordGeneratorClient() {
  const [length, setLength] = useState(DEFAULT_GENERATED_PASSWORD_LENGTH);
  const [options, setOptions] = useState<GeneratorOptions>(
    DEFAULT_GENERATOR_OPTIONS
  );
  const [initialResult] = useState(() =>
    generateCryptographicPassword(
      DEFAULT_GENERATED_PASSWORD_LENGTH,
      DEFAULT_GENERATOR_OPTIONS
    )
  );
  const [password, setPassword] = useState(initialResult.password);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(initialResult.error);

  const generatePassword = useCallback(() => {
    const result = generateCryptographicPassword(length, options);
    setPassword(result.password);
    setError(result.error);
    setCopied(false);
  }, [length, options]);

  async function copyToClipboard() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy to clipboard.");
    }
  }

  function toggleOption(key: keyof GeneratorOptions) {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const strength = evaluatePasswordStrength(password);

  return (
    <>
      {/* Generated Password Box */}
      <div className="rounded-xl border border-card-border bg-card-bg p-5 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 overflow-x-auto py-1 font-mono text-base font-semibold text-foreground select-all sm:text-lg">
            {password || "No password generated"}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={copyToClipboard}
              disabled={!password}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {password && (
          <div className="mt-4 border-t border-card-border pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">Password strength:</span>
              <span className="font-medium text-foreground">
                {strength.label}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted-light">
              <div
                className={`h-full transition-all duration-200 ${strength.color}`}
                style={{ width: strength.width }}
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Controls Card */}
      <div className="mt-6 rounded-xl border border-card-border bg-card-bg p-5 shadow-xs sm:p-6">
        <div>
          <div className="flex items-center justify-between text-xs font-medium">
            <label htmlFor="length-slider" className="text-foreground">
              Length:
            </label>
            <span className="rounded bg-muted-light px-2 py-0.5 font-mono font-semibold text-foreground">
              {length}
            </span>
          </div>

          <input
            id="length-slider"
            type="range"
            min={MIN_GENERATED_PASSWORD_LENGTH}
            max={MAX_GENERATED_PASSWORD_LENGTH}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="mt-3 w-full cursor-pointer accent-accent"
          />

          <div className="mt-1 flex justify-between text-[11px] text-muted">
            <span>{MIN_GENERATED_PASSWORD_LENGTH}</span>
            <span>{MAX_GENERATED_PASSWORD_LENGTH}</span>
          </div>
        </div>

        <div className="mt-6 border-t border-card-border pt-4">
          <span className="block text-xs font-medium text-foreground">
            Character options
          </span>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { key: "uppercase" as const, label: "Uppercase letters (A-Z)" },
              { key: "lowercase" as const, label: "Lowercase letters (a-z)" },
              { key: "numbers" as const, label: "Numbers (0-9)" },
              { key: "special" as const, label: "Symbols (!@#$...)" },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-card-border px-3 py-2 text-xs transition-colors hover:bg-muted-light"
              >
                <span className="text-foreground">{item.label}</span>
                <input
                  type="checkbox"
                  checked={options[item.key]}
                  onChange={() => toggleOption(item.key)}
                  className="h-4 w-4 rounded accent-accent"
                />
              </label>
            ))}
          </div>

          <div className="mt-3">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-card-border px-3 py-2 text-xs transition-colors hover:bg-muted-light">
              <div>
                <span className="font-medium text-foreground">
                  Exclude ambiguous characters
                </span>
                <span className="block text-[11px] text-muted">
                  Avoid similar-looking characters (0, O, 1, l, I)
                </span>
              </div>
              <input
                type="checkbox"
                checked={options.excludeAmbiguous}
                onChange={() => toggleOption("excludeAmbiguous")}
                className="h-4 w-4 rounded accent-accent"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 pt-2">
          <button
            type="button"
            onClick={generatePassword}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Generate New Password</span>
          </button>
        </div>
      </div>
    </>
  );
}
