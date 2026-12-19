import JSZip from 'jszip';
import { MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from '../constants';
import { SizeUnit } from '../types';

const ONE_MB = 1024 * 1024;
const SPACE_BYTE = 0x20;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('ascii');

const REUSABLE_SPACE_MB = new Uint8Array(ONE_MB);
REUSABLE_SPACE_MB.fill(SPACE_BYTE);

const REUSABLE_JPEG_COM_FULL = (() => {
  // Max JPEG COM segment: FF FE + uint16BE(65535) + 65533 space bytes = 65537 bytes
  const buf = new Uint8Array(65537);
  buf[0] = 0xff;
  buf[1] = 0xfe;
  buf[2] = 0xff;
  buf[3] = 0xff; // 65535 = 2 (length field) + 65533 (payload)
  buf.fill(SPACE_BYTE, 4);
  return buf;
})();

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export class MinSizeError extends Error {
  public readonly minBytes: number;

  constructor(minBytes: number, formatLabel: string) {
    const minKb = (minBytes / 1024).toFixed(2);
    super(
      `Target file size is too small for this ${formatLabel}. Minimum valid size is ${minBytes.toLocaleString()} bytes (${minKb} KB).`
    );
    this.name = 'MinSizeError';
    this.minBytes = minBytes;
  }
}

export function crc32Init(): number {
  return 0xffffffff;
}

export function crc32Update(crc: number, bytes: Uint8Array): number {
  let c = crc >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return c >>> 0;
}

export function crc32Final(crc: number): number {
  return (crc ^ 0xffffffff) >>> 0;
}

function crc32UpdateSpaces(crc: number, count: number): number {
  let c = crc >>> 0;
  let remaining = count;
  while (remaining >= ONE_MB) {
    c = crc32Update(c, REUSABLE_SPACE_MB);
    remaining -= ONE_MB;
  }
  if (remaining > 0) {
    c = crc32Update(c, REUSABLE_SPACE_MB.subarray(0, remaining));
  }
  return c >>> 0;
}

/**
 * Returns Blob-compatible Uint8Array chunks totaling `length` space bytes (0x20),
 * reusing a single 1 MB buffer so even 150 MB allocates ~1 MB RAM.
 */
export function createSpaceChunks(length: number): BlobPart[] {
  const parts: BlobPart[] = [];
  let remaining = length;
  while (remaining >= ONE_MB) {
    parts.push(REUSABLE_SPACE_MB);
    remaining -= ONE_MB;
  }
  if (remaining > 0) {
    parts.push(REUSABLE_SPACE_MB.subarray(0, remaining));
  }
  return parts;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function parseTargetSizeBytes(value: number, unit: SizeUnit): number {
  return Math.round(value * (unit === 'MB' ? ONE_MB : 1024));
}

export function validateTargetSize(
  enabled: boolean,
  valueStr: string,
  unit: SizeUnit
): { bytes: number | null; error: string | null } {
  if (!enabled) {
    return { bytes: null, error: null };
  }
  const trimmed = valueStr.trim();
  if (!trimmed) {
    return { bytes: null, error: 'Please enter a target file size.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return { bytes: null, error: 'Target file size must be a positive number.' };
  }
  const bytes = parseTargetSizeBytes(num, unit);
  if (bytes <= 0) {
    return { bytes: null, error: 'Target file size must be at least 1 byte.' };
  }
  if (bytes > MAX_FILE_SIZE_BYTES) {
    return {
      bytes: null,
      error: `File size exceeds the maximum limit of ${MAX_FILE_SIZE_MB} MB (${MAX_FILE_SIZE_BYTES.toLocaleString()} bytes).`,
    };
  }
  return { bytes, error: null };
}

function writeUint32BE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = (val >>> 24) & 0xff;
  buf[offset + 1] = (val >>> 16) & 0xff;
  buf[offset + 2] = (val >>> 8) & 0xff;
  buf[offset + 3] = val & 0xff;
}

function writeUint32LE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = (val >>> 16) & 0xff;
  buf[offset + 3] = (val >>> 24) & 0xff;
}

function writeUint16LE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
}

