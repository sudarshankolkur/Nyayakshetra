import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { VoiceInput } from '@/components/VoiceInput';
import { CaseResult } from '@/components/CaseResult';
import { LawyerContactDialog } from '@/components/LawyerContactDialog';
import { RightsDutiesBanner } from '@/components/RightsDutiesBanner';
import { Gavel, Upload, Loader2, Users, ArrowRight, RotateCcw, Home, Languages, FileText, X, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { LawyerAvatar } from '@/components/LawyerAvatar';
import { Link, useNavigate } from 'react-router-dom';
import { Seo } from '@/components/Seo';
import supremeCourtBg from '@/assets/supreme-court-bg.jpg';

// 🔨 Synthesized gavel hammer sound — no CDN needed, instant playback
const playGavelSound = () => {
  try {
    const AudioCtx = (window.AudioContext || (window as any).webkitAudioContext);
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playHit = (when: number) => {
      // Low thud (wood)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, when);
      osc.frequency.exponentialRampToValueAtTime(60, when + 0.18);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(0.9, when + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(when);
      osc.stop(when + 0.25);

      // Crack (high transient)
      const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.5, when);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500;
      noise.connect(hp).connect(noiseGain).connect(ctx.destination);
      noise.start(when);
      noise.stop(when + 0.1);
    };

    const now = ctx.currentTime;
    playHit(now);
    playHit(now + 0.35);
  } catch {
    /* ignore */
  }
};

export default function CaseAnalyzer() {
  const [caseText, setCaseText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [suggestedLawyers, setSuggestedLawyers] = useState<any[]>([]);
  const [contactLawyer, setContactLawyer] = useState<any>(null);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [analysisLanguage, setAnalysisLanguage] = useState<string | null>(null);
  const [retranslating, setRetranslating] = useState(false);
  const sourceTextRef = useRef<string>('');
  const [attachment, setAttachment] = useState<{ name: string; mimeType: string; dataBase64: string; size: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();

  const runAnalysis = async (textToAnalyze: string, lang: string, file: typeof attachment = null) => {
    const body: any = { caseText: textToAnalyze.trim(), language: lang };
    if (file) body.attachment = { mimeType: file.mimeType, dataBase64: file.dataBase64 };
    const { data, error } = await supabase.functions.invoke('analyze-case', { body });
    if (error) throw error;
    return data.analysis;
  };

  const handleAnalyze = async () => {
    if (!caseText.trim() && !attachment) {
      toast.error(t('analyzer.enter_details'));
      return;
    }
    setLoading(true);
    setResult(null);
    setSuggestedLawyers([]);
    try {
      sourceTextRef.current = caseText;
      const analysis = await runAnalysis(caseText, language, attachment);
      setResult(analysis);
      setAnalysisLanguage(language);
      playGavelSound();

      // Save to DB
      let savedCaseId: string | null = null;
      if (user) {
        const titleSrc = caseText.trim() || (attachment ? attachment.name : 'Untitled');
        const { data: caseData } = await supabase.from('cases').insert({
          user_id: user.id,
          original_text: caseText.trim() || `[Attachment: ${attachment?.name}]`,
          ai_summary: analysis,
          language,
          title: titleSrc.slice(0, 60),
          status: 'completed',
        }).select('id').single();
        savedCaseId = caseData?.id || null;
        setCaseId(savedCaseId);
      }

      // Fetch matching lawyers
      const lawyerType = analysis?.recommended_lawyer_type;
      if (lawyerType) {
        const { data: lawyers } = await supabase
          .from('lawyers')
          .select('id, user_id, bar_registration, state, city, experience_years, practice_areas, courts, important_cases, law_firm, bio, profile_image, rating, is_approved, created_at, updated_at')
          .eq('is_approved', true)
          .contains('practice_areas', [lawyerType])
          .limit(6);

        if (lawyers && lawyers.length > 0) {
          const userIds = lawyers.map((l: any) => l.user_id);
          const { data: profiles } = await supabase
            .from('profiles')
            .select('user_id, full_name, username')
            .in('user_id', userIds);
          const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));
          setSuggestedLawyers(lawyers.map((l: any) => ({ ...l, profiles: profileMap.get(l.user_id) || null })));
        }
      }
    } catch (err: any) {
      toast.error(err.message || t('toast.analysis_failed'));
    } finally {
      setLoading(false);
      // Smooth-scroll to results after they render
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  };

  // 🌐 Auto re-translate the analysis result when user switches language
  useEffect(() => {
    if (!result || !analysisLanguage) return;
    if (analysisLanguage === language) return;
    const source = sourceTextRef.current || caseText;
    if (!source.trim() && !attachment) return;

    let cancelled = false;
    (async () => {
      setRetranslating(true);
      try {
        const fresh = await runAnalysis(source, language, attachment);
        if (cancelled) return;
        setResult(fresh);
        // Also translate the case description shown in the input box
        if (fresh?.translated_input && source.trim()) {
          setCaseText(fresh.translated_input);
        }
        setAnalysisLanguage(language);
        toast.success(t('analyzer.translated'));
      } catch (err: any) {
        if (!cancelled) toast.error(err.message || t('toast.translation_failed'));
      } finally {
        if (!cancelled) setRetranslating(false);
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast.error(t('toast.file_type'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error(t('toast.file_large'));
      return;
    }
    const toastId = toast.loading(t('toast.attaching'));
    try {
      // Read as base64
      const dataBase64: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1] || '');
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      setAttachment({ name: file.name, mimeType: file.type, dataBase64, size: file.size });
      toast.success(t('toast.attached').replace('{name}', file.name), { id: toastId });
    } catch (err: any) {
      toast.error(err?.message || t('toast.attach_failed'), { id: toastId });
    }
  };

  const removeAttachment = () => setAttachment(null);

  const formatBytes = (b: number) => {
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(1)} MB`;
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const lawyerType = result?.recommended_lawyer_type;
  const lawyerTypeLabel = result?.recommended_lawyer_type_display || lawyerType;
  const recommendedTitle = lawyerType
    ? t('analyzer.recommended_lawyers').replace('{type}', lawyerTypeLabel)
    : '';
  const findLawyersLabel = lawyerType
    ? t('analyzer.find_lawyers').replace('{type}', lawyerTypeLabel)
    : '';

  return (
    <div className="relative min-h-screen">
      <Seo
        title="Analyze Your Case — Nyaya Kshetra Case Analyzer"
        description="Describe your situation or upload a case file and get the relevant IPC/BNS sections, punishments and precautions explained in simple language."
        path="/analyzer"
        noindex
      />
      {/* Supreme Court backdrop */}
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${supremeCourtBg})` }}
        aria-hidden="true"
      />
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-background/92 via-background/88 to-background/95 backdrop-blur-sm" aria-hidden="true" />

      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <RightsDutiesBanner />

        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-gold shadow-gold mb-4 ring-4 ring-accent/20">
            <Gavel className="h-8 w-8 text-secondary-foreground" />
          </div>
          <h1 className="font-display text-4xl font-bold text-gradient-gold drop-shadow-lg">{t('analyzer.title')}</h1>
          <p className="text-foreground mt-2 text-sm font-medium drop-shadow-md">{t('app.subtitle')}</p>
          <div className="flex items-center justify-center gap-2 mt-4 text-xs text-accent">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-accent/60" />
            <span className="font-display tracking-widest drop-shadow">॥ सत्यमेव जयते ॥</span>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-accent/60" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 sm:p-6 shadow-card animate-fade-in border-accent/20" style={{ animationDelay: '0.1s' }}>
          <Textarea
            placeholder={t('analyzer.placeholder')}
            value={caseText}
            onChange={(e) => {
              setCaseText(e.target.value);
              const el = e.target as HTMLTextAreaElement;
              el.style.height = 'auto';
              el.style.height = el.scrollHeight + 'px';
            }}
            rows={3}
            className="bg-muted/60 border-border focus:ring-accent resize-none text-sm overflow-hidden min-h-[96px] transition-[height] duration-150"
          />

          {/* Attachment chip */}
          {attachment && (
            <div className="mt-3 flex items-center gap-2 p-2.5 rounded-lg bg-accent/10 border border-accent/30 animate-fade-in">
              <div className="h-9 w-9 rounded-md bg-accent/20 flex items-center justify-center text-accent flex-shrink-0">
                {attachment.mimeType.startsWith('image/') ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{attachment.name}</p>
                <p className="text-[10px] text-muted-foreground">{formatBytes(attachment.size)} • {attachment.mimeType.split('/')[1].toUpperCase()}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={t('analyzer.remove_attachment')} title={t('analyzer.remove_attachment')} onClick={removeAttachment} className="h-7 w-7 text-muted-foreground hover:text-destructive flex-shrink-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-4">
            <VoiceInput onTranscript={(text) => setCaseText((prev) => prev + ' ' + text)} />

            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}
              className="border-border text-muted-foreground hover:text-foreground">
              <Upload className="h-4 w-4 mr-1" /> {t('analyzer.upload')}
            </Button>
            <input ref={fileRef} type="file" accept=".pdf,image/png,image/jpeg,image/jpg,image/webp" className="hidden" onChange={handleFileUpload} />

            <div className="flex-1" />

            <Button onClick={handleAnalyze} disabled={loading || (!caseText.trim() && !attachment)}
              className="bg-gradient-gold text-secondary-foreground hover:opacity-90 px-6 shadow-gold">
              {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Gavel className="h-4 w-4 mr-2" />}
              {loading ? t('analyzer.analyzing') : t('analyzer.submit')}
            </Button>
          </div>
        </div>

        {/* Back-to-Home button when no analysis yet */}
        {!result && !loading && (
          <div className="mt-6 text-center animate-fade-in">
            <Button variant="outline" onClick={() => navigate('/')}
              className="border-border text-muted-foreground hover:text-foreground">
              <Home className="h-4 w-4 mr-2" /> {t('analyzer.back_home')}
            </Button>
          </div>
        )}

        {retranslating && (
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-accent animate-fade-in">
            <Languages className="h-4 w-4 animate-pulse" />
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t('analyzer.translating')}</span>
          </div>
        )}

        {result && (
          <div ref={resultRef} className="mt-8 space-y-6 scroll-mt-20">
            <CaseResult analysis={result} textLanguage={analysisLanguage} translating={retranslating} />

            {/* Suggested Lawyers */}
            {suggestedLawyers.length > 0 && (
              <div className="glass-card rounded-xl p-6 animate-fade-in border-accent/20">
                <h3 className="font-display text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Users className="h-5 w-5 text-accent" />
                  {recommendedTitle}
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {suggestedLawyers.map(lawyer => {
                    const name = lawyer.profiles?.full_name || lawyer.profiles?.username || t('messages.lawyer');
                    return (
                      <div key={lawyer.id} className="p-4 rounded-lg bg-muted/50 border border-border flex items-center gap-3 hover:border-accent/40 transition-colors">
                        <LawyerAvatar path={lawyer.profile_image} name={name} className="w-11 h-11" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{name}</p>
                          <p className="text-xs text-muted-foreground">{lawyer.experience_years} {t('analyzer.years')} • {lawyer.city || lawyer.state || 'India'}</p>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => setContactLawyer(lawyer)}
                          className="text-accent hover:text-accent text-xs flex-shrink-0">
                          {t('analyzer.contact')}
                        </Button>
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                  <Link to="/lawyers">
                    <Button variant="outline" size="sm" className="border-accent text-accent hover:bg-accent/10">
                      {t('analyzer.view_all')} <ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={handleRefresh}
                    className="border-border text-muted-foreground hover:text-foreground">
                    <RotateCcw className="h-4 w-4 mr-1" /> {t('analyzer.refresh')}
                  </Button>
                </div>
              </div>
            )}

            {suggestedLawyers.length === 0 && result.recommended_lawyer_type && (
              <div className="flex flex-wrap items-center justify-center gap-3 animate-fade-in">
                <Link to="/lawyers">
                  <Button className="bg-gradient-maroon text-primary-foreground hover:opacity-90">
                    <Users className="h-4 w-4 mr-2" /> {findLawyersLabel}
                  </Button>
                </Link>
                <Button variant="outline" onClick={handleRefresh}
                  className="border-border text-muted-foreground hover:text-foreground">
                  <RotateCcw className="h-4 w-4 mr-2" /> {t('analyzer.refresh')}
                </Button>
              </div>
            )}

            {suggestedLawyers.length === 0 && !result.recommended_lawyer_type && (
              <div className="text-center animate-fade-in">
                <Button variant="outline" onClick={handleRefresh}
                  className="border-border text-muted-foreground hover:text-foreground">
                  <RotateCcw className="h-4 w-4 mr-2" /> {t('analyzer.refresh')}
                </Button>
              </div>
            )}
          </div>
        )}

        {contactLawyer && (
          <LawyerContactDialog lawyer={contactLawyer} caseId={caseId} onClose={() => setContactLawyer(null)} />
        )}
      </div>
    </div>
  );
}
