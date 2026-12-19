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
import { TRANSLATIONS } from '../i18n/translations';
import {
  FileGeneratorConfig,
  FileType,
  LanguageMode,
  PdfContentMode,
  SizeUnit,
  UiLang,
} from '../types';
import { formatBytes, validateTargetSize } from '../utils/bytePadding';
import { triggerBlobDownload } from '../utils/download';
import { generateMockFile, validateFileConfig } from '../utils/fileGenerator';

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

interface MockFileTabProps {
  uiLang: UiLang;
}

export const MockFileTab: React.FC<MockFileTabProps> = ({ uiLang }) => {
  const t = TRANSLATIONS[uiLang].file;
  const tc = TRANSLATIONS[uiLang].common;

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

  const [infoText, setInfoText] = useState<string | null>(null);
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
      setStatus(t.downloadedStatus(result.filename, result.bytes.toLocaleString(), formatBytes(result.bytes)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate document.');
    } finally {
      setBusy(false);
    }
  };

  const configPreview = buildConfig();
  const safeBaseName =
    fileName.trim().replace(/[<>:"/\\|?*]/g, '_').replace(/\.(pdf|xlsx|docx)$/i, '') ||
    (fileType === 'xlsx'
      ? `mock-sheet-${Number.isInteger(configPreview.sheets) ? configPreview.sheets : '?'}s-${Number.isInteger(configPreview.rows) ? configPreview.rows : '?'}r`
      : `mock-doc-${Number.isInteger(configPreview.pages) ? configPreview.pages : '?'}p`);
  const previewFilename = `${safeBaseName}.${fileType}`;
  const previewLangLabel =
    language === 'th' ? tc.langTh : language === 'en' ? tc.langEn : tc.langMixed;
  const previewTypeLabel =
    fileType === 'pdf' ? t.specPdfTitle : fileType === 'xlsx' ? t.specXlsxTitle : t.specDocxTitle;

  const previewStructure = (() => {
    if (fileType === 'pdf') {
      const pLabel = Number.isInteger(configPreview.pages) && configPreview.pages > 0 ? String(configPreview.pages) : '—';
      const layout = pdfContentMode === 'table' ? t.pdfTable : t.pdfParagraphs;
      return t.pdfStructureSummary(pLabel, layout);
    }
    if (fileType === 'docx') {
      const pValid = Number.isInteger(configPreview.pages) && configPreview.pages > 0;
      return t.wordStructureSummary(
        pValid ? String(configPreview.pages) : '—',
        pValid ? String(Math.max(0, configPreview.pages - 1)) : '—'
      );
    }
    const sValid = Number.isInteger(configPreview.sheets) && configPreview.sheets > 0;
    const rValid = Number.isInteger(configPreview.rows) && configPreview.rows > 0;
    return t.excelStructureSummary(
      sValid ? String(configPreview.sheets) : '—',
      rValid ? String(configPreview.rows) : '—',
      sValid && rValid ? (configPreview.sheets * configPreview.rows).toLocaleString() : '—'
    );
  })();

  const liveSizeCheck = validateTargetSize(enableTargetSize, targetSizeValue, targetSizeUnit);
  const previewTargetSize = !enableTargetSize
    ? t.liveSizeAuto
    : liveSizeCheck.error || liveSizeCheck.bytes === null
      ? t.liveSizeInvalid
      : `${targetSizeValue.trim()} ${targetSizeUnit} (${liveSizeCheck.bytes.toLocaleString()} B / ${formatBytes(liveSizeCheck.bytes)})`;

  return (
    <div className="panel-grid" data-testid="panel-mock-file">
      <form className="card config-card" onSubmit={handleGenerate} noValidate>
        <div className="card-header">
          <h2 data-testid="file-heading">{t.heading}</h2>
          <p>{t.desc(MAX_FILE_SIZE_MB)}</p>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="file-type">{t.typeLabel}</label>
            <select
              id="file-type"
              data-testid="file-type-select"
              value={fileType}
              onChange={(e) => {
                setFileType(e.target.value as FileType);
                setError(null);
              }}
            >
              <option value="pdf">{t.typePdf}</option>
              <option value="xlsx">{t.typeXlsx}</option>
              <option value="docx">{t.typeDocx}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="file-language">{t.contentLangLabel}</label>
            <select
              id="file-language"
              data-testid="file-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageMode)}
            >
              <option value="th">{tc.langTh}</option>
              <option value="en">{tc.langEn}</option>
              <option value="mixed">{tc.langMixed}</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="file-name">{t.filenameLabel}</label>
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
              <label htmlFor="file-pages">{t.pagesLabel(MIN_PAGES, MAX_PAGES)}</label>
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
                <label htmlFor="file-pdf-content">{t.pdfLayoutLabel}</label>
                <select
                  id="file-pdf-content"
                  data-testid="file-pdf-content-select"
                  value={pdfContentMode}
                  onChange={(e) => setPdfContentMode(e.target.value as PdfContentMode)}
                >
                  <option value="paragraphs">{t.pdfParagraphs}</option>
                  <option value="table">{t.pdfTable}</option>
                </select>
              </div>
            )}
          </div>
        ) : (
          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="file-sheets">{t.sheetsLabel(MIN_SHEETS, MAX_SHEETS)}</label>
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
              <label htmlFor="file-rows">{t.rowsLabel(MIN_ROWS, MAX_ROWS)}</label>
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
          <h3>{tc.targetSizeHeading(MAX_FILE_SIZE_MB)}</h3>
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            data-testid="file-enable-size"
            checked={enableTargetSize}
            onChange={(e) => setEnableTargetSize(e.target.checked)}
          />
          <span>{t.enableSizeLabel}</span>
        </label>

        <div className={`field-grid-2 ${enableTargetSize ? '' : 'disabled-section'}`}>
          <div className="field">
            <label htmlFor="file-size-value">{tc.sizeValueLabel}</label>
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
            <label htmlFor="file-size-unit">{tc.unitLabel}</label>
            <select
              id="file-size-unit"
              data-testid="file-size-unit"
              value={targetSizeUnit}
              disabled={!enableTargetSize}
              onChange={(e) => setTargetSizeUnit(e.target.value as SizeUnit)}
            >
              <option value="KB">{tc.sizeKb}</option>
              <option value="MB">{tc.sizeMb}</option>
            </select>
          </div>
        </div>

        <div className="preset-row">
          <span className="preset-label">{tc.sizePresetsLabel}</span>
          <button type="button" className="chip" data-testid="file-size-preset-100kb" onClick={() => applySizePreset('100', 'KB')}>
            100 KB
          </button>
          <button type="button" className="chip" data-testid="file-size-preset-1mb" onClick={() => applySizePreset('1', 'MB')}>
            1 MB
          </button>
          <button type="button" className="chip" data-testid="file-size-preset-150mb" onClick={() => applySizePreset('150', 'MB')}>
            {t.sizePresetMax(MAX_FILE_SIZE_MB)}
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
            {busy ? t.btnBusy : t.btnGenerate}
          </button>
        </div>
      </form>

      <div className="card info-card">
        <div className="card-header">
          <h2>{t.specHeading}</h2>
          <p data-testid="file-info">{infoText ?? t.specReady}</p>
        </div>

        <div className="live-spec-card" data-testid="file-live-spec">
          <div className="live-spec-title">{t.liveSummaryTitle}</div>
          <div className="live-spec-grid">
            <div className="live-spec-row">
              <span className="live-spec-label">{t.liveFilename}</span>
              <span className="live-spec-value mono" data-testid="spec-filename">{previewFilename}</span>
            </div>
            <div className="live-spec-row">
              <span className="live-spec-label">{t.liveType}</span>
              <span className="live-spec-value" data-testid="spec-type">{previewTypeLabel}</span>
            </div>
            <div className="live-spec-row">
              <span className="live-spec-label">{t.liveLang}</span>
              <span className="live-spec-value" data-testid="spec-language">{previewLangLabel}</span>
            </div>
            <div className="live-spec-row">
              <span className="live-spec-label">{t.liveStructure}</span>
              <span className="live-spec-value" data-testid="spec-structure">{previewStructure}</span>
            </div>
            <div className="live-spec-row">
              <span className="live-spec-label">{t.liveSize}</span>
              <span
                className={`live-spec-value ${enableTargetSize && liveSizeCheck.error ? 'spec-error-text' : ''}`}
                data-testid="spec-target-size"
              >
                {previewTargetSize}
              </span>
            </div>
          </div>
        </div>

        <div className="spec-list">
          {fileType === 'pdf' && (
            <div className="spec-item" data-testid="spec-card-pdf">
              <strong>{t.specPdfTitle}</strong>
              <span>{t.specPdfDesc}</span>
            </div>
          )}
          {fileType === 'xlsx' && (
            <div className="spec-item" data-testid="spec-card-xlsx">
              <strong>{t.specXlsxTitle}</strong>
              <span>{t.specXlsxDesc}</span>
            </div>
          )}
          {fileType === 'docx' && (
            <div className="spec-item" data-testid="spec-card-docx">
              <strong>{t.specDocxTitle}</strong>
              <span>{t.specDocxDesc}</span>
            </div>
          )}
          <div className="spec-item highlight" data-testid="spec-card-cap">
            <strong>{t.specCapTitle}</strong>
            <span>{t.specCapDesc(MAX_FILE_SIZE_MB)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