function readUint32LE(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset] |
      (buf[offset + 1] << 8) |
      (buf[offset + 2] << 16) |
      (buf[offset + 3] << 24)) >>>
    0
  );
}

function readUint16LE(buf: Uint8Array, offset: number): number {
  return buf[offset] | (buf[offset + 1] << 8);
}

function copyBytes(src: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(src.byteLength));
  out.set(src);
  return out;
}

/**
 * Pads a valid PNG image to exact `targetBytes` by inserting a valid `tEXt` chunk before `IEND`.
 */
export function padPngToExactSize(basePng: Uint8Array, targetBytes: number): Blob {
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (basePng.length < 24 || pngSig.some((b, i) => basePng[i] !== b)) {
    throw new Error('Invalid PNG binary data.');
  }
  if (targetBytes < basePng.length) {
    throw new MinSizeError(basePng.length, 'PNG image');
  }
  if (targetBytes === basePng.length) {
    return new Blob([copyBytes(basePng)], { type: 'image/png' });
  }

  const diff = targetBytes - basePng.length;
  // Minimum tEXt chunk overhead: 4(len) + 4("tEXt") + 2("p\0") + 4(crc) = 14 bytes
  if (diff < 14) {
    if (diff < 12) {
      throw new MinSizeError(basePng.length + 14, 'PNG image');
    }
    // 12 or 13 bytes: insert an ancillary private chunk `pAdD` with 0 or 1 byte payload
    const payloadLen = diff - 12;
    const chunkType = textEncoder.encode('pAdD');
    const header = new Uint8Array(8 + payloadLen);
    writeUint32BE(header, 0, payloadLen);
    header.set(chunkType, 4);
    if (payloadLen > 0) header[8] = SPACE_BYTE;
    const crc = crc32Final(crc32Update(crc32Init(), header.subarray(4)));
    const crcBytes = new Uint8Array(4);
    writeUint32BE(crcBytes, 0, crc);
    const prefix = copyBytes(basePng.subarray(0, basePng.length - 12));
    const iend = copyBytes(basePng.subarray(basePng.length - 12));
    return new Blob([prefix, header, crcBytes, iend], { type: 'image/png' });
  }

  const padLen = diff - 14;
  const dataLen = 2 + padLen; // "p\0" + padLen spaces
  const header = new Uint8Array(10); // 4(len) + 4("tEXt") + 2("p\0")
  writeUint32BE(header, 0, dataLen);
  header[4] = 0x74; // t
  header[5] = 0x45; // E
  header[6] = 0x58; // X
  header[7] = 0x74; // t
  header[8] = 0x70; // p
  header[9] = 0x00; // \0

  let crc = crc32Init();
  crc = crc32Update(crc, header.subarray(4));
  crc = crc32UpdateSpaces(crc, padLen);
  const crcBytes = new Uint8Array(4);
  writeUint32BE(crcBytes, 0, crc32Final(crc));

  const prefix = copyBytes(basePng.subarray(0, basePng.length - 12));
  const iend = copyBytes(basePng.subarray(basePng.length - 12));
  return new Blob([prefix, header, ...createSpaceChunks(padLen), crcBytes, iend], {
    type: 'image/png',
  });
}

/**
 * Pads a valid JPEG image to exact `targetBytes` by inserting valid `COM` (0xFFFE) segments after SOI.
 */
