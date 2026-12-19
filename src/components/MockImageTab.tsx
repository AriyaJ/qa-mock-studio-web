import React, { useEffect, useRef, useState } from 'react';
import { MAX_FILE_SIZE_MB, MAX_IMAGE_DIM, MIN_IMAGE_DIM } from '../constants';
import { ImageFormat, ImageGeneratorConfig, ImageStyle, SizeUnit } from '../types';
import { formatBytes } from '../utils/bytePadding';
import { triggerBlobDownload } from '../utils/download';
import { generateMockImage, validateImageConfig } from '../utils/imageGenerator';

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

const COLOR_SWATCHES = ['#2563eb', '#0f766e', '#7c3aed', '#db2777', '#ea580c', '#1e293b'];

export const MockImageTab: React.FC = () => {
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
  const [infoText, setInfoText] = useState<string>('Ready — configure dimensions and click Preview or Download.');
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
      // Avoid holding a 150 MB preview blob in an <img> tag during preview; preview visual with base image
      const previewConfig =
        enableTargetSize && config.targetSizeUnit === 'MB' && Number(config.targetSizeValue) > 10
          ? { ...config, enableTargetSize: false }
          : config;
      const result = await generateMockImage(previewConfig);
      updatePreviewUrl(result.blob);
      const sizeNote =
        previewConfig !== config
          ? `Target download size: ${config.targetSizeValue} ${config.targetSizeUnit} (preview unpadded for speed)`
          : `${result.bytes.toLocaleString()} bytes (${formatBytes(result.bytes)})`;
      setInfoText(`${result.width} × ${result.height} px • ${result.format.toUpperCase()} • ${sizeNote}`);
      setStatus('Preview updated.');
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
      setStatus(
        `Downloaded ${result.filename} (${result.bytes.toLocaleString()} bytes / ${formatBytes(result.bytes)}).`
      );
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
          <h2>Mock Image Generator</h2>
          <p>Custom pixel resolution, format, visual style, and exact target file size up to {MAX_FILE_SIZE_MB} MB.</p>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="img-width">Width (px, {MIN_IMAGE_DIM}–{MAX_IMAGE_DIM})</label>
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
            <label htmlFor="img-height">Height (px, {MIN_IMAGE_DIM}–{MAX_IMAGE_DIM})</label>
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
          <span className="preset-label">Presets:</span>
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
            <label htmlFor="img-format">Image Format</label>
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
            <label htmlFor="img-style">Visual Style</label>
            <select
              id="img-style"
              data-testid="img-style-select"
              value={style}
              onChange={(e) => setStyle(e.target.value as ImageStyle)}
            >
              <option value="placeholder">Solid Gradient + Size Label</option>
              <option value="pattern">Diagonal Pattern Overlay</option>
              <option value="avatar">Avatar Circle / Initials</option>
            </select>
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="img-text">Overlay Text (optional, TH/EN)</label>
            <input
              id="img-text"
              data-testid="img-text-input"
              type="text"
              placeholder="Defaults to width × height"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="img-bg">Background Color</label>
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
          <h3>Target File Size (Max {MAX_FILE_SIZE_MB} MB)</h3>
        </div>

        <label className="checkbox-label">
          <input
            type="checkbox"
            data-testid="img-enable-size"
            checked={enableTargetSize}
            onChange={(e) => setEnableTargetSize(e.target.checked)}
          />
          <span>Enforce Exact Target File Size (valid metadata padding, image remains viewable)</span>
        </label>

        <div className={`field-grid-2 ${enableTargetSize ? '' : 'disabled-section'}`}>
          <div className="field">
            <label htmlFor="img-size-value">Size Value</label>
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
            <label htmlFor="img-size-unit">Unit</label>
            <select
              id="img-size-unit"
              data-testid="img-size-unit"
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
          <button type="button" className="chip" data-testid="img-size-preset-500kb" onClick={() => applySizePreset('500', 'KB')}>
            500 KB
          </button>
          <button type="button" className="chip" data-testid="img-size-preset-1mb" onClick={() => applySizePreset('1', 'MB')}>
            1 MB
          </button>
          <button type="button" className="chip" data-testid="img-size-preset-150mb" onClick={() => applySizePreset('150', 'MB')}>
            150 MB (Max)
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
            Preview Image
          </button>
          <button type="submit" className="btn btn-primary" data-testid="btn-download-image" disabled={busy}>
            {busy ? 'Generating…' : 'Generate & Download'}
          </button>
        </div>
      </form>

      <div className="card preview-card">
        <div className="card-header">
          <h2>Image Preview</h2>
          <p data-testid="img-info">{infoText}</p>
        </div>
        <div className="preview-stage">
          {previewUrl ? (
            <img src={previewUrl} alt="Generated mock preview" data-testid="img-preview" className="preview-image" />
          ) : (
            <div className="preview-placeholder">
              <div className="preview-dim-badge">{widthRaw || '?'} × {heightRaw || '?'} px</div>
              <span>Click &ldquo;Preview Image&rdquo; or &ldquo;Generate &amp; Download&rdquo;</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
