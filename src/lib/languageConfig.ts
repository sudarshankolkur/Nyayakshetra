import { Language } from '@/lib/i18n';

/**
 * Independent, per-language configuration.
 * Each language owns its own immutable config object — changing one language
 * can never affect another (no shared mutable voice variable).
 */
export interface LanguageConfig {
  /** App language code */
  code: Language;
  /** BCP-47 locale used for speech recognition and speech synthesis */
  locale: string;
  /** Native display name */
  nativeName: string;
  /** Language name used in AI prompts / TTS direction */
  promptName: string;
  /** Preferred AI TTS voice for this language (independent per language) */
  ttsVoice: string;
  /** Ordered fallback locale prefixes for browser voice selection */
  voiceFallbacks: string[];
  /** Speech rate for browser synthesis */
  rate: number;
}

export const LANGUAGE_CONFIG: Record<Language, LanguageConfig> = Object.freeze({
  en: Object.freeze({
    code: 'en',
    locale: 'en-IN',
    nativeName: 'English',
    promptName: 'Indian English',
    ttsVoice: 'Puck',
    voiceFallbacks: ['en-in', 'en'],
    rate: 0.95,
  }),
  hi: Object.freeze({
    code: 'hi',
    locale: 'hi-IN',
    nativeName: 'हिन्दी',
    promptName: 'Hindi',
    ttsVoice: 'Kore',
    // Hindi must never fall back to a Kannada voice
    voiceFallbacks: ['hi-in', 'hi'],
    rate: 0.88,
  }),
  kn: Object.freeze({
    code: 'kn',
    locale: 'kn-IN',
    nativeName: 'ಕನ್ನಡ',
    promptName: 'Kannada',
    ttsVoice: 'Aoede',
    // Kannada must never fall back to a Hindi voice
    voiceFallbacks: ['kn-in', 'kn'],
    rate: 0.86,
  }),
}) as Record<Language, LanguageConfig>;

export function getLanguageConfig(lang: string): LanguageConfig {
  return LANGUAGE_CONFIG[(lang as Language)] || LANGUAGE_CONFIG.en;
}
