import { useLanguage } from '@/contexts/LanguageContext';
import { SpeechOutput } from './SpeechOutput';
import { BookOpen, Gavel, Shield, ArrowRight, AlertTriangle, Scale, UserCheck } from 'lucide-react';

interface Props {
  analysis: any;
  textLanguage?: string | null;
  translating?: boolean;
}

export function CaseResult({ analysis, textLanguage, translating }: Props) {
  const { t } = useLanguage();

  if (!analysis) return null;

  const summary = analysis.case_summary || analysis.summary;
  const ipcSections = analysis.ipc_sections || [];
  const lawExplanation = analysis.law_explanation;
  const possiblePunishment = analysis.possible_punishment;
  const punishments = analysis.possible_punishments || (possiblePunishment ? [possiblePunishment] : []);
  const precautions = analysis.legal_precautions || analysis.precautions || [];
  const nextSteps = analysis.next_legal_steps || analysis.next_actions || [];
  const recommendedLawyerType = analysis.recommended_lawyer_type_display || analysis.recommended_lawyer_type;
  const disclaimer = analysis.disclaimer;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Speech + Lawyer Type */}
      <div className="flex flex-wrap items-center gap-3">
        <SpeechOutput analysis={analysis} textLanguage={textLanguage} translating={translating} />
        {recommendedLawyerType && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/20">
            <UserCheck className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium text-accent">{t('result.recommended').replace('{type}', recommendedLawyerType)}</span>
          </div>
        )}
      </div>

      {/* Summary */}
      {summary && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
            <Scale className="h-5 w-5 text-accent" /> {t('result.summary')}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{summary}</p>
        </div>
      )}

      {/* IPC Sections */}
      {ipcSections.length > 0 && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent" /> {t('result.ipc')}
          </h3>
          <div className="space-y-3">
            {ipcSections.map((s: any, i: number) => (
              <div key={i} className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded bg-accent/10 text-accent text-xs font-medium">{t('result.section')} {s.section}</span>
                  <span className="text-sm font-semibold text-foreground">{s.title}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{s.description}</p>
                {s.punishment && (
                  <p className="text-xs text-destructive mt-1">⚖️ {t('result.punishment_label')}: {s.punishment}</p>
                )}
                {s.example && (
                  <p className="text-xs text-muted-foreground mt-1 italic">📋 {t('result.example')}: {s.example}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Law Explanation */}
      {lawExplanation && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent" /> {t('result.law_explanation')}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{lawExplanation}</p>
        </div>
      )}

      {/* Punishments */}
      {punishments.length > 0 && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
            <Gavel className="h-5 w-5 text-accent" /> {t('result.punishment')}
          </h3>
          <ul className="space-y-1.5">
            {punishments.map((p: string, i: number) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-destructive mt-0.5">•</span> {p}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Precautions */}
      {precautions.length > 0 && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
            <Shield className="h-5 w-5 text-accent" /> {t('result.precautions')}
          </h3>
          <ul className="space-y-1.5">
            {precautions.map((p: string, i: number) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-accent mt-0.5">✓</span> {p}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Next Steps */}
      {nextSteps.length > 0 && (
        <div className="glass-card rounded-xl p-5">
          <h3 className="font-display text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
            <ArrowRight className="h-5 w-5 text-accent" /> {t('result.actions')}
          </h3>
          <ol className="space-y-1.5">
            {nextSteps.map((a: string, i: number) => (
              <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                <span className="text-accent font-medium min-w-[20px]">{i + 1}.</span> {a}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Disclaimer */}
      {disclaimer && (
        <div className="rounded-xl p-4 border border-destructive/20 bg-destructive/5">
          <h4 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive" /> {t('result.disclaimer')}
          </h4>
          <p className="text-xs text-muted-foreground">{disclaimer}</p>
        </div>
      )}
    </div>
  );
}