export function padJpegToExactSize(baseJpeg: Uint8Array, targetBytes: number): Blob {
  if (baseJpeg.length < 4 || baseJpeg[0] !== 0xff || baseJpeg[1] !== 0xd8) {
    throw new Error('Invalid JPEG binary data.');
  }
  if (targetBytes < baseJpeg.length) {
    throw new MinSizeError(baseJpeg.length, 'JPEG image');
  }
  if (targetBytes === baseJpeg.length) {
    return new Blob([copyBytes(baseJpeg)], { type: 'image/jpeg' });
  }

  const diff = targetBytes - baseJpeg.length;
  if (diff < 4) {
    throw new MinSizeError(baseJpeg.length + 4, 'JPEG image');
  }

  const MAX_SEG_TOTAL = 65537; // 2(marker) + 2(len) + 65533(payload)
  const parts: BlobPart[] = [copyBytes(baseJpeg.subarray(0, 2))];

  let remaining = diff;
  while (remaining > MAX_SEG_TOTAL) {
    // Ensure we never leave a remainder of 1..3 bytes (below min COM segment size of 4)
    if (remaining - MAX_SEG_TOTAL < 4) {
      const segTotal = remaining - 4;
      const segLenField = segTotal - 2;
      const seg = new Uint8Array(segTotal);
      seg[0] = 0xff;
      seg[1] = 0xfe;
      seg[2] = (segLenField >>> 8) & 0xff;
      seg[3] = segLenField & 0xff;
      seg.fill(SPACE_BYTE, 4);
      parts.push(seg);
      remaining -= segTotal;
      break;
    }
    parts.push(REUSABLE_JPEG_COM_FULL);
    remaining -= MAX_SEG_TOTAL;
  }

  if (remaining > 0) {
    if (remaining === MAX_SEG_TOTAL) {
      parts.push(REUSABLE_JPEG_COM_FULL);
    } else {
      const segLenField = remaining - 2;
      const seg = new Uint8Array(remaining);
      seg[0] = 0xff;
      seg[1] = 0xfe;
      seg[2] = (segLenField >>> 8) & 0xff;
      seg[3] = segLenField & 0xff;
      seg.fill(SPACE_BYTE, 4);
      parts.push(seg);
    }
  }

  parts.push(copyBytes(baseJpeg.subarray(2)));
  return new Blob(parts, { type: 'image/jpeg' });
}

/**
 * Pads a valid WebP image to exact `targetBytes` using a VP8X header + XMP metadata chunk.
 */
