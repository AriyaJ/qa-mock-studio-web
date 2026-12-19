import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber } from 'pdf-lib';
import {
  generateMockExcel,
  generateMockPdf,
  generateMockWord,
  setCachedSarabunFont,
  validateFileConfig,
  wrapTextLines,
} from '../utils/fileGenerator';
import { splitGraphemes } from '../utils/textLength';
import { validateThaiId } from '../utils/thaiId';

const fontPath = path.resolve(process.cwd(), 'public/fonts/Sarabun-Regular.ttf');
const fontBuf = fs.readFileSync(fontPath);
setCachedSarabunFont(fontBuf.buffer.slice(fontBuf.byteOffset, fontBuf.byteOffset + fontBuf.byteLength));

describe('Document Generators (PDF / Excel / Word)', () => {
  it('validates file limits including 150 MB ceiling and page/sheet/row bounds', () => {
    expect(
      validateFileConfig({
        fileType: 'pdf',
        language: 'th',
        fileName: 'test',
        pages: 0,
        pdfContentMode: 'paragraphs',
        sheets: 1,
        rows: 10,
        enableTargetSize: false,
        targetSizeValue: '1',
        targetSizeUnit: 'MB',
      }).error
    ).not.toBeNull();

    expect(
      validateFileConfig({
        fileType: 'pdf',
        language: 'th',
        fileName: 'test',
        pages: 1,
        pdfContentMode: 'paragraphs',
        sheets: 1,
        rows: 10,
        enableTargetSize: true,
        targetSizeValue: '151',
        targetSizeUnit: 'MB',
      }).error
    ).toContain('150 MB');
  });

  it('generates valid Thai PDF with exact page count and exact target size', async () => {
    const targetBytes = 500 * 1024;
    const res = await generateMockPdf(
      {
        fileType: 'pdf',
        language: 'th',
        fileName: 'thai-sample',
        pages: 3,
        pdfContentMode: 'paragraphs',
        sheets: 1,
        rows: 10,
        enableTargetSize: true,
        targetSizeValue: '500',
        targetSizeUnit: 'KB',
      },
      targetBytes
    );
    expect(res.filename).toBe('thai-sample.pdf');
    expect(res.bytes).toBe(targetBytes);

    const loaded = await PDFDocument.load(await res.blob.arrayBuffer());
    expect(loaded.getPageCount()).toBe(3);
  });

  it('generates valid Excel (.xlsx) preserving leading zero phone & 13-digit Thai ID', async () => {
    const targetBytes = 300 * 1024;
    const res = await generateMockExcel(
      {
        fileType: 'xlsx',
        language: 'th',
        fileName: 'thai-users',
        pages: 1,
        pdfContentMode: 'paragraphs',
        sheets: 2,
        rows: 10,
        enableTargetSize: true,
        targetSizeValue: '300',
        targetSizeUnit: 'KB',
      },
      targetBytes
    );
    expect(res.filename).toBe('thai-users.xlsx');
    expect(res.bytes).toBe(targetBytes);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await res.blob.arrayBuffer());
    expect(wb.worksheets).toHaveLength(2);

    for (const ws of wb.worksheets) {
      expect(ws.rowCount).toBe(11); // 1 header + 10 data rows
      for (let r = 2; r <= 11; r++) {
        const phone = ws.getRow(r).getCell(3).value;
        const thaiId = ws.getRow(r).getCell(4).value;
        expect(typeof phone).toBe('string');
        expect(String(phone)).toMatch(/^0[689]\d{8}$/);
        expect(typeof thaiId).toBe('string');
        expect(validateThaiId(String(thaiId))).toBe(true);
      }
    }
  });

  it('generates valid Word (.docx) with exact page breaks and exact target size', async () => {
    const targetBytes = 300 * 1024;
    const res = await generateMockWord(
      {
        fileType: 'docx',
        language: 'mixed',
        fileName: 'word-sample',
        pages: 4,
        pdfContentMode: 'paragraphs',
        sheets: 1,
        rows: 10,
        enableTargetSize: true,
        targetSizeValue: '300',
        targetSizeUnit: 'KB',
      },
      targetBytes
    );
    expect(res.filename).toBe('word-sample.docx');
    expect(res.bytes).toBe(targetBytes);

    const zip = await JSZip.loadAsync(await res.blob.arrayBuffer());
    const docXml = await zip.file('word/document.xml')?.async('string');
    expect(docXml).toBeTruthy();
    const pageBreaks = (docXml?.match(/w:type="page"/g) ?? []).length;
    expect(pageBreaks).toBe(3); // 4 pages => 3 explicit page breaks
  });

  it('maps all Sarabun GSUB glyph widths (zero-width Thai combining marks) in PDF /W table', async () => {
    const res = await generateMockPdf(
      {
        fileType: 'pdf',
        language: 'th',
        fileName: 'thai-widths',
        pages: 1,
        pdfContentMode: 'paragraphs',
        sheets: 1,
        rows: 10,
        enableTargetSize: false,
        targetSizeValue: '1',
        targetSizeUnit: 'MB',
      },
      null
    );

    const loaded = await PDFDocument.load(await res.blob.arrayBuffer());
    let cidFontDict: PDFDict | null = null;
    for (const [, obj] of loaded.context.enumerateIndirectObjects()) {
      if (obj instanceof PDFDict) {
        const subtype = obj.get(PDFName.of('Subtype'));
        if (subtype instanceof PDFName && subtype.decodeText() === 'CIDFontType2') {
          cidFontDict = obj;
          break;
        }
      }
    }

    expect(cidFontDict).not.toBeNull();
    const widthsObj = cidFontDict!.lookup(PDFName.of('W'));
    expect(widthsObj).toBeInstanceOf(PDFArray);
    const wArray = widthsObj as PDFArray;
    const startGlyph = wArray.lookup(0);
    const widthList = wArray.lookup(1);
    expect(startGlyph).toBeInstanceOf(PDFNumber);
    expect((startGlyph as PDFNumber).asNumber()).toBe(0);
    expect(widthList).toBeInstanceOf(PDFArray);
    const listArr = widthList as PDFArray;
    expect(listArr.size()).toBe(777);

    // GSUB raised/narrow Thai combining marks & split Sara Am ligatures must have width 0
    for (const glyphId of [736, 739, 750, 761, 762]) {
      const entry = listArr.lookup(glyphId);
      expect(entry).toBeInstanceOf(PDFNumber);
      expect((entry as PDFNumber).asNumber()).toBe(0);
    }
  });

  it('wraps Thai and Mixed lines cleanly on word boundaries without detaching combining marks', () => {
    const mockFont = {
      widthOfTextAtSize: (t: string, s: number) => splitGraphemes(t).length * s * 0.55,
    };
    const thaiSample =
      'ทั้งหมด เป็น ซ้ำ ต่ำ ที่อยู่ เพื่อลดความเสี่ยงของข้อบกพร่องในระบบจริงและตรวจสอบความถูกต้องของเอกสาร';
    const mixedSample =
      'Uploading documents with exact byte sizes helps teams verify server validation. ชุดข้อมูลที่สอดคล้องกันทั้งชื่อ อีเมล และที่อยู่ช่วยให้การสาธิตระบบดูเป็นธรรมชาติยิ่งขึ้น.';

    for (const sample of [thaiSample, mixedSample]) {
      const lines = wrapTextLines(sample, mockFont, 11, 180);
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines) {
        expect(line).toBe(line.trim());
        expect(line).not.toMatch(/^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/);
      }
      expect(lines.join('').replace(/\s+/g, '')).toBe(sample.replace(/\s+/g, ''));
    }
  });
});
