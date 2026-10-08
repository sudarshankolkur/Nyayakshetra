import { Link } from 'react-router-dom';
import { Seo } from '@/components/Seo';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Scale, BookOpen, Shield, Gavel, ArrowRight, Users, Landmark, ScrollText, HelpCircle, Mail, Phone, MapPin, Sparkles, Heart, BookMarked, ShieldAlert } from 'lucide-react';
import { useState, useEffect } from 'react';

import supremeCourtImg from '@/assets/supreme-court.jpg';
import highCourtImg from '@/assets/high-court.jpg';
import constitutionImg from '@/assets/constitution-book.jpg';
import emblemImg from '@/assets/india-emblem.jpg';

const heroSlides = [
  { image: supremeCourtImg, labelKey: 'home.slide_supreme' },
  { image: highCourtImg, labelKey: 'home.slide_high' },
  { image: constitutionImg, labelKey: 'home.slide_constitution' },
  { image: emblemImg, labelKey: 'home.slide_emblem' },
];

const featureKeys = [
  { icon: BookOpen, titleKey: 'home.feat_ipc', descKey: 'home.feat_ipc_desc', slug: 'ipc' },
  { icon: Scale, titleKey: 'home.feat_summary', descKey: 'home.feat_summary_desc', slug: 'summary' },
  { icon: Shield, titleKey: 'home.feat_precautions', descKey: 'home.feat_precautions_desc', slug: 'precautions' },
  { icon: Gavel, titleKey: 'home.feat_punishment', descKey: 'home.feat_punishment_desc', slug: 'punishment' },
  { icon: Users, titleKey: 'home.feat_marketplace', descKey: 'home.feat_marketplace_desc', slug: 'marketplace' },
  { icon: Landmark, titleKey: 'home.feat_docs', descKey: 'home.feat_docs_desc', slug: 'docs' },
];

const audienceKeys = [
  { icon: Heart, titleKey: 'home.common_title', descKey: 'home.common_desc', slug: 'common-people' },
  { icon: Gavel, titleKey: 'home.judges_title', descKey: 'home.judges_desc', slug: 'judges' },
  { icon: ScrollText, titleKey: 'home.advocates_title', descKey: 'home.advocates_desc', slug: 'advocates' },
  { icon: Landmark, titleKey: 'home.court_officers_title', descKey: 'home.court_officers_desc', slug: 'court-officers' },
];

