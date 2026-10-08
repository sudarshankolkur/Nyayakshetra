import { Volume2, X, Pause, Play, Scale, Square, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

interface Props {
  open: boolean;
  text: string;
  speaking: boolean;
  paused: boolean;
  currentSentence: string;
  onClose: () => void;
  onTogglePause: () => void;
}

export function SpeechOutputOverlay({
  open,
  speaking,
  paused,
  currentSentence,
  text,
  onClose,
  onTogglePause,
}: Props) {
  const { language } = useLanguage();
  if (!open) return null;

  const title =
    language === 'hi' ? 'न्याय क्षेत्र समझा रहा है'
    : language === 'kn' ? 'ನ್ಯಾಯ ಕ್ಷೇತ್ರ ವಿವರಿಸುತ್ತಿದ್ದಾನೆ'
    : 'Nyaya Kshetra is explaining';
  const subtitle =
    language === 'hi' ? 'आपके केस का AI विश्लेषण'
    : language === 'kn' ? 'ನಿಮ್ಮ ಪ್ರಕರಣದ AI ವಿಶ್ಲೇಷಣೆ'
    : 'AI analysis of your case';
  const stopLabel = language === 'hi' ? 'रोकें' : language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : 'Stop';
  const pauseLabel = language === 'hi' ? 'विराम' : language === 'kn' ? 'ವಿರಾಮ' : 'Pause';
  const resumeLabel = language === 'hi' ? 'जारी रखें' : language === 'kn' ? 'ಮುಂದುವರಿಸಿ' : 'Resume';

  const active = speaking && !paused;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md animate-fade-in p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-3xl overflow-hidden border border-accent/40 animate-scale-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          background:
            'linear-gradient(160deg, #FDF8F0 0%, #F9EFD9 45%, #F5E4C3 100%)',
          boxShadow:
            '0 30px 70px -20px hsl(348 60% 25% / 0.45), 0 0 0 1px hsl(43 80% 55% / 0.4)',
        }}
      >
        {/* gold ornamental top band */}
        <div className="h-2 w-full bg-gradient-gold" />

        {/* sparkle decorations */}
        <Sparkles className="absolute top-6 left-6 h-4 w-4 text-accent/60 animate-pulse" />
        <Sparkles className="absolute bottom-24 right-8 h-3 w-3 text-accent/50 animate-pulse" style={{ animationDelay: '0.5s' }} />

        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="absolute top-3 right-3 h-9 w-9 rounded-full bg-maroon/10 text-maroon hover:bg-maroon/20 z-10"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="p-8 pt-10">
          {/* Bot avatar */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative h-28 w-28 flex items-center justify-center mb-4">
              {active && (
                <>
                  <span className="absolute inset-0 rounded-full bg-maroon/20 animate-ping" />
                  <span className="absolute -inset-2 rounded-full border-2 border-gold/50 animate-pulse" />
                </>
              )}
              <span className="absolute inset-2 rounded-full bg-gradient-gold shadow-gold" />
              <Scale className="relative h-12 w-12 text-maroon-dark" />
            </div>
            <p className="font-display text-2xl font-bold leading-tight text-center" style={{ color: 'hsl(348 70% 28%)' }}>
              {title}
            </p>
            <p className="text-sm flex items-center gap-2 mt-1" style={{ color: 'hsl(348 30% 35%)' }}>
              <span className={`h-2 w-2 rounded-full ${active ? 'bg-maroon animate-pulse' : 'bg-maroon/40'}`} />
              {subtitle}
            </p>
          </div>

          {/* Sound wave - centered, mirrored */}
          <div className="flex items-center justify-center gap-[3px] h-20 mb-6 px-2">
            {Array.from({ length: 40 }).map((_, i) => {
              const distFromCenter = Math.abs(i - 19.5) / 20;
              const baseHeight = 100 - distFromCenter * 60;
              return (
                <span
                  key={i}
                  className="w-[3px] rounded-full"
                  style={{
                    background: 'linear-gradient(to top, hsl(348 70% 32%), hsl(43 85% 50%))',
                    animation: active
                      ? `wave-bar 1.2s ease-in-out ${(i % 10) * 0.08}s infinite`
                      : 'none',
                    height: active ? `${baseHeight}%` : '15%',
                    opacity: active ? 1 : 0.4,
                    boxShadow: active ? '0 0 8px hsl(43 85% 50% / 0.5)' : 'none',
                  }}
                />
              );
            })}
          </div>

          {/* Currently speaking sentence */}
          <div className="rounded-2xl bg-white/70 backdrop-blur-sm border border-gold/40 p-5 max-h-44 overflow-y-auto mb-6 shadow-sm">
            <div className="flex items-start gap-2.5">
              <Volume2 className={`h-5 w-5 text-maroon mt-0.5 shrink-0 ${active ? 'animate-pulse' : ''}`} />
              <p className="text-sm leading-relaxed flex-1 font-medium" style={{ color: 'hsl(30 15% 18%)' }}>
                {currentSentence || text.slice(0, 220)}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3">
            <Button
              onClick={onTogglePause}
              size="lg"
              className="bg-white text-maroon-dark hover:bg-gold/10 border border-maroon/30 min-w-[140px] font-semibold shadow-sm"
            >
              {paused ? <Play className="h-4 w-4 mr-1" /> : <Pause className="h-4 w-4 mr-1" />}
              {paused ? resumeLabel : pauseLabel}
            </Button>
            <Button
              onClick={onClose}
              size="lg"
              className="bg-gradient-to-br from-maroon to-maroon-dark text-white hover:opacity-90 min-w-[140px] shadow-lg font-semibold"
            >
              <Square className="h-4 w-4 mr-1 fill-current" />
              {stopLabel}
            </Button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes wave-bar {
          0%, 100% { transform: scaleY(0.3); }
          50% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