export function padWebpToExactSize(
  baseWebp: Uint8Array,
  width: number,
  height: number,
  targetBytes: number
): Blob {
  if (
    baseWebp.length < 20 ||
    textDecoder.decode(baseWebp.subarray(0, 4)) !== 'RIFF' ||
    textDecoder.decode(baseWebp.subarray(8, 12)) !== 'WEBP'
  ) {
    throw new Error('Invalid WebP binary data.');
  }

  // Ensure target byte count matches WebP size check
  if (targetBytes < baseWebp.length) {
    throw new MinSizeError(baseWebp.length, 'WebP image');
  }
  if (targetBytes === baseWebp.length) {
    return new Blob([copyBytes(baseWebp)], { type: 'image/webp' });
  }
  if (targetBytes % 2 !== 0) {
    throw new Error('WebP target file size must be an even number of bytes.');
  }

  const firstFourCC = textDecoder.decode(baseWebp.subarray(12, 16));
  const firstChunkSize = readUint32LE(baseWebp, 16);
  const hasVp8x = firstFourCC === 'VP8X';

  let vp8xChunk: Uint8Array<ArrayBuffer>;
  let bodyChunks: Uint8Array<ArrayBuffer>;

  if (hasVp8x) {
    vp8xChunk = copyBytes(baseWebp.subarray(12, 30));
    vp8xChunk[8] |= 0x04; // Set XMP flag
    bodyChunks = copyBytes(baseWebp.subarray(30));
  } else {
    let hasAlpha = false;
    if (firstFourCC === 'VP8L' && firstChunkSize >= 5 && baseWebp[20] === 0x2f) {
      // VP8L bitstream header: bit 4 of byte 4 (offset 24) indicates alpha
      hasAlpha = (baseWebp[24] & 0x10) !== 0;
    }
    vp8xChunk = new Uint8Array(new ArrayBuffer(18));
    vp8xChunk.set(textEncoder.encode('VP8X'), 0);
    writeUint32LE(vp8xChunk, 4, 10);
    vp8xChunk[8] = 0x04 | (hasAlpha ? 0x10 : 0x00);
    const wMinus = width - 1;
    const hMinus = height - 1;
    vp8xChunk[12] = wMinus & 0xff;
    vp8xChunk[13] = (wMinus >>> 8) & 0xff;
    vp8xChunk[14] = (wMinus >>> 16) & 0xff;
    vp8xChunk[15] = hMinus & 0xff;
    vp8xChunk[16] = (hMinus >>> 8) & 0xff;
    vp8xChunk[17] = (hMinus >>> 16) & 0xff;

    const rawBody = baseWebp.subarray(12);
    if (rawBody.length % 2 === 1) {
      const padded = new Uint8Array(new ArrayBuffer(rawBody.length + 1));
      padded.set(rawBody);
      bodyChunks = padded;
    } else {
      bodyChunks = copyBytes(rawBody);
    }
  }

  // Ensure bodyChunks ends on an even boundary before appending XMP chunk
  if (bodyChunks.length % 2 === 1) {
    const padded = new Uint8Array(new ArrayBuffer(bodyChunks.length + 1));
    padded.set(bodyChunks);
    bodyChunks = padded;
  }

  const baseExtendedLen = 12 + vp8xChunk.length + bodyChunks.length;
  const xmpMinTotal = 16; // 8(header) + 8("<!-- -->")
  if (targetBytes < baseExtendedLen + xmpMinTotal) {
    throw new MinSizeError(baseExtendedLen + xmpMinTotal, 'WebP image');
  }

  const xmpTotal = targetBytes - baseExtendedLen;
  const xmpPayloadLen = xmpTotal - 8; // targetBytes is even and baseExtendedLen is even
  const xmpPrefix = new Uint8Array(12); // "XMP " + uint32LE(len) + "<!--"
  xmpPrefix.set(textEncoder.encode('XMP '), 0);
  writeUint32LE(xmpPrefix, 4, xmpPayloadLen);
  xmpPrefix.set(textEncoder.encode('<!--'), 8);
  const xmpSuffix = textEncoder.encode('-->');
  const spaceLen = xmpPayloadLen - 7; // minus "<!--" (4) and "-->" (3)

  const riffHeader = new Uint8Array(12);
  riffHeader.set(textEncoder.encode('RIFF'), 0);
  writeUint32LE(riffHeader, 4, targetBytes - 8);
  riffHeader.set(textEncoder.encode('WEBP'), 8);

  return new Blob(
    [riffHeader, vp8xChunk, bodyChunks, xmpPrefix, ...createSpaceChunks(spaceLen), xmpSuffix],
    { type: 'image/webp' }
  );
}

/**
 * Pads an SVG string to exact `targetBytes` by inserting an XML comment before `</svg>`.
 */
export function padSvgToExactSize(svgString: string, targetBytes: number): Blob {
  const baseBytes = textEncoder.encode(svgString);
  if (targetBytes < baseBytes.length) {
    throw new MinSizeError(baseBytes.length, 'SVG image');
  }
  if (targetBytes === baseBytes.length) {
    return new Blob([copyBytes(baseBytes)], { type: 'image/svg+xml' });
  }
  const diff = targetBytes - baseBytes.length;
  // Minimum comment: "<!---->" = 7 bytes
  if (diff < 7) {
    throw new MinSizeError(baseBytes.length + 7, 'SVG image');
  }
  const closingIdx = svgString.lastIndexOf('</svg>');
  if (closingIdx === -1) {
    throw new Error('Invalid SVG markup: missing </svg> closing tag.');
  }
  const before = textEncoder.encode(svgString.slice(0, closingIdx));
  const after = textEncoder.encode(svgString.slice(closingIdx));
  const openComment = textEncoder.encode('<!--');
  const closeComment = textEncoder.encode('-->');
  const spaceLen = diff - 7;
  return new Blob([before, openComment, ...createSpaceChunks(spaceLen), closeComment, after], {
    type: 'image/svg+xml',
  });
}

