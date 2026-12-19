import { describe, expect, it } from 'vitest';
import { createRng } from '../utils/prng';
import { computeThaiIdCheckDigit, formatThaiId, generateThaiId, validateThaiId } from '../utils/thaiId';

describe('Thai National ID (Mod 11)', () => {
  it('generates 500 plain and formatted IDs that all pass checksum validation', () => {
    const rng = createRng('thai-id-suite');
    for (let i = 0; i < 500; i++) {
      const plain = generateThaiId(rng, false);
      expect(plain).toMatch(/^[1-8]\d{12}$/);
      expect(validateThaiId(plain)).toBe(true);

      const formatted = generateThaiId(rng, true);
      expect(formatted).toMatch(/^[1-8]-\d{4}-\d{5}-\d{2}-\d$/);
      expect(validateThaiId(formatted)).toBe(true);
    }
  });

  it('rejects IDs with invalid check digits, wrong length, or invalid leading digits', () => {
    const rng = createRng('neg-check');
    const valid = generateThaiId(rng, false);
    const wrongLastDigit = String((Number(valid[12]) + 1) % 10);
    const invalid = valid.slice(0, 12) + wrongLastDigit;

    expect(validateThaiId(invalid)).toBe(false);
    expect(validateThaiId('12345')).toBe(false);
    expect(validateThaiId('012345678901' + computeThaiIdCheckDigit('012345678901'))).toBe(false);
    expect(validateThaiId('912345678901' + computeThaiIdCheckDigit('912345678901'))).toBe(false);
    expect(validateThaiId('abc1234567890')).toBe(false);
    expect(formatThaiId(valid)).toHaveLength(17);
  });
});
