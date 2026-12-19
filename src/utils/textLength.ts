import { LanguageMode, LengthMode } from '../types';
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

/**
 * Counts visible characters (grapheme clusters) using Thai-aware Intl.Segmenter.
 */
export function countVisibleChars(text: string): number {
  return splitGraphemes(text).length;
}

function sliceGraphemesSafe(text: string, length: number, fallbackChar: string): string {
  if (length <= 0) return '';
  const gs = splitGraphemes(text).slice(0, length);
  if (gs.length > 0 && /^\s$/.test(gs[gs.length - 1])) {
    gs[gs.length - 1] = fallbackChar;
  }
  return gs.join('');
}

function findWordSafeCut(
  text: string,
  maxLen: number,
  minLen: number,
  language: LanguageMode
): string {
  const currentLen = countVisibleChars(text);
  if (currentLen <= maxLen && currentLen >= minLen) {
    return text.trimEnd();
  }

  // Prefer Thai word boundaries when Thai is present; otherwise use space boundaries
  if (language !== 'en' && thaiWordSegmenter) {
    let best = '';
    for (const seg of thaiWordSegmenter.segment(text)) {
      const candidate = text.slice(0, seg.index + seg.segment.length);
      const len = countVisibleChars(candidate);
      if (len > maxLen) break;
      if (seg.isWordLike || candidate.trimEnd().length > 0) {
        best = candidate.trimEnd();
      }
    }
    const bestLen = countVisibleChars(best);
    if (bestLen >= minLen && bestLen <= maxLen) {
      return best;
    }
  } else {
    const sliced = splitGraphemes(text).slice(0, maxLen).join('');
    const lastSpace = sliced.lastIndexOf(' ');
    if (lastSpace > 0) {
      const candidate = sliced.slice(0, lastSpace).trimEnd();
      const candLen = countVisibleChars(candidate);
      if (candLen >= minLen && candLen <= maxLen) {
        return candidate;
      }
    }
  }

  // Fallback to grapheme-safe slice when no word boundary fits inside [minLen, maxLen]
  return sliceGraphemesSafe(text, maxLen, language === 'th' ? 'ก' : 'a');
}

function buildSentenceBuffer(language: LanguageMode, targetLen: number, rng: RngFn): string {
  const parts: string[] = [];
  let totalText = '';
  while (countVisibleChars(totalText) < targetLen + 40) {
    const sentenceLang =
      language === 'mixed' ? (rng() < 0.5 ? 'th' : 'en') : language;
    const sentence =
      sentenceLang === 'th'
        ? pickRandom(rng, THAI_SENTENCES)
        : pickRandom(rng, ENGLISH_SENTENCES);
    parts.push(sentence);
    totalText = parts.join(' ');
  }
  return totalText;
}

export interface GenerateTextOptions {
  language: LanguageMode;
  lengthMode: LengthMode;
  exactLength: number;
  minLength: number;
  maxLength: number;
  rng?: RngFn;
}

/**
 * Generates text measured strictly in visible characters (graphemes) using Word-Safe cutting.
 */
export function generateTextWithLength(options: GenerateTextOptions): string {
  const { language, lengthMode, exactLength, minLength, maxLength, rng = Math.random } = options;

  const targetLen =
    lengthMode === 'exact' ? exactLength : randomInt(rng, minLength, maxLength);
  const minAllowed = lengthMode === 'exact' ? exactLength : minLength;

  if (targetLen <= 0) return '';

  // Single visible character edge case: guarantee a non-whitespace visible cluster
  if (targetLen === 1) {
    const sample =
      language === 'th'
        ? pickRandom(rng, THAI_SENTENCES)
        : language === 'en'
          ? pickRandom(rng, ENGLISH_SENTENCES)
          : rng() < 0.5
            ? pickRandom(rng, THAI_SENTENCES)
            : pickRandom(rng, ENGLISH_SENTENCES);
    return splitGraphemes(sample.trimStart())[0];
  }

  if (lengthMode === 'exact') {
    // Try up to 5 natural buffers to hit an exact word boundary
    let fallbackBuffer = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const buf = buildSentenceBuffer(language, targetLen, rng);
      if (!fallbackBuffer) fallbackBuffer = buf;
      const safe = findWordSafeCut(buf, targetLen, targetLen, language);
      if (countVisibleChars(safe) === targetLen) {
        return safe;
      }
    }
    // Otherwise cut cleanly on a grapheme cluster boundary so exact visible length always holds
    return sliceGraphemesSafe(fallbackBuffer, targetLen, language === 'th' ? 'ก' : 'a');
  }

  // Range + Word-Safe: always within [minAllowed, maxLength]
  const buf = buildSentenceBuffer(language, maxLength, rng);
  return findWordSafeCut(buf, maxLength, minAllowed, language);
}
