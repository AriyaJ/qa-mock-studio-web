import {
  MAX_ADDRESS_CHARS,
  MAX_EMAIL_CHARS,
  MAX_FULLNAME_CHARS,
  MAX_PARAGRAPH_CHARS,
  MAX_RECORDS,
  MIN_ADDRESS_CHARS,
  MIN_EMAIL_CHARS,
  MIN_FULLNAME_CHARS,
  MIN_PARAGRAPH_CHARS,
  MIN_RECORDS,
} from '../constants';
import {
  ENGLISH_FEMALE_NAMES,
  ENGLISH_LOCATIONS,
  ENGLISH_MALE_NAMES,
  ENGLISH_STREETS,
  ENGLISH_SURNAMES,
} from '../data/englishData';
import {
  THAI_FEMALE_NAMES,
  THAI_LOCATIONS,
  THAI_MALE_NAMES,
  THAI_ROADS,
  THAI_SOIS,
  THAI_SURNAMES,
} from '../data/thaiData';
import {
  BoundaryTag,
  DataGeneratorConfig,
  FieldLengthControls,
  FieldLengthLimit,
  GeneratedRecord,
} from '../types';
import { pickRandom, randomInt, RngFn } from './prng';
import { countVisibleChars, generateTextWithLength, splitGraphemes } from './textLength';
import { generateThaiId } from './thaiId';

const THAI_PHONE_PREFIXES = ['06', '08', '09'] as const;

export function generateThaiPhone(rng: RngFn, withHyphen = false): string {
  const prefix = pickRandom(rng, THAI_PHONE_PREFIXES);
  const third = String(randomInt(rng, 1, 9));
  let rest = '';
  for (let i = 0; i < 7; i++) {
    rest += String(randomInt(rng, 0, 9));
  }
  const digits = `${prefix}${third}${rest}`;
  return withHyphen
    ? `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`
    : digits;
}