/**
 * Pads a classic-xref PDF (`pdfDoc.save({ useObjectStreams: false })`) to exact `targetBytes`
 * using a valid ISO 32000 incremental update containing an uncompressed stream object.
 */
export function padPdfToExactSize(basePdf: Uint8Array, targetBytes: number): Blob {
  if (basePdf.length < 32 || textDecoder.decode(basePdf.subarray(0, 5)) !== '%PDF-') {
    throw new Error('Invalid PDF binary data.');
  }
  if (targetBytes < basePdf.length) {
    throw new MinSizeError(basePdf.length, 'PDF document');
  }
  if (targetBytes === basePdf.length) {
    return new Blob([copyBytes(basePdf)], { type: 'application/pdf' });
  }

  const tailStart = Math.max(0, basePdf.length - 4096);
  const tailText = textDecoder.decode(basePdf.subarray(tailStart));

  const startXrefMatches = [...tailText.matchAll(/startxref\s+(\d+)/g)];
  const trailerMatches = [...tailText.matchAll(/trailer\s*<<([\s\S]*?)>>/g)];
  if (startXrefMatches.length === 0 || trailerMatches.length === 0) {
    throw new Error(
      'Unable to parse PDF classic xref/trailer. Ensure PDF is saved with useObjectStreams: false.'
    );
  }
  const prevStartXref = Number(startXrefMatches[startXrefMatches.length - 1][1]);
  const trailerDict = trailerMatches[trailerMatches.length - 1][1];

  const sizeMatch = trailerDict.match(/\/Size\s+(\d+)/);
  const rootMatch = trailerDict.match(/\/Root\s+(\d+\s+\d+\s+R)/);
  if (!sizeMatch || !rootMatch) {
    throw new Error('PDF trailer is missing /Size or /Root entry.');
  }
  const prevSize = Number(sizeMatch[1]);
  const rootRef = rootMatch[1];
  const newObjId = prevSize;
  const newSize = prevSize + 1;

  const needsLeadingNewline = basePdf[basePdf.length - 1] !== 0x0a;
  const objOffset = basePdf.length + (needsLeadingNewline ? 1 : 0);
  const objOffsetStr = String(objOffset).padStart(10, '0');

  const buildUpdateStrings = (padLen: number) => {
    const prefix = `${needsLeadingNewline ? '\n' : ''}${newObjId} 0 obj\n<< /Length ${padLen} >>\nstream\n`;
    const xrefOffset = basePdf.length + prefix.length + padLen + '\nendstream\nendobj\n'.length;
    const suffix =
      `\nendstream\nendobj\n` +
      `xref\n` +
      `0 1\n` +
      `0000000000 65535 f \n` +
      `${newObjId} 1\n` +
      `${objOffsetStr} 00000 n \n` +
      `trailer\n` +
      `<< /Size ${newSize} /Root ${rootRef} /Prev ${prevStartXref} >>\n` +
      `startxref\n` +
      `${xrefOffset}\n` +
      `%%EOF\n`;
    return { prefix, suffix };
  };

  // Compute minimum overhead with padLen = 0
  const minUpdate = buildUpdateStrings(0);
  const minTotal = basePdf.length + minUpdate.prefix.length + minUpdate.suffix.length;
  if (targetBytes < minTotal) {
    throw new MinSizeError(minTotal, 'PDF document');
  }

  // Fixed-point solve for exact padLen (handles digit-length changes in /Length and xrefOffset)
  let padLen = targetBytes - minTotal;
  let finalPrefix = '';
  let finalSuffix = '';
  for (let i = 0; i < 8; i++) {
    const candidate = buildUpdateStrings(padLen);
    const total = basePdf.length + candidate.prefix.length + padLen + candidate.suffix.length;
    finalPrefix = candidate.prefix;
    finalSuffix = candidate.suffix;
    if (total === targetBytes) break;
    padLen += targetBytes - total;
  }

  if (padLen < 0) {
    throw new MinSizeError(minTotal, 'PDF document');
  }

  // Verify exact length match
  const finalTotal = basePdf.length + finalPrefix.length + padLen + finalSuffix.length;
  if (finalTotal !== targetBytes) {
    // Adjust with comment line right before final %%EOF if digit width oscillates by 1 byte
    const adjust = targetBytes - finalTotal;
    if (adjust > 0) {
      const comment = `%${' '.repeat(Math.max(0, adjust - 2))}\n`;
      if (comment.length === adjust) {
        finalSuffix = finalSuffix.replace('%%EOF\n', `${comment}%%EOF\n`);
      }
    }
  }

  const verifyTotal = basePdf.length + finalPrefix.length + padLen + finalSuffix.length;
  if (verifyTotal !== targetBytes) {
    throw new MinSizeError(minTotal + 2, 'PDF document');
  }

  return new Blob(
    [
      copyBytes(basePdf),
      textEncoder.encode(finalPrefix),
      ...createSpaceChunks(padLen),
      textEncoder.encode(finalSuffix),
    ],
    { type: 'application/pdf' }
  );
}

