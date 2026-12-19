import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  generateMockExcel,
  generateMockPdf,
  generateMockWord,
  setCachedSarabunFont,
  validateFileConfig,
} from '../utils/fileGenerator';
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
});
