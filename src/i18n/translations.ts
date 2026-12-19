import { ThemeMode, UiLang } from '../types';

export interface AppStrings {
  header: {
    subtitle: string;
    tabData: string;
    tabImage: string;
    tabFile: string;
    themeToDark: string;
    themeToLight: string;
    langAria: string;
  };
  footer: string;
  common: {
    langTh: string;
    langEn: string;
    langMixed: string;
    sizeKb: string;
    sizeMb: string;
    unitLabel: string;
    sizeValueLabel: string;
    sizePresetsLabel: string;
    targetSizeHeading: (maxMb: number) => string;
  };
  data: {
    heading: string;
    desc: string;
    languageLabel: string;
    recordsLabel: (min: number, max: number) => string;
    includePrefix: string;
    phoneHyphen: string;
    idHyphen: string;
    fieldLimitsHeading: string;
    fullNameLabel: (min: number, max: number) => string;
    emailLabel: (min: number, max: number) => string;
    addressLabel: (min: number, max: number) => string;
    minPlaceholder: string;
    maxPlaceholder: string;
    autoDynamicCount: string;
    includeBvaEdges: string;
    dynamicSyncNote: (count: number, includeBva: boolean) => string;
    bvaBelowMin: string;
    bvaAboveMax: string;
    bvaInRange: string;
    bvaSectionHeading: string;
    bvaSectionDesc: string;
    bvaSectionBadge: (n: number) => string;
    inRangeSectionHeading: string;
    inRangeSectionDesc: string;
    paragraphHeading: string;
    lengthModeLabel: string;
    lengthExact: string;
    lengthRange: string;
    exactCharsLabel: (min: number, max: string) => string;
    minLenLabel: string;
    maxLenLabel: string;
    modeNote: string;
    btnGenerate: string;
    btnCopyJson: string;
    btnExportJson: string;
    btnExportCsv: string;
    resultsHeading: string;
    resultsDesc: string;
    recordBadge: (n: number) => string;
    fieldName: string;
    fieldPhone: string;
    fieldThaiId: string;
    fieldEmail: string;
    fieldBirthDate: string;
    fieldAddress: string;
    fieldParagraph: string;
    charsBadge: (n: number) => string;
    generatedStatus: (n: number, lang: string) => string;
    copiedJsonStatus: (n: number) => string;
    exportedJsonStatus: (n: number) => string;
    exportedCsvStatus: (n: number) => string;
    copiedFieldStatus: (label: string) => string;
    noRecordsCopy: string;
    noRecordsExport: string;
  };
  image: {
    heading: string;
    desc: (maxMb: number) => string;
    widthLabel: (min: number, max: number) => string;
    heightLabel: (min: number, max: number) => string;
    presetsLabel: string;
    formatLabel: string;
    styleLabel: string;
    stylePlaceholder: string;
    stylePattern: string;
    styleAvatar: string;
    overlayTextLabel: string;
    overlayPlaceholder: string;
    bgColorLabel: string;
    enableSizeLabel: string;
    sizePresetMax: (maxMb: number) => string;
    btnPreview: string;
    btnDownload: string;
    btnBusy: string;
    previewHeading: string;
    previewReady: string;
    previewHint: string;
    previewUpdated: string;
    downloadedStatus: (name: string, rawBytes: string, human: string) => string;
    targetNote: (val: string, unit: string) => string;
  };
  file: {
    heading: string;
    desc: (maxMb: number) => string;
    typeLabel: string;
    typePdf: string;
    typeXlsx: string;
    typeDocx: string;
    contentLangLabel: string;
    filenameLabel: string;
    pagesLabel: (min: number, max: number) => string;
    pdfLayoutLabel: string;
    pdfParagraphs: string;
    pdfTable: string;
    sheetsLabel: (min: number, max: number) => string;
    rowsLabel: (min: number, max: number) => string;
    enableSizeLabel: string;
    sizePresetMax: (maxMb: number) => string;
    btnGenerate: string;
    btnBusy: string;
    specHeading: string;
    specReady: string;
    specPdfTitle: string;
    specPdfDesc: string;
    specXlsxTitle: string;
    specXlsxDesc: string;
    specDocxTitle: string;
    specDocxDesc: string;
    specCapTitle: string;
    specCapDesc: (maxMb: number) => string;
    liveSummaryTitle: string;
    liveFilename: string;
    liveType: string;
    liveLang: string;
    liveStructure: string;
    liveSize: string;
    liveSizeAuto: string;
    liveSizeInvalid: string;
    pdfStructureSummary: (pages: string, layout: string) => string;
    wordStructureSummary: (pages: string, breaks: string) => string;
    excelStructureSummary: (sheets: string, rows: string, total: string) => string;
    downloadedStatus: (name: string, rawBytes: string, human: string) => string;
  };
}

