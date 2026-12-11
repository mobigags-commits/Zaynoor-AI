export interface SupportedLanguage {
  code: string;
  speechCode: string;
  name: string;
  nativeName: string;
  rtl?: boolean;
  romanized?: boolean;
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  { code: 'auto', speechCode: 'en-US', name: 'Auto-Detect Language', nativeName: 'Auto (All Languages)' },
  { code: 'ur', speechCode: 'ur-PK', name: 'Urdu', nativeName: 'اردو (پاکستان)', rtl: true },
  { code: 'roman-ur', speechCode: 'ur-PK', name: 'Roman Urdu', nativeName: 'Roman Urdu (Aap kaisay hain)', romanized: true },
  { code: 'en', speechCode: 'en-US', name: 'English', nativeName: 'English (US / Global)' },
  { code: 'ar', speechCode: 'ar-SA', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'hi', speechCode: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'pa', speechCode: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ / پنجابی' },
  { code: 'ps', speechCode: 'ps-AF', name: 'Pashto', nativeName: 'پښتو', rtl: true },
  { code: 'fa', speechCode: 'fa-IR', name: 'Persian (Farsi)', nativeName: 'فارسی', rtl: true },
  { code: 'bn', speechCode: 'bn-BD', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'tr', speechCode: 'tr-TR', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'zh', speechCode: 'zh-CN', name: 'Chinese (Mandarin)', nativeName: '中文 (简体)' },
  { code: 'ja', speechCode: 'ja-JP', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', speechCode: 'ko-KR', name: 'Korean', nativeName: '한국어' },
  { code: 'fr', speechCode: 'fr-FR', name: 'French', nativeName: 'Français' },
  { code: 'de', speechCode: 'de-DE', name: 'German', nativeName: 'Deutsch' },
  { code: 'es', speechCode: 'es-ES', name: 'Spanish', nativeName: 'Español' },
  { code: 'pt', speechCode: 'pt-BR', name: 'Portuguese', nativeName: 'Português' },
  { code: 'ru', speechCode: 'ru-RU', name: 'Russian', nativeName: 'Русский' },
  { code: 'it', speechCode: 'it-IT', name: 'Italian', nativeName: 'Italiano' },
  { code: 'id', speechCode: 'id-ID', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'ms', speechCode: 'ms-MY', name: 'Malay', nativeName: 'Bahasa Melayu' },
  { code: 'ta', speechCode: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'nl', speechCode: 'nl-NL', name: 'Dutch', nativeName: 'Nederlands' },
];

export const VOICE_PERSONAS = [
  { id: 'Kore', label: 'Kore — Clear & Natural (Female)', gender: 'female' as const },
  { id: 'Zephyr', label: 'Zephyr — Warm & Expressive (Female)', gender: 'female' as const },
  { id: 'Puck', label: 'Puck — Friendly & Conversational (Male)', gender: 'male' as const },
  { id: 'Charon', label: 'Charon — Deep & Authoritative (Male)', gender: 'male' as const },
  { id: 'Fenrir', label: 'Fenrir — Energetic & Crisp (Male)', gender: 'male' as const },
];

export const VOICE_STYLES = [
  { id: 'natural', label: 'Natural Conversational', prompt: 'Warm, clear, natural human conversational voice' },
  { id: 'news-anchor', label: 'Professional Anchor', prompt: 'Clear, articulate, poised news anchor delivery' },
  { id: 'warm-educator', label: 'Helpful Educator', prompt: 'Patient, encouraging teacher explaining clearly' },
  { id: 'executive', label: 'Executive Concise', prompt: 'Confident, crisp, executive assistant tone' },
];

export const isRtlText = (text: string): boolean => {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
};
