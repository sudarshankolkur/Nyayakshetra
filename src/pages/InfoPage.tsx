import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft, Gavel, ScrollText, Landmark, BookOpen, Scale, Shield,
  Users, FileText, Sparkles, CheckCircle2, ArrowRight, Heart, HelpCircle,
  UserPlus, Search, FileSearch, MessageSquare, Eye, ChevronDown,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Seo } from '@/components/Seo';
import { translations } from '@/lib/i18n';

const INFO_META: Record<string, { title: string; description: string }> = {
  'common-people': { title: 'Nyaya Kshetra for Common People — Legal Help in Plain Language', description: 'How citizens can understand FIRs, IPC sections and next steps without legal jargon, in Hindi, Kannada or English.' },
  judges: { title: 'Nyaya Kshetra for Judges — Faster Case Comprehension', description: 'How judicial officers can use AI-assisted section identification and structured case summaries.' },
  advocates: { title: 'Nyaya Kshetra for Advocates — Client Intake and Case Prep', description: 'How advocates use case analysis, client inquiries and the marketplace profile to grow their practice.' },
  'court-officers': { title: 'Nyaya Kshetra for Court Officers — Cleaner Case Records', description: 'How court staff can classify filings and reduce paperwork errors with structured legal analysis.' },
  ipc: { title: 'IPC & BNS Section Identification — Nyaya Kshetra', description: 'How Nyaya Kshetra maps your described facts to the relevant Indian Penal Code and BNS sections.' },
  summary: { title: 'Plain-Language Case Summaries — Nyaya Kshetra', description: 'How Nyaya Kshetra turns dense legal wording into a simple summary anyone can follow.' },
  precautions: { title: 'Legal Precautions & Next Steps — Nyaya Kshetra', description: 'Practical precautions, documents and actions to take after your case is analysed.' },
  punishment: { title: 'Punishments & Penalties Explained — Nyaya Kshetra', description: 'Understand the punishment ranges attached to the sections identified in your case.' },
  marketplace: { title: 'Verified Advocate Marketplace — Nyaya Kshetra', description: 'Find verified Indian advocates by specialization, court, city and experience, then message them directly.' },
  docs: { title: 'Case Documents & Attachments — Nyaya Kshetra', description: 'Upload FIRs, notices and case files in Hindi, Kannada or English for AI-assisted analysis.' },
};


type InfoCategory = 'judiciary' | 'feature' | 'howto';

interface InfoConfig {
  category: InfoCategory;
  slug: string;
  icon: any;
  titleKey: string;
  introKey: string;
  pointKeys: string[];
}

const pts = (prefix: string, n = 8) => Array.from({ length: n }, (_, i) => `${prefix}_p${i + 1}`);

const INFO_PAGES: Record<string, InfoConfig> = {
  // Audience pages
  'common-people': {
    category: 'judiciary', slug: 'common-people', icon: Heart,
    titleKey: 'home.common_title', introKey: 'info.common_intro',
    pointKeys: pts('info.common'),
  },
  'judges': {
    category: 'judiciary', slug: 'judges', icon: Gavel,
    titleKey: 'home.judges_title', introKey: 'info.judges_intro',
    pointKeys: pts('info.judges'),
  },
  'advocates': {
    category: 'judiciary', slug: 'advocates', icon: ScrollText,
    titleKey: 'home.advocates_title', introKey: 'info.advocates_intro',
    pointKeys: pts('info.advocates'),
  },
  'court-officers': {
    category: 'judiciary', slug: 'court-officers', icon: Landmark,
    titleKey: 'home.court_officers_title', introKey: 'info.officers_intro',
    pointKeys: pts('info.officers'),
  },
  // Feature pages
  'ipc': {
    category: 'feature', slug: 'ipc', icon: BookOpen,
    titleKey: 'home.feat_ipc', introKey: 'info.feat_ipc_intro',
    pointKeys: pts('info.feat_ipc'),
  },
  'summary': {
    category: 'feature', slug: 'summary', icon: Scale,
    titleKey: 'home.feat_summary', introKey: 'info.feat_summary_intro',
    pointKeys: pts('info.feat_summary'),
  },
  'precautions': {
    category: 'feature', slug: 'precautions', icon: Shield,
    titleKey: 'home.feat_precautions', introKey: 'info.feat_prec_intro',
    pointKeys: pts('info.feat_prec'),
  },
  'punishment': {
    category: 'feature', slug: 'punishment', icon: Gavel,
    titleKey: 'home.feat_punishment', introKey: 'info.feat_pun_intro',
    pointKeys: pts('info.feat_pun'),
  },
  'marketplace': {
    category: 'feature', slug: 'marketplace', icon: Users,
    titleKey: 'home.feat_marketplace', introKey: 'info.feat_market_intro',
    pointKeys: pts('info.feat_market'),
  },
  'docs': {
    category: 'feature', slug: 'docs', icon: FileText,
    titleKey: 'home.feat_docs', introKey: 'info.feat_docs_intro',
    pointKeys: pts('info.feat_docs'),
  },
};

