import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { MAX_FILE_SIZE_BYTES } from '../constants';
import {
  MinSizeError,
  padJpegToExactSize,
  padPdfToExactSize,
  padPngToExactSize,
  padSvgToExactSize,
  padWebpToExactSize,
  padZipOpenXmlToExactSize,
  validateTargetSize,
} from '../utils/bytePadding';

// Minimal valid 1x1 PNG binary
const MINIMAL_PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
  0x42, 0x60, 0x82,
]);

// Minimal valid JPEG SOI + EOI structure
const MINIMAL_JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x02, 0xff, 0xd9]);

// Minimal valid 1x1 lossless WebP (VP8L)
const MINIMAL_WEBP = Uint8Array.from([
  0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c,
  0x0e, 0x00, 0x00, 0x00, 0x2f, 0x00, 0x00, 0x00, 0x00, 0x07, 0x50, 0x8d, 0x11, 0x88, 0x88, 0x88,
  0xfe, 0x07,
]);

describe('Target Size Validation & Exact Byte Padding', () => {
  it('enforces the 150 MB ceiling strictly', () => {
    expect(validateTargetSize(true, '150', 'MB')).toEqual({
      bytes: MAX_FILE_SIZE_BYTES,
      error: null,
    });
    expect(validateTargetSize(true, '150.01', 'MB').error).toContain('150 MB');
    expect(validateTargetSize(true, '151', 'MB').error).toContain('150 MB');
    expect(validateTargetSize(true, '0', 'KB').error).not.toBeNull();
    expect(validateTargetSize(true, '-5', 'MB').error).not.toBeNull();
    expect(validateTargetSize(true, 'abc', 'MB').error).not.toBeNull();
    expect(validateTargetSize(false, '999', 'MB')).toEqual({ bytes: null, error: null });
  });

  it('pads PNG, JPEG, WebP, and SVG to exact target bytes including 150 MB PNG', () => {
    const png50k = padPngToExactSize(MINIMAL_PNG, 50 * 1024);
    expect(png50k.size).toBe(50 * 1024);

    const png150m = padPngToExactSize(MINIMAL_PNG, MAX_FILE_SIZE_BYTES);
    expect(png150m.size).toBe(MAX_FILE_SIZE_BYTES);

    const jpeg200k = padJpegToExactSize(MINIMAL_JPEG, 200 * 1024);
    expect(jpeg200k.size).toBe(200 * 1024);

    // Boundary where remainder after full 65537-byte segment would be < 4 bytes
    const awkwardJpegSize = MINIMAL_JPEG.length + 65537 + 2;
    expect(padJpegToExactSize(MINIMAL_JPEG, awkwardJpegSize).size).toBe(awkwardJpegSize);

    const webp100k = padWebpToExactSize(MINIMAL_WEBP, 1, 1, 100 * 1024);
    expect(webp100k.size).toBe(100 * 1024);

    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>';
    expect(padSvgToExactSize(svg, 4096).size).toBe(4096);
  });

  it('pads PDF via incremental update and remains readable by pdf-lib', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([200, 200]);
    const basePdf = await doc.save({ useObjectStreams: false });

    const target = 100 * 1024;
    const padded = padPdfToExactSize(basePdf, target);
    expect(padded.size).toBe(target);

    const reloaded = await PDFDocument.load(await padded.arrayBuffer());
    expect(reloaded.getPageCount()).toBe(1);

    // 150 MB exact size check
    const huge = padPdfToExactSize(basePdf, MAX_FILE_SIZE_BYTES);
    expect(huge.size).toBe(MAX_FILE_SIZE_BYTES);
  });

  it('pads OpenXML ZIP to exact size and remains valid in JSZip', async () => {
    const zip = new JSZip();
    zip.file(
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>'
    );
    zip.file('hello.txt', 'hello world');
    const base = await zip.generateAsync({ type: 'uint8array' });

    const target = 256 * 1024;
    const padded = await padZipOpenXmlToExactSize(
      base,
      target,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'DOCX'
    );
    expect(padded.size).toBe(target);

    const reloaded = await JSZip.loadAsync(await padded.arrayBuffer());
    expect(reloaded.file('docProps/padding.bin')).not.toBeNull();
    expect(await reloaded.file('hello.txt')?.async('string')).toBe('hello world');

    // Tiny diff (< 116 bytes) uses ZIP archive comment
    const tiny = await padZipOpenXmlToExactSize(
      base,
      base.length + 300,
      'application/octet-stream',
      'ZIP'
    );
    expect(tiny.size).toBe(base.length + 300);
  });

  it('throws MinSizeError when target is smaller than minimum valid binary size', () => {
    expect(() => padPngToExactSize(MINIMAL_PNG, 10)).toThrow(MinSizeError);
    expect(() => padJpegToExactSize(MINIMAL_JPEG, 2)).toThrow(MinSizeError);
    expect(() => padSvgToExactSize('<svg></svg>', 5)).toThrow(MinSizeError);
  });
});