export default function Index() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      <Seo
        title="Nyaya Kshetra — AI-Powered Legal Case Analyzer for India"
        description="Understand any Indian legal case in plain Hindi, Kannada or English: IPC sections, punishments, precautions and verified advocates."
        path="/"
      />
      {/* Ornamental top border */}
      <div className="h-2 bg-gradient-gold" />

      {/* Hero Section with rotating images */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          {heroSlides.map((slide, i) => (
            <img
              key={i}
              src={slide.image}
              alt={t(slide.labelKey)}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
                i === currentSlide ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-hero" />
        </div>

        <div className="relative container mx-auto px-4 py-24 md:py-40 text-center">
          <p className="font-display text-gold text-lg md:text-2xl tracking-widest mb-4 animate-fade-in opacity-90">
            {t('hero.motto1')}
          </p>

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-foreground mb-4 animate-fade-in">
            {t('hero.title')}
          </h1>

          <p className="font-display text-accent text-base md:text-xl tracking-wider mb-2 animate-fade-in" style={{ animationDelay: '0.1s' }}>
            {t('hero.motto2')}
          </p>

          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            {t('hero.subtitle')}
          </p>

          <div className="flex flex-wrap gap-4 justify-center animate-fade-in" style={{ animationDelay: '0.35s' }}>
            <Link to={user ? '/analyzer' : '/register'}>
              <Button size="lg" className="bg-gradient-gold text-secondary-foreground hover:opacity-90 px-8 text-base shadow-gold">
                {t('hero.cta')} <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </Link>
            <Link to={user ? '/lawyers' : '/register'}>
              <Button size="lg" variant="outline" className="border-accent text-accent hover:bg-accent/10 px-8 text-base">
                {t('hero.cta2')} <Users className="h-5 w-5 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Slide indicator dots */}
          <div className="flex justify-center gap-2 mt-8">
            {heroSlides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                  i === currentSlide ? 'bg-accent w-8' : 'bg-muted-foreground/40'
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Ornamental divider */}
      <div className="flex items-center justify-center py-6">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
        <span className="px-4 font-display text-accent text-sm tracking-widest">⚖</span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/40 to-transparent" />
      </div>

      {/* Audience Section */}
      <section className="container mx-auto px-4 pb-12">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground text-center mb-2">
          {t('home.judiciary_title')}
        </h2>
        <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto text-sm">
          {t('home.judiciary_subtitle')}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {audienceKeys.map((card, i) => (
            <Link
              key={i}
              to={`/info/${card.slug}`}
              className="group rounded-xl p-6 border-t-4 border-t-accent bg-card shadow-card hover:shadow-gold hover:-translate-y-1 transition-all duration-300 animate-fade-in cursor-pointer block"
              style={{ animationDelay: `${0.1 * i}s` }}
            >
              <card.icon className="h-10 w-10 text-accent mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">{t(card.titleKey)}</h3>
              <p className="text-sm text-muted-foreground mb-3">{t(card.descKey)}</p>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-accent group-hover:gap-2 transition-all">
                {t('home.learn_more_role')} <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Ornamental divider */}
      <div className="flex items-center justify-center py-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
        <span className="px-4 font-display text-accent/60 text-xs tracking-widest">✦ ✦ ✦</span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
      </div>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground text-center mb-2">
          {t('home.features_title')}
        </h2>
        <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto text-sm">
          {t('home.features_subtitle')}
        </p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featureKeys.map((f, i) => (
            <Link
              key={i}
              to={`/info/${f.slug}`}
              className="group glass-card rounded-xl p-6 border-t-2 border-t-accent/50 hover:border-t-accent hover:-translate-y-1 hover:shadow-gold transition-all duration-300 animate-fade-in cursor-pointer block"
              style={{ animationDelay: `${0.1 * i}s` }}
            >
              <f.icon className="h-8 w-8 text-accent mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-display text-lg font-semibold text-foreground mb-2">{t(f.titleKey)}</h3>
              <p className="text-sm text-muted-foreground mb-3">{t(f.descKey)}</p>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-accent group-hover:gap-2 transition-all">
                {t('home.learn_more_feature')} <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* (Sanskrit motto banner moved above Contact Us) */}


      {/* How to Use & FAQ - side by side */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="font-display text-2xl md:text-3xl font-bold text-foreground text-center mb-2">
          {t('home.sxs_title')}
        </h2>
        <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto text-sm">
          {t('home.sxs_subtitle')}
        </p>
        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {/* How to use */}
          <Link
            to="/info/how-to-use"
            className="group glass-card rounded-xl p-8 border-t-4 border-t-accent hover:-translate-y-1 hover:shadow-gold transition-all duration-300 flex flex-col items-center text-center"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 border-2 border-accent/40 mb-4 group-hover:scale-110 transition-transform">
              <Sparkles className="h-7 w-7 text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-foreground mb-2">{t('home.howto_title')}</h3>
            <p className="text-sm text-muted-foreground mb-6">{t('home.howto_card_desc')}</p>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-medium text-accent group-hover:gap-3 transition-all">
              {t('home.howto_cta')} <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          {/* FAQ redirect */}
          <Link
            to="/info/faq"
            className="group glass-card rounded-xl p-8 border-t-4 border-t-accent hover:-translate-y-1 hover:shadow-gold transition-all duration-300 flex flex-col items-center text-center"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 border-2 border-accent/40 mb-4 group-hover:scale-110 transition-transform">
              <HelpCircle className="h-7 w-7 text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-foreground mb-2">{t('home.faq_title')}</h3>
            <p className="text-sm text-muted-foreground mb-6">{t('home.faq_subtitle')}</p>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-medium text-accent group-hover:gap-3 transition-all">
              {t('home.faq_open_page')} <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Hey People, Remember Me — Rights & Duties */}
      <section className="container mx-auto px-4 pb-16">
        <Link
          to="/info/rights-duties"
          className="group block max-w-5xl mx-auto rounded-2xl p-8 md:p-10 border border-accent/40 bg-card hover:shadow-gold hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/5 pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-gold" />
          <div className="relative flex flex-col md:flex-row items-center gap-6 md:gap-8 text-center md:text-left">
            <div className="shrink-0 inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-gold shadow-gold group-hover:scale-110 transition-transform ring-4 ring-accent/20 animate-pulse">
              <ShieldAlert className="h-10 w-10 text-secondary-foreground" />
            </div>
            <div className="flex-1">
              <p className="font-display text-accent text-xs tracking-widest mb-1 opacity-90">⚖ ॥ सत्यमेव जयते ॥ ⚖</p>
              <h3 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-2">
                {t('home.remember_title')}
              </h3>
              <p className="text-sm md:text-base text-muted-foreground mb-4">
                {t('home.remember_desc')}
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-accent group-hover:gap-3 transition-all">
                {t('home.remember_cta')} <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>
      </section>

      {/* Ornamental divider */}
      <div className="flex items-center justify-center py-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
        <span className="px-4 font-display text-accent/60 text-xs tracking-widest">✦ ✦ ✦</span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-accent/30 to-transparent" />
      </div>


      {/* Sanskrit motto banner */}
      <section className="bg-gradient-maroon py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="font-display text-2xl md:text-3xl text-gold-light tracking-wider mb-1">
            {t('home.banner_motto')}
          </p>
          <p className="text-primary-foreground/70 text-sm">
            {t('home.banner_motto_sub')}
          </p>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="container mx-auto px-4 py-12">
        <div className="rounded-xl p-6 border border-destructive/20 bg-destructive/5 text-center max-w-2xl mx-auto">
          <p className="text-xs text-muted-foreground">{t('disclaimer.text')}</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-8">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8 text-center md:text-left">
            <div>
              <h3 className="font-display text-lg font-bold text-foreground mb-2">⚖ {t('app.title')}</h3>
              <p className="text-xs text-muted-foreground">{t('app.subtitle')}</p>
            </div>
            <div>
              <h4 className="font-display text-sm font-semibold text-foreground mb-2">{t('home.footer_links')}</h4>
              <div className="flex flex-col gap-1">
                <Link to="/analyzer" className="text-xs text-muted-foreground hover:text-accent transition-colors">{t('nav.analyzer')}</Link>
                <Link to="/lawyers" className="text-xs text-muted-foreground hover:text-accent transition-colors">{t('nav.marketplace')}</Link>
                <Link to="/dashboard" className="text-xs text-muted-foreground hover:text-accent transition-colors">{t('nav.dashboard')}</Link>
              </div>
            </div>
            <div>
              <h4 className="font-display text-sm font-semibold text-foreground mb-2">{t('home.footer_legal')}</h4>
              <p className="text-xs text-muted-foreground">{t('home.footer_disclaimer')}</p>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-border text-center">
            <p className="text-xs text-muted-foreground">© 2025 {t('app.title')}. {t('home.footer_rights')}</p>
          </div>
        </div>
      </footer>

      {/* Ornamental bottom border */}
      <div className="h-2 bg-gradient-gold" />
    </div>
  );
}


