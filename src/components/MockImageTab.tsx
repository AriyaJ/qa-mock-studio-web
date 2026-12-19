import React, { useEffect, useRef, useState } from 'react';
import { MAX_FILE_SIZE_MB, MAX_IMAGE_DIM, MIN_IMAGE_DIM } from '../constants';
import { TRANSLATIONS } from '../i18n/translations';
import { ImageFormat, ImageGeneratorConfig, ImageStyle, SizeUnit, UiLang } from '../types';
import { formatBytes } from '../utils/bytePadding';
import { triggerBlobDownload } from '../utils/download';
import { generateMockImage, validateImageConfig } from '../utils/imageGenerator';

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

const COLOR_SWATCHES = ['#2563eb', '#0f766e', '#7c3aed', '#db2777', '#ea580c', '#1e293b'];

interface MockImageTabProps {
  uiLang: UiLang;
}

export const MockImageTab: React.FC<MockImageTabProps> = ({ uiLang }) => {
  const t = TRANSLATIONS[uiLang].image;
  const tc = TRANSLATIONS[uiLang].common;

  const [widthRaw, setWidthRaw] = useState('600');
  const [heightRaw, setHeightRaw] = useState('600');
  const [format, setFormat] = useState<ImageFormat>('png');
  const [style, setStyle] = useState<ImageStyle>('placeholder');
  const [text, setText] = useState('');
  const [bgColor, setBgColor] = useState('#2563eb');

  const [enableTargetSize, setEnableTargetSize] = useState(false);
  const [targetSizeValue, setTargetSizeValue] = useState('500');
  const [targetSizeUnit, setTargetSizeUnit] = useState<SizeUnit>('KB');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [infoText, setInfoText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const lastUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (lastUrlRef.current) {
        URL.revokeObjectURL(lastUrlRef.current);
      }
    };
  }, []);

  const buildConfig = (): ImageGeneratorConfig => ({
    width: parseStrictInt(widthRaw),
    height: parseStrictInt(heightRaw),
    format,
    style,
    text,
    bgColor,
    enableTargetSize,
    targetSizeValue,
    targetSizeUnit,
  });

  const applyDimPreset = (w: number, h: number) => {
    setWidthRaw(String(w));
    setHeightRaw(String(h));
    setError(null);
  };

  const applySizePreset = (val: string, unit: SizeUnit) => {
    setEnableTargetSize(true);
    setTargetSizeValue(val);
    setTargetSizeUnit(unit);
    setError(null);
  };

  const updatePreviewUrl = (blob: Blob) => {
    if (lastUrlRef.current) {
      URL.revokeObjectURL(lastUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    lastUrlRef.current = url;
    setPreviewUrl(url);
  };

  const handlePreview = async () => {
    setStatus(null);
    const config = buildConfig();
    const { error: valErr } = validateImageConfig(config);
    if (valErr) {
      setError(valErr);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const previewConfig =
        enableTargetSize && config.targetSizeUnit === 'MB' && Number(config.targetSizeValue) > 10
          ? { ...config, enableTargetSize: false }
          : config;
      const result = await generateMockImage(previewConfig);
      updatePreviewUrl(result.blob);
      const sizeNote =
        previewConfig !== config
          ? t.targetNote(config.targetSizeValue, config.targetSizeUnit)
          : `${result.bytes.toLocaleString()} bytes (${formatBytes(result.bytes)})`;
      setInfoText(`${result.width} × ${result.height} px • ${result.format.toUpperCase()} • ${sizeNote}`);
      setStatus(t.previewUpdated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate image preview.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setStatus(null);
    const config = buildConfig();
    const { error: valErr } = validateImageConfig(config);
    if (valErr) {
      setError(valErr);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = await generateMockImage(config);
      if (result.bytes <= 10 * 1024 * 1024) {
        updatePreviewUrl(result.blob);
      }
      setInfoText(
        `${result.width} × ${result.height} px • ${result.format.toUpperCase()} • ${result.bytes.toLocaleString()} bytes (${formatBytes(result.bytes)})`
      );
      triggerBlobDownload(result.blob, result.filename);
      setStatus(t.downloadedStatus(result.filename, result.bytes.toLocaleString(), formatBytes(result.bytes)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate image file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel-grid" data-testid="panel-mock-image">
      <form className="card config-card" onSubmit={handleDownload} noValidate>
        <div className="card-header">
          <h2 data-testid="image-heading">{t.heading}</h2>
          <p>{t.desc(MAX_FILE_SIZE_MB)}</p>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="img-width">{t.widthLabel(MIN_IMAGE_DIM, MAX_IMAGE_DIM)}</label>
            <input
              id="img-width"
              data-testid="img-width-input"
              type="text"
              inputMode="numeric"
              value={widthRaw}
              onChange={(e) => setWidthRaw(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="img-height">{t.heightLabel(MIN_IMAGE_DIM, MAX_IMAGE_DIM)}</label>
            <input
              id="img-height"
              data-testid="img-height-input"
              type="text"
              inputMode="numeric"
              value={heightRaw}
              onChange={(e) => setHeightRaw(e.target.value)}
            />
          </div>
        </div>

        <div className="preset-row">
          <span className="preset-label">{t.presetsLabel}</span>
          <button type="button" className="chip" data-testid="img-preset-256" onClick={() => applyDimPreset(256, 256)}>
            256×256
          </button>
          <button type="button" className="chip" data-testid="img-preset-600" onClick={() => applyDimPreset(600, 600)}>
            600×600
          </button>
          <button type="button" className="chip" data-testid="img-preset-1280" onClick={() => applyDimPreset(1280, 720)}>
            1280×720
          </button>
          <button type="button" className="chip" data-testid="img-preset-1920" onClick={() => applyDimPreset(1920, 1080)}>
            1920×1080
          </button>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="img-format">{t.formatLabel}</label>
            <select
              id="img-format"
              data-testid="img-format-select"
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageFormat)}
            >
              <option value="png">PNG (.png)</option>
              <option value="jpeg">JPEG (.jpg)</option>
              <option value="webp">WebP (.webp)</option>
              <option value="svg">SVG (.svg)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="img-style">{t.styleLabel}</label>
            <select
              id="img-style"
              data-testid="img-style-select"
              value={style}
              onChange={(e) => setStyle(e.target.value as ImageStyle)}
            >
              <option value="placeholder">{t.stylePlaceholder}</option>
              <option value="pattern">{t.stylePattern}</option>
              <option value="avatar">{t.styleAvatar}</option>
            </select>
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="img-text">{t.overlayTextLabel}</label>
            <input
              id="img-text"
              data-testid="img-text-input"
              type="text"
              placeholder={t.overlayPlaceholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="img-bg">{t.bgColorLabel}</label>
            <div className="color-picker-row">
              <input
                id="img-bg"
                data-testid="img-bg-input"
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
              />
              <div className="swatch-row">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`swatch ${bgColor === c ? 'active' : ''}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setBgColor(c)}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="section-divider">
          <h3>{tc.targetSizeHeading(MAX_FILE_SIZE_MB)}</h3>
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            data-testid="img-enable-size"
            checked={enableTargetSize}
            onChange={(e) => setEnableTargetSize(e.target.checked)}
          />
          <span>{t.enableSizeLabel}</span>
        </label>

        <div className={`field-grid-2 ${enableTargetSize ? '' : 'disabled-section'}`}>
          <div className="field">
            <label htmlFor="img-size-value">{tc.sizeValueLabel}</label>
            <input
              id="img-size-value"
              data-testid="img-size-value"
              type="text"
              inputMode="decimal"
              value={targetSizeValue}
              disabled={!enableTargetSize}
              onChange={(e) => setTargetSizeValue(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="img-size-unit">{tc.unitLabel}</label>
            <select
              id="img-size-unit"
              data-testid="img-size-unit"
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
          <button type="button" className="chip" data-testid="img-size-preset-500kb" onClick={() => applySizePreset('500', 'KB')}>
            500 KB
          </button>
          <button type="button" className="chip" data-testid="img-size-preset-1mb" onClick={() => applySizePreset('1', 'MB')}>
            1 MB
          </button>
          <button type="button" className="chip" data-testid="img-size-preset-150mb" onClick={() => applySizePreset('150', 'MB')}>
            {t.sizePresetMax(MAX_FILE_SIZE_MB)}
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert" data-testid="img-error">
            {error}
          </div>
        )}
        {status && (
          <div className="alert alert-success" role="status" data-testid="img-status">
            {status}
          </div>
        )}

        <div className="button-row">
          <button type="button" className="btn btn-secondary" data-testid="btn-preview-image" onClick={handlePreview} disabled={busy}>
            {t.btnPreview}
          </button>
          <button type="submit" className="btn btn-primary" data-testid="btn-download-image" disabled={busy}>
            {busy ? t.btnBusy : t.btnDownload}
          </button>
        </div>
      </form>

      <div className="card preview-card">
        <div className="card-header">
          <h2>{t.previewHeading}</h2>
          <p data-testid="img-info">{infoText ?? t.previewReady}</p>
        </div>
        <div className="preview-stage">
          {previewUrl ? (
            <img src={previewUrl} alt="Generated mock preview" data-testid="img-preview" className="preview-image" />
          ) : (
            <div className="preview-placeholder">
              <div className="preview-dim-badge">{widthRaw || '?'} × {heightRaw || '?'} px</div>
              <span>{t.previewHint}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
