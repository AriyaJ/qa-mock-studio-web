import React, { useState } from 'react';
import {
  MAX_ADDRESS_CHARS,
  MAX_EMAIL_CHARS,
  MAX_FULLNAME_CHARS,
  MAX_PARAGRAPH_CHARS,
  MAX_RECORDS,
  MIN_ADDRESS_CHARS,
  MIN_EMAIL_CHARS,
  MIN_FULLNAME_CHARS,
  MIN_PARAGRAPH_CHARS,
  MIN_RECORDS,
} from '../constants';
import {
  CountMode,
  CutMode,
  DataGeneratorConfig,
  GeneratedRecord,
  LanguageMode,
  LengthMode,
} from '../types';
import {
  exportToCsv,
  exportToJson,
  generateRecords,
  validateDataConfig,
} from '../utils/dataGenerator';
import { triggerBlobDownload } from '../utils/download';
import { countChars } from '../utils/textLength';

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

export const MockDataTab: React.FC = () => {
  const [language, setLanguage] = useState<LanguageMode>('th');
  const [countRaw, setCountRaw] = useState('3');
  const [seed, setSeed] = useState('');
  const [includePrefix, setIncludePrefix] = useState(true);
  const [formatPhoneWithHyphen, setFormatPhoneWithHyphen] = useState(false);
  const [formatIdWithHyphen, setFormatIdWithHyphen] = useState(false);

  const [fullNameLenEnabled, setFullNameLenEnabled] = useState(false);
  const [fullNameMinRaw, setFullNameMinRaw] = useState('5');
  const [fullNameMaxRaw, setFullNameMaxRaw] = useState('50');
  const [emailLenEnabled, setEmailLenEnabled] = useState(false);
  const [emailMinRaw, setEmailMinRaw] = useState('10');
  const [emailMaxRaw, setEmailMaxRaw] = useState('60');
  const [addressLenEnabled, setAddressLenEnabled] = useState(false);
  const [addressMinRaw, setAddressMinRaw] = useState('20');
  const [addressMaxRaw, setAddressMaxRaw] = useState('120');

  const [paragraphLengthMode, setParagraphLengthMode] = useState<LengthMode>('exact');
  const [exactLenRaw, setExactLenRaw] = useState('120');
  const [minLenRaw, setMinLenRaw] = useState('50');
  const [maxLenRaw, setMaxLenRaw] = useState('120');
  const [paragraphCountMode, setParagraphCountMode] = useState<CountMode>('codeUnits');
  const [paragraphCutMode, setParagraphCutMode] = useState<CutMode>('strict');

  const [records, setRecords] = useState<GeneratedRecord[]>(() =>
    generateRecords({
      language: 'th',
      count: 3,
      seed: 'qa-demo-1',
      includePrefix: true,
      formatPhoneWithHyphen: false,
      formatIdWithHyphen: false,
      paragraphLengthMode: 'exact',
      paragraphExactLength: 120,
      paragraphMinLength: 50,
      paragraphMaxLength: 120,
      paragraphCountMode: 'codeUnits',
      paragraphCutMode: 'strict',
    })
  );
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const buildConfig = (): DataGeneratorConfig => ({
    language,
    count: parseStrictInt(countRaw),
    seed,
    includePrefix,
    formatPhoneWithHyphen,
    formatIdWithHyphen,
    fieldLengthControls: {
      fullName: {
        enabled: fullNameLenEnabled,
        min: parseStrictInt(fullNameMinRaw),
        max: parseStrictInt(fullNameMaxRaw),
      },
      email: {
        enabled: emailLenEnabled,
        min: parseStrictInt(emailMinRaw),
        max: parseStrictInt(emailMaxRaw),
      },
      address: {
        enabled: addressLenEnabled,
        min: parseStrictInt(addressMinRaw),
        max: parseStrictInt(addressMaxRaw),
      },
    },
    paragraphLengthMode,
    paragraphExactLength: parseStrictInt(exactLenRaw),
    paragraphMinLength: parseStrictInt(minLenRaw),
    paragraphMaxLength: parseStrictInt(maxLenRaw),
    paragraphCountMode,
    paragraphCutMode,
  });

  const handleGenerate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setStatus(null);
    const config = buildConfig();
    const validationError = validateDataConfig(config);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    const next = generateRecords(config);
    setRecords(next);
    setStatus(`Generated ${next.length} ${next.length === 1 ? 'record' : 'records'} (${language.toUpperCase()}).`);
  };

  const handleCopyJson = async () => {
    if (records.length === 0) {
      setError('No records to copy. Generate data first.');
      return;
    }
    setError(null);
    const json = exportToJson(records);
    try {
      await navigator.clipboard.writeText(json);
      setStatus(`Copied ${records.length} record(s) as JSON to clipboard.`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setStatus(`Copied ${records.length} record(s) as JSON to clipboard.`);
    }
  };

  const handleExportJson = () => {
    if (records.length === 0) {
      setError('No records to export. Generate data first.');
      return;
    }
    setError(null);
    const blob = new Blob([exportToJson(records)], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, `mock-data-${language}-${records.length}.json`);
    setStatus(`Exported ${records.length} record(s) to JSON.`);
  };

  const handleExportCsv = () => {
    if (records.length === 0) {
      setError('No records to export. Generate data first.');
      return;
    }
    setError(null);
    const blob = new Blob([exportToCsv(records)], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(blob, `mock-data-${language}-${records.length}.csv`);
    setStatus(`Exported ${records.length} record(s) to CSV (UTF-8 BOM).`);
  };

  const copyField = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback ignored in headless environments without clipboard permission
    }
    setStatus(`Copied ${label}.`);
  };

  return (
    <div className="panel-grid" data-testid="panel-mock-data">
      <form className="card config-card" onSubmit={handleGenerate} noValidate>
        <div className="card-header">
          <h2>Personal Data &amp; Paragraph Generator</h2>
          <p>Synthetic Thai &amp; English profiles with valid Mod 11 National ID and exact length control.</p>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="data-language">Language Mode</label>
            <select
              id="data-language"
              data-testid="data-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageMode)}
            >
              <option value="th">Thai (TH)</option>
              <option value="en">English (EN)</option>
              <option value="mixed">Mixed (TH + EN)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="data-count">Records ({MIN_RECORDS}–{MAX_RECORDS})</label>
            <input
              id="data-count"
              data-testid="data-count-input"
              type="text"
              inputMode="numeric"
              value={countRaw}
              onChange={(e) => setCountRaw(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="data-seed">Random Seed (optional — reproducible results)</label>
          <input
            id="data-seed"
            data-testid="data-seed-input"
            type="text"
            placeholder="e.g. sprint-12-regression"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
          />
        </div>

        <div className="toggle-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="data-prefix-toggle"
              checked={includePrefix}
              onChange={(e) => setIncludePrefix(e.target.checked)}
            />
            <span>Include Name Prefix (นาย/นาง/Mr./Ms.)</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="data-phone-hyphen-toggle"
              checked={formatPhoneWithHyphen}
              onChange={(e) => setFormatPhoneWithHyphen(e.target.checked)}
            />
            <span>Format Phone with Hyphens (081-234-5678)</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="data-id-hyphen-toggle"
              checked={formatIdWithHyphen}
              onChange={(e) => setFormatIdWithHyphen(e.target.checked)}
            />
            <span>Format Thai ID with Hyphens</span>
          </label>
        </div>

        <div className="section-divider">
          <h3>Field Length Controls (Min–Max)</h3>
        </div>

        <div className="field-limits-list">
          <div className="field-limit-row">
            <label className="checkbox-label field-limit-toggle">
              <input
                type="checkbox"
                data-testid="fullname-length-enable"
                checked={fullNameLenEnabled}
                onChange={(e) => setFullNameLenEnabled(e.target.checked)}
              />
              <span>Full Name ({MIN_FULLNAME_CHARS}–{MAX_FULLNAME_CHARS})</span>
            </label>
            <div className={`field-limit-inputs ${fullNameLenEnabled ? '' : 'disabled-section'}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Full Name min length"
                placeholder="Min"
                data-testid="fullname-min-length"
                disabled={!fullNameLenEnabled}
                value={fullNameMinRaw}
                onChange={(e) => setFullNameMinRaw(e.target.value)}
              />
              <span className="range-sep">–</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Full Name max length"
                placeholder="Max"
                data-testid="fullname-max-length"
                disabled={!fullNameLenEnabled}
                value={fullNameMaxRaw}
                onChange={(e) => setFullNameMaxRaw(e.target.value)}
              />
            </div>
          </div>

          <div className="field-limit-row">
            <label className="checkbox-label field-limit-toggle">
              <input
                type="checkbox"
                data-testid="email-length-enable"
                checked={emailLenEnabled}
                onChange={(e) => setEmailLenEnabled(e.target.checked)}
              />
              <span>Email ({MIN_EMAIL_CHARS}–{MAX_EMAIL_CHARS})</span>
            </label>
            <div className={`field-limit-inputs ${emailLenEnabled ? '' : 'disabled-section'}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Email min length"
                placeholder="Min"
                data-testid="email-min-length"
                disabled={!emailLenEnabled}
                value={emailMinRaw}
                onChange={(e) => setEmailMinRaw(e.target.value)}
              />
              <span className="range-sep">–</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Email max length"
                placeholder="Max"
                data-testid="email-max-length"
                disabled={!emailLenEnabled}
                value={emailMaxRaw}
                onChange={(e) => setEmailMaxRaw(e.target.value)}
              />
            </div>
          </div>

          <div className="field-limit-row">
            <label className="checkbox-label field-limit-toggle">
              <input
                type="checkbox"
                data-testid="address-length-enable"
                checked={addressLenEnabled}
                onChange={(e) => setAddressLenEnabled(e.target.checked)}
              />
              <span>Address ({MIN_ADDRESS_CHARS}–{MAX_ADDRESS_CHARS})</span>
            </label>
            <div className={`field-limit-inputs ${addressLenEnabled ? '' : 'disabled-section'}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Address min length"
                placeholder="Min"
                data-testid="address-min-length"
                disabled={!addressLenEnabled}
                value={addressMinRaw}
                onChange={(e) => setAddressMinRaw(e.target.value)}
              />
              <span className="range-sep">–</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Address max length"
                placeholder="Max"
                data-testid="address-max-length"
                disabled={!addressLenEnabled}
                value={addressMaxRaw}
                onChange={(e) => setAddressMaxRaw(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="section-divider">
          <h3>Paragraph Length Control</h3>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="paragraph-length-mode">Length Mode</label>
            <select
              id="paragraph-length-mode"
              data-testid="paragraph-length-mode"
              value={paragraphLengthMode}
              onChange={(e) => setParagraphLengthMode(e.target.value as LengthMode)}
            >
              <option value="exact">Exact Length</option>
              <option value="range">Range (Min – Max)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="paragraph-count-mode">Character Counting</label>
            <select
              id="paragraph-count-mode"
              data-testid="paragraph-count-mode"
              value={paragraphCountMode}
              onChange={(e) => setParagraphCountMode(e.target.value as CountMode)}
            >
              <option value="codeUnits">Code Units (String.length)</option>
              <option value="graphemes">Visible Characters (Graphemes)</option>
            </select>
          </div>
        </div>

        {paragraphLengthMode === 'exact' ? (
          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="paragraph-exact-length">
                Exact Characters ({MIN_PARAGRAPH_CHARS}–{MAX_PARAGRAPH_CHARS.toLocaleString()})
              </label>
              <input
                id="paragraph-exact-length"
                data-testid="paragraph-exact-length"
                type="text"
                inputMode="numeric"
                value={exactLenRaw}
                onChange={(e) => setExactLenRaw(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="paragraph-cut-mode">Cutting Strategy</label>
              <select
                id="paragraph-cut-mode"
                data-testid="paragraph-cut-mode"
                value={paragraphCutMode}
                onChange={(e) => setParagraphCutMode(e.target.value as CutMode)}
              >
                <option value="strict">Strict (Exact Cut)</option>
                <option value="wordSafe">Word-Safe (Prefer Boundary)</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="field-grid-3">
            <div className="field">
              <label htmlFor="paragraph-min-length">Min Length</label>
              <input
                id="paragraph-min-length"
                data-testid="paragraph-min-length"
                type="text"
                inputMode="numeric"
                value={minLenRaw}
                onChange={(e) => setMinLenRaw(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="paragraph-max-length">Max Length</label>
              <input
                id="paragraph-max-length"
                data-testid="paragraph-max-length"
                type="text"
                inputMode="numeric"
                value={maxLenRaw}
                onChange={(e) => setMaxLenRaw(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="paragraph-cut-mode">Cutting Strategy</label>
              <select
                id="paragraph-cut-mode"
                data-testid="paragraph-cut-mode"
                value={paragraphCutMode}
                onChange={(e) => setParagraphCutMode(e.target.value as CutMode)}
              >
                <option value="strict">Strict</option>
                <option value="wordSafe">Word-Safe</option>
              </select>
            </div>
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert" data-testid="data-error">
            {error}
          </div>
        )}
        {status && (
          <div className="alert alert-success" role="status" data-testid="data-status">
            {status}
          </div>
        )}

        <div className="button-row">
          <button type="submit" className="btn btn-primary" data-testid="btn-generate-data">
            Generate Data
          </button>
          <button type="button" className="btn btn-secondary" data-testid="btn-copy-json" onClick={handleCopyJson}>
            Copy JSON
          </button>
          <button type="button" className="btn btn-secondary" data-testid="btn-export-json" onClick={handleExportJson}>
            Export JSON
          </button>
          <button type="button" className="btn btn-secondary" data-testid="btn-export-csv" onClick={handleExportCsv}>
            Export CSV
          </button>
        </div>
      </form>

      <div className="card results-card">
        <div className="card-header row-between">
          <div>
            <h2>Generated Records</h2>
            <p>Click any field value to copy it directly.</p>
          </div>
          <span className="badge">{records.length} record{records.length === 1 ? '' : 's'}</span>
        </div>

        <div className="records-list" data-testid="data-results-list">
          {records.map((rec, idx) => (
            <div className="record-card" key={`${rec.index}-${rec.thaiId}`} data-testid={`data-record-card-${idx}`}>
              <div className="record-card-top">
                <span className="record-index">#{rec.index}</span>
                <span className="lang-pill">{rec.language.toUpperCase()}</span>
              </div>
              <div className="record-grid">
                <button type="button" className="record-field" onClick={() => copyField('Full Name', rec.fullName)}>
                  <div className="field-label-row">
                    <span className="field-label">Full Name</span>
                    <span className="char-badge" data-testid="data-record-name-length">
                      {countChars(rec.fullName, paragraphCountMode)}
                    </span>
                  </div>
                  <span className="field-value" data-testid="data-record-name">{rec.fullName}</span>
                </button>
                <button type="button" className="record-field" onClick={() => copyField('Phone', rec.phone)}>
                  <span className="field-label">Phone</span>
                  <span className="field-value mono" data-testid="data-record-phone">{rec.phone}</span>
                </button>
                <button type="button" className="record-field" onClick={() => copyField('Thai ID', rec.thaiId)}>
                  <span className="field-label">Thai National ID (Mod 11)</span>
                  <span className="field-value mono" data-testid="data-record-thai-id">{rec.thaiId}</span>
                </button>
                <button type="button" className="record-field" onClick={() => copyField('Email', rec.email)}>
                  <div className="field-label-row">
                    <span className="field-label">Email</span>
                    <span className="char-badge" data-testid="data-record-email-length">
                      {rec.email.length}
                    </span>
                  </div>
                  <span className="field-value mono" data-testid="data-record-email">{rec.email}</span>
                </button>
                <button type="button" className="record-field" onClick={() => copyField('Birth Date', rec.birthDate)}>
                  <span className="field-label">Birth Date</span>
                  <span className="field-value mono" data-testid="data-record-birthdate">{rec.birthDate}</span>
                </button>
                <button type="button" className="record-field record-span-2" onClick={() => copyField('Address', rec.address)}>
                  <div className="field-label-row">
                    <span className="field-label">Address</span>
                    <span className="char-badge" data-testid="data-record-address-length">
                      {countChars(rec.address, paragraphCountMode)}
                    </span>
                  </div>
                  <span className="field-value" data-testid="data-record-address">{rec.address}</span>
                </button>
                <button type="button" className="record-field record-span-2" onClick={() => copyField('Paragraph', rec.paragraph)}>
                  <div className="field-label-row">
                    <span className="field-label">Paragraph</span>
                    <span className="char-badge" data-testid="data-record-char-count">
                      Code Units: {rec.paragraphCodeUnits} | Graphemes: {rec.paragraphGraphemes}
                    </span>
                  </div>
                  <span className="field-value paragraph-text" data-testid="data-record-paragraph">
                    {rec.paragraph}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
