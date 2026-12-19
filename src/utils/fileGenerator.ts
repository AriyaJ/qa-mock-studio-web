import { Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from 'docx';
import ExcelJS from 'exceljs';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';
import {
  MAX_PAGES,
  MAX_ROWS,
  MAX_SHEETS,
  MIN_PAGES,
  MIN_ROWS,
  MIN_SHEETS,
} from '../constants';
import { FileGeneratorConfig, GeneratedRecord } from '../types';
import { padPdfToExactSize, padZipOpenXmlToExactSize, validateTargetSize } from './bytePadding';
import { generateRecords } from './dataGenerator';
import { createRng } from './prng';
import { generateTextWithLength } from './textLength';

let cachedSarabunFont: ArrayBuffer | null = null;

export function setCachedSarabunFont(bytes: ArrayBuffer): void {
  cachedSarabunFont = bytes;
}

async function loadSarabunFont(): Promise<ArrayBuffer> {
  if (cachedSarabunFont) {
    return cachedSarabunFont;
  }
  const resp = await fetch('/fonts/Sarabun-Regular.ttf');
  if (!resp.ok) {
    throw new Error(`Failed to load bundled Thai font Sarabun-Regular.ttf (HTTP ${resp.status}).`);
  }
  cachedSarabunFont = await resp.arrayBuffer();
  return cachedSarabunFont;
}

export function validateFileConfig(config: FileGeneratorConfig): {
  error: string | null;
  targetBytes: number | null;
} {
  if (config.fileType === 'pdf' || config.fileType === 'docx') {
    if (!Number.isInteger(config.pages) || config.pages < MIN_PAGES || config.pages > MAX_PAGES) {
      return {
        error: `Page count must be an integer between ${MIN_PAGES} and ${MAX_PAGES}.`,
        targetBytes: null,
      };
    }
  } else {
    if (!Number.isInteger(config.sheets) || config.sheets < MIN_SHEETS || config.sheets > MAX_SHEETS) {
      return {
        error: `Sheet count must be an integer between ${MIN_SHEETS} and ${MAX_SHEETS}.`,
        targetBytes: null,
      };
    }
    if (!Number.isInteger(config.rows) || config.rows < MIN_ROWS || config.rows > MAX_ROWS) {
      return {
        error: `Row count per sheet must be an integer between ${MIN_ROWS} and ${MAX_ROWS}.`,
        targetBytes: null,
      };
    }
  }

  const sizeCheck = validateTargetSize(
    config.enableTargetSize,
    config.targetSizeValue,
    config.targetSizeUnit
  );
  if (sizeCheck.error) {
    return { error: sizeCheck.error, targetBytes: null };
  }
  return { error: null, targetBytes: sizeCheck.bytes };
}

function sanitizeBaseName(name: string, fallback: string): string {
  const cleaned = name.trim().replace(/[<>:"/\\|?*]/g, '_').replace(/\.(pdf|xlsx|docx)$/i, '');
  return cleaned || fallback;
}

function wrapTextLines(
  text: string,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  fontSize: number,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  const words = text.split(' ');
  let current = '';

  const pushWrappedLongWord = (word: string) => {
    let chunk = '';
    for (const ch of Array.from(word)) {
      const next = chunk + ch;
      if (chunk && font.widthOfTextAtSize(next, fontSize) > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    current = chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        pushWrappedLongWord(word);
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildSampleRecords(
  language: FileGeneratorConfig['language'],
  count: number,
  seed: string
): GeneratedRecord[] {
  return generateRecords({
    language,
    count,
    seed,
    includePrefix: true,
    formatPhoneWithHyphen: false,
    formatIdWithHyphen: false,
    paragraphLengthMode: 'exact',
    paragraphExactLength: 140,
    paragraphMinLength: 100,
    paragraphMaxLength: 160,
    paragraphCountMode: 'codeUnits',
    paragraphCutMode: 'strict',
  });
}

export interface GeneratedFileResult {
  blob: Blob;
  filename: string;
  fileType: FileGeneratorConfig['fileType'];
  bytes: number;
  summary: string;
}

export async function generateMockPdf(
  config: FileGeneratorConfig,
  targetBytes: number | null
): Promise<GeneratedFileResult> {
  const fontBytes = await loadSarabunFont();
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  const sarabunFont = await pdfDoc.embedFont(fontBytes, { subset: false });

  const rng = createRng(`pdf-${config.language}-${config.pages}`);
  const sampleRecords = buildSampleRecords(
    config.language,
    Math.min(config.pages * (config.pdfContentMode === 'table' ? 8 : 2), 200),
    `pdf-rec-${config.language}-${config.pages}`
  );

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;

  for (let p = 0; p < config.pages; p++) {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 54;

    // Header
    const title =
      config.language === 'th'
        ? `เอกสารจำลอง QA Mock Studio — หน้า ${p + 1} / ${config.pages}`
        : `QA Mock Studio Document — Page ${p + 1} / ${config.pages}`;
    page.drawText(title, {
      x: marginX,
      y,
      size: 16,
      font: sarabunFont,
      color: rgb(0.08, 0.16, 0.32),
    });
    y -= 26;

    // Divider line
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageWidth - marginX, y },
      thickness: 1,
      color: rgb(0.8, 0.84, 0.9),
    });
    y -= 24;

    if (config.pdfContentMode === 'table') {
      const startIdx = (p * 8) % sampleRecords.length;
      page.drawText('No.  |  Full Name  |  Phone  |  Thai ID', {
        x: marginX,
        y,
        size: 11,
        font: sarabunFont,
        color: rgb(0.2, 0.25, 0.33),
      });
      y -= 20;

      for (let row = 0; row < 8 && y > 90; row++) {
        const rec = sampleRecords[(startIdx + row) % sampleRecords.length];
        const lineText = `${row + 1 + p * 8}. ${rec.fullName} | ${rec.phone} | ${rec.thaiId}`;
        for (const wrapped of wrapTextLines(lineText, sarabunFont, 11, maxWidth)) {
          page.drawText(wrapped, {
            x: marginX,
            y,
            size: 11,
            font: sarabunFont,
            color: rgb(0.1, 0.12, 0.16),
          });
          y -= 16;
        }
        const addrLines = wrapTextLines(`Address: ${rec.address}`, sarabunFont, 9.5, maxWidth);
        for (const addrLine of addrLines) {
          page.drawText(addrLine, {
            x: marginX + 12,
            y,
            size: 9.5,
            font: sarabunFont,
            color: rgb(0.35, 0.4, 0.48),
          });
          y -= 14;
        }
        y -= 10;
      }
    } else {
      const rec = sampleRecords[p % sampleRecords.length];
      const metaLines = [
        `Name: ${rec.fullName}`,
        `Phone: ${rec.phone}   |   ID: ${rec.thaiId}`,
        `Email: ${rec.email}   |   DOB: ${rec.birthDate}`,
        `Address: ${rec.address}`,
      ];
      for (const line of metaLines) {
        for (const wrapped of wrapTextLines(line, sarabunFont, 11, maxWidth)) {
          page.drawText(wrapped, {
            x: marginX,
            y,
            size: 11,
            font: sarabunFont,
            color: rgb(0.15, 0.2, 0.28),
          });
          y -= 18;
        }
      }
      y -= 12;

      for (let para = 0; para < 3 && y > 100; para++) {
        const text = generateTextWithLength({
          language: config.language,
          lengthMode: 'exact',
          exactLength: 260,
          minLength: 200,
          maxLength: 300,
          countMode: 'codeUnits',
          cutMode: 'wordSafe',
          rng,
        });
        for (const wrapped of wrapTextLines(text, sarabunFont, 11, maxWidth)) {
          if (y < 70) break;
          page.drawText(wrapped, {
            x: marginX,
            y,
            size: 11,
            font: sarabunFont,
            color: rgb(0.12, 0.14, 0.18),
          });
          y -= 18;
        }
        y -= 12;
      }
    }

    // Footer
    page.drawText(`QA Mock Studio • Synthetic Test Document • Page ${p + 1} of ${config.pages}`, {
      x: marginX,
      y: 32,
      size: 9,
      font: sarabunFont,
      color: rgb(0.45, 0.5, 0.58),
    });
  }

  // IMPORTANT: disable object streams so classic xref/trailer incremental update padding works cleanly
  const basePdf = await pdfDoc.save({ useObjectStreams: false });
  const blob =
    targetBytes !== null
      ? padPdfToExactSize(basePdf, targetBytes)
      : new Blob([new Uint8Array(basePdf)], { type: 'application/pdf' });

  const baseName = sanitizeBaseName(config.fileName, `mock-doc-${config.pages}p`);
  return {
    blob,
    filename: `${baseName}.pdf`,
    fileType: 'pdf',
    bytes: blob.size,
    summary: `PDF • ${config.pages} page(s)`,
  };
}

export async function generateMockExcel(
  config: FileGeneratorConfig,
  targetBytes: number | null
): Promise<GeneratedFileResult> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'QA Mock Studio';
  workbook.created = new Date();

  const totalRowsNeeded = config.sheets * config.rows;
  // Cap template pool for performance on huge sheets while ensuring distinct data per row
  const poolSize = Math.min(totalRowsNeeded, 500);
  const pool = buildSampleRecords(
    config.language,
    poolSize,
    `xlsx-${config.language}-${config.sheets}-${config.rows}`
  );

  for (let s = 1; s <= config.sheets; s++) {
    const sheet = workbook.addWorksheet(`Sheet ${s}`);
    sheet.columns = [
      { header: 'No', key: 'index', width: 8 },
      { header: 'Full Name', key: 'fullName', width: 28 },
      { header: 'Phone', key: 'phone', width: 16, style: { numFmt: '@' } },
      { header: 'Thai ID', key: 'thaiId', width: 18, style: { numFmt: '@' } },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Birth Date', key: 'birthDate', width: 14 },
      { header: 'Address', key: 'address', width: 48 },
      { header: 'Notes', key: 'paragraph', width: 46 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };

    for (let r = 0; r < config.rows; r++) {
      const rec = pool[((s - 1) * config.rows + r) % pool.length];
      const addedRow = sheet.addRow({
        index: r + 1,
        fullName: rec.fullName,
        phone: String(rec.phone),
        thaiId: String(rec.thaiId),
        email: rec.email,
        birthDate: rec.birthDate,
        address: rec.address,
        paragraph: rec.paragraph,
      });
      // Force Text format explicitly on phone and Thai ID cells to preserve leading zero / 13 digits
      const phoneCell = addedRow.getCell(3);
      phoneCell.value = String(rec.phone);
      phoneCell.numFmt = '@';
      const idCell = addedRow.getCell(4);
      idCell.value = String(rec.thaiId);
      idCell.numFmt = '@';
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const baseZipBytes = new Uint8Array(buffer as ArrayBuffer);
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const blob =
    targetBytes !== null
      ? await padZipOpenXmlToExactSize(baseZipBytes, targetBytes, mime, 'Excel workbook (.xlsx)')
      : new Blob([baseZipBytes], { type: mime });

  const baseName = sanitizeBaseName(config.fileName, `mock-sheet-${config.sheets}s-${config.rows}r`);
  return {
    blob,
    filename: `${baseName}.xlsx`,
    fileType: 'xlsx',
    bytes: blob.size,
    summary: `Excel (.xlsx) • ${config.sheets} sheet(s) × ${config.rows} row(s)`,
  };
}

export async function generateMockWord(
  config: FileGeneratorConfig,
  targetBytes: number | null
): Promise<GeneratedFileResult> {
  const rng = createRng(`docx-${config.language}-${config.pages}`);
  const sampleRecords = buildSampleRecords(
    config.language,
    Math.min(config.pages, 200),
    `docx-rec-${config.language}-${config.pages}`
  );

  const children: Paragraph[] = [];

  for (let p = 0; p < config.pages; p++) {
    const rec = sampleRecords[p % sampleRecords.length];
    const headingText =
      config.language === 'th'
        ? `หน้าที่ ${p + 1} / ${config.pages} — ข้อมูลจำลองทดสอบระบบ`
        : `Page ${p + 1} / ${config.pages} — QA Mock Studio Document`;

    children.push(
      new Paragraph({
        text: headingText,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
      })
    );

    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: 'Name: ', bold: true }),
          new TextRun({ text: rec.fullName }),
        ],
        spacing: { after: 80 },
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Phone: ', bold: true }),
          new TextRun({ text: `${rec.phone}   ` }),
          new TextRun({ text: 'Thai ID: ', bold: true }),
          new TextRun({ text: rec.thaiId }),
        ],
        spacing: { after: 80 },
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Email: ', bold: true }),
          new TextRun({ text: `${rec.email}   ` }),
          new TextRun({ text: 'Birth Date: ', bold: true }),
          new TextRun({ text: rec.birthDate }),
        ],
        spacing: { after: 80 },
      }),
      new Paragraph({
        children: [
          new TextRun({ text: 'Address: ', bold: true }),
          new TextRun({ text: rec.address }),
        ],
        spacing: { after: 180 },
      })
    );

    for (let k = 0; k < 2; k++) {
      const bodyText = generateTextWithLength({
        language: config.language,
        lengthMode: 'exact',
        exactLength: 220,
        minLength: 180,
        maxLength: 260,
        countMode: 'codeUnits',
        cutMode: 'wordSafe',
        rng,
      });
      children.push(
        new Paragraph({
          text: bodyText,
          spacing: { after: 160 },
        })
      );
    }

    // Explicit page break between pages so exact count is (pages - 1)
    if (p < config.pages - 1) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
  }

  const doc = new Document({
    creator: 'QA Mock Studio',
    title: sanitizeBaseName(config.fileName, 'QA Mock Document'),
    sections: [
      {
        children,
      },
    ],
  });

  const rawBlob = await Packer.toBlob(doc);
  const baseZipBytes = new Uint8Array(await rawBlob.arrayBuffer());
  const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const blob =
    targetBytes !== null
      ? await padZipOpenXmlToExactSize(baseZipBytes, targetBytes, mime, 'Word document (.docx)')
      : new Blob([new Uint8Array(baseZipBytes)], { type: mime });

  const baseName = sanitizeBaseName(config.fileName, `mock-doc-${config.pages}p`);
  return {
    blob,
    filename: `${baseName}.docx`,
    fileType: 'docx',
    bytes: blob.size,
    summary: `Word (.docx) • ${config.pages} page(s)`,
  };
}

export async function generateMockFile(
  config: FileGeneratorConfig
): Promise<GeneratedFileResult> {
  const { error, targetBytes } = validateFileConfig(config);
  if (error) {
    throw new Error(error);
  }
  if (config.fileType === 'pdf') {
    return generateMockPdf(config, targetBytes);
  }
  if (config.fileType === 'xlsx') {
    return generateMockExcel(config, targetBytes);
  }
  return generateMockWord(config, targetBytes);
}
