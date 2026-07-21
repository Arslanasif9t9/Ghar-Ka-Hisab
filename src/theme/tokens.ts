// گھر کا حساب — Design tokens (register se liya gaya look)

export const C = {
  bg: '#F7F1E3',        // kareemi kaghaz
  surface: '#FFFFFF',
  ink: '#211E17',
  soft: '#726A58',
  faint: '#A99F88',
  green: '#1B6B4C',     // primary (باقی / paisa)
  greenDeep: '#134F38',
  greenSoft: '#E7F0EA',
  blue: '#27407F',      // qalam ki syahi
  red: '#B23B2E',       // kharch
  amber: '#E1962F',
  line: '#EADFC7',
  line2: '#E1D4B6',
  white: '#FFFFFF',
} as const;

// entry ki iqsaam (categories) — rang + label
export const CATEGORIES = {
  گروسری: { label: 'گروسری', color: '#5B8C51' },
  بل: { label: 'بل', color: '#B27A2E' },
  فرد: { label: 'فرد کا خرچ', color: '#3F5DA8' },
  متفرق: { label: 'متفرق', color: '#8A8172' },
} as const;

export type Category = keyof typeof CATEGORIES;
export const CATEGORY_LIST = Object.keys(CATEGORIES) as Category[];

export const UNITS = ['کلو', 'پاؤ', 'عدد', 'لیٹر', 'بوتل', 'عام'] as const;
export type Unit = (typeof UNITS)[number];

// Fonts (loaded in _layout)
export const F = {
  urdu: 'NotoNastaliqUrdu_600SemiBold',
  urduMed: 'NotoNastaliqUrdu_500Medium',
  urduBold: 'NotoNastaliqUrdu_700Bold',
  num: 'NotoNaskhArabic_600SemiBold',
  numReg: 'NotoNaskhArabic_500Medium',
  numBold: 'NotoNaskhArabic_700Bold',
} as const;
