import { describe, expect, it } from 'vitest';
import { generateRecords } from '../utils/dataGenerator';
import { createRng } from '../utils/prng';
import { countChars, generateTextWithLength } from '../utils/textLength';

describe('Paragraph Character Length & Seeding', () => {
  it('generates exact lengths (1, 10, 150, 500) in TH/EN/Mixed for codeUnits and graphemes', () => {
    const languages = ['th', 'en', 'mixed'] as const;
    const modes = ['codeUnits', 'graphemes'] as const;
    const lengths = [1, 10, 150, 500];

    for (const language of languages) {
      for (const countMode of modes) {
        for (const exactLength of lengths) {
          const text = generateTextWithLength({
            language,
            lengthMode: 'exact',
            exactLength,
            minLength: 10,
            maxLength: 50,
            countMode,
            cutMode: 'strict',
            rng: createRng(`len-${language}-${countMode}-${exactLength}`),
          });
          expect(countChars(text, countMode)).toBe(exactLength);
        }
      }
    }
  });

  it('respects range mode [50, 120] in strict and wordSafe modes', () => {
    for (const cutMode of ['strict', 'wordSafe'] as const) {
      for (const language of ['th', 'en', 'mixed'] as const) {
        const text = generateTextWithLength({
          language,
          lengthMode: 'range',
          exactLength: 100,
          minLength: 50,
          maxLength: 120,
          countMode: 'graphemes',
          cutMode,
          rng: createRng(`range-${cutMode}-${language}`),
        });
        const count = countChars(text, 'graphemes');
        expect(count).toBeGreaterThanOrEqual(50);
        expect(count).toBeLessThanOrEqual(120);
      }
    }
  });

  it('distinguishes Thai codeUnits from visible graphemes', () => {
    const thaiWithToneMarks = 'ก่ำน้ำที่รู้ดี';
    expect(countChars(thaiWithToneMarks, 'codeUnits')).toBeGreaterThan(
      countChars(thaiWithToneMarks, 'graphemes')
    );
  });

  it('produces identical records with the same random seed', () => {
    const cfg = {
      language: 'mixed' as const,
      count: 5,
      seed: 'reproducible-42',
      includePrefix: true,
      formatPhoneWithHyphen: true,
      formatIdWithHyphen: true,
      paragraphLengthMode: 'exact' as const,
      paragraphExactLength: 80,
      paragraphMinLength: 40,
      paragraphMaxLength: 100,
      paragraphCountMode: 'codeUnits' as const,
      paragraphCutMode: 'strict' as const,
    };
    expect(generateRecords(cfg)).toEqual(generateRecords(cfg));
  });
});
