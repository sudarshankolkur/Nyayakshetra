import { Mic, X, Sparkles, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  open: boolean;
  transcript: string;
  onStop: () => void;
  onCancel?: () => void;
}

export function VoiceListeningOverlay({ open, transcript, onStop, onCancel }: Props) {
  const { language } = useLanguage();
  if (!open) return null;

  const hint =
    language === 'hi' ? 'सुन रहा हूँ... अब बोलिए'
    : language === 'kn' ? 'ಕೇಳುತ್ತಿದ್ದೇನೆ... ಈಗ ಮಾತನಾಡಿ'
    : 'Listening... Speak now';
  const waiting =
    language === 'hi' ? 'आपकी आवाज़ की प्रतीक्षा...'
    : language === 'kn' ? 'ನಿಮ್ಮ ಧ್ವನಿಗಾಗಿ ಕಾಯುತ್ತಿದೆ...'
    : 'Waiting for your voice...';
  const doneLbl = language === 'hi' ? 'पूर्ण करें' : language === 'kn' ? 'ಮುಗಿಸಿ' : 'Done';
  const cancelLbl = language === 'hi' ? 'रद्द करें' : language === 'kn' ? 'ರದ್ದುಮಾಡಿ' : 'Cancel';
  const tipLbl =
    language === 'hi' ? 'जब आप पूरा कर लें तो "पूर्ण करें" दबाएँ'
    : language === 'kn' ? 'ಮುಗಿದ ನಂತರ "ಮುಗಿಸಿ" ಒತ್ತಿರಿ'
    : 'Tap "Done" when finished';

  const handleCancel = onCancel || onStop;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in p-4"
      onClick={handleCancel}
    >
      <div
        className="relative w-full max-w-md rounded-3xl overflow-hidden border border-accent/40 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'linear-gradient(160deg, #FDF8F0 0%, #F9EFD9 45%, #F5E4C3 100%)',
          boxShadow:
            '0 30px 70px -20px hsl(348 60% 25% / 0.45), 0 0 0 1px hsl(43 80% 55% / 0.4)',
        }}
      >
        <div className="h-2 w-full bg-gradient-gold" />

        <Sparkles className="absolute top-6 left-6 h-4 w-4 text-maroon/40 animate-pulse" />
        <Sparkles className="absolute top-10 right-12 h-3 w-3 text-maroon/30 animate-pulse" style={{ animationDelay: '0.7s' }} />

        <Button
          variant="ghost"
          size="icon"
          onClick={handleCancel}
          className="absolute top-3 right-3 h-9 w-9 rounded-full bg-maroon/10 text-maroon hover:bg-maroon/20 z-10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="p-8 pt-10 text-center">
          {/* Glowing pulsing mic */}
          <div className="relative mx-auto h-36 w-36 flex items-center justify-center mb-6">
            <span className="absolute inset-0 rounded-full bg-maroon/15 animate-ping" />
            <span className="absolute inset-3 rounded-full bg-gold/25 animate-ping" style={{ animationDelay: '0.4s' }} />
            <span className="absolute inset-6 rounded-full border-2 border-maroon/40 animate-pulse" />
            <span
              className="absolute inset-8 rounded-full bg-gradient-gold"
              style={{ boxShadow: '0 0 30px hsl(43 85% 50% / 0.6), 0 0 60px hsl(348 70% 32% / 0.3)' }}
            />
            <Mic className="relative h-14 w-14 text-maroon-dark drop-shadow" />
          </div>

          {/* Live equalizer (mirrored) */}
          <div className="flex items-center justify-center gap-1 h-12 mb-5">
            {Array.from({ length: 24 }).map((_, i) => {
              const distFromCenter = Math.abs(i - 11.5) / 12;
              const baseHeight = 100 - distFromCenter * 55;
              return (
                <span
                  key={i}
                  className="w-1 rounded-full"
                  style={{
                    background: 'linear-gradient(to top, hsl(348 70% 32%), hsl(43 85% 50%))',
                    animation: `voice-bar 0.9s ease-in-out ${(i % 8) * 0.09}s infinite`,
                    height: `${baseHeight}%`,
                    boxShadow: '0 0 6px hsl(43 85% 50% / 0.5)',
                  }}
                />
              );
            })}
          </div>

          <p className="font-display text-2xl font-bold mb-2" style={{ color: 'hsl(348 70% 28%)' }}>{hint}</p>

          {/* Live transcript */}
          <div className="rounded-2xl bg-white/70 backdrop-blur-sm border border-gold/40 px-4 py-3 min-h-[4rem] mb-3 text-left shadow-sm">
            <p className="text-sm leading-relaxed font-medium" style={{ color: 'hsl(30 15% 18%)' }}>
              {transcript || <span className="italic" style={{ color: 'hsl(30 10% 50%)' }}>{waiting}</span>}
            </p>
          </div>

          <p className="text-xs mb-5" style={{ color: 'hsl(348 30% 35%)' }}>{tipLbl}</p>

          <div className="flex items-center justify-center gap-3">
            <Button
              onClick={onStop}
              disabled={!transcript.trim()}
              size="lg"
              className="bg-gradient-gold text-maroon-dark hover:opacity-90 shadow-gold disabled:opacity-40 disabled:cursor-not-allowed font-semibold min-w-[130px]"
            >
              <Check className="h-4 w-4 mr-1" />
              {doneLbl}
            </Button>
            <Button
              onClick={handleCancel}
              size="lg"
              className="bg-white text-maroon-dark hover:bg-gold/10 border border-maroon/30 min-w-[130px] font-semibold shadow-sm"
            >
              <X className="h-4 w-4 mr-1" />
              {cancelLbl}
            </Button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes voice-bar {
          0%, 100% { transform: scaleY(0.25); }
          50% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
