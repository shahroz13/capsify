export interface FontOption {
  id: string;
  name: string;
  assName: string;
  fileName: string;
  scripts: string;
}

export const BUNDLED_FONTS: FontOption[] = [
  {
    id: 'montserrat',
    name: 'Montserrat Bold',
    assName: 'Montserrat',
    fileName: 'Montserrat-Bold.ttf',
    scripts: 'Latin',
  },
  {
    id: 'poppins',
    name: 'Poppins Bold',
    assName: 'Poppins',
    fileName: 'Poppins-Bold.ttf',
    scripts: 'Latin + Devanagari (Hindi)',
  },
  {
    id: 'noto-sans-arabic',
    name: 'Noto Sans Arabic Bold',
    assName: 'Noto Sans Arabic',
    fileName: 'NotoSansArabic-Bold.ttf',
    scripts: 'Arabic + Urdu',
  },
  {
    id: 'cairo',
    name: 'Cairo Bold',
    assName: 'Cairo',
    fileName: 'Cairo-Bold.ttf',
    scripts: 'Arabic + Latin',
  },
  {
    id: 'inter',
    name: 'Inter Bold',
    assName: 'Inter',
    fileName: 'Inter-Bold.ttf',
    scripts: 'Latin',
  },
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    assName: 'Bebas Neue',
    fileName: 'BebasNeue-Regular.ttf',
    scripts: 'Latin Display',
  },
];
