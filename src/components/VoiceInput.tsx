import { useState, useRef, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { VoiceListeningOverlay } from '@/components/VoiceListeningOverlay';
import { toast } from 'sonner';
import { getLanguageConfig } from '@/lib/languageConfig';

interface VoiceInputProps {
  onTranscript: (text: string) => void;
}

export function VoiceInput({ onTranscript }: VoiceInputProps) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const { t, language } = useLanguage();
  const recognitionRef = useRef<any>(null);
  const finalRef = useRef('');

  // Release the microphone if the component goes away while listening
  useEffect(() => () => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    try { rec?.abort?.(); } catch {}
  }, []);

  const stop = () => {
    const rec = recognitionRef.current;
    recognitionRef.current = null; // prevents auto-restart in onend
    try { rec?.stop(); } catch {}
    try { rec?.abort?.(); } catch {}
    setListening(false);
    const text = (finalRef.current + ' ' + interim).trim();
    if (text) onTranscript(text);
    finalRef.current = '';
    setInterim('');
  };

  const toggleListening = () => {
    if (listening) {
      stop();
      return;
    }

    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      toast.error(t('voice.unsupported'));
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = getLanguageConfig(language).locale;
    recognition.interimResults = true;
    recognition.continuous = true;
    finalRef.current = '';
    setInterim('');

    recognition.onresult = (event: any) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalRef.current += res[0].transcript + ' ';
        } else {
          interimText += res[0].transcript;
        }
      }
      setInterim((finalRef.current + interimText).trim());
    };

    recognition.onerror = (e: any) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') toast.error(t('voice.error') + ': ' + e.error);
    };
    recognition.onend = () => {
      // Auto-restart so the overlay stays open until the user clicks Done/Cancel
      if (recognitionRef.current === recognition) {
        try { recognition.start(); } catch {}
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to start microphone');
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={toggleListening}
        className={listening ? 'animate-pulse-gold border-accent text-accent' : 'border-border text-muted-foreground hover:text-foreground'}
      >
        {listening ? <MicOff className="h-4 w-4 mr-1" /> : <Mic className="h-4 w-4 mr-1" />}
        {t('analyzer.voice')}
      </Button>
      <VoiceListeningOverlay open={listening} transcript={interim} onStop={stop} />
    </>
  );
}
