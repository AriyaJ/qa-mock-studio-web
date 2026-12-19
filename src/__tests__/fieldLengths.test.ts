import { describe, expect, it } from 'vitest';
import {
  buildTargetLengths,
  computeDynamicRecordCount,
  generateRecords,
  validateDataConfig,
} from '../utils/dataGenerator';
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
    includeBoundaryEdgeCases: false,
    paragraphLengthMode: 'exact' as const,
    paragraphExactLength: 50,
    paragraphMinLength: 30,
    paragraphMaxLength: 80,
    ...overrides,
  };
}

describe('Field Length Controls, Full-Range Coverage & BVA Edge Cases', () => {
  it('computes dynamic record counts accurately and caps at 1000', () => {
    const controls6to8 = {
      fullName: { enabled: true, min: 6, max: 8 },
      email: { enabled: false, min: 10, max: 60 },
      address: { enabled: false, min: 20, max: 120 },
    };
    expect(computeDynamicRecordCount(controls6to8, true)).toBe(5); // 2 BVA + 3 range
    expect(computeDynamicRecordCount(controls6to8, false)).toBe(3);

    const controls2to50 = {
      fullName: { enabled: true, min: 2, max: 50 },
      email: { enabled: false, min: 10, max: 60 },
      address: { enabled: false, min: 20, max: 120 },
    };
    expect(computeDynamicRecordCount(controls2to50, true)).toBe(51);

    const huge = {
      fullName: { enabled: false, min: 2, max: 50 },
      email: { enabled: false, min: 10, max: 60 },
      address: { enabled: true, min: 1, max: 1000 },
    };
    expect(computeDynamicRecordCount(huge, true)).toBe(1000);
  });

  it('places BVA Min-1 at #1 and Max+1 at #2 and covers full range with zero duplicates', () => {
    expect(buildTargetLengths(5, 6, 8, true)).toEqual([
      { length: 5, tag: 'below-min' },
      { length: 9, tag: 'above-max' },
      { length: 6, tag: 'in-range' },
      { length: 7, tag: 'in-range' },
      { length: 8, tag: 'in-range' },
    ]);

    expect(buildTargetLengths(3, 6, 8, false)).toEqual([
      { length: 6, tag: 'in-range' },
      { length: 7, tag: 'in-range' },
      { length: 8, tag: 'in-range' },
    ]);

    const recs = generateRecords(
      baseConfig({
        language: 'th',
        count: 5,
        includeBoundaryEdgeCases: true,
        fieldLengthControls: {
          fullName: { enabled: true, min: 6, max: 8 },
          email: { enabled: false, min: 10, max: 60 },
          address: { enabled: false, min: 20, max: 120 },
        },
      }),
      createRng('bva-6-8')
    );

    expect(recs.map((r) => countVisibleChars(r.fullName))).toEqual([5, 9, 6, 7, 8]);
    expect(recs.map((r) => r.boundaryTag)).toEqual([
      'below-min',
      'above-max',
      'in-range',
      'in-range',
      'in-range',
    ]);
  });

  it('covers 2–50 range with BVA (51 records: #1=1, #2=51, #3..#51=2..50)', () => {
    const recs = generateRecords(
      baseConfig({
        language: 'th',
        count: 51,
        includeBoundaryEdgeCases: true,
        fieldLengthControls: {
          fullName: { enabled: true, min: 2, max: 50 },
          email: { enabled: false, min: 10, max: 60 },
          address: { enabled: false, min: 20, max: 120 },
        },
      }),
      createRng('bva-2-50')
    );
    expect(recs).toHaveLength(51);
    expect(countVisibleChars(recs[0].fullName)).toBe(1);
    expect(countVisibleChars(recs[1].fullName)).toBe(51);
    expect(recs.slice(2).map((r) => countVisibleChars(r.fullName))).toEqual(
      Array.from({ length: 49 }, (_, i) => i + 2)
    );
  });

  it('enforces Email BVA edge lengths (min=6 => 5,7,6; max=254 => 253,255,254)', () => {
    const shortEmailRecs = generateRecords(
      baseConfig({
        count: 3,
        includeBoundaryEdgeCases: true,
        fieldLengthControls: {
          fullName: { enabled: false, min: 5, max: 50 },
          email: { enabled: true, min: 6, max: 6 },
          address: { enabled: false, min: 20, max: 120 },
        },
      }),
      createRng('em-bva-6')
    );
    expect(shortEmailRecs.map((r) => r.email.length)).toEqual([5, 7, 6]);
    expect(shortEmailRecs[1].email).toMatch(EMAIL_RE);
    expect(shortEmailRecs[2].email).toMatch(EMAIL_RE);

    const longEmailRecs = generateRecords(
      baseConfig({
        count: 3,
        includeBoundaryEdgeCases: true,
        fieldLengthControls: {
          fullName: { enabled: false, min: 5, max: 50 },
          email: { enabled: true, min: 254, max: 254 },
          address: { enabled: false, min: 20, max: 120 },
        },
      }),
      createRng('em-bva-254')
    );
    expect(longEmailRecs.map((r) => r.email.length)).toEqual([253, 255, 254]);
    for (const r of longEmailRecs) {
      expect(r.email).toMatch(EMAIL_RE);
      expect(r.email.split('@')[0].length).toBeLessThanOrEqual(64);
    }
  });

  it('enforces Min–Max visible lengths across TH, EN, and Mixed without BVA', () => {
    for (const language of ['th', 'en', 'mixed'] as const) {
      const recs = generateRecords(
        baseConfig({
          language,
          count: 15,
          includeBoundaryEdgeCases: false,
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
        expect(countVisibleChars(r.address)).toBeGreaterThanOrEqual(20);
        expect(countVisibleChars(r.address)).toBeLessThanOrEqual(120);
      }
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
