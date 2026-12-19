export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  proOnly?: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'auto', name: 'Auto-Detect', nativeName: 'Detect automatically' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', proOnly: true },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', proOnly: true },
  { code: 'ko', name: 'Korean', nativeName: '한국어', proOnly: true },
  { code: 'zh', name: 'Chinese', nativeName: '中文', proOnly: true },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', proOnly: true },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', proOnly: true },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', proOnly: true },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', proOnly: true },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', proOnly: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', proOnly: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', proOnly: true },
];
