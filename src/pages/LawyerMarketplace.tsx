import { useEffect, useMemo, useState } from 'react';
import { Seo } from '@/components/Seo';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, MapPin, Briefcase, Award, Filter, Landmark, ShieldCheck, Scale, Eye } from 'lucide-react';
import { LawyerContactDialog } from '@/components/LawyerContactDialog';
import { LawyerRating } from '@/components/LawyerRating';
import { toast } from 'sonner';
import { LawyerAvatar } from '@/components/LawyerAvatar';
import { LawyerProfileDialog } from '@/components/LawyerProfileDialog';

const MAIN_COURTS = ['All', 'Supreme Court', 'High Court', 'District Court', 'Sessions Court'];

type LawyerWithProfile = {
  id: string;
  user_id: string;
  city: string | null;
  state: string | null;
  bio: string | null;
  law_firm: string | null;
  experience_years: number | null;
  rating: number | null;
  practice_areas: string[] | null;
  courts: string[] | null;
  important_cases: string | null;
  profile_image?: string | null;
  profiles?: {
    user_id: string;
    full_name: string | null;
    username: string;
  } | null;
};

export default function LawyerMarketplace() {
  const [lawyers, setLawyers] = useState<LawyerWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [courtFilter, setCourtFilter] = useState('All');
  const [contactLawyer, setContactLawyer] = useState<LawyerWithProfile | null>(null);
  const [profileLawyer, setProfileLawyer] = useState<LawyerWithProfile | null>(null);
  const [sortBy, setSortBy] = useState<'rating' | 'experience' | 'name'>('rating');
  const { t } = useLanguage();

  useEffect(() => {
    fetchLawyers();
  }, []);

  const fetchLawyers = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('lawyers')
      .select('id, user_id, bar_registration, state, city, experience_years, practice_areas, courts, important_cases, law_firm, bio, profile_image, rating, is_approved, created_at, updated_at')
      .eq('is_approved', true)
      .order('rating', { ascending: false });

    if (error) {
      toast.error(error.message || 'Failed to load lawyers');
      setLawyers([]);
      setLoading(false);
      return;
    }

    if (!data?.length) {
      setLawyers([]);
      setLoading(false);
      return;
    }

    const userIds = [...new Set(data.map((lawyer) => lawyer.user_id).filter(Boolean))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name, username')
      .in('user_id', userIds);

    const profileMap = new Map((profiles || []).map((p) => [p.user_id, p]));
    const enriched = data.map((lawyer) => ({
      ...lawyer,
      profiles: profileMap.get(lawyer.user_id) || null,
    }));

    setLawyers(enriched as LawyerWithProfile[]);
    setLoading(false);
  };

  const practiceAreas = useMemo(() => {
    const values = new Set<string>();
    lawyers.forEach((lawyer) => {
      (lawyer.practice_areas || []).forEach((area) => {
        if (area?.trim()) values.add(area.trim());
      });
    });

    return ['All', ...Array.from(values).sort((a, b) => a.localeCompare(b))];
  }, [lawyers]);

  const filtered = useMemo(() => {
    const normalizedSearch = appliedSearch.trim().toLowerCase();

    const list = lawyers.filter((lawyer) => {
      const name = lawyer.profiles?.full_name || lawyer.profiles?.username || '';
      const searchableFields = [
        name,
        lawyer.city || '',
        lawyer.state || '',
        lawyer.bio || '',
        lawyer.law_firm || '',
        (lawyer.practice_areas || []).join(' '),
        (lawyer.courts || []).join(' '),
      ].join(' ').toLowerCase();

      const matchesSearch = !normalizedSearch || searchableFields.includes(normalizedSearch);
      const matchesArea = areaFilter === 'All' || (lawyer.practice_areas || []).includes(areaFilter);
      const matchesCourt = courtFilter === 'All' || (lawyer.courts || []).includes(courtFilter);

      return matchesSearch && matchesArea && matchesCourt;
    });
    const sorted = [...list];
    if (sortBy === 'experience') sorted.sort((a, b) => (b.experience_years || 0) - (a.experience_years || 0));
    else if (sortBy === 'name') sorted.sort((a, b) => (a.profiles?.full_name || a.profiles?.username || '').localeCompare(b.profiles?.full_name || b.profiles?.username || ''));
    else sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return sorted;
  }, [lawyers, appliedSearch, areaFilter, courtFilter, sortBy]);

  const categorized = useMemo(() => {
    const grouped = new Map<string, LawyerWithProfile[]>();

    filtered.forEach((lawyer) => {
      const primaryCategory = lawyer.practice_areas?.[0] || 'General';
      if (!grouped.has(primaryCategory)) grouped.set(primaryCategory, []);
      grouped.get(primaryCategory)!.push(lawyer);
    });

    return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const renderCard = (lawyer: LawyerWithProfile, i: number) => {
    const name = lawyer.profiles?.full_name || lawyer.profiles?.username || 'Lawyer';

    return (
      <div
        key={lawyer.id}
        role="button"
        tabIndex={0}
        onClick={() => setProfileLawyer(lawyer)}
        onKeyDown={(e) => { if (e.key === 'Enter') setProfileLawyer(lawyer); }}
        className="group relative overflow-hidden glass-card rounded-2xl shadow-card cursor-pointer transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-accent/50 animate-fade-in"
        style={{ animationDelay: `${i * 0.06}s`, animationFillMode: 'both' }}
      >
        <div className="h-1 bg-gradient-gold" />
        <Scale className="absolute right-3 top-3 h-12 w-12 text-accent/10 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none" />
        <div className="px-5 pb-5 pt-5 relative">
          <div className="flex items-end gap-3 mb-3">
            <div onClick={(e) => e.stopPropagation()}>
              <LawyerAvatar path={lawyer.profile_image} name={name} className="w-16 h-16 text-lg ring-4 ring-card shadow-lg transition-transform duration-300 group-hover:scale-105" />
            </div>
            <div className="min-w-0 pb-1">
              <h3 className="font-display font-semibold text-foreground truncate group-hover:text-accent transition-colors">{name}</h3>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" /> {lawyer.city || lawyer.state || 'India'}
              </div>
            </div>
          </div>

          <div onClick={(e) => e.stopPropagation()} className="mb-3">
            <LawyerRating lawyerId={lawyer.id} currentRating={lawyer.rating} showSubmit size="sm" />
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><Briefcase className="h-3 w-3" />{lawyer.experience_years || 0} yrs</span>
            {lawyer.law_firm && <span className="flex items-center gap-1.5 truncate max-w-full"><Award className="h-3 w-3" />{lawyer.law_firm}</span>}
          </div>

          {lawyer.bio && <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{lawyer.bio}</p>}

          {(lawyer.practice_areas || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {(lawyer.practice_areas || []).slice(0, 3).map((area) => (
                <span key={area} className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-xs">{area}</span>
              ))}
              {(lawyer.practice_areas || []).length > 3 && (
                <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs">+{(lawyer.practice_areas || []).length - 3}</span>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={(e) => { e.stopPropagation(); setProfileLawyer(lawyer); }}
              className="flex-1 border-accent/40 text-accent hover:bg-accent/10 text-sm">
              <Eye className="h-4 w-4 mr-1.5" /> View Profile
            </Button>
            <Button onClick={(e) => { e.stopPropagation(); setContactLawyer(lawyer); }}
              className="flex-1 bg-gradient-gold text-secondary-foreground hover:opacity-90 text-sm">
              {t('marketplace.contact')}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--accent)/0.14),transparent_60%)]" />
        <div className="absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -right-32 bottom-10 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.04] bg-[linear-gradient(hsl(var(--accent))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--accent))_1px,transparent_1px)] bg-[size:48px_48px]" />
      </div>
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <Seo
        title="Advocate Marketplace — Find Verified Lawyers in India"
        description="Browse verified Indian advocates by specialization, court, city and experience, check ratings and message them directly."
        path="/lawyers"
        noindex
      />
      <div className="text-center mb-8 animate-fade-in">
        <div className="relative mx-auto mb-4 h-16 w-16">
          <div className="absolute inset-0 rounded-2xl bg-gradient-gold rotate-45 shadow-lg animate-pulse" />
          <Landmark className="relative h-16 w-16 p-3.5 text-secondary-foreground" />
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">{t('marketplace.title')}</h1>
        <p className="text-muted-foreground mt-2 text-sm">{t('marketplace.subtitle')}</p>
        <div className="mx-auto mt-4 h-px w-40 bg-gradient-to-r from-transparent via-accent to-transparent" />
      </div>

      <div className="glass-card rounded-2xl p-5 mb-6 animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(searchInput);
          }}
          className="flex flex-wrap gap-3 items-center"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('marketplace.search')}
              value={searchInput}
              onChange={(e) => {
                const value = e.target.value;
                setSearchInput(value);
                if (!value.trim()) setAppliedSearch('');
              }}
              className="pl-9 bg-muted border-border text-sm"
            />
          </div>

          <Button type="submit" className="bg-gradient-gold text-secondary-foreground hover:opacity-90">
            <Search className="h-4 w-4 mr-2" /> {t('marketplace.search_button')}
          </Button>

          <select
            value={courtFilter}
            onChange={(e) => setCourtFilter(e.target.value)}
            className="rounded-lg bg-muted border border-border px-3 py-2 text-sm text-foreground"
          >
            {MAIN_COURTS.map((court) => (
              <option key={court} value={court}>
                {court}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-lg bg-muted border border-border px-3 py-2 text-sm text-foreground"
            aria-label="Sort lawyers"
          >
            <option value="rating">Top rated</option>
            <option value="experience">Most experienced</option>
            <option value="name">Name A–Z</option>
          </select>
        </form>

        <div className="flex flex-wrap gap-2 mt-4">
          {practiceAreas.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setAreaFilter(area)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${
                areaFilter === area
                  ? 'bg-accent text-accent-foreground border-accent'
                  : 'border-border text-muted-foreground hover:border-accent/50'
              }`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 glass-card rounded-2xl">
          <Filter className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">{t('marketplace.no_results')}</p>
        </div>
      ) : areaFilter !== 'All' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((lawyer, i) => renderCard(lawyer, i))}
        </div>
      ) : (
        <div className="space-y-10">
          {categorized.length > 1 && (
            <nav className="sticky top-16 z-20 -mx-1 px-1 py-2 bg-background/80 backdrop-blur rounded-xl flex gap-2 overflow-x-auto">
              {categorized.map(([category, list]) => (
                <a key={category} href={`#cat-${category.replace(/\s+/g, '-')}`}
                  onClick={(e) => { e.preventDefault(); document.getElementById(`cat-${category.replace(/\s+/g, '-')}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                  className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs border border-accent/30 text-foreground hover:bg-accent hover:text-accent-foreground transition-colors">
                  {category} <span className="opacity-60">({list.length})</span>
                </a>
              ))}
            </nav>
          )}
          {categorized.map(([category, categoryLawyers]) => (
            <section key={category} id={`cat-${category.replace(/\s+/g, '-')}`} className="animate-fade-in scroll-mt-32">
              <div className="flex items-center gap-3 mb-4">
                <h2 className="font-display text-xl text-foreground">{category}</h2>
                <div className="flex-1 h-px bg-gradient-to-r from-accent/50 to-transparent" />
                <span className="text-xs text-muted-foreground">{categoryLawyers.length} lawyers</span>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {categoryLawyers.map((lawyer, i) => renderCard(lawyer, i))}
              </div>
            </section>
          ))}
        </div>
      )}

      {profileLawyer && (
        <LawyerProfileDialog
          lawyer={profileLawyer}
          onClose={() => setProfileLawyer(null)}
          onContact={() => { setContactLawyer(profileLawyer); setProfileLawyer(null); }}
        />
      )}
      {contactLawyer && (
        <LawyerContactDialog lawyer={contactLawyer} onClose={() => setContactLawyer(null)} />
      )}

      <footer className="mt-16 glass-card rounded-2xl px-6 py-8 text-center border-accent/20">
        <ShieldCheck className="h-8 w-8 text-accent mx-auto mb-3" />
        <p className="font-display text-lg md:text-xl text-foreground">
          "Every voice deserves to be heard, every case deserves a fair defence."
        </p>
        <p className="text-sm text-muted-foreground mt-2 max-w-2xl mx-auto">
          Connect with verified advocates you can trust — honest advice, confidential conversations and guidance rooted in Indian law.
        </p>
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent mt-4">Trust · Integrity · Justice</p>
      </footer>
    </div>
    </div>
  );
}