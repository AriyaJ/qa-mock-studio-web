import { CountMode, CutMode, LanguageMode, LengthMode } from '../types';
import { THAI_SENTENCES } from '../data/thaiData';
import { ENGLISH_SENTENCES } from '../data/englishData';
import { RngFn, pickRandom, randomInt } from './prng';

const graphemeSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('th', { granularity: 'grapheme' })
    : null;

const thaiWordSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('th', { granularity: 'word' })
    : null;

export function splitGraphemes(text: string): string[] {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export function countChars(text: string, mode: CountMode): number {
  if (mode === 'graphemes') {
    return splitGraphemes(text).length;
  }
  return text.length;
}

function sliceToLength(text: string, length: number, mode: CountMode): string {
  if (length <= 0) return '';
  if (mode === 'graphemes') {
    return splitGraphemes(text).slice(0, length).join('');
  }
  return text.slice(0, length);
}

function findWordSafeCut(
  text: string,
  maxLen: number,
  minLen: number,
  mode: CountMode,
  language: LanguageMode
): string {
  const currentLen = countChars(text, mode);
  if (currentLen <= maxLen && currentLen >= minLen) {
    return text.trimEnd();
  }

  // Try segmenting into words when Thai is present; otherwise use space boundaries
  if (language !== 'en' && thaiWordSegmenter) {
    let best = '';
    for (const seg of thaiWordSegmenter.segment(text)) {
      const candidate = text.slice(0, seg.index + seg.segment.length);
      const len = countChars(candidate, mode);
      if (len > maxLen) break;
      if (seg.isWordLike || candidate.trimEnd().length > 0) {
        best = candidate.trimEnd();
      }
    }
    const bestLen = countChars(best, mode);
    if (bestLen >= minLen && bestLen <= maxLen) {
      return best;
    }
  } else {
    const sliced = sliceToLength(text, maxLen, mode);
    const lastSpace = sliced.lastIndexOf(' ');
    if (lastSpace > 0) {
      const candidate = sliced.slice(0, lastSpace).trimEnd();
      const candLen = countChars(candidate, mode);
      if (candLen >= minLen && candLen <= maxLen) {
        return candidate;
      }
    }
  }

  // Fallback to exact slice if no word boundary fits inside [minLen, maxLen]
  return sliceToLength(text, maxLen, mode);
}

export interface GenerateTextOptions {
  language: LanguageMode;
  lengthMode: LengthMode;
  exactLength: number;
  minLength: number;
  maxLength: number;
  countMode: CountMode;
  cutMode: CutMode;
  rng: RngFn;
}

export function generateTextWithLength(options: GenerateTextOptions): string {
  const { language, lengthMode, exactLength, minLength, maxLength, countMode, cutMode, rng } = options;

  const targetLen =
    lengthMode === 'exact' ? exactLength : randomInt(rng, minLength, maxLength);
  const minAllowed = lengthMode === 'exact' ? exactLength : minLength;

  if (targetLen <= 0) return '';

  const parts: string[] = [];
  let totalText = '';

  // For single-character edge cases, guarantee a visible non-whitespace character
  if (targetLen === 1) {
    const sample =
      language === 'th'
        ? pickRandom(rng, THAI_SENTENCES)
        : language === 'en'
          ? pickRandom(rng, ENGLISH_SENTENCES)
          : rng() < 0.5
            ? pickRandom(rng, THAI_SENTENCES)
            : pickRandom(rng, ENGLISH_SENTENCES);
    const first =
      countMode === 'graphemes'
        ? splitGraphemes(sample.trimStart())[0]
        : sample.trimStart().slice(0, 1);
    return first;
  }

  while (countChars(totalText, countMode) < targetLen + 40) {
    const sentenceLang =
      language === 'mixed' ? (rng() < 0.5 ? 'th' : 'en') : language;
    const sentence =
      sentenceLang === 'th'
        ? pickRandom(rng, THAI_SENTENCES)
        : pickRandom(rng, ENGLISH_SENTENCES);
    parts.push(sentence);
    totalText = parts.join(' ');
  }

  if (cutMode === 'strict') {
    let result = sliceToLength(totalText, targetLen, countMode);
    // Avoid trailing whitespace if exact length ends on a space by replacing it with a non-space char
    if (result.endsWith(' ')) {
      const replacement = language === 'th' ? 'ก' : 'a';
      if (countMode === 'graphemes') {
        const gs = splitGraphemes(result);
        gs[gs.length - 1] = replacement;
        result = gs.join('');
      } else {
        result = result.slice(0, -1) + replacement;
      }
    }
    return result;
  }

  // Word-safe mode
  if (lengthMode === 'exact') {
    // In exact mode, users expect exact length; try finding a word boundary up to exactLength,
    // and only keep it if it hits exactLength; otherwise fall back to strict slice so contract holds.
    const safe = findWordSafeCut(totalText, targetLen, targetLen, countMode, language);
    if (countChars(safe, countMode) === targetLen) {
      return safe;
    }
    let result = sliceToLength(totalText, targetLen, countMode);
    if (result.endsWith(' ')) {
      const replacement = language === 'th' ? 'ก' : 'a';
      if (countMode === 'graphemes') {
        const gs = splitGraphemes(result);
        gs[gs.length - 1] = replacement;
        result = gs.join('');
      } else {
        result = result.slice(0, -1) + replacement;
      }
    }
    return result;
  }

  // Range + wordSafe: respect [minAllowed, maxLength]
  return findWordSafeCut(totalText, maxLength, minAllowed, countMode, language);
}