function findZipEocdOffset(buf: Uint8Array): number {
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (
      buf[i] === 0x50 &&
      buf[i + 1] === 0x4b &&
      buf[i + 2] === 0x05 &&
      buf[i + 3] === 0x06
    ) {
      return i;
    }
  }
  return -1;
}

/**
 * Pads an OpenXML ZIP container (`.xlsx` or `.docx`) to exact `targetBytes`
 * by adding `[Content_Types].xml` support for `.bin` and injecting an uncompressed (STORE)
 * entry `docProps/padding.bin` using chunked 1 MB buffer reuse.
 */
export async function padZipOpenXmlToExactSize(
  baseZipBytes: Uint8Array,
  targetBytes: number,
  mimeType: string,
  formatLabel: string
): Promise<Blob> {
  if (targetBytes < baseZipBytes.length) {
    throw new MinSizeError(baseZipBytes.length, formatLabel);
  }
  if (targetBytes === baseZipBytes.length) {
    return new Blob([copyBytes(baseZipBytes)], { type: mimeType });
  }

  // Register `.bin` extension in `[Content_Types].xml` so Office apps accept `docProps/padding.bin`
  let preparedZip = baseZipBytes;
  const zip = await JSZip.loadAsync(baseZipBytes);
  const ctFile = zip.file('[Content_Types].xml');
  if (ctFile) {
    const ctXml = await ctFile.async('string');
    if (!ctXml.includes('Extension="bin"')) {
      const updatedXml = ctXml.replace(
        '</Types>',
        '<Default Extension="bin" ContentType="application/octet-stream"/></Types>'
      );
      zip.file('[Content_Types].xml', updatedXml);
      const regenerated = await zip.generateAsync({
        type: 'uint8array',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });
      if (regenerated.length <= targetBytes) {
        preparedZip = regenerated;
      }
    }
  }

  const eocdOffset = findZipEocdOffset(preparedZip);
  if (eocdOffset === -1) {
    throw new Error(`Invalid ${formatLabel} archive: missing EOCD signature.`);
  }

  const diff = targetBytes - preparedZip.length;
  if (diff === 0) {
    return new Blob([copyBytes(preparedZip)], { type: mimeType });
  }

  const diskEntries = readUint16LE(preparedZip, eocdOffset + 8);
  const totalEntries = readUint16LE(preparedZip, eocdOffset + 10);
  const cdSize = readUint32LE(preparedZip, eocdOffset + 12);
  const cdOffset = readUint32LE(preparedZip, eocdOffset + 16);
  const origCommentLen = readUint16LE(preparedZip, eocdOffset + 20);

  const entryName = textEncoder.encode('docProps/padding.bin'); // 20 bytes
  const localHeaderLen = 30 + entryName.length; // 50
  const cdHeaderLen = 46 + entryName.length; // 66
  const fixedEntryOverhead = localHeaderLen + cdHeaderLen; // 116

  // If diff is tiny (< 116 bytes), pad using the valid ZIP EOCD archive comment field
  if (diff < fixedEntryOverhead) {
    if (origCommentLen + diff > 65535) {
      throw new MinSizeError(preparedZip.length + fixedEntryOverhead, formatLabel);
    }
    const newEocd = copyBytes(preparedZip.subarray(0, eocdOffset + 22 + origCommentLen));
    writeUint16LE(newEocd, eocdOffset + 20, origCommentLen + diff);
    return new Blob([newEocd, ...createSpaceChunks(diff)], { type: mimeType });
  }

  const padLen = diff - fixedEntryOverhead;
  const crc = crc32Final(crc32UpdateSpaces(crc32Init(), padLen));

  // Local File Header for `docProps/padding.bin` (STORE method = 0)
  const localHeader = new Uint8Array(localHeaderLen);
  writeUint32LE(localHeader, 0, 0x04034b50); // signature
  writeUint16LE(localHeader, 4, 20); // version needed
  writeUint16LE(localHeader, 6, 0); // general flags
  writeUint16LE(localHeader, 8, 0); // compression method: STORE
  writeUint16LE(localHeader, 10, 0); // mod time
  writeUint16LE(localHeader, 12, 0x5421); // mod date
  writeUint32LE(localHeader, 14, crc);
  writeUint32LE(localHeader, 18, padLen); // compressed size
  writeUint32LE(localHeader, 22, padLen); // uncompressed size
  writeUint16LE(localHeader, 26, entryName.length);
  writeUint16LE(localHeader, 28, 0); // extra len
  localHeader.set(entryName, 30);

  // Central Directory Header pointing to `localHeaderOffset = cdOffset`
  const cdHeader = new Uint8Array(cdHeaderLen);
  writeUint32LE(cdHeader, 0, 0x02014b50); // signature
  writeUint16LE(cdHeader, 4, 20); // version made by
  writeUint16LE(cdHeader, 6, 20); // version needed
  writeUint16LE(cdHeader, 8, 0); // flags
  writeUint16LE(cdHeader, 10, 0); // method: STORE
  writeUint16LE(cdHeader, 12, 0); // mod time
  writeUint16LE(cdHeader, 14, 0x5421); // mod date
  writeUint32LE(cdHeader, 16, crc);
  writeUint32LE(cdHeader, 20, padLen);
  writeUint32LE(cdHeader, 24, padLen);
  writeUint16LE(cdHeader, 28, entryName.length);
  writeUint16LE(cdHeader, 30, 0); // extra len
  writeUint16LE(cdHeader, 32, 0); // comment len
  writeUint16LE(cdHeader, 34, 0); // disk number start
  writeUint16LE(cdHeader, 36, 0); // internal attr
  writeUint32LE(cdHeader, 38, 0); // external attr
  writeUint32LE(cdHeader, 42, cdOffset); // local header offset
  cdHeader.set(entryName, 46);

  // Updated EOCD
  const newEocd = new Uint8Array(22 + origCommentLen);
  writeUint32LE(newEocd, 0, 0x06054b50);
  writeUint16LE(newEocd, 4, 0);
  writeUint16LE(newEocd, 6, 0);
  writeUint16LE(newEocd, 8, diskEntries + 1);
  writeUint16LE(newEocd, 10, totalEntries + 1);
  writeUint32LE(newEocd, 12, cdSize + cdHeaderLen);
  writeUint32LE(newEocd, 16, cdOffset + localHeaderLen + padLen);
  writeUint16LE(newEocd, 20, origCommentLen);
  if (origCommentLen > 0) {
    newEocd.set(preparedZip.subarray(eocdOffset + 22, eocdOffset + 22 + origCommentLen), 22);
  }

  const fileDataPrefix = copyBytes(preparedZip.subarray(0, cdOffset));
  const origCd = copyBytes(preparedZip.subarray(cdOffset, cdOffset + cdSize));

  return new Blob(
    [fileDataPrefix, localHeader, ...createSpaceChunks(padLen), origCd, cdHeader, newEocd],
    { type: mimeType }
  );
}
