import {
  MAX_PARAGRAPH_CHARS,
  MAX_RECORDS,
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
import { DataGeneratorConfig, GeneratedRecord } from '../types';
import { createRng, pickRandom, randomInt, RngFn } from './prng';
import { countChars, generateTextWithLength } from './textLength';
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

export function validateDataConfig(config: DataGeneratorConfig): string | null {
  if (!Number.isInteger(config.count) || config.count < MIN_RECORDS || config.count > MAX_RECORDS) {
    return `Record count must be an integer between ${MIN_RECORDS} and ${MAX_RECORDS}.`;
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

function generateSingleRecord(
  index: number,
  config: DataGeneratorConfig,
  rng: RngFn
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
  const email = `${emailLocal}@${pickRandom(rng, domains)}`;
  const phone = generateThaiPhone(rng, config.formatPhoneWithHyphen);
  const thaiId = generateThaiId(rng, config.formatIdWithHyphen);
  const birthDate = generateBirthDate(rng);

  const paragraph = generateTextWithLength({
    language: config.language === 'mixed' ? 'mixed' : recLang,
    lengthMode: config.paragraphLengthMode,
    exactLength: config.paragraphExactLength,
    minLength: config.paragraphMinLength,
    maxLength: config.paragraphMaxLength,
    countMode: config.paragraphCountMode,
    cutMode: config.paragraphCutMode,
    rng,
  });

  return {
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
    paragraphCodeUnits: countChars(paragraph, 'codeUnits'),
    paragraphGraphemes: countChars(paragraph, 'graphemes'),
  };
}

export function generateRecords(config: DataGeneratorConfig): GeneratedRecord[] {
  const err = validateDataConfig(config);
  if (err) {
    throw new Error(err);
  }
  const rng = createRng(config.seed);
  const records: GeneratedRecord[] = [];
  for (let i = 0; i < config.count; i++) {
    records.push(generateSingleRecord(i, config, rng));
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
    'FullName',
    'FirstName',
    'LastName',
    'Phone',
    'ThaiID',
    'Email',
    'BirthDate',
    'Address',
    'Paragraph',
    'CodeUnits',
    'Graphemes',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of records) {
    lines.push(
      [
        r.index,
        r.language,
        r.fullName,
        r.firstName,
        r.lastName,
        r.phone,
        r.thaiId,
        r.email,
        r.birthDate,
        r.address,
        r.paragraph,
        r.paragraphCodeUnits,
        r.paragraphGraphemes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  // Prepend UTF-8 BOM so Microsoft Excel opens Thai characters cleanly
  return `\uFEFF${lines.join('\r\n')}`;
}
