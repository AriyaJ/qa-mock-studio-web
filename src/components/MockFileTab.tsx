import React, { useState } from 'react';
import {
  MAX_FILE_SIZE_MB,
  MAX_PAGES,
  MAX_ROWS,
  MAX_SHEETS,
  MIN_PAGES,
  MIN_ROWS,
  MIN_SHEETS,
} from '../constants';
import {
  FileGeneratorConfig,
  FileType,
  LanguageMode,
  PdfContentMode,
  SizeUnit,
} from '../types';
import { formatBytes } from '../utils/bytePadding';
import { triggerBlobDownload } from '../utils/download';
import { generateMockFile, validateFileConfig } from '../utils/fileGenerator';

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

export const MockFileTab: React.FC = () => {
  const [fileType, setFileType] = useState<FileType>('pdf');
  const [language, setLanguage] = useState<LanguageMode>('th');
  const [fileName, setFileName] = useState('qa-mock-document');

  const [pagesRaw, setPagesRaw] = useState('3');
  const [pdfContentMode, setPdfContentMode] = useState<PdfContentMode>('paragraphs');
  const [sheetsRaw, setSheetsRaw] = useState('2');
  const [rowsRaw, setRowsRaw] = useState('20');

  const [enableTargetSize, setEnableTargetSize] = useState(false);
  const [targetSizeValue, setTargetSizeValue] = useState('1');
  const [targetSizeUnit, setTargetSizeUnit] = useState<SizeUnit>('MB');

  const [infoText, setInfoText] = useState('Ready — choose PDF, Excel (.xlsx), or Word (.docx).');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const buildConfig = (): FileGeneratorConfig => ({
    fileType,
    language,
    fileName,
    pages: parseStrictInt(pagesRaw),
    pdfContentMode,
    sheets: parseStrictInt(sheetsRaw),
    rows: parseStrictInt(rowsRaw),
    enableTargetSize,
    targetSizeValue,
    targetSizeUnit,
  });

  const applySizePreset = (val: string, unit: SizeUnit) => {
    setEnableTargetSize(true);
    setTargetSizeValue(val);
    setTargetSizeUnit(unit);
    setError(null);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setStatus(null);
    const config = buildConfig();
    const { error: valErr } = validateFileConfig(config);
    if (valErr) {
      setError(valErr);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = await generateMockFile(config);
      setInfoText(`${result.summary} • ${result.bytes.toLocaleString()} bytes (${formatBytes(result.bytes)})`);
      triggerBlobDownload(result.blob, result.filename);
      setStatus(
        `Downloaded ${result.filename} (${result.bytes.toLocaleString()} bytes / ${formatBytes(result.bytes)}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate document.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel-grid" data-testid="panel-mock-file">
      <form className="card config-card" onSubmit={handleGenerate} noValidate>
        <div className="card-header">
          <h2>Mock Document Generator (PDF / Excel / Word)</h2>
          <p>Specify page count or rows &amp; sheets, optional exact file size (max {MAX_FILE_SIZE_MB} MB), or both together.</p>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="file-type">Document Type</label>
            <select
              id="file-type"
              data-testid="file-type-select"
              value={fileType}
              onChange={(e) => {
                setFileType(e.target.value as FileType);
                setError(null);
              }}
            >
              <option value="pdf">PDF (.pdf — Embedded Thai Font)</option>
              <option value="xlsx">Excel (.xlsx — Text-Safe Phone &amp; ID)</option>
              <option value="docx">Word (.docx — Explicit Page Breaks)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="file-language">Content Language</label>
            <select
              id="file-language"
              data-testid="file-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageMode)}
            >
              <option value="th">Thai (TH)</option>
              <option value="en">English (EN)</option>
              <option value="mixed">Mixed (TH + EN)</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="file-name">Output Filename (extension added automatically)</label>
          <input
            id="file-name"
            data-testid="file-name-input"
            type="text"
            placeholder="qa-mock-document"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
          />
        </div>

        {fileType === 'pdf' || fileType === 'docx' ? (
          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="file-pages">Number of Pages ({MIN_PAGES}–{MAX_PAGES})</label>
              <input
                id="file-pages"
                data-testid="file-pages-input"
                type="text"
                inputMode="numeric"
                value={pagesRaw}
                onChange={(e) => setPagesRaw(e.target.value)}
              />
            </div>

            {fileType === 'pdf' && (
              <div className="field">
                <label htmlFor="file-pdf-content">PDF Content Layout</label>
                <select
                  id="file-pdf-content"
                  data-testid="file-pdf-content-select"
                  value={pdfContentMode}
                  onChange={(e) => setPdfContentMode(e.target.value as PdfContentMode)}
                >
                  <option value="paragraphs">Profile + Paragraphs</option>
                  <option value="table">Personal Data List / Table</option>
                </select>
              </div>
            )}
          </div>
        ) : (
          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="file-sheets">Number of Sheets ({MIN_SHEETS}–{MAX_SHEETS})</label>
              <input
                id="file-sheets"
                data-testid="file-sheets-input"
                type="text"
                inputMode="numeric"
                value={sheetsRaw}
                onChange={(e) => setSheetsRaw(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="file-rows">Data Rows per Sheet ({MIN_ROWS}–{MAX_ROWS})</label>
              <input
                id="file-rows"
                data-testid="file-rows-input"
                type="text"
                inputMode="numeric"
                value={rowsRaw}
                onChange={(e) => setRowsRaw(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="section-divider">
          <h3>Target File Size (Max {MAX_FILE_SIZE_MB} MB)</h3>
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            data-testid="file-enable-size"
            checked={enableTargetSize}
            onChange={(e) => setEnableTargetSize(e.target.checked)}
          />
          <span>Enforce Exact Target File Size (valid container padding, file opens normally)</span>
        </label>

        <div className={`field-grid-2 ${enableTargetSize ? '' : 'disabled-section'}`}>
          <div className="field">
            <label htmlFor="file-size-value">Size Value</label>
            <input
              id="file-size-value"
              data-testid="file-size-value"
              type="text"
              inputMode="decimal"
              value={targetSizeValue}
              disabled={!enableTargetSize}
              onChange={(e) => setTargetSizeValue(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="file-size-unit">Unit</label>
            <select
              id="file-size-unit"
              data-testid="file-size-unit"
              value={targetSizeUnit}
              disabled={!enableTargetSize}
              onChange={(e) => setTargetSizeUnit(e.target.value as SizeUnit)}
            >
              <option value="KB">KB (1,024 B)</option>
              <option value="MB">MB (1,048,576 B)</option>
            </select>
          </div>
        </div>

        <div className="preset-row">
          <span className="preset-label">Size Presets:</span>
          <button type="button" className="chip" data-testid="file-size-preset-100kb" onClick={() => applySizePreset('100', 'KB')}>
            100 KB
          </button>
          <button type="button" className="chip" data-testid="file-size-preset-1mb" onClick={() => applySizePreset('1', 'MB')}>
            1 MB
          </button>
          <button type="button" className="chip" data-testid="file-size-preset-150mb" onClick={() => applySizePreset('150', 'MB')}>
            150 MB (Max)
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert" data-testid="file-error">
            {error}
          </div>
        )}
        {status && (
          <div className="alert alert-success" role="status" data-testid="file-status">
            {status}
          </div>
        )}

        <div className="button-row">
          <button type="submit" className="btn btn-primary" data-testid="btn-generate-file" disabled={busy}>
            {busy ? 'Building Document…' : 'Generate & Download File'}
          </button>
        </div>
      </form>

      <div className="card info-card">
        <div className="card-header">
          <h2>Document Specification</h2>
          <p data-testid="file-info">{infoText}</p>
        </div>

        <div className="spec-list">
          <div className="spec-item">
            <strong>PDF (.pdf)</strong>
            <span>Embeds Sarabun Thai TTF font via fontkit and uses ISO 32000 incremental stream updates for exact file sizing.</span>
          </div>
          <div className="spec-item">
            <strong>Excel (.xlsx)</strong>
            <span>Stores Phone Numbers and 13-digit Thai National IDs explicitly as Text (<code>@</code>) so leading zeros are never stripped.</span>
          </div>
          <div className="spec-item">
            <strong>Word (.docx)</strong>
            <span>Uses explicit OpenXML page breaks between pages and uncompressed <code>docProps/padding.bin</code> entries for instant sizing up to 150 MB.</span>
          </div>
          <div className="spec-item highlight">
            <strong>Browser Safety Cap</strong>
            <span>Maximum target size is strictly enforced at <strong>{MAX_FILE_SIZE_MB} MB</strong> (157,286,400 bytes) to protect browser memory.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