export default function InfoPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Always start at the top when this page opens or slug changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  // Special pages
  if (slug === 'how-to-use') return <HowToUsePage onBack={() => navigate('/')} />;
  if (slug === 'rights-duties') return <RightsDutiesPage onBack={() => navigate('/')} />;
  if (slug === 'faq') return <FaqPage onBack={() => navigate('/')} />;

  const config = slug ? INFO_PAGES[slug] : undefined;
  if (!config) return <Navigate to="/" replace />;

  const Icon = config.icon;
  const meta = INFO_META[slug!];

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {meta && <Seo title={meta.title} description={meta.description} path={`/info/${slug}`} />}
      <div className="h-2 bg-gradient-gold" />

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          className="mb-8 text-accent hover:bg-accent hover:text-secondary-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t('info.back_home')}
        </Button>

        <div className="text-center mb-10 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent/10 border-2 border-accent/40 mb-4">
            <Icon className="h-10 w-10 text-accent" />
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-3">
            {t(config.titleKey)}
          </h1>
          <div className="flex items-center justify-center gap-2 mt-2">
            <div className="h-px w-16 bg-accent/40" />
            <Sparkles className="h-4 w-4 text-accent" />
            <div className="h-px w-16 bg-accent/40" />
          </div>
        </div>

        <div className="glass-card rounded-xl p-6 md:p-8 border-l-4 border-l-accent mb-8 animate-fade-in">
          <p className="text-base md:text-lg text-foreground/90 leading-relaxed">
            {t(config.introKey)}
          </p>
        </div>

        <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" />
          {t('info.key_points')}
        </h2>

        <p className="text-xs text-muted-foreground mb-4 italic">
          {t('info.click_to_expand')}
        </p>

        <Accordion type="multiple" className="space-y-3 mb-10">
          {config.pointKeys.map((key, i) => {
            const descKey = `${key}_desc`;
            const desc = t(descKey);
            // If no translation exists, t() returns the key itself — fall back to a generic note.
            const hasDesc = desc && desc !== descKey;
            return (
              <AccordionItem
                key={key}
                value={key}
                className="border border-border rounded-xl bg-card px-4 hover:border-accent/40 transition-all animate-fade-in data-[state=open]:border-accent/60 data-[state=open]:shadow-card"
                style={{ animationDelay: `${0.06 * i}s` }}
              >
                <AccordionTrigger className="text-left hover:no-underline py-4">
                  <div className="flex items-start gap-3 flex-1">
                    <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-accent/15 text-accent text-xs font-bold mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-sm md:text-base text-foreground/90 leading-relaxed font-medium">
                      {t(key)}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pl-10 pr-2 pb-4">
                  {hasDesc
                    ? desc
                    : t('info.point_default_desc')}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>

        <div className="flex flex-wrap gap-3 justify-center pt-6 border-t border-border">
          <Button onClick={() => navigate('/')} variant="outline" className="border-accent text-accent hover:bg-accent hover:text-secondary-foreground">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t('info.back_home')}
          </Button>
          <Link to="/analyzer">
            <Button className="bg-gradient-gold text-secondary-foreground hover:opacity-90 shadow-gold">
              {t('hero.cta')} <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="h-2 bg-gradient-gold mt-12" />
    </div>
  );
}

interface WorkflowStep {
  text: string;
  highlight?: string; // optional UI element to highlight in the screenshot caption
}
interface Workflow {
  id: string;
  icon: any;
  title: string;
  intro: string;
  steps: WorkflowStep[];
  screenshot?: string;
  screenshotCaption?: string;
}

function HowToUsePage({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();

  // Workflows are defined inline so the dictionary stays small. Each text uses t() with fallbacks.
  const tr = (k: string, fallback: string) => {
    const v = t(k);
    return v === k ? fallback : v;
  };

  const workflows: Workflow[] = [
    {
      id: 'account',
      icon: UserPlus,
      title: tr('howto.wf_account_title', 'Create & Manage Your Account (Common People & Lawyers)'),
      intro: tr('howto.wf_account_intro', 'Sign up in under a minute. The same flow works for citizens and verified advocates — only the role you pick at registration is different.'),
      steps: [
        { text: tr('howto.wf_account_s1', 'Click "Register" in the top-right corner of any page.') },
        { text: tr('howto.wf_account_s2', 'Choose your role: "Common Person" if you need legal help, or "Lawyer" if you want to offer services.') },
        { text: tr('howto.wf_account_s3', 'Enter your full name, email, and a strong password. Lawyers must additionally provide bar council ID and specializations.') },
        { text: tr('howto.wf_account_s4', 'Verify your email through the confirmation link sent to your inbox.') },
        { text: tr('howto.wf_account_s5', 'Log in and open "Profile" from the navbar to add a photo, change theme, or update language preference.') },
        { text: tr('howto.wf_account_s6', 'To delete your account, go to Profile → Danger Zone, type DELETE to confirm permanent removal.') },
      ],
      screenshot: '/screenshots/register.png',
      screenshotCaption: tr('howto.wf_account_cap', 'Click the Register button in the navbar — choose "Common Person" or "Lawyer".'),
    },
    {
      id: 'analyze',
      icon: FileSearch,
      title: tr('howto.wf_analyze_title', 'Analyze a Case with AI'),
      intro: tr('howto.wf_analyze_intro', 'The Case Analyzer reads your situation in plain language and returns the relevant Indian Penal Code sections, punishments and precautions.'),
      steps: [
        { text: tr('howto.wf_analyze_s1', 'From the homepage click "Get Started" or open "Case Analyzer" from the navbar.') },
        { text: tr('howto.wf_analyze_s2', 'Pick your preferred language (English / हिंदी / ಕನ್ನಡ) at the top — the whole result will be in that language.') },
        { text: tr('howto.wf_analyze_s3', 'Type your case in the big text box, OR click the microphone icon to speak your case (voice input).') },
        { text: tr('howto.wf_analyze_s4', 'Click "Analyze Case". You will hear a courtroom gavel sound confirming the analysis has started.') },
        { text: tr('howto.wf_analyze_s5', 'Wait 5–10 seconds while the AI consults Indian legal sources.') },
      ],
      screenshot: '/screenshots/analyzer.png',
      screenshotCaption: tr('howto.wf_analyze_cap', 'Type or speak your case, then click the gold "Analyze Case" button.'),
    },
    {
      id: 'read',
      icon: Eye,
      title: tr('howto.wf_read_title', 'How to Read the Case Summary'),
      intro: tr('howto.wf_read_intro', 'The result page is divided into clear sections. Here is what each section means and what you should focus on first.'),
      steps: [
        { text: tr('howto.wf_read_s1', 'Case Summary — a 2–3 line plain-language explanation of what the law thinks happened. Read this first.') },
        { text: tr('howto.wf_read_s2', 'IPC / BNS Sections — the actual sections of Indian law that apply. Note the section number; you will need it if you contact a lawyer.') },
        { text: tr('howto.wf_read_s3', 'Punishment — the maximum prison term and/or fine. This tells you the seriousness.') },
        { text: tr('howto.wf_read_s4', 'Precautions — actionable steps to protect yourself or strengthen your case (e.g. file FIR, preserve evidence).') },
        { text: tr('howto.wf_read_s5', 'Recommended Lawyer Specialization — click "Find a Lawyer" to jump to advocates who handle exactly this kind of case.') },
        { text: tr('howto.wf_read_s6', 'Use the speaker icon to listen to the entire summary in your chosen language.') },
      ],
      screenshot: '/screenshots/result.png',
      screenshotCaption: tr('howto.wf_read_cap', 'Focus on the "Case Summary" first, then the IPC sections highlighted in gold.'),
    },
    {
      id: 'lawyer',
      icon: Search,
      title: tr('howto.wf_lawyer_title', 'Find a Lawyer'),
      intro: tr('howto.wf_lawyer_intro', 'After your case is analyzed, you can connect with verified Indian advocates who specialize in your case type.'),
      steps: [
        { text: tr('howto.wf_lawyer_s1', 'Click "Find a Lawyer" on the result page or open "Lawyers" from the navbar.') },
        { text: tr('howto.wf_lawyer_s2', 'Filter by specialization (Criminal, Civil, Family, Cyber, etc.) and by city.') },
        { text: tr('howto.wf_lawyer_s3', 'Check ratings (1–5 stars) and read reviews from other clients.') },
        { text: tr('howto.wf_lawyer_s4', 'Click "Contact" on any lawyer card to see phone, email and a direct message option.') },
        { text: tr('howto.wf_lawyer_s5', 'After consultation, return to the lawyer\'s profile and leave your own star rating + review.') },
      ],
      screenshot: '/screenshots/lawyers.png',
      screenshotCaption: tr('howto.wf_lawyer_cap', 'Use the filters at the top to narrow lawyers by specialization and city.'),
    },
    {
      id: 'chat',
      icon: MessageSquare,
      title: tr('howto.wf_chat_title', 'Message a Lawyer in Real Time'),
      intro: tr('howto.wf_chat_intro', 'Once you have contacted a lawyer, all further conversation happens inside the secure built-in chat.'),
      steps: [
        { text: tr('howto.wf_chat_s1', 'Open "Messages" from the navbar (envelope icon).') },
        { text: tr('howto.wf_chat_s2', 'Pick the lawyer\'s thread on the left — there is one thread per contact.') },
        { text: tr('howto.wf_chat_s3', 'A green dot next to the name means the lawyer is online right now.') },
        { text: tr('howto.wf_chat_s4', 'Type your message and press Enter. Messages appear in real time, grouped by date.') },
        { text: tr('howto.wf_chat_s5', 'Lawyers reply from their own dashboard — you will see new messages instantly.') },
      ],
    },
    {
      id: 'rights',
      icon: BookOpen,
      title: tr('howto.wf_rights_title', 'Look Up Your Rights & Duties'),
      intro: tr('howto.wf_rights_intro', 'Learn what the Constitution guarantees you and what it expects from every Indian citizen.'),
      steps: [
        { text: tr('howto.wf_rights_s1', 'On the homepage, scroll to the "Hey People, Remember Me" block.') },
        { text: tr('howto.wf_rights_s2', 'Click it to open the Rights & Duties page.') },
        { text: tr('howto.wf_rights_s3', 'Read the 6 Fundamental Rights (Articles 12–35) and 11 Fundamental Duties (Article 51A).') },
        { text: tr('howto.wf_rights_s4', 'Use the language switcher to read them in Hindi or Kannada.') },
      ],
    },
  ];

  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to use Nyaya Kshetra',
    description: 'Step-by-step guide to creating an account, analysing an Indian legal case, reading the result and finding a verified advocate.',
    step: workflows.map((wf) => ({
      '@type': 'HowToSection',
      name: wf.title,
      itemListElement: wf.steps.map((st, i) => ({
        '@type': 'HowToStep',
        position: i + 1,
        text: st.text,
      })),
    })),
  };

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <Seo
        title="How to Use Nyaya Kshetra — Step-by-Step Guide"
        description="Create an account, analyse a case with AI, read the IPC results and contact a verified advocate — each workflow explained step by step."
        path="/info/how-to-use"
        jsonLd={howToJsonLd}
      />
      <div className="h-2 bg-gradient-gold" />

      <div className="container mx-auto px-4 py-12 max-w-5xl">
        <Button
          variant="ghost"
          onClick={onBack}
          className="mb-8 text-accent hover:bg-accent hover:text-secondary-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t('info.back_home')}
        </Button>

        <div className="text-center mb-10 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent/10 border-2 border-accent/40 mb-4">
            <Sparkles className="h-10 w-10 text-accent" />
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-3">
            {t('howto.page_title')}
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {tr('howto.page_subtitle_v2', 'Pick a workflow below. Each block expands into a clear, step-by-step guide with screenshots showing exactly what to click.')}
          </p>
        </div>

        <div className="grid gap-5">
          {workflows.map((wf, i) => {
            const Icon = wf.icon;
            return (
              <Accordion key={wf.id} type="single" collapsible className="animate-fade-in" style={{ animationDelay: `${0.06 * i}s` }}>
                <AccordionItem
                  value={wf.id}
                  className="border border-border rounded-2xl bg-card overflow-hidden hover:border-accent/40 transition-all data-[state=open]:border-accent/60 data-[state=open]:shadow-gold"
                >
                  <AccordionTrigger className="px-5 py-5 hover:no-underline text-left">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
                        <Icon className="h-6 w-6 text-secondary-foreground" />
                      </div>
                      <div className="flex-1">
                        <div className="text-[10px] font-bold tracking-widest text-accent uppercase mb-0.5">
                          {tr('howto.workflow_label', 'Workflow')} {i + 1}
                        </div>
                        <div className="font-display text-base md:text-lg font-semibold text-foreground">
                          {wf.title}
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-5 pb-6">
                    <p className="text-sm text-muted-foreground mb-5 leading-relaxed border-l-2 border-accent/40 pl-3">
                      {wf.intro}
                    </p>
                    <ol className="space-y-3 mb-5">
                      {wf.steps.map((s, idx) => (
                        <li key={idx} className="flex gap-3 items-start">
                          <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-accent text-secondary-foreground text-xs font-bold mt-0.5">
                            {idx + 1}
                          </span>
                          <span className="text-sm text-foreground/90 leading-relaxed">{s.text}</span>
                        </li>
                      ))}
                    </ol>
                    {wf.screenshot && (
                      <figure className="mt-5 rounded-xl overflow-hidden border-2 border-accent/30 bg-muted/30">
                        <img
                          src={wf.screenshot}
                          alt={wf.title}
                          loading="lazy"
                          className="w-full h-auto block"
                          onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = 'none'; }}
                        />
                        {wf.screenshotCaption && (
                          <figcaption className="px-4 py-2 text-xs text-muted-foreground bg-card border-t border-accent/20 italic">
                            ⓘ {wf.screenshotCaption}
                          </figcaption>
                        )}
                      </figure>
                    )}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 justify-center pt-10 mt-6 border-t border-border">
          <Button onClick={onBack} variant="outline" className="border-accent text-accent hover:bg-accent hover:text-secondary-foreground">
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t('info.back_home')}
          </Button>
          <Link to="/analyzer">
            <Button className="bg-gradient-gold text-secondary-foreground hover:opacity-90 shadow-gold">
              {t('hero.cta')} <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="h-2 bg-gradient-gold mt-12" />
    </div>
  );
}

function RightsDutiesPage({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();
  const rights = ['info.rd_r1','info.rd_r2','info.rd_r3','info.rd_r4','info.rd_r5','info.rd_r6','info.rd_r7','info.rd_r8'];
  const duties = ['info.rd_d1','info.rd_d2','info.rd_d3','info.rd_d4','info.rd_d5','info.rd_d6','info.rd_d7','info.rd_d8','info.rd_d9','info.rd_d10','info.rd_d11'];
  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <Seo
        title="Fundamental Rights & Duties of Indian Citizens — Nyaya Kshetra"
        description="The Fundamental Rights (Articles 12-35) and Fundamental Duties (Article 51A) of every Indian citizen, in plain language."
        path="/info/rights-duties"
      />
      <div className="h-2 bg-gradient-gold" />
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <Button variant="ghost" onClick={onBack} className="mb-8 text-accent hover:bg-accent hover:text-secondary-foreground">
          <ArrowLeft className="h-4 w-4 mr-2" />{t('info.back_home')}
        </Button>
        <div className="text-center mb-10 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-gold shadow-gold mb-4">
            <Heart className="h-10 w-10 text-secondary-foreground" />
          </div>
          <p className="font-display text-gold text-xs tracking-widest mb-1 opacity-80">⚖ ॥ सत्यमेव जयते ॥ ⚖</p>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-3">{t('info.rd_title')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('info.rd_subtitle')}</p>
        </div>

        <section className="mb-12">
          <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground mb-2 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />{t('info.rd_rights_heading')}
          </h2>
          <p className="text-sm text-muted-foreground mb-4">{t('info.rd_rights_intro')}</p>
          <div className="space-y-3">
            {rights.map((k, i) => (
              <div key={k} className="flex gap-3 p-4 rounded-xl border border-border bg-card hover:border-accent/40 transition-all animate-fade-in" style={{ animationDelay: `${0.05 * i}s` }}>
                <CheckCircle2 className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <p className="text-sm text-foreground/90 leading-relaxed">{t(k)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="font-display text-xl md:text-2xl font-semibold text-foreground mb-2 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />{t('info.rd_duties_heading')}
          </h2>
          <p className="text-sm text-muted-foreground mb-4">{t('info.rd_duties_intro')}</p>
          <div className="space-y-3">
            {duties.map((k, i) => (
              <div key={k} className="flex gap-3 p-4 rounded-xl border border-border bg-card hover:border-accent/40 transition-all animate-fade-in" style={{ animationDelay: `${0.05 * i}s` }}>
                <CheckCircle2 className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <p className="text-sm text-foreground/90 leading-relaxed">{t(k)}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-3 justify-center pt-6 border-t border-border">
          <Button onClick={onBack} variant="outline" className="border-accent text-accent hover:bg-accent hover:text-secondary-foreground">
            <ArrowLeft className="h-4 w-4 mr-2" />{t('info.back_home')}
          </Button>
        </div>
      </div>
      <div className="h-2 bg-gradient-gold mt-12" />
    </div>
  );
}

function FaqPage({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();
  const faqIds = ['faq-1', 'faq-2', 'faq-3', 'faq-4', 'faq-5', 'faq-6'];
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqIds.map((_, idx) => ({
      '@type': 'Question',
      name: translations.en[`home.faq${idx + 1}_q`],
      acceptedAnswer: { '@type': 'Answer', text: translations.en[`home.faq${idx + 1}_a`] },
    })),
  };
  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <Seo
        title="Frequently Asked Questions — Nyaya Kshetra"
        description="Answers about AI case analysis, legal-advice limits, supported languages, data security and lawyer registration on Nyaya Kshetra."
        path="/info/faq"
        jsonLd={faqJsonLd}
      />
      <div className="h-2 bg-gradient-gold" />
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <Button variant="ghost" onClick={onBack} className="mb-8 text-accent hover:bg-accent hover:text-secondary-foreground">
          <ArrowLeft className="h-4 w-4 mr-2" />{t('info.back_home')}
        </Button>
        <div className="text-center mb-10 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent/10 border-2 border-accent/40 mb-4">
            <HelpCircle className="h-10 w-10 text-accent" />
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-3">{t('info.faq_title')}</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t('info.faq_subtitle')}</p>
        </div>
        <Accordion type="multiple" className="space-y-2">
          {faqIds.map((id, idx) => {
            const i = idx + 1;
            return (
              <AccordionItem key={id} value={id} className="border border-border rounded-lg px-4 bg-card data-[state=open]:border-accent/40 data-[state=open]:shadow-card transition-colors">
                <AccordionTrigger className="text-sm font-medium text-foreground hover:no-underline text-left">
                  {t(`home.faq${i}_q`)}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  {t(`home.faq${i}_a`)}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
        <div className="flex flex-wrap gap-3 justify-center pt-10 mt-6 border-t border-border">
          <Button onClick={onBack} variant="outline" className="border-accent text-accent hover:bg-accent hover:text-secondary-foreground">
            <ArrowLeft className="h-4 w-4 mr-2" />{t('info.back_home')}
          </Button>
          <Link to="/analyzer">
            <Button className="bg-gradient-gold text-secondary-foreground hover:opacity-90 shadow-gold">
              {t('hero.cta')} <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>
      <div className="h-2 bg-gradient-gold mt-12" />
    </div>
  );
}
