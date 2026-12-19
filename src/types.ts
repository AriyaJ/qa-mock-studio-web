export type LanguageMode = 'th' | 'en' | 'mixed';
export type LengthMode = 'exact' | 'range';
export type SizeUnit = 'KB' | 'MB';
export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'svg';
export type ImageStyle = 'placeholder' | 'pattern' | 'avatar';
export type FileType = 'pdf' | 'xlsx' | 'docx';
export type PdfContentMode = 'paragraphs' | 'table';
export type TabKey = 'data' | 'image' | 'file';
export type UiLang = 'en' | 'th';
export type ThemeMode = 'light' | 'dark';
export type BoundaryTag = 'below-min' | 'above-max' | 'in-range';

export interface FieldLengthLimit {
  enabled: boolean;
  min: number;
  max: number;
}

export interface FieldLengthControls {
  fullName: FieldLengthLimit;
  email: FieldLengthLimit;
  address: FieldLengthLimit;
}

export interface DataGeneratorConfig {
  language: LanguageMode;
  count: number;
  includePrefix: boolean;
  formatPhoneWithHyphen: boolean;
  formatIdWithHyphen: boolean;
  fieldLengthControls?: FieldLengthControls;
  includeBoundaryEdgeCases?: boolean;
  paragraphLengthMode: LengthMode;
  paragraphExactLength: number;
  paragraphMinLength: number;
  paragraphMaxLength: number;
}

export interface GeneratedRecord {
  index: number;
  language: 'th' | 'en';
  fullName: string;
  firstName: string;
  lastName: string;
  phone: string;
  thaiId: string;
  address: string;
  email: string;
  birthDate: string;
  paragraph: string;
  paragraphLength: number;
  boundaryTag?: BoundaryTag;
}

export interface ImageGeneratorConfig {
  width: number;
  height: number;
  format: ImageFormat;
  style: ImageStyle;
  text: string;
  bgColor: string;
  enableTargetSize: boolean;
  targetSizeValue: string;
  targetSizeUnit: SizeUnit;
}

export interface FileGeneratorConfig {
  fileType: FileType;
  language: LanguageMode;
  fileName: string;
  pages: number;
  pdfContentMode: PdfContentMode;
  sheets: number;
  rows: number;
  enableTargetSize: boolean;
  targetSizeValue: string;
  targetSizeUnit: SizeUnit;
}
