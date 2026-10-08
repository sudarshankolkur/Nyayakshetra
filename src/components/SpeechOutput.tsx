import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { SpeechOutputOverlay } from '@/components/SpeechOutputOverlay';
import { supabase } from '@/integrations/supabase/client';
import { getLanguageConfig } from '@/lib/languageConfig';

interface Props {
  analysis: any;
  /** Language the displayed analysis is currently written in */
  textLanguage?: string | null;
  /** True while the analysis is being translated into the selected language */
  translating?: boolean;
}

type VoiceState = 'idle' | 'processing' | 'speaking' | 'error';

const MSG = {
  en: {
    preparing: 'Preparing voice...',
    speaking: 'Speaking...',
    translation: 'Translation could not be completed. Please try again.',
    failed: 'Voice output could not be generated. Please try again.',
    unavailable: 'Voice output is unavailable for this language on your device.',
  },
  hi: {
    preparing: 'आवाज़ तैयार हो रही है...',
    speaking: 'बोल रहा है...',
    translation: 'अनुवाद पूरा नहीं हो सका। कृपया पुनः प्रयास करें।',
    failed: 'आवाज़ आउटपुट नहीं बन सका। कृपया पुनः प्रयास करें।',
    unavailable: 'आपके डिवाइस पर इस भाषा के लिए आवाज़ उपलब्ध नहीं है।',
  },
  kn: {
    preparing: 'ಧ್ವನಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    speaking: 'ಮಾತನಾಡುತ್ತಿದೆ...',
    translation: 'ಅನುವಾದ ಪೂರ್ಣಗೊಳ್ಳಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    failed: 'ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ರಚಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    unavailable: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಈ ಭಾಷೆಗೆ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ.',
  },
} as const;

// Script validation: the text must actually be in the selected language
const SCRIPT_RE: Record<string, RegExp> = {
  hi: /[\u0900-\u097F]/g,
  kn: /[\u0C80-\u0CFF]/g,
};
function isInLanguage(text: string, lang: string): boolean {
  const re = SCRIPT_RE[lang];
  if (!re) return true; // English: anything readable
  const letters = (text.match(/[\p{L}]/gu) || []).length;
  if (!letters) return false;
  const native = (text.match(re) || []).length;
  return native / letters >= 0.6;
}

// Only one voice can play app-wide
let globalStop: (() => void) | null = null;

