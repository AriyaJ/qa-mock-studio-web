import { describe, expect, it } from 'vitest';
import { generateRecords, validateDataConfig } from '../utils/dataGenerator';
import { createRng } from '../utils/prng';
import { countVisibleChars } from '../utils/textLength';

const EMAIL_RE = /^[a-z0-9]+([._-]?[a-z0-9]+)*@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

function baseConfig(overrides = {}) {
  return {
    language: 'th' as const,
    count: 10,
    includePrefix: true,
    formatPhoneWithHyphen: false,
    formatIdWithHyphen: false,
    paragraphLengthMode: 'exact' as const,
    paragraphExactLength: 50,
    paragraphMinLength: 30,
    paragraphMaxLength: 80,
    ...overrides,
  };
}

describe('Field Length Controls (Full Name, Email, Address — Visible Characters)', () => {
  it('enforces Min–Max visible lengths across TH, EN, and Mixed with valid email format', () => {
    for (const language of ['th', 'en', 'mixed'] as const) {
      const recs = generateRecords(
        baseConfig({
          language,
          count: 15,
          fieldLengthControls: {
            fullName: { enabled: true, min: 5, max: 50 },
            email: { enabled: true, min: 10, max: 60 },
            address: { enabled: true, min: 20, max: 120 },
          },
        }),
        createRng(`fl-${language}`)
      );

      for (const r of recs) {
        expect(countVisibleChars(r.fullName)).toBeGreaterThanOrEqual(5);
        expect(countVisibleChars(r.fullName)).toBeLessThanOrEqual(50);
        expect(r.email.length).toBeGreaterThanOrEqual(10);
        expect(r.email.length).toBeLessThanOrEqual(60);
        expect(r.email).toMatch(EMAIL_RE);
        expect(r.email.split('@')[0].length).toBeLessThanOrEqual(64);
        expect(countVisibleChars(r.address)).toBeGreaterThanOrEqual(20);
        expect(countVisibleChars(r.address)).toBeLessThanOrEqual(120);
      }
    }
  });

  it('handles exact min === max boundaries including Email 6, 76, 150, 254 and Thai graphemes', () => {
    for (const emailLen of [6, 12, 25, 76, 77, 150, 254]) {
      const recs = generateRecords(
        baseConfig({
          count: 3,
          fieldLengthControls: {
            fullName: { enabled: false, min: 5, max: 50 },
            email: { enabled: true, min: emailLen, max: emailLen },
            address: { enabled: false, min: 20, max: 120 },
          },
        }),
        createRng(`em-${emailLen}`)
      );
      for (const r of recs) {
        expect(r.email.length).toBe(emailLen);
        expect(r.email).toMatch(EMAIL_RE);
        expect(r.email.split('@')[0].length).toBeLessThanOrEqual(64);
      }
    }

    const graphemeRecs = generateRecords(
      baseConfig({
        language: 'th',
        count: 5,
        fieldLengthControls: {
          fullName: { enabled: true, min: 15, max: 15 },
          email: { enabled: false, min: 10, max: 60 },
          address: { enabled: true, min: 45, max: 45 },
        },
      }),
      createRng('grapheme-exact')
    );
    for (const r of graphemeRecs) {
      expect(countVisibleChars(r.fullName)).toBe(15);
      expect(countVisibleChars(r.address)).toBe(45);
    }
  });

  it('rejects invalid bounds and min > max for Full Name, Email, and Address', () => {
    expect(
      validateDataConfig(
        baseConfig({
          fieldLengthControls: {
            fullName: { enabled: true, min: 30, max: 10 },
            email: { enabled: false, min: 10, max: 60 },
            address: { enabled: false, min: 20, max: 120 },
          },
        })
      )
    ).toContain('Full Name');

    expect(
      validateDataConfig(
        baseConfig({
          fieldLengthControls: {
            fullName: { enabled: false, min: 5, max: 50 },
            email: { enabled: true, min: 5, max: 60 },
            address: { enabled: false, min: 20, max: 120 },
          },
        })
      )
    ).toContain('Email');

    expect(
      validateDataConfig(
        baseConfig({
          fieldLengthControls: {
            fullName: { enabled: true, min: 5, max: 501 },
            email: { enabled: false, min: 10, max: 60 },
            address: { enabled: false, min: 20, max: 120 },
          },
        })
      )
    ).toContain('500');

    expect(
      validateDataConfig(
        baseConfig({
          fieldLengthControls: {
            fullName: { enabled: false, min: 5, max: 50 },
            email: { enabled: false, min: 10, max: 60 },
            address: { enabled: true, min: 10, max: 1001 },
          },
        })
      )
    ).toContain('Address');
  });
});
