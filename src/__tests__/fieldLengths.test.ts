import { describe, expect, it } from 'vitest';
import { generateRecords, validateDataConfig } from '../utils/dataGenerator';
import { countChars } from '../utils/textLength';

const EMAIL_RE = /^[a-z0-9]+([._-]?[a-z0-9]+)*@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

function baseConfig(overrides = {}) {
  return {
    language: 'th' as const,
    count: 10,
    seed: 'field-len-seed',
    includePrefix: true,
    formatPhoneWithHyphen: false,
    formatIdWithHyphen: false,
    paragraphLengthMode: 'exact' as const,
    paragraphExactLength: 50,
    paragraphMinLength: 30,
    paragraphMaxLength: 80,
    paragraphCountMode: 'codeUnits' as const,
    paragraphCutMode: 'strict' as const,
    ...overrides,
  };
}

describe('Field Length Controls (Full Name, Email, Address)', () => {
  it('enforces Min–Max lengths across TH, EN, and Mixed with valid email format', () => {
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
        })
      );

      for (const r of recs) {
        expect(r.fullName.length).toBeGreaterThanOrEqual(5);
        expect(r.fullName.length).toBeLessThanOrEqual(50);
        expect(r.email.length).toBeGreaterThanOrEqual(10);
        expect(r.email.length).toBeLessThanOrEqual(60);
        expect(r.email).toMatch(EMAIL_RE);
        expect(r.email.split('@')[0].length).toBeLessThanOrEqual(64);
        expect(r.address.length).toBeGreaterThanOrEqual(20);
        expect(r.address.length).toBeLessThanOrEqual(120);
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
        })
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
        paragraphCountMode: 'graphemes',
        fieldLengthControls: {
          fullName: { enabled: true, min: 15, max: 15 },
          email: { enabled: false, min: 10, max: 60 },
          address: { enabled: true, min: 45, max: 45 },
        },
      })
    );
    for (const r of graphemeRecs) {
      expect(countChars(r.fullName, 'graphemes')).toBe(15);
      expect(countChars(r.address, 'graphemes')).toBe(45);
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
