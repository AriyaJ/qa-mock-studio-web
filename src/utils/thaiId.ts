import { RngFn, randomInt } from './prng';

/**
 * Computes the 13th check digit for a 12-digit Thai National ID prefix using Mod 11.
 */
export function computeThaiIdCheckDigit(firstTwelveDigits: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(firstTwelveDigits[i]) * (13 - i);
  }
  return (11 - (sum % 11)) % 10;
}

export function formatThaiId(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (clean.length !== 13) return digits;
  return `${clean[0]}-${clean.slice(1, 5)}-${clean.slice(5, 10)}-${clean.slice(10, 12)}-${clean[12]}`;
}

/**
 * Generates a valid 13-digit Thai National ID passing Mod 11 checksum validation.
 */
export function generateThaiId(rng: RngFn, formatted = false): string {
  let prefix = String(randomInt(rng, 1, 8));
  for (let i = 1; i < 12; i++) {
    prefix += String(randomInt(rng, 0, 9));
  }
  const check = computeThaiIdCheckDigit(prefix);
  const full = `${prefix}${check}`;
  return formatted ? formatThaiId(full) : full;
}

/**
 * Validates a Thai National ID (accepts plain 13 digits or hyphenated format).
 */
export function validateThaiId(id: string): boolean {
  const clean = id.replace(/-/g, '').trim();
  if (!/^\d{13}$/.test(clean)) return false;
  if (clean[0] === '0' || clean[0] === '9') return false;
  const expected = computeThaiIdCheckDigit(clean.slice(0, 12));
  return Number(clean[12]) === expected;
}
