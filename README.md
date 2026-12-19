# QA Mock Studio (`qa-mock-studio-web`)

A 100% client-side **React + TypeScript + Vite** web application built for Software Testers and QA Engineers to generate realistic bilingual (**Thai / English / Mixed**) test data, mock images, and mock documents with exact byte-size control up to **150 MB**.

## Features (3 Clean Tabs + UI i18n + Light/Dark Theme)

- **Header Controls**: Instant **UI Language Switcher (EN / ไทย)** and **Light / Dark Theme Toggle**, both persisted in `localStorage`.

1. **Mock Data**
   - Realistic Thai & English names, prefixes, matched addresses (subdistrict / district / province / postal code), mobile numbers, emails, birth dates, and paragraphs.
   - **Valid Thai National ID (13 digits)** passing **Mod 11** checksum validation.
   - **Field Length Controls (Min–Max) + BVA Mode**: Optional character length bounds for **Full Name** (`2–500`), **Email** (`6–254`, valid RFC format), and **Address** (`5–1,000`), with **Auto-adjust Records**, **systematic full-range coverage** (zero redundant duplicates), and **out-of-range Edge Cases (`Min−1` at #1, `Max+1` at #2)**.
   - **Paragraph Length Control**: Exact length or Min–Max range, measured in **Visible Characters (Graphemes)** via `Intl.Segmenter` with **Word-Safe** cutting.
   - Batch generation (`1–1,000` records), Copy JSON, Export JSON, Export CSV (UTF-8 BOM).

2. **Mock Image**
   - Custom resolution (`1–8,192 px`, e.g., `600×600`) with quick presets (`256×256`, `600×600`, `1280×720`, `1920×1080`).
   - Formats: **PNG**, **JPEG**, **WebP**, **SVG**.
   - Styles: Gradient Placeholder, Diagonal Pattern, Avatar Circle + TH/EN overlay text.
   - Optional exact target file size (`KB` / `MB`, max **150 MB**) using spec-compliant metadata padding (`tEXt`, `COM`, `VP8X+XMP`, XML comment).

3. **Mock File**
   - **PDF (`.pdf`)** — Embedded **Sarabun** Thai TTF font via `pdf-lib` + `@pdf-lib/fontkit`, configurable page count (`1–200`), ISO 32000 incremental stream padding.
   - **Excel (`.xlsx`)** — Configurable sheets (`1–20`) & rows (`1–5,000`), Phone & Thai ID stored explicitly as Text (`@`) so leading zeros are preserved.
   - **Word (`.docx`)** — Configurable page count (`1–200`) with explicit OpenXML page breaks.
   - All document types support optional exact target file size up to **150 MB** (strictly rejects `> 150 MB`, e.g., `151 MB`) via chunked 1 MB buffer reuse.

## Local Development

```bash
npm install
npm run dev
```

## Unit Tests & Production Build

```bash
npm run test:run
npm run build
npm run preview -- --port 4173
```

## Free Deployment (GitHub + Vercel)

1. Push this repository to GitHub.
2. Import the repository into [Vercel](https://vercel.com/new) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Every push to `main` automatically rebuilds and deploys to your free HTTPS URL.

## Companion Test Automation Repositories

- `qa-mock-studio-playwright` — Playwright (TypeScript, Page Object Model) E2E test suite
- `qa-mock-studio-robot` — Robot Framework (`Browser` Library + Python binary file verifier) E2E test suite
