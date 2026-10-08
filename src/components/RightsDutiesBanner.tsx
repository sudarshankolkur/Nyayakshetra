import { useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { ScrollText, Sparkles } from 'lucide-react';

type ItemType = 'right' | 'duty' | 'legal';
interface Item { type: ItemType; text: string; }

const ITEMS: Record<string, Item[]> = {
  en: [
    { type: 'right', text: 'Article 14 — Right to Equality before the law for every Indian citizen.' },
    { type: 'right', text: 'Article 19 — Right to Freedom of Speech and Expression.' },
    { type: 'right', text: 'Article 21 — Right to Life and Personal Liberty.' },
    { type: 'right', text: 'Article 21A — Right to Free and Compulsory Education for children aged 6–14.' },
    { type: 'right', text: 'Article 20 — Protection against self-incrimination and double jeopardy.' },
    { type: 'right', text: 'Article 22 — Right to be informed of grounds of arrest and to consult a lawyer.' },
    { type: 'right', text: 'Article 25 — Freedom of conscience and free profession of religion.' },
    { type: 'duty', text: 'Article 51A(a) — To abide by the Constitution and respect the National Flag and Anthem.' },
    { type: 'duty', text: 'Article 51A(e) — To promote harmony and the spirit of common brotherhood among all Indians.' },
    { type: 'duty', text: 'Article 51A(g) — To protect and improve the natural environment including forests and wildlife.' },
    { type: 'duty', text: 'Article 51A(h) — To develop scientific temper, humanism and the spirit of inquiry.' },
    { type: 'duty', text: 'Article 51A(i) — To safeguard public property and to abjure violence.' },
    { type: 'duty', text: 'Article 51A(k) — Parents/guardians to provide opportunities for education to their child aged 6–14.' },
    { type: 'legal', text: 'CrPC Section 50 — Right to know the grounds of arrest and right to bail in bailable offences.' },
    { type: 'legal', text: 'Right to Information Act, 2005 — Every citizen can request information from public authorities.' },
    { type: 'legal', text: 'Consumer Protection Act, 2019 — Right to be protected against defective goods and services.' },
  ],
  hi: [
    { type: 'right', text: 'अनुच्छेद 14 — कानून के समक्ष समानता का अधिकार।' },
    { type: 'right', text: 'अनुच्छेद 19 — वाक् एवं अभिव्यक्ति की स्वतंत्रता का अधिकार।' },
    { type: 'right', text: 'अनुच्छेद 21 — जीवन एवं व्यक्तिगत स्वतंत्रता का अधिकार।' },
    { type: 'right', text: 'अनुच्छेद 21A — 6–14 वर्ष के बच्चों के लिए निःशुल्क शिक्षा का अधिकार।' },
    { type: 'right', text: 'अनुच्छेद 22 — गिरफ्तारी के कारण जानने व वकील से परामर्श का अधिकार।' },
    { type: 'duty', text: 'अनुच्छेद 51A(a) — संविधान, राष्ट्रीय ध्वज एवं राष्ट्रगान का सम्मान करना।' },
    { type: 'duty', text: 'अनुच्छेद 51A(e) — सभी भारतीयों में भाईचारे की भावना को बढ़ावा देना।' },
    { type: 'duty', text: 'अनुच्छेद 51A(g) — प्राकृतिक पर्यावरण, वन एवं वन्यजीवों की रक्षा करना।' },
    { type: 'duty', text: 'अनुच्छेद 51A(i) — सार्वजनिक संपत्ति की रक्षा एवं हिंसा का त्याग करना।' },
    { type: 'legal', text: 'सूचना का अधिकार अधिनियम, 2005 — हर नागरिक सार्वजनिक प्राधिकरणों से जानकारी मांग सकता है।' },
  ],
  kn: [
    { type: 'right', text: 'ಅನುಚ್ಛೇದ 14 — ಕಾನೂನಿನ ಮುಂದೆ ಸಮಾನತೆಯ ಹಕ್ಕು.' },
    { type: 'right', text: 'ಅನುಚ್ಛೇದ 19 — ವಾಕ್ ಮತ್ತು ಅಭಿವ್ಯಕ್ತಿ ಸ್ವಾತಂತ್ರ್ಯದ ಹಕ್ಕು.' },
    { type: 'right', text: 'ಅನುಚ್ಛೇದ 21 — ಜೀವನ ಮತ್ತು ವೈಯಕ್ತಿಕ ಸ್ವಾತಂತ್ರ್ಯದ ಹಕ್ಕು.' },
    { type: 'right', text: 'ಅನುಚ್ಛೇದ 21A — 6–14 ವಯಸ್ಸಿನ ಮಕ್ಕಳಿಗೆ ಉಚಿತ ಶಿಕ್ಷಣದ ಹಕ್ಕು.' },
    { type: 'right', text: 'ಅನುಚ್ಛೇದ 22 — ಬಂಧನದ ಕಾರಣ ತಿಳಿಯುವ ಮತ್ತು ವಕೀಲರನ್ನು ಸಂಪರ್ಕಿಸುವ ಹಕ್ಕು.' },
    { type: 'duty', text: 'ಅನುಚ್ಛೇದ 51A(a) — ಸಂವಿಧಾನ, ರಾಷ್ಟ್ರಧ್ವಜ ಮತ್ತು ರಾಷ್ಟ್ರಗೀತೆಯನ್ನು ಗೌರವಿಸುವುದು.' },
    { type: 'duty', text: 'ಅನುಚ್ಛೇದ 51A(e) — ಎಲ್ಲ ಭಾರತೀಯರಲ್ಲಿ ಸಹೋದರತ್ವದ ಭಾವನೆ ಬೆಳೆಸುವುದು.' },
    { type: 'duty', text: 'ಅನುಚ್ಛೇದ 51A(g) — ನೈಸರ್ಗಿಕ ಪರಿಸರ, ಕಾಡು ಮತ್ತು ವನ್ಯಜೀವಿಗಳ ರಕ್ಷಣೆ.' },
    { type: 'legal', text: 'ಮಾಹಿತಿ ಹಕ್ಕು ಕಾಯ್ದೆ, 2005 — ಪ್ರತಿ ನಾಗರಿಕನು ಸಾರ್ವಜನಿಕ ಪ್ರಾಧಿಕಾರಗಳಿಂದ ಮಾಹಿತಿ ಕೇಳಬಹುದು.' },
  ],
};

const TYPE_KEY: Record<ItemType, string> = {
  right: 'banner.fundamental_right',
  duty: 'banner.fundamental_duty',
  legal: 'banner.legal_right',
};

export function RightsDutiesBanner() {
  const { language, t } = useLanguage();
  const list = ITEMS[language] || ITEMS.en;
  const item = useMemo(() => list[Math.floor(Math.random() * list.length)], [language]);

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-accent/40 shadow-gold animate-fade-in">
      {/* Decorative gold top bar */}
      <div className="h-1 bg-gradient-gold" />

      {/* Parchment-style background */}
      <div className="relative bg-gradient-to-br from-secondary/10 via-card to-accent/5 px-5 py-4">
        {/* Ornamental side borders */}
        <div className="absolute left-0 top-1 bottom-1 w-1 bg-gradient-to-b from-accent/0 via-accent/60 to-accent/0" />
        <div className="absolute right-0 top-1 bottom-1 w-1 bg-gradient-to-b from-accent/0 via-accent/60 to-accent/0" />

        <div className="flex items-start gap-4">
          {/* Seal-like medallion */}
          <div className="relative flex-shrink-0">
            <div className="w-12 h-12 rounded-full bg-gradient-gold flex items-center justify-center shadow-md ring-2 ring-accent/30 ring-offset-2 ring-offset-card">
              <ScrollText className="h-5 w-5 text-secondary-foreground" />
            </div>
            <Sparkles className="absolute -top-1 -right-1 h-3 w-3 text-accent animate-pulse" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-accent">
                ✦ {t('banner.did_you_know')} ✦
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-accent text-secondary-foreground text-[10px] font-semibold uppercase tracking-wider">
                {t(TYPE_KEY[item.type])}
              </span>
            </div>
            <p className="text-sm text-foreground leading-relaxed font-medium">
              {item.text}
            </p>
          </div>
        </div>
      </div>

      <div className="h-1 bg-gradient-gold" />
    </div>
  );
}
