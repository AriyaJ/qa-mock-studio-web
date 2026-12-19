import { describe, expect, it } from 'vitest';
import { createRng } from '../utils/prng';
import { countVisibleChars, generateTextWithLength } from '../utils/textLength';

describe('Visible Character Length (Graphemes) & Word-Safe Cutting', () => {
  it('generates exact visible lengths (1, 10, 150, 500) in TH, EN, and Mixed', () => {
    const languages = ['th', 'en', 'mixed'] as const;
    const lengths = [1, 10, 150, 500];

    for (const language of languages) {
      for (const exactLength of lengths) {
        const text = generateTextWithLength({
          language,
          lengthMode: 'exact',
          exactLength,
          minLength: 10,
          maxLength: 50,
          rng: createRng(`len-${language}-${exactLength}`),
        });
        expect(countVisibleChars(text)).toBe(exactLength);
      }
    }
  });

  it('respects range mode [50, 120] using Word-Safe cutting', () => {
    for (const language of ['th', 'en', 'mixed'] as const) {
      const text = generateTextWithLength({
        language,
        lengthMode: 'range',
        exactLength: 100,
        minLength: 50,
        maxLength: 120,
        rng: createRng(`range-${language}`),
      });
      const count = countVisibleChars(text);
      expect(count).toBeGreaterThanOrEqual(50);
      expect(count).toBeLessThanOrEqual(120);
    }
  });

  it('counts Thai combining marks inside visible grapheme clusters', () => {
    expect(countVisibleChars('กำ')).toBe(1);
    expect(countVisibleChars('ก่ำ')).toBe(1);
    expect(countVisibleChars('ที่รู้ดี')).toBe(3);
    expect(countVisibleChars('คำว่า')).toBe(3);
  });
});