export function SpeechOutput({ analysis, textLanguage, translating = false }: Props) {
  const [state, setState] = useState<VoiceState>('idle');
  const [paused, setPaused] = useState(false);
  const [currentSentence, setCurrentSentence] = useState('');
  const [fullText, setFullText] = useState('');
  const sessionRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const { language, t } = useLanguage();
  const m = MSG[(language as keyof typeof MSG)] || MSG.en;

  useEffect(() => {
    const load = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', load);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stop = useCallback(() => {
    sessionRef.current++; // invalidates every in-flight request / callback
    abortRef.current?.abort();
    abortRef.current = null;
    window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
      audioRef.current = null;
    }
    if (globalStop === stopRef.current) globalStop = null;
    setState('idle');
    setPaused(false);
    setCurrentSentence('');
  }, []);
  const stopRef = useRef(stop);
  stopRef.current = stop;

  // Language change or a new response → stop old audio
  useEffect(() => { stop(); }, [language, analysis, stop]);

  const pickVoice = (lang: string): SpeechSynthesisVoice | undefined => {
    const voices = voicesRef.current.length ? voicesRef.current : window.speechSynthesis.getVoices();
    const cfg = getLanguageConfig(lang);
    const score = (v: SpeechSynthesisVoice) => {
      const n = v.name.toLowerCase();
      let s = 0;
      if (v.lang.toLowerCase().replace('_', '-') === cfg.locale.toLowerCase()) s += 100;
      if (n.includes('google')) s += 50;
      if (n.includes('microsoft')) s += 30;
      if (n.includes('natural') || n.includes('neural') || n.includes('online')) s += 20;
      return s;
    };
    for (const prefix of cfg.voiceFallbacks) {
      const matches = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(prefix));
      if (matches.length) return matches.sort((a, b) => score(b) - score(a))[0];
    }
    return undefined;
  };

  const buildText = () => {
    const parts: string[] = [];
    const summary = analysis.case_summary || analysis.summary;
    if (summary) parts.push(summary);
    if (analysis.ipc_sections?.length) {
      parts.push(
        analysis.ipc_sections
          .map((s: any) => `${t('speech.label_section')} ${s.section}: ${s.title}. ${s.description}`)
          .join('. ')
      );
    }
    if (analysis.law_explanation) parts.push(analysis.law_explanation);
    const punishments = analysis.possible_punishments || (analysis.possible_punishment ? [analysis.possible_punishment] : []);
    if (punishments.length) parts.push(`${t('speech.label_punishments')}: ` + punishments.join('. '));
    const precautions = analysis.legal_precautions || analysis.precautions || [];
    if (precautions.length) parts.push(`${t('speech.label_precautions')}: ` + precautions.join('. '));
    const nextSteps = analysis.next_legal_steps || analysis.next_actions || [];
    if (nextSteps.length) parts.push(`${t('speech.label_next')}: ` + nextSteps.join('. '));
    return parts.filter((p) => typeof p === 'string' && p.trim()).join('. ');
  };

  const splitSentences = (text: string) =>
    text.split(/(?<=[.!?।|])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

  // Small first chunk so audio starts fast; larger later chunks
  const chunkSentences = (sentences: string[]): string[] => {
    const chunks: string[] = [];
    let cur = '';
    for (const s of sentences) {
      const max = chunks.length === 0 ? 180 : 500;
      if (cur && (cur + ' ' + s).length > max) { chunks.push(cur); cur = s; }
      else cur = cur ? cur + ' ' + s : s;
    }
    if (cur) chunks.push(cur);
    return chunks;
  };

  const fetchAudio = async (text: string, lang: string, signal: AbortSignal): Promise<string> => {
    const { data, error } = await supabase.functions.invoke('tts', { body: { text, language: lang } });
    if (signal.aborted) throw new DOMException('aborted', 'AbortError');
    if (error || !data?.audioBase64) throw error || new Error('No audio');
    return `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
  };

  const playUrl = (url: string, session: number) =>
    new Promise<void>((resolve, reject) => {
      if (session !== sessionRef.current) return resolve();
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error('playback'));
      audio.play().catch(reject);
    });

  // AI voice with pipelined prefetch: next chunk is generated while the current one plays
  const speakWithAI = async (chunks: string[], lang: string, session: number, signal: AbortSignal) => {
    let next: Promise<string> | null = fetchAudio(chunks[0], lang, signal);
    let played = 0;
    for (let i = 0; i < chunks.length; i++) {
      const url = await next!;
      if (session !== sessionRef.current) return;
      next = i + 1 < chunks.length ? fetchAudio(chunks[i + 1], lang, signal) : null;
      next?.catch(() => {}); // handled when awaited
      setState('speaking');
      setCurrentSentence(chunks[i]);
      await playUrl(url, session);
      played++;
    }
    return played;
  };

  const speakWithBrowser = (sentences: string[], lang: string, session: number) =>
    new Promise<void>((resolve, reject) => {
      const cfg = getLanguageConfig(lang);
      const voice = pickVoice(lang);
      if (!voice && lang !== 'en') return reject(new Error('unavailable'));
      let idx = 0;
      const next = () => {
        if (session !== sessionRef.current) return resolve();
        if (idx >= sentences.length) return resolve();
        const u = new SpeechSynthesisUtterance(sentences[idx]);
        u.lang = cfg.locale;
        if (voice) u.voice = voice;
        u.rate = cfg.rate;
        setCurrentSentence(sentences[idx]);
        u.onend = () => { idx++; next(); };
        u.onerror = (e) => {
          if (e.error === 'interrupted' || e.error === 'canceled') return resolve();
          idx++; next();
        };
        window.speechSynthesis.speak(u);
      };
      setState('speaking');
      next();
    });

  const handleSpeak = async () => {
    if (state !== 'idle' && state !== 'error') { stop(); return; }

    const lang = language;
    // Validation: displayed text must be the latest, fully translated version in this language
    if (translating || (textLanguage && textLanguage !== lang)) {
      toast.error(m.translation);
      return;
    }
    const text = buildText();
    if (!text || !isInLanguage(text, lang)) {
      toast.error(m.translation);
      return;
    }
    const sentences = splitSentences(text);
    if (!sentences.length) return;

    globalStop?.();
    stop();
    const session = sessionRef.current;
    globalStop = stopRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    setFullText(text);
    setCurrentSentence(sentences[0]);
    setState('processing');

    let played = 0;
    try {
      played = (await speakWithAI(chunkSentences(sentences), lang, session, controller.signal)) || 0;
      if (session === sessionRef.current) stop();
      return;
    } catch (e) {
      if (session !== sessionRef.current) return;
      console.error('AI TTS failed:', e);
      if (played > 0) { stop(); toast.error(m.failed); return; }
    }

    // Fallback: browser voice for the same language only
    try {
      await speakWithBrowser(sentences, lang, session);
      if (session === sessionRef.current) stop();
    } catch (e: any) {
      if (session !== sessionRef.current) return;
      stop();
      setState('error');
      toast.error(e?.message === 'unavailable' ? m.unavailable : m.failed);
    }
  };

  const togglePause = () => {
    if (audioRef.current) {
      if (paused) audioRef.current.play().catch(() => {});
      else audioRef.current.pause();
      setPaused(!paused);
      return;
    }
    if (paused) window.speechSynthesis.resume();
    else window.speechSynthesis.pause();
    setPaused(!paused);
  };

  const active = state === 'processing' || state === 'speaking';

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleSpeak}
        disabled={translating}
        className={active ? 'animate-pulse-gold border-accent text-accent' : 'border-border text-muted-foreground hover:text-foreground'}
      >
        {state === 'processing' ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
          : active ? <VolumeX className="h-4 w-4 mr-1" /> : <Volume2 className="h-4 w-4 mr-1" />}
        {state === 'processing' ? m.preparing : state === 'speaking' ? t('speech.stop') : t('speech.explain')}
      </Button>
      <SpeechOutputOverlay
        open={active}
        text={fullText}
        speaking={active}
        paused={paused}
        currentSentence={state === 'processing' ? m.preparing : currentSentence}
        onClose={stop}
        onTogglePause={togglePause}
      />
    </>
  );
}