export const TRANSLATIONS: Record<UiLang, AppStrings> = {
  en: {
    header: {
      subtitle: 'Bilingual Test Data, Image & Document Generator (Client-Side • Max 150 MB)',
      tabData: 'Mock Data',
      tabImage: 'Mock Image',
      tabFile: 'Mock File',
      themeToDark: 'Dark',
      themeToLight: 'Light',
      langAria: 'Interface language',
    },
    footer: 'QA Mock Studio • 100% client-side synthetic data generator for Software Testing & QA portfolios.',
    common: {
      langTh: 'Thai (TH)',
      langEn: 'English (EN)',
      langMixed: 'Mixed (TH + EN)',
      sizeKb: 'KB (1,024 B)',
      sizeMb: 'MB (1,048,576 B)',
      unitLabel: 'Unit',
      sizeValueLabel: 'Size Value',
      sizePresetsLabel: 'Size Presets:',
      targetSizeHeading: (maxMb) => `Target File Size (Max ${maxMb} MB)`,
    },
    data: {
      heading: 'Personal Data & Paragraph Generator',
      desc: 'Synthetic Thai & English profiles with valid Mod 11 National ID and visible character length control.',
      languageLabel: 'Data Language',
      recordsLabel: (min, max) => `Records (${min}–${max})`,
      includePrefix: 'Include Name Prefix (นาย/นาง/Mr./Ms.)',
      phoneHyphen: 'Format Phone with Hyphens (081-234-5678)',
      idHyphen: 'Format Thai ID with Hyphens',
      fieldLimitsHeading: 'Field Length Controls (Min–Max)',
      fullNameLabel: (min, max) => `Full Name (${min}–${max})`,
      emailLabel: (min, max) => `Email (${min}–${max})`,
      addressLabel: (min, max) => `Address (${min}–${max})`,
      minPlaceholder: 'Min',
      maxPlaceholder: 'Max',
      autoDynamicCount: 'Auto-adjust Records to cover full range',
      includeBvaEdges: 'Include out-of-range Edge Cases (Min−1 & Max+1 at #1, #2)',
      dynamicSyncNote: (count, includeBva) =>
        includeBva
          ? `Auto-set to ${count} records (2 BVA edges + ${Math.max(0, count - 2)} range values)`
          : `Auto-set to ${count} records (covering full range without duplicates)`,
      bvaBelowMin: 'BVA: Min−1',
      bvaAboveMax: 'BVA: Max+1',
      bvaInRange: 'In Range',
      bvaSectionHeading: 'Boundary Edge Cases (Min−1 / Max+1)',
      bvaSectionDesc: 'Out-of-range values for negative & boundary validation — separated on the right.',
      bvaSectionBadge: (n) => `${n} edge case${n === 1 ? '' : 's'}`,
      inRangeSectionHeading: 'In-Range Records (Min – Max)',
      inRangeSectionDesc: 'Valid records covering the configured Min–Max length range.',
      paragraphHeading: 'Paragraph Length Control',
      lengthModeLabel: 'Length Mode',
      lengthExact: 'Exact Length',
      lengthRange: 'Range (Min – Max)',
      exactCharsLabel: (min, max) => `Exact Chars (${min}–${max})`,
      minLenLabel: 'Min Length',
      maxLenLabel: 'Max Length',
      modeNote: 'Counts visible characters (graphemes) and cuts safely on word boundaries.',
      btnGenerate: 'Generate Data',
      btnCopyJson: 'Copy JSON',
      btnExportJson: 'Export JSON',
      btnExportCsv: 'Export CSV',
      resultsHeading: 'Generated Records',
      resultsDesc: 'Click any field value to copy it directly.',
      recordBadge: (n) => `${n} record${n === 1 ? '' : 's'}`,
      fieldName: 'Full Name',
      fieldPhone: 'Phone',
      fieldThaiId: 'Thai National ID (Mod 11)',
      fieldEmail: 'Email',
      fieldBirthDate: 'Birth Date',
      fieldAddress: 'Address',
      fieldParagraph: 'Paragraph',
      charsBadge: (n) => `${n} chars`,
      generatedStatus: (n, lang) => `Generated ${n} ${n === 1 ? 'record' : 'records'} (${lang}).`,
      copiedJsonStatus: (n) => `Copied ${n} record(s) as JSON to clipboard.`,
      exportedJsonStatus: (n) => `Exported ${n} record(s) to JSON.`,
      exportedCsvStatus: (n) => `Exported ${n} record(s) to CSV (UTF-8 BOM).`,
      copiedFieldStatus: (label) => `Copied ${label}.`,
      noRecordsCopy: 'No records to copy. Generate data first.',
      noRecordsExport: 'No records to export. Generate data first.',
    },
    image: {
      heading: 'Mock Image Generator',
      desc: (maxMb) => `Custom pixel resolution, format, visual style, and exact target file size up to ${maxMb} MB.`,
      widthLabel: (min, max) => `Width (px, ${min}–${max})`,
      heightLabel: (min, max) => `Height (px, ${min}–${max})`,
      presetsLabel: 'Presets:',
      formatLabel: 'Image Format',
      styleLabel: 'Visual Style',
      stylePlaceholder: 'Solid Gradient + Size Label',
      stylePattern: 'Diagonal Pattern Overlay',
      styleAvatar: 'Avatar Circle / Initials',
      overlayTextLabel: 'Overlay Text (optional, TH/EN)',
      overlayPlaceholder: 'Defaults to width × height',
      bgColorLabel: 'Background Color',
      enableSizeLabel: 'Enforce Exact Target File Size (valid metadata padding, image remains viewable)',
      sizePresetMax: (maxMb) => `${maxMb} MB (Max)`,
      btnPreview: 'Preview Image',
      btnDownload: 'Generate & Download',
      btnBusy: 'Generating…',
      previewHeading: 'Image Preview',
      previewReady: 'Ready — configure dimensions and click Preview or Download.',
      previewHint: 'Click “Preview Image” or “Generate & Download”',
      previewUpdated: 'Preview updated.',
      downloadedStatus: (name, rawBytes, human) => `Downloaded ${name} (${rawBytes} bytes / ${human}).`,
      targetNote: (val, unit) => `Target download size: ${val} ${unit} (preview unpadded for speed)`,
    },
    file: {
      heading: 'Mock Document Generator (PDF / Excel / Word)',
      desc: (maxMb) => `Specify page count or rows & sheets, optional exact file size (max ${maxMb} MB), or both together.`,
      typeLabel: 'Document Type',
      typePdf: 'PDF (.pdf — Embedded Thai Font)',
      typeXlsx: 'Excel (.xlsx — Text-Safe Phone & ID)',
      typeDocx: 'Word (.docx — Explicit Page Breaks)',
      contentLangLabel: 'Content Language',
      filenameLabel: 'Output Filename (extension added automatically)',
      pagesLabel: (min, max) => `Number of Pages (${min}–${max})`,
      pdfLayoutLabel: 'PDF Content Layout',
      pdfParagraphs: 'Profile + Paragraphs',
      pdfTable: 'Personal Data List / Table',
      sheetsLabel: (min, max) => `Number of Sheets (${min}–${max})`,
      rowsLabel: (min, max) => `Data Rows per Sheet (${min}–${max})`,
      enableSizeLabel: 'Enforce Exact Target File Size (valid container padding, file opens normally)',
      sizePresetMax: (maxMb) => `${maxMb} MB (Max)`,
      btnGenerate: 'Generate & Download File',
      btnBusy: 'Building Document…',
      specHeading: 'Document Specification',
      specReady: 'Ready — choose PDF, Excel (.xlsx), or Word (.docx).',
      specPdfTitle: 'PDF (.pdf)',
      specPdfDesc: 'Embeds Sarabun Thai TTF font via fontkit and uses ISO 32000 incremental stream updates for exact file sizing.',
      specXlsxTitle: 'Excel (.xlsx)',
      specXlsxDesc: 'Stores Phone Numbers and 13-digit Thai National IDs explicitly as Text (@) so leading zeros are never stripped.',
      specDocxTitle: 'Word (.docx)',
      specDocxDesc: 'Uses explicit OpenXML page breaks between pages and uncompressed docProps/padding.bin entries for instant sizing up to 150 MB.',
      specCapTitle: 'Browser Safety Cap',
      specCapDesc: (maxMb) => `Maximum target size is strictly enforced at ${maxMb} MB (157,286,400 bytes) to protect browser memory.`,
      liveSummaryTitle: 'Live Output Summary',
      liveFilename: 'Filename',
      liveType: 'Format',
      liveLang: 'Language',
      liveStructure: 'Structure',
      liveSize: 'Target Size',
      liveSizeAuto: 'Auto (content size)',
      liveSizeInvalid: 'Invalid / Exceeds 150 MB',
      pdfStructureSummary: (pages, layout) => `${pages} page(s) • ${layout}`,
      wordStructureSummary: (pages, breaks) => `${pages} page(s) • ${breaks} page break(s)`,
      excelStructureSummary: (sheets, rows, total) => `${sheets} sheet(s) × ${rows} row(s) (${total} data rows)`,
      downloadedStatus: (name, rawBytes, human) => `Downloaded ${name} (${rawBytes} bytes / ${human}).`,
    },
  },
  th: {
    header: {
      subtitle: 'เครื่องมือจำลองข้อมูล รูปภาพ และเอกสารสองภาษา (ทำงานบนเบราว์เซอร์ • สูงสุด 150 MB)',
      tabData: 'ข้อมูลจำลอง',
      tabImage: 'สร้างรูปภาพ',
      tabFile: 'สร้างเอกสาร',
      themeToDark: 'โหมดมืด',
      themeToLight: 'โหมดสว่าง',
      langAria: 'ภาษาหน้าจอ',
    },
    footer: 'QA Mock Studio • เครื่องมือสร้างข้อมูลจำลองฝั่งเบราว์เซอร์ 100% สำหรับงาน Software Testing และ Portfolio',
    common: {
      langTh: 'ไทย (TH)',
      langEn: 'อังกฤษ (EN)',
      langMixed: 'ผสม (TH + EN)',
      sizeKb: 'KB (1,024 ไบต์)',
      sizeMb: 'MB (1,048,576 ไบต์)',
      unitLabel: 'หน่วย',
      sizeValueLabel: 'ขนาดไฟล์เป้าหมาย',
      sizePresetsLabel: 'ขนาดด่วน:',
      targetSizeHeading: (maxMb) => `กำหนดขนาดไฟล์เป้าหมาย (สูงสุด ${maxMb} MB)`,
    },
    data: {
      heading: 'สร้างข้อมูลส่วนบุคคลและข้อความพารากราฟ',
      desc: 'สุ่มข้อมูลไทยและอังกฤษ พร้อมเลขบัตรประชาชน Mod 11 ที่ผ่านการตรวจสอบ และควบคุมจำนวนตัวอักษรที่มองเห็นจริง',
      languageLabel: 'ภาษาของข้อมูล',
      recordsLabel: (min, max) => `จำนวนรายการ (${min}–${max})`,
      includePrefix: 'ใส่คำนำหน้าชื่อ (นาย/นาง/Mr./Ms.)',
      phoneHyphen: 'ใส่ขีดคั่นเบอร์โทร (081-234-5678)',
      idHyphen: 'ใส่ขีดคั่นเลขบัตรประชาชน',
      fieldLimitsHeading: 'กำหนดความยาวรายฟิลด์ (Min–Max)',
      fullNameLabel: (min, max) => `ชื่อ-นามสกุล (${min}–${max})`,
      emailLabel: (min, max) => `อีเมล (${min}–${max})`,
      addressLabel: (min, max) => `ที่อยู่ (${min}–${max})`,
      minPlaceholder: 'ต่ำสุด',
      maxPlaceholder: 'สูงสุด',
      autoDynamicCount: 'ปรับจำนวนรายการอัตโนมัติให้ครอบคลุมช่วงค่าทั้งหมด',
      includeBvaEdges: 'สร้างเคสขอบเขตเกินช่วง (Min−1 และ Max+1 ไว้ที่อันดับ #1, #2)',
      dynamicSyncNote: (count, includeBva) =>
        includeBva
          ? `ปรับอัตโนมัติเป็น ${count} รายการ (เคสขอบเขต 2 รายการ + ช่วงค่า ${Math.max(0, count - 2)} รายการ)`
          : `ปรับอัตโนมัติเป็น ${count} รายการ (ครอบคลุมช่วงค่าครบไม่ซ้ำ)`,
      bvaBelowMin: 'ขอบเขต: Min−1',
      bvaAboveMax: 'ขอบเขต: Max+1',
      bvaInRange: 'ในขอบเขต',
      bvaSectionHeading: 'เคสขอบเขตเกินช่วง (Min−1 / Max+1)',
      bvaSectionDesc: 'ข้อมูลเกินช่วงสำหรับเทสต์ Negative / Boundary แยกไว้ทางขวาเพื่อหยิบใช้ทันที',
      bvaSectionBadge: (n) => `${n} เคสขอบเขต`,
      inRangeSectionHeading: 'ข้อมูลในขอบเขต (Min – Max)',
      inRangeSectionDesc: 'ข้อมูลปกติที่ครอบคลุมช่วงความยาว Min–Max ที่กำหนด',
      paragraphHeading: 'กำหนดความยาวข้อความพารากราฟ',
      lengthModeLabel: 'โหมดความยาว',
      lengthExact: 'ระบุจำนวนเป๊ะ (Exact)',
      lengthRange: 'ระบุช่วง (Min – Max)',
      exactCharsLabel: (min, max) => `จำนวนตัวอักษร (${min}–${max})`,
      minLenLabel: 'ต่ำสุด',
      maxLenLabel: 'สูงสุด',
      modeNote: 'นับเฉพาะตัวอักษรที่มองเห็นจริง (Visible Characters) และตัดคำแบบปลอดภัย (Word-Safe)',
      btnGenerate: 'สร้างข้อมูล',
      btnCopyJson: 'คัดลอก JSON',
      btnExportJson: 'ส่งออก JSON',
      btnExportCsv: 'ส่งออก CSV',
      resultsHeading: 'ผลลัพธ์ข้อมูลที่สร้าง',
      resultsDesc: 'คลิกที่แต่ละช่องเพื่อคัดลอกค่าได้ทันที',
      recordBadge: (n) => `${n} รายการ`,
      fieldName: 'ชื่อ-นามสกุล',
      fieldPhone: 'เบอร์โทรศัพท์',
      fieldThaiId: 'เลขบัตรประชาชน (Mod 11)',
      fieldEmail: 'อีเมล',
      fieldBirthDate: 'วันเกิด',
      fieldAddress: 'ที่อยู่',
      fieldParagraph: 'ข้อความพารากราฟ',
      charsBadge: (n) => `${n} ตัวอักษร`,
      generatedStatus: (n, lang) => `สร้างข้อมูลเรียบร้อยแล้ว ${n} รายการ (${lang})`,
      copiedJsonStatus: (n) => `คัดลอกข้อมูล ${n} รายการเป็น JSON แล้ว`,
      exportedJsonStatus: (n) => `ส่งออกไฟล์ JSON จำนวน ${n} รายการแล้ว`,
      exportedCsvStatus: (n) => `ส่งออกไฟล์ CSV จำนวน ${n} รายการแล้ว (UTF-8 BOM)`,
      copiedFieldStatus: (label) => `คัดลอก ${label} แล้ว`,
      noRecordsCopy: 'ยังไม่มีข้อมูลให้คัดลอก กรุณากดสร้างข้อมูลก่อน',
      noRecordsExport: 'ยังไม่มีข้อมูลให้ส่งออก กรุณากดสร้างข้อมูลก่อน',
    },
    image: {
      heading: 'สร้างรูปภาพจำลอง',
      desc: (maxMb) => `กำหนดขนาดพิกเซล รูปแบบไฟล์ สไตล์ภาพ และขนาดไฟล์เป้าหมายสูงสุด ${maxMb} MB`,
      widthLabel: (min, max) => `ความกว้าง (px, ${min}–${max})`,
      heightLabel: (min, max) => `ความสูง (px, ${min}–${max})`,
      presetsLabel: 'ขนาดยอดนิยม:',
      formatLabel: 'รูปแบบไฟล์ภาพ',
      styleLabel: 'สไตล์รูปภาพ',
      stylePlaceholder: 'พื้นไล่สี + ป้ายขนาดภาพ',
      stylePattern: 'ลายเส้นทแยง',
      styleAvatar: 'วงกลม Avatar / อักษรย่อ',
      overlayTextLabel: 'ข้อความบนภาพ (ไม่บังคับ, TH/EN)',
      overlayPlaceholder: 'ค่าเริ่มต้นเป็น กว้าง × สูง',
      bgColorLabel: 'สีพื้นหลัง',
      enableSizeLabel: 'บังคับขนาดไฟล์ตามเป้าหมาย (เติม Metadata มาตรฐาน ภาพเปิดได้ปกติ)',
      sizePresetMax: (maxMb) => `${maxMb} MB (สูงสุด)`,
      btnPreview: 'ดูตัวอย่างภาพ',
      btnDownload: 'สร้างและดาวน์โหลด',
      btnBusy: 'กำลังสร้าง…',
      previewHeading: 'ตัวอย่างรูปภาพ',
      previewReady: 'พร้อมใช้งาน — ตั้งค่าขนาดภาพแล้วกดดูตัวอย่างหรือดาวน์โหลด',
      previewHint: 'กดปุ่ม “ดูตัวอย่างภาพ” หรือ “สร้างและดาวน์โหลด”',
      previewUpdated: 'อัปเดตภาพตัวอย่างแล้ว',
      downloadedStatus: (name, rawBytes, human) => `ดาวน์โหลด ${name} แล้ว (${rawBytes} ไบต์ / ${human})`,
      targetNote: (val, unit) => `ขนาดไฟล์ดาวน์โหลดเป้าหมาย: ${val} ${unit} (ภาพตัวอย่างยังไม่เติมขนาดเพื่อความเร็ว)`,
    },
    file: {
      heading: 'สร้างเอกสารจำลอง (PDF / Excel / Word)',
      desc: (maxMb) => `กำหนดจำนวนหน้าหรือแถว/ชีต ควบคู่ขนาดไฟล์เป้าหมายได้สูงสุด ${maxMb} MB`,
      typeLabel: 'ประเภทเอกสาร',
      typePdf: 'PDF (.pdf — ฝังฟอนต์ไทย Sarabun)',
      typeXlsx: 'Excel (.xlsx — เก็บเบอร์โทร/บัตร ปชช. เป็น Text)',
      typeDocx: 'Word (.docx — ใส่ Page Break ชัดเจน)',
      contentLangLabel: 'ภาษาของเนื้อหา',
      filenameLabel: 'ชื่อไฟล์ (ใส่นามสกุลให้อัตโนมัติ)',
      pagesLabel: (min, max) => `จำนวนหน้า (${min}–${max})`,
      pdfLayoutLabel: 'รูปแบบเนื้อหา PDF',
      pdfParagraphs: 'ข้อมูลบุคคล + พารากราฟ',
      pdfTable: 'รายการ/ตารางข้อมูลบุคคล',
      sheetsLabel: (min, max) => `จำนวนชีต (${min}–${max})`,
      rowsLabel: (min, max) => `จำนวนแถวข้อมูลต่อชีต (${min}–${max})`,
      enableSizeLabel: 'บังคับขนาดไฟล์ตามเป้าหมาย (เติมโครงสร้างมาตรฐาน เปิดใช้งานได้ปกติ)',
      sizePresetMax: (maxMb) => `${maxMb} MB (สูงสุด)`,
      btnGenerate: 'สร้างและดาวน์โหลดไฟล์',
      btnBusy: 'กำลังสร้างเอกสาร…',
      specHeading: 'รายละเอียดทางเทคนิค',
      specReady: 'พร้อมใช้งาน — เลือกไฟล์ PDF, Excel (.xlsx) หรือ Word (.docx)',
      specPdfTitle: 'PDF (.pdf)',
      specPdfDesc: 'ฝังฟอนต์ภาษาไทย Sarabun ผ่าน fontkit และขยายขนาดไฟล์ด้วย ISO 32000 Incremental Stream อย่างถูกต้อง',
      specXlsxTitle: 'Excel (.xlsx)',
      specXlsxDesc: 'ฟอร์แมตเบอร์โทรและเลขบัตรประชาชน 13 หลักเป็นข้อความ (@) เสมอ เพื่อไม่ให้เลข 0 นำหน้าหาย',
      specDocxTitle: 'Word (.docx)',
      specDocxDesc: 'แทรก Page Break แยกแต่ละหน้าชัดเจน และเติมขนาดผ่าน docProps/padding.bin แบบไม่บีบอัดสูงสุด 150 MB',
      specCapTitle: 'ขีดจำกัดความปลอดภัยเบราว์เซอร์',
      specCapDesc: (maxMb) => `จำกัดขนาดไฟล์สูงสุดไว้ที่ ${maxMb} MB (157,286,400 ไบต์) เพื่อป้องกันหน่วยความจำเต็ม`,
      liveSummaryTitle: 'สรุปไฟล์ที่จะสร้าง (อัปเดตทันที)',
      liveFilename: 'ชื่อไฟล์',
      liveType: 'ประเภทไฟล์',
      liveLang: 'ภาษาเนื้อหา',
      liveStructure: 'โครงสร้าง',
      liveSize: 'ขนาดเป้าหมาย',
      liveSizeAuto: 'อัตโนมัติ (ตามเนื้อหา)',
      liveSizeInvalid: 'ค่าไม่ถูกต้อง / เกิน 150 MB',
      pdfStructureSummary: (pages, layout) => `${pages} หน้า • ${layout}`,
      wordStructureSummary: (pages, breaks) => `${pages} หน้า • คั่นหน้า ${breaks} จุด`,
      excelStructureSummary: (sheets, rows, total) => `${sheets} ชีต × ${rows} แถว (รวม ${total} แถวข้อมูล)`,
      downloadedStatus: (name, rawBytes, human) => `ดาวน์โหลด ${name} แล้ว (${rawBytes} ไบต์ / ${human})`,
    },
  },
};

export const LANG_STORAGE_KEY = 'qa-mock-studio-lang';
export const THEME_STORAGE_KEY = 'qa-mock-studio-theme';

export function readStoredLang(): UiLang {
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    return val === 'th' ? 'th' : 'en';
  } catch {
    return 'en';
  }
}

export function readStoredTheme(): ThemeMode {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
