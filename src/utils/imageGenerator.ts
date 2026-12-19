import { MAX_IMAGE_DIM, MIN_IMAGE_DIM } from '../constants';
import { ImageFormat, ImageGeneratorConfig } from '../types';
import {
  padJpegToExactSize,
  padPngToExactSize,
  padSvgToExactSize,
  padWebpToExactSize,
  validateTargetSize,
} from './bytePadding';

export function validateImageConfig(config: ImageGeneratorConfig): {
  error: string | null;
  targetBytes: number | null;
} {
  if (
    !Number.isInteger(config.width) ||
    config.width < MIN_IMAGE_DIM ||
    config.width > MAX_IMAGE_DIM
  ) {
    return {
      error: `Image width must be an integer between ${MIN_IMAGE_DIM} and ${MAX_IMAGE_DIM} px.`,
      targetBytes: null,
    };
  }
  if (
    !Number.isInteger(config.height) ||
    config.height < MIN_IMAGE_DIM ||
    config.height > MAX_IMAGE_DIM
  ) {
    return {
      error: `Image height must be an integer between ${MIN_IMAGE_DIM} and ${MAX_IMAGE_DIM} px.`,
      targetBytes: null,
    };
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

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function adjustHexBrightness(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#334155';
  const r = Math.min(255, Math.max(0, parseInt(clean.slice(0, 2), 16) + amount));
  const g = Math.min(255, Math.max(0, parseInt(clean.slice(2, 4), 16) + amount));
  const b = Math.min(255, Math.max(0, parseInt(clean.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 165 ? '#0f172a' : '#ffffff';
}

export function buildSvgMarkup(config: ImageGeneratorConfig): string {
  const { width, height, style, bgColor, text } = config;
  const label = text.trim() || `${width} × ${height}`;
  const fg = getContrastTextColor(bgColor);
  const bg2 = adjustHexBrightness(bgColor, -35);
  const minDim = Math.min(width, height);
  const fontSize = Math.max(10, Math.min(72, Math.round(minDim * 0.11)));
  const subFontSize = Math.max(8, Math.round(fontSize * 0.45));

  let decor = '';
  if (style === 'pattern') {
    decor = `
      <defs>
        <pattern id="diag" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="32" fill="${fg}" fill-opacity="0.12" />
        </pattern>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#diag)" />
    `;
  } else if (style === 'avatar') {
    const r = Math.max(1, Math.round(minDim * 0.34));
    decor = `
      <circle cx="${width / 2}" cy="${height / 2}" r="${r}" fill="${fg}" fill-opacity="0.16" stroke="${fg}" stroke-opacity="0.35" stroke-width="${Math.max(1, Math.round(minDim * 0.015))}" />
    `;
  }

  const displayText =
    style === 'avatar' && text.trim()
      ? text.trim().slice(0, 2).toUpperCase()
      : label;

  const subText =
    minDim >= 90 && (text.trim() || style === 'avatar')
      ? `<text x="50%" y="${Math.round(height / 2 + fontSize * 0.85)}" font-family="Sarabun, Inter, sans-serif" font-size="${subFontSize}" fill="${fg}" fill-opacity="0.82" text-anchor="middle" dominant-baseline="middle">${width} × ${height} px</text>`
      : '';

  const mainLabel =
    minDim >= 24
      ? `<text x="50%" y="${subText ? Math.round(height / 2 - fontSize * 0.15) : '50%'}" font-family="Sarabun, Inter, sans-serif" font-weight="600" font-size="${fontSize}" fill="${fg}" text-anchor="middle" dominant-baseline="middle">${escapeXml(displayText)}</text>`
      : '';

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<defs><linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${escapeXml(bgColor)}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>`,
    `<rect width="${width}" height="${height}" fill="url(#bgGrad)"/>`,
    decor.trim(),
    minDim >= 80
      ? `<rect x="4" y="4" width="${Math.max(0, width - 8)}" height="${Math.max(0, height - 8)}" fill="none" stroke="${fg}" stroke-opacity="0.22" stroke-width="2" rx="8"/>`
      : '',
    mainLabel,
    subText,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('');
}

function getExtension(format: ImageFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

export interface GeneratedImageResult {
  blob: Blob;
  filename: string;
  width: number;
  height: number;
  format: ImageFormat;
  bytes: number;
}

export async function generateMockImage(
  config: ImageGeneratorConfig
): Promise<GeneratedImageResult> {
  const { error, targetBytes } = validateImageConfig(config);
  if (error) {
    throw new Error(error);
  }

  const ext = getExtension(config.format);
  const filename = `mock-${config.width}x${config.height}.${ext}`;

  if (config.format === 'svg') {
    const svg = buildSvgMarkup(config);
    const blob =
      targetBytes !== null
        ? padSvgToExactSize(svg, targetBytes)
        : new Blob([svg], { type: 'image/svg+xml' });
    return {
      blob,
      filename,
      width: config.width,
      height: config.height,
      format: config.format,
      bytes: blob.size,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = config.width;
  canvas.height = config.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context in this browser.');
  }

  const { width, height, bgColor, style, text } = config;
  const fg = getContrastTextColor(bgColor);
  const bg2 = adjustHexBrightness(bgColor, -35);

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bgColor);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (style === 'pattern') {
    ctx.save();
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.12;
    const step = 32;
    ctx.translate(width / 2, height / 2);
    ctx.rotate(Math.PI / 4);
    const diag = Math.ceil(Math.sqrt(width * width + height * height));
    for (let x = -diag; x < diag; x += step) {
      ctx.fillRect(x, -diag, 12, diag * 2);
    }
    ctx.restore();
  } else if (style === 'avatar') {
    const r = Math.max(1, Math.min(width, height) * 0.34);
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.16;
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(1, Math.round(Math.min(width, height) * 0.015));
    ctx.strokeStyle = fg;
    ctx.stroke();
    ctx.restore();
  }

  const minDim = Math.min(width, height);
  if (minDim >= 80) {
    ctx.save();
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, Math.max(0, width - 8), Math.max(0, height - 8));
    ctx.restore();
  }

  if (minDim >= 24) {
    const fontSize = Math.max(10, Math.min(72, Math.round(minDim * 0.11)));
    const label =
      style === 'avatar' && text.trim()
        ? text.trim().slice(0, 2).toUpperCase()
        : text.trim() || `${width} × ${height}`;
    ctx.save();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${fontSize}px "Sarabun", "Inter", sans-serif`;

    const showSub = minDim >= 90 && (text.trim() || style === 'avatar');
    ctx.fillText(label, width / 2, showSub ? height / 2 - fontSize * 0.18 : height / 2);

    if (showSub) {
      const subFontSize = Math.max(8, Math.round(fontSize * 0.45));
      ctx.globalAlpha = 0.82;
      ctx.font = `400 ${subFontSize}px "Sarabun", "Inter", sans-serif`;
      ctx.fillText(`${width} × ${height} px`, width / 2, height / 2 + fontSize * 0.82);
    }
    ctx.restore();
  }

  const mime = `image/${config.format}`;
  const quality = config.format === 'png' ? undefined : 0.92;
  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Browser failed to encode ${config.format}.`))),
      mime,
      quality
    );
  });

  if (targetBytes === null) {
    return {
      blob: rawBlob,
      filename,
      width,
      height,
      format: config.format,
      bytes: rawBlob.size,
    };
  }

  const rawBytes = new Uint8Array(await rawBlob.arrayBuffer());
  let finalBlob: Blob;
  if (config.format === 'png') {
    finalBlob = padPngToExactSize(rawBytes, targetBytes);
  } else if (config.format === 'jpeg') {
    finalBlob = padJpegToExactSize(rawBytes, targetBytes);
  } else {
    finalBlob = padWebpToExactSize(rawBytes, width, height, targetBytes);
  }

  return {
    blob: finalBlob,
    filename,
    width,
    height,
    format: config.format,
    bytes: finalBlob.size,
  };
}