export function generateBirthDate(rng: RngFn): string {
  const year = randomInt(rng, 1965, 2005);
  const month = randomInt(rng, 1, 12);
  const maxDay = month === 2 ? 28 : [4, 6, 9, 11].includes(month) ? 30 : 31;
  const day = randomInt(rng, 1, maxDay);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function validateFieldLimit(
  label: string,
  limit: FieldLengthLimit,
  minBound: number,
  maxBound: number
): string | null {
  if (!limit.enabled) return null;
  if (!Number.isInteger(limit.min) || limit.min < minBound || limit.min > maxBound) {
    return `${label} minimum length must be an integer between ${minBound} and ${maxBound}.`;
  }
  if (!Number.isInteger(limit.max) || limit.max < minBound || limit.max > maxBound) {
    return `${label} maximum length must be an integer between ${minBound} and ${maxBound}.`;
  }
  if (limit.min > limit.max) {
    return `${label} minimum length cannot be greater than maximum length.`;
  }
  return null;
}

export function validateDataConfig(config: DataGeneratorConfig): string | null {
  if (!Number.isInteger(config.count) || config.count < MIN_RECORDS || config.count > MAX_RECORDS) {
    return `Record count must be an integer between ${MIN_RECORDS} and ${MAX_RECORDS}.`;
  }
  if (config.fieldLengthControls) {
    const fl = config.fieldLengthControls;
    const nameErr = validateFieldLimit('Full Name', fl.fullName, MIN_FULLNAME_CHARS, MAX_FULLNAME_CHARS);
    if (nameErr) return nameErr;
    const emailErr = validateFieldLimit('Email', fl.email, MIN_EMAIL_CHARS, MAX_EMAIL_CHARS);
    if (emailErr) return emailErr;
    const addrErr = validateFieldLimit('Address', fl.address, MIN_ADDRESS_CHARS, MAX_ADDRESS_CHARS);
    if (addrErr) return addrErr;
  }
  if (config.paragraphLengthMode === 'exact') {
    if (
      !Number.isInteger(config.paragraphExactLength) ||
      config.paragraphExactLength < MIN_PARAGRAPH_CHARS ||
      config.paragraphExactLength > MAX_PARAGRAPH_CHARS
    ) {
      return `Exact character length must be between ${MIN_PARAGRAPH_CHARS} and ${MAX_PARAGRAPH_CHARS.toLocaleString()}.`;
    }
  } else {
    if (
      !Number.isInteger(config.paragraphMinLength) ||
      config.paragraphMinLength < MIN_PARAGRAPH_CHARS ||
      config.paragraphMinLength > MAX_PARAGRAPH_CHARS
    ) {
      return `Minimum length must be between ${MIN_PARAGRAPH_CHARS} and ${MAX_PARAGRAPH_CHARS.toLocaleString()}.`;
    }
    if (
      !Number.isInteger(config.paragraphMaxLength) ||
      config.paragraphMaxLength < MIN_PARAGRAPH_CHARS ||
      config.paragraphMaxLength > MAX_PARAGRAPH_CHARS
    ) {
      return `Maximum length must be between ${MIN_PARAGRAPH_CHARS} and ${MAX_PARAGRAPH_CHARS.toLocaleString()}.`;
    }
    if (config.paragraphMinLength > config.paragraphMaxLength) {
      return 'Minimum length cannot be greater than maximum length.';
    }
  }
  return null;
}

function sliceGraphemesSafe(
  text: string,
  targetLen: number,
  fallbackChar: string
): string {
  const parts = splitGraphemes(text).slice(0, targetLen);
  if (parts.length > 0 && /^\s$/.test(parts[parts.length - 1])) {
    parts[parts.length - 1] = fallbackChar;
  }
  return parts.join('');
}

export interface PlannedLength {
  length: number;
  tag: BoundaryTag;
}

/**
 * Computes the dynamic record count needed to cover the widest enabled Field Length Control
 * range, plus 2 out-of-range BVA edge cases (Min-1 and Max+1) when enabled.
 */
export function computeDynamicRecordCount(
  controls?: FieldLengthControls,
  includeBva = false
): number | null {
  if (!controls) return null;
  const validSpans = [controls.fullName, controls.email, controls.address]
    .filter(
      (l) =>
        l.enabled &&
        Number.isInteger(l.min) &&
        Number.isInteger(l.max) &&
        l.min >= 1 &&
        l.min <= l.max
    )
    .map((l) => l.max - l.min + 1);

  if (validSpans.length === 0) return null;
  const maxSpan = Math.max(...validSpans);
  return Math.min(MAX_RECORDS, Math.max(MIN_RECORDS, maxSpan + (includeBva ? 2 : 0)));
}

/**
 * Builds a deterministic length schedule ensuring full-range coverage without redundant
 * duplicates, and placing Min-1 / Max+1 BVA edge cases at index #0 and #1 when enabled.
 */
export function buildTargetLengths(
  count: number,
  min: number,
  max: number,
  includeBva: boolean
): PlannedLength[] {
  const plan: PlannedLength[] = [];
  if (count <= 0) return plan;

  if (includeBva) {
    plan.push({ length: Math.max(1, min - 1), tag: 'below-min' });
    if (plan.length < count) {
      plan.push({ length: max + 1, tag: 'above-max' });
    }
  }

  const remaining = count - plan.length;
  if (remaining <= 0) return plan;

  const span = max - min + 1;
  if (remaining === 1) {
    plan.push({ length: min, tag: 'in-range' });
  } else if (remaining < span) {
    // Spread evenly across [min, max] so both boundaries are covered without duplicates
    for (let i = 0; i < remaining; i++) {
      const len = min + Math.round((i * (max - min)) / (remaining - 1));
      plan.push({ length: len, tag: 'in-range' });
    }
  } else {
    // Cover every integer in [min, max] systematically before cycling
    for (let i = 0; i < remaining; i++) {
      plan.push({ length: min + (i % span), tag: 'in-range' });
    }
  }

  return plan;
}

function fitFullNameExactLength(
  baseName: string,
  recLang: 'th' | 'en',
  targetLen: number,
  rng: RngFn
): string {
  if (targetLen <= 1) {
    return splitGraphemes(baseName.trimStart())[0] || (recLang === 'th' ? 'ก' : 'A');
  }
  let buf = baseName;
  while (countVisibleChars(buf) < targetLen) {
    const extra =
      recLang === 'th'
        ? pickRandom(rng, THAI_SURNAMES)
        : pickRandom(rng, ENGLISH_SURNAMES);
    buf = `${buf} ${extra}`;
  }
  return sliceGraphemesSafe(buf, targetLen, recLang === 'th' ? 'ก' : 'a');
}

function buildLabelChunk(length: number, rng: RngFn): string {
  const words = ['qa', 'test', 'dev', 'sub', 'mail', 'mock', 'node', 'team', 'data', 'app'];
  let out = '';
  while (out.length < length) {
    out += out.length + 3 <= length ? pickRandom(rng, words) : String(randomInt(rng, 0, 9));
  }
  return out.slice(0, length);
}

function fitEmailExactLength(
  baseLocal: string,
  targetLen: number,
  rng: RngFn
): string {
  // Intentional BVA below-minimum case: shortest valid RFC email is 6 chars (a@a.co)
  if (targetLen < 6) {
    return 'a@b.c'.slice(0, Math.max(1, targetLen));
  }
  const domains = ['example.com', 'qa-test.dev', 'mockmail.org', 'testdemo.net'] as const;
  let domain: string = targetLen < 15 ? 'a.co' : pickRandom(rng, domains);

  // Keep RFC local-part strictly within [1, 64] by adding subdomains when needed
  if (targetLen - 1 - domain.length > 64) {
    const targetLocal = 40;
    let rem = targetLen - 1 - targetLocal - domain.length;
    const labels: string[] = [];
    while (rem > 0) {
      if (rem <= 20) {
        labels.push(buildLabelChunk(rem - 1, rng));
        rem = 0;
      } else if (rem === 21) {
        labels.push(buildLabelChunk(9, rng));
        rem -= 10;
      } else {
        labels.push(buildLabelChunk(12, rng));
        rem -= 13;
      }
    }
    domain = `${labels.join('.')}.${domain}`;
  }

  const localLen = targetLen - 1 - domain.length;
  let local = baseLocal.toLowerCase().replace(/[^a-z0-9.]/g, '').replace(/\.{2,}/g, '.').replace(/^\.+|\.+$/g, '');
  if (!local) local = 'u';

  const fillers = ['qa', 'test', 'user', 'mock', 'dev', 'data', 'team'];
  while (local.length < localLen) {
    const rem = localLen - local.length;
    if (rem === 1) {
      local += String(randomInt(rng, 1, 9));
    } else if (rem <= 3) {
      local += String(randomInt(rng, 0, 9));
    } else {
      local += `.${pickRandom(rng, fillers)}`;
    }
  }
  local = local.slice(0, localLen);
  if (!/[a-z0-9]/.test(local[0])) local = `u${local.slice(1)}`;
  if (!/[a-z0-9]/.test(local[local.length - 1])) local = `${local.slice(0, -1)}1`;
  return `${local}@${domain}`;
}

function fitAddressExactLength(
  baseAddress: string,
  recLang: 'th' | 'en',
  targetLen: number,
  rng: RngFn
): string {
  if (targetLen <= 1) {
    return splitGraphemes(baseAddress.trimStart())[0] || (recLang === 'th' ? 'ก' : '1');
  }
  let buf = baseAddress;
  while (countVisibleChars(buf) < targetLen) {
    const ext =
      recLang === 'th'
        ? ` อาคาร${pickRandom(rng, THAI_ROADS)} ชั้น ${randomInt(rng, 1, 35)} ห้อง ${randomInt(rng, 100, 999)}`
        : `, Suite ${randomInt(rng, 100, 999)}, Floor ${randomInt(rng, 1, 30)}, ${pickRandom(rng, ENGLISH_STREETS)}`;
    buf += ext;
  }
  return sliceGraphemesSafe(buf, targetLen, recLang === 'th' ? 'ก' : 'a');
}

interface FieldLengthTargets {
  fullName?: number;
  email?: number;
  address?: number;
  boundaryTag?: BoundaryTag;
}

function generateSingleRecord(
  index: number,
  config: DataGeneratorConfig,
  rng: RngFn,
  targets: FieldLengthTargets
): GeneratedRecord {
  const recLang: 'th' | 'en' =
    config.language === 'mixed' ? (index % 2 === 0 ? 'th' : 'en') : config.language;

  const isMale = rng() < 0.5;
  let firstName: string;
  let lastName: string;
  let fullName: string;
  let address: string;
  let emailLocal: string;

  if (recLang === 'th') {
    firstName = isMale
      ? pickRandom(rng, THAI_MALE_NAMES)
      : pickRandom(rng, THAI_FEMALE_NAMES);
    lastName = pickRandom(rng, THAI_SURNAMES);
    const prefix = isMale ? 'นาย' : rng() < 0.6 ? 'นางสาว' : 'นาง';
    fullName = config.includePrefix
      ? `${prefix}${firstName} ${lastName}`
      : `${firstName} ${lastName}`;

    const houseNo = `${randomInt(rng, 1, 999)}${rng() < 0.35 ? `/${randomInt(rng, 1, 200)}` : ''}`;
    const soi = rng() < 0.5 ? ` ซอย${pickRandom(rng, THAI_SOIS)}` : '';
    const road = ` ถนน${pickRandom(rng, THAI_ROADS)}`;
    const loc = pickRandom(rng, THAI_LOCATIONS);
    const subLabel = loc.isBangkok ? `แขวง${loc.subdistrict}` : `ตำบล${loc.subdistrict}`;
    const distLabel = loc.isBangkok ? `เขต${loc.district}` : `อำเภอ${loc.district}`;
    address = `${houseNo}${soi}${road} ${subLabel} ${distLabel} ${loc.province} ${loc.postalCode}`;

    const enFirst = isMale
      ? pickRandom(rng, ENGLISH_MALE_NAMES).toLowerCase()
      : pickRandom(rng, ENGLISH_FEMALE_NAMES).toLowerCase();
    const enLast = pickRandom(rng, ENGLISH_SURNAMES).toLowerCase();
    emailLocal = `${enFirst}.${enLast}${randomInt(rng, 10, 999)}`;
  } else {
    firstName = isMale
      ? pickRandom(rng, ENGLISH_MALE_NAMES)
      : pickRandom(rng, ENGLISH_FEMALE_NAMES);
    lastName = pickRandom(rng, ENGLISH_SURNAMES);
    const prefix = isMale ? 'Mr.' : rng() < 0.6 ? 'Ms.' : 'Mrs.';
    fullName = config.includePrefix
      ? `${prefix} ${firstName} ${lastName}`
      : `${firstName} ${lastName}`;

    const houseNo = randomInt(rng, 10, 9999);
    const street = pickRandom(rng, ENGLISH_STREETS);
    const loc = pickRandom(rng, ENGLISH_LOCATIONS);
    address = `${houseNo} ${street}, ${loc.city}, ${loc.state} ${loc.postalCode}`;

    emailLocal = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randomInt(rng, 10, 999)}`;
  }

  const domains = ['example.com', 'qa-test.dev', 'mockmail.org', 'testdemo.net'] as const;
  let email = `${emailLocal}@${pickRandom(rng, domains)}`;
  const phone = generateThaiPhone(rng, config.formatPhoneWithHyphen);
  const thaiId = generateThaiId(rng, config.formatIdWithHyphen);
  const birthDate = generateBirthDate(rng);

  if (targets.fullName !== undefined) {
    fullName = fitFullNameExactLength(fullName, recLang, targets.fullName, rng);
  }
  if (targets.email !== undefined) {
    email = fitEmailExactLength(emailLocal, targets.email, rng);
  }
  if (targets.address !== undefined) {
    address = fitAddressExactLength(address, recLang, targets.address, rng);
  }

  const paragraph = generateTextWithLength({
    language: config.language === 'mixed' ? 'mixed' : recLang,
    lengthMode: config.paragraphLengthMode,
    exactLength: config.paragraphExactLength,
    minLength: config.paragraphMinLength,
    maxLength: config.paragraphMaxLength,
    rng,
  });

  const record: GeneratedRecord = {
    index: index + 1,
    language: recLang,
    fullName,
    firstName,
    lastName,
    phone,
    thaiId,
    address,
    email,
    birthDate,
    paragraph,
    paragraphLength: countVisibleChars(paragraph),
  };
  if (targets.boundaryTag) {
    record.boundaryTag = targets.boundaryTag;
  }
  return record;
}

export function generateRecords(
  config: DataGeneratorConfig,
  rng: RngFn = Math.random
): GeneratedRecord[] {
  const err = validateDataConfig(config);
  if (err) {
    throw new Error(err);
  }

  const fl = config.fieldLengthControls;
  const includeBva = Boolean(config.includeBoundaryEdgeCases);
  const namePlan = fl?.fullName.enabled
    ? buildTargetLengths(config.count, fl.fullName.min, fl.fullName.max, includeBva)
    : null;
  const emailPlan = fl?.email.enabled
    ? buildTargetLengths(config.count, fl.email.min, fl.email.max, includeBva)
    : null;
  const addrPlan = fl?.address.enabled
    ? buildTargetLengths(config.count, fl.address.min, fl.address.max, includeBva)
    : null;
  const hasAnyFieldControl = Boolean(namePlan || emailPlan || addrPlan);

  const records: GeneratedRecord[] = [];
  for (let i = 0; i < config.count; i++) {
    const tag = hasAnyFieldControl
      ? namePlan?.[i]?.tag ?? emailPlan?.[i]?.tag ?? addrPlan?.[i]?.tag ?? 'in-range'
      : undefined;
    records.push(
      generateSingleRecord(i, config, rng, {
        fullName: namePlan?.[i]?.length,
        email: emailPlan?.[i]?.length,
        address: addrPlan?.[i]?.length,
        boundaryTag: tag,
      })
    );
  }
  return records;
}

export function exportToJson(records: GeneratedRecord[]): string {
  return JSON.stringify(records, null, 2);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

export function exportToCsv(records: GeneratedRecord[]): string {
  const headers = [
    'Index',
    'Language',
    'BoundaryCase',
    'FullName',
    'FirstName',
    'LastName',
    'Phone',
    'ThaiID',
    'Email',
    'BirthDate',
    'Address',
    'Paragraph',
    'ParagraphLength',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of records) {
    lines.push(
      [
        r.index,
        r.language,
        r.boundaryTag ?? '',
        r.fullName,
        r.firstName,
        r.lastName,
        r.phone,
        r.thaiId,
        r.email,
        r.birthDate,
        r.address,
        r.paragraph,
        r.paragraphLength,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  // Prepend UTF-8 BOM so Microsoft Excel opens Thai characters cleanly
  return `\uFEFF${lines.join('\r\n')}`;
}
