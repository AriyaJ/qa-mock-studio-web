import React, { useEffect, useState } from 'react';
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
import { TRANSLATIONS } from '../i18n/translations';
import {
  DataGeneratorConfig,
  GeneratedRecord,
  LanguageMode,
  LengthMode,
  UiLang,
} from '../types';
import {
  computeDynamicRecordCount,
  exportToCsv,
  exportToJson,
  generateRecords,
  validateDataConfig,
} from '../utils/dataGenerator';
import { triggerBlobDownload } from '../utils/download';
import { countVisibleChars } from '../utils/textLength';

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

interface MockDataTabProps {
  uiLang: UiLang;
}

export const MockDataTab: React.FC<MockDataTabProps> = ({ uiLang }) => {
  const t = TRANSLATIONS[uiLang].data;
  const tc = TRANSLATIONS[uiLang].common;

  const [language, setLanguage] = useState<LanguageMode>('th');
  const [countRaw, setCountRaw] = useState('3');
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
  const [autoDynamicCount, setAutoDynamicCount] = useState(true);
  const [includeBoundaryEdgeCases, setIncludeBoundaryEdgeCases] = useState(true);

  const [paragraphLengthMode, setParagraphLengthMode] = useState<LengthMode>('exact');
  const [exactLenRaw, setExactLenRaw] = useState('120');
  const [minLenRaw, setMinLenRaw] = useState('50');
  const [maxLenRaw, setMaxLenRaw] = useState('120');

  const [records, setRecords] = useState<GeneratedRecord[]>(() =>
    generateRecords({
      language: 'th',
      count: 3,
      includePrefix: true,
      formatPhoneWithHyphen: false,
      formatIdWithHyphen: false,
      paragraphLengthMode: 'exact',
      paragraphExactLength: 120,
      paragraphMinLength: 50,
      paragraphMaxLength: 120,
    })
  );
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const fieldControlsObj = {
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
  };
  const anyFieldEnabled = fullNameLenEnabled || emailLenEnabled || addressLenEnabled;
  const dynamicCount = computeDynamicRecordCount(fieldControlsObj, includeBoundaryEdgeCases);

  useEffect(() => {
    if (autoDynamicCount && dynamicCount !== null) {
      setCountRaw(String(dynamicCount));
    }
  }, [autoDynamicCount, dynamicCount]);

  const buildConfig = (): DataGeneratorConfig => ({
    language,
    count: parseStrictInt(countRaw),
    includePrefix,
    formatPhoneWithHyphen,
    formatIdWithHyphen,
    fieldLengthControls: fieldControlsObj,
    includeBoundaryEdgeCases,
    paragraphLengthMode,
    paragraphExactLength: parseStrictInt(exactLenRaw),
    paragraphMinLength: parseStrictInt(minLenRaw),
    paragraphMaxLength: parseStrictInt(maxLenRaw),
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
    setStatus(t.generatedStatus(next.length, language.toUpperCase()));
  };

  const handleCopyJson = async () => {
    if (records.length === 0) {
      setError(t.noRecordsCopy);
      return;
    }
    setError(null);
    const json = exportToJson(records);
    try {
      await navigator.clipboard.writeText(json);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = json;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setStatus(t.copiedJsonStatus(records.length));
  };

  const handleExportJson = () => {
    if (records.length === 0) {
      setError(t.noRecordsExport);
      return;
    }
    setError(null);
    const blob = new Blob([exportToJson(records)], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, `mock-data-${language}-${records.length}.json`);
    setStatus(t.exportedJsonStatus(records.length));
  };

  const handleExportCsv = () => {
    if (records.length === 0) {
      setError(t.noRecordsExport);
      return;
    }
    setError(null);
    const blob = new Blob([exportToCsv(records)], { type: 'text/csv;charset=utf-8' });
    triggerBlobDownload(blob, `mock-data-${language}-${records.length}.csv`);
    setStatus(t.exportedCsvStatus(records.length));
  };

  const copyField = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback ignored in headless environments without clipboard permission
    }
    setStatus(t.copiedFieldStatus(label));
  };

  const edgeRecords = records.filter(
    (r) => r.boundaryTag === 'below-min' || r.boundaryTag === 'above-max'
  );
  const inRangeRecords = records.filter(
    (r) => r.boundaryTag !== 'below-min' && r.boundaryTag !== 'above-max'
  );
  const hasBvaEdges = edgeRecords.length > 0;

  const renderRecordCard = (rec: GeneratedRecord, displayIndex: number) => (
    <div
      className="record-card"
      key={`${rec.index}-${rec.thaiId}`}
      data-testid={`data-record-card-${rec.index - 1}`}
    >
      <div className="record-card-top">
        <div className="record-card-badges">
          <span className="record-index">#{displayIndex}</span>
          {rec.boundaryTag && (
            <span
              className={`bva-pill ${rec.boundaryTag === 'in-range' ? 'bva-ok' : 'bva-edge'}`}
              data-testid="data-record-bva-badge"
            >
              {rec.boundaryTag === 'below-min'
                ? t.bvaBelowMin
                : rec.boundaryTag === 'above-max'
                  ? t.bvaAboveMax
                  : t.bvaInRange}
            </span>
          )}
        </div>
        <span className="lang-pill">{rec.language.toUpperCase()}</span>
      </div>
      <div className="record-grid">
        <button type="button" className="record-field" onClick={() => copyField(t.fieldName, rec.fullName)}>
          <div className="field-label-row">
            <span className="field-label">{t.fieldName}</span>
            <span className="char-badge" data-testid="data-record-name-length">
              {countVisibleChars(rec.fullName)}
            </span>
          </div>
          <span className="field-value" data-testid="data-record-name">{rec.fullName}</span>
        </button>
        <button type="button" className="record-field" onClick={() => copyField(t.fieldPhone, rec.phone)}>
          <span className="field-label">{t.fieldPhone}</span>
          <span className="field-value mono" data-testid="data-record-phone">{rec.phone}</span>
        </button>
        <button type="button" className="record-field" onClick={() => copyField(t.fieldThaiId, rec.thaiId)}>
          <span className="field-label">{t.fieldThaiId}</span>
          <span className="field-value mono" data-testid="data-record-thai-id">{rec.thaiId}</span>
        </button>
        <button type="button" className="record-field" onClick={() => copyField(t.fieldEmail, rec.email)}>
          <div className="field-label-row">
            <span className="field-label">{t.fieldEmail}</span>
            <span className="char-badge" data-testid="data-record-email-length">
              {rec.email.length}
            </span>
          </div>
          <span className="field-value mono" data-testid="data-record-email">{rec.email}</span>
        </button>
        <button type="button" className="record-field" onClick={() => copyField(t.fieldBirthDate, rec.birthDate)}>
          <span className="field-label">{t.fieldBirthDate}</span>
          <span className="field-value mono" data-testid="data-record-birthdate">{rec.birthDate}</span>
        </button>
        <button type="button" className="record-field record-span-2" onClick={() => copyField(t.fieldAddress, rec.address)}>
          <div className="field-label-row">
            <span className="field-label">{t.fieldAddress}</span>
            <span className="char-badge" data-testid="data-record-address-length">
              {countVisibleChars(rec.address)}
            </span>
          </div>
          <span className="field-value" data-testid="data-record-address">{rec.address}</span>
        </button>
        <button type="button" className="record-field record-span-2" onClick={() => copyField(t.fieldParagraph, rec.paragraph)}>
          <div className="field-label-row">
            <span className="field-label">{t.fieldParagraph}</span>
            <span className="char-badge" data-testid="data-record-char-count">
              {t.charsBadge(rec.paragraphLength)}
            </span>
          </div>
          <span className="field-value paragraph-text" data-testid="data-record-paragraph">
            {rec.paragraph}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`panel-grid panel-grid-match-height${hasBvaEdges ? ' panel-grid-3col' : ''}`}
      data-testid="panel-mock-data"
    >
      <form className="card config-card" onSubmit={handleGenerate} noValidate>
        <div className="card-header">
          <h2 data-testid="data-heading">{t.heading}</h2>
          <p>{t.desc}</p>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="data-language">{t.languageLabel}</label>
            <select
              id="data-language"
              data-testid="data-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageMode)}
            >
              <option value="th">{tc.langTh}</option>
              <option value="en">{tc.langEn}</option>
              <option value="mixed">{tc.langMixed}</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="data-count">{t.recordsLabel(MIN_RECORDS, MAX_RECORDS)}</label>
            <input
              id="data-count"
              data-testid="data-count-input"
              type="text"
              inputMode="numeric"
              value={countRaw}
              onChange={(e) => {
                setCountRaw(e.target.value);
                if (anyFieldEnabled) {
                  setAutoDynamicCount(false);
                }
              }}
            />
          </div>
        </div>

        <div className="toggle-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="data-prefix-toggle"
              checked={includePrefix}
              onChange={(e) => setIncludePrefix(e.target.checked)}
            />
            <span>{t.includePrefix}</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="data-phone-hyphen-toggle"
              checked={formatPhoneWithHyphen}
              onChange={(e) => setFormatPhoneWithHyphen(e.target.checked)}
            />
            <span>{t.phoneHyphen}</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="data-id-hyphen-toggle"
              checked={formatIdWithHyphen}
              onChange={(e) => setFormatIdWithHyphen(e.target.checked)}
            />
            <span>{t.idHyphen}</span>
          </label>
        </div>

        <div className="section-divider">
          <h3>{t.fieldLimitsHeading}</h3>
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
              <span>{t.fullNameLabel(MIN_FULLNAME_CHARS, MAX_FULLNAME_CHARS)}</span>
            </label>
            <div className={`field-limit-inputs ${fullNameLenEnabled ? '' : 'disabled-section'}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Full Name min length"
                placeholder={t.minPlaceholder}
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
                placeholder={t.maxPlaceholder}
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
              <span>{t.emailLabel(MIN_EMAIL_CHARS, MAX_EMAIL_CHARS)}</span>
            </label>
            <div className={`field-limit-inputs ${emailLenEnabled ? '' : 'disabled-section'}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Email min length"
                placeholder={t.minPlaceholder}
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
                placeholder={t.maxPlaceholder}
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
              <span>{t.addressLabel(MIN_ADDRESS_CHARS, MAX_ADDRESS_CHARS)}</span>
            </label>
            <div className={`field-limit-inputs ${addressLenEnabled ? '' : 'disabled-section'}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Address min length"
                placeholder={t.minPlaceholder}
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
                placeholder={t.maxPlaceholder}
                data-testid="address-max-length"
                disabled={!addressLenEnabled}
                value={addressMaxRaw}
                onChange={(e) => setAddressMaxRaw(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="toggle-group bva-toggles">
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="field-dynamic-count-toggle"
              checked={autoDynamicCount}
              onChange={(e) => setAutoDynamicCount(e.target.checked)}
            />
            <span>{t.autoDynamicCount}</span>
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              data-testid="field-bva-edge-toggle"
              checked={includeBoundaryEdgeCases}
              onChange={(e) => setIncludeBoundaryEdgeCases(e.target.checked)}
            />
            <span>{t.includeBvaEdges}</span>
          </label>
          {autoDynamicCount && dynamicCount !== null && (
            <p className="helper-note dynamic-note" data-testid="field-dynamic-count-note">
              {t.dynamicSyncNote(dynamicCount, includeBoundaryEdgeCases)}
            </p>
          )}
        </div>

        <div className="section-divider">
          <h3>{t.paragraphHeading}</h3>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="paragraph-length-mode">{t.lengthModeLabel}</label>
            <select
              id="paragraph-length-mode"
              data-testid="paragraph-length-mode"
              value={paragraphLengthMode}
              onChange={(e) => setParagraphLengthMode(e.target.value as LengthMode)}
            >
              <option value="exact">{t.lengthExact}</option>
              <option value="range">{t.lengthRange}</option>
            </select>
          </div>

          {paragraphLengthMode === 'exact' && (
            <div className="field">
              <label htmlFor="paragraph-exact-length">
                {t.exactCharsLabel(MIN_PARAGRAPH_CHARS, MAX_PARAGRAPH_CHARS.toLocaleString())}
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
          )}
        </div>

        {paragraphLengthMode === 'range' && (
          <div className="field-grid-2">
            <div className="field">
              <label htmlFor="paragraph-min-length">{t.minLenLabel}</label>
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
              <label htmlFor="paragraph-max-length">{t.maxLenLabel}</label>
              <input
                id="paragraph-max-length"
                data-testid="paragraph-max-length"
                type="text"
                inputMode="numeric"
                value={maxLenRaw}
                onChange={(e) => setMaxLenRaw(e.target.value)}
              />
            </div>
          </div>
        )}

        <p className="helper-note" data-testid="paragraph-mode-note">{t.modeNote}</p>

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
            {t.btnGenerate}
          </button>
          <button type="button" className="btn btn-secondary" data-testid="btn-copy-json" onClick={handleCopyJson}>
            {t.btnCopyJson}
          </button>
          <button type="button" className="btn btn-secondary" data-testid="btn-export-json" onClick={handleExportJson}>
            {t.btnExportJson}
          </button>
          <button type="button" className="btn btn-secondary" data-testid="btn-export-csv" onClick={handleExportCsv}>
            {t.btnExportCsv}
          </button>
        </div>
      </form>

      <div className="results-anchor">
        <div
          className={hasBvaEdges ? 'results-columns-2col' : 'results-column'}
          data-testid="data-results-list"
        >
          <div className="card results-card" data-testid="data-inrange-section">
            <div className="card-header row-between">
              <div>
                <h2>{hasBvaEdges ? t.inRangeSectionHeading : t.resultsHeading}</h2>
                <p>{hasBvaEdges ? t.inRangeSectionDesc : t.resultsDesc}</p>
              </div>
              <span className="badge">{t.recordBadge(inRangeRecords.length)}</span>
            </div>
            <div className="records-list">
              {inRangeRecords.map((rec, i) => renderRecordCard(rec, i + 1))}
            </div>
          </div>

          {hasBvaEdges && (
            <div className="card results-card bva-results-card" data-testid="data-bva-section">
              <div className="card-header row-between">
                <div>
                  <h2>{t.bvaSectionHeading}</h2>
                  <p>{t.bvaSectionDesc}</p>
                </div>
                <span className="badge badge-bva">{t.bvaSectionBadge(edgeRecords.length)}</span>
              </div>
              <div className="records-list">
                {edgeRecords.map((rec, i) => renderRecordCard(rec, i + 1))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
