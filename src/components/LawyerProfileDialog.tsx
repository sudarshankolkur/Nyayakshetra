import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { LawyerAvatar } from '@/components/LawyerAvatar';
import { LawyerRating, RatingStars } from '@/components/LawyerRating';
import { MapPin, Briefcase, Award, Landmark, Scale, FileText, MessageSquare, BadgeCheck, Quote } from 'lucide-react';

interface Props {
  lawyer: any;
  onClose: () => void;
  onContact: () => void;
}

export function LawyerProfileDialog({ lawyer, onClose, onContact }: Props) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [tick, setTick] = useState(0);
  const name = lawyer.profiles?.full_name || lawyer.profiles?.username || 'Lawyer';

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase.from('lawyer_ratings' as any)
        .select('id, user_id, rating, review, created_at').eq('lawyer_id', lawyer.id)
        .order('created_at', { ascending: false });
      const rows = (data as any[]) || [];
      if (rows.length) {
        const { data: profs } = await supabase.from('profiles').select('user_id, full_name, username').in('user_id', rows.map(r => r.user_id));
        const m = new Map((profs || []).map((p: any) => [p.user_id, p]));
        rows.forEach(r => { const p: any = m.get(r.user_id); r.name = p?.full_name || p?.username || 'Client'; });
      }
      if (alive) setReviews(rows);
    })();
    return () => { alive = false; };
  }, [lawyer.id, tick]);

  const Section = ({ icon: Icon, title, children }: any) => (
    <div className="animate-fade-in">
      <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent mb-2">
        <Icon className="h-3.5 w-3.5" /> {title}
      </h4>
      {children}
    </div>
  );

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-card border-accent/30 max-h-[90vh] overflow-y-auto">
        <DialogTitle className="sr-only">{name}</DialogTitle>
        <div className="relative px-6 pt-6 pb-2 border-b border-accent/20">
          <Scale className="absolute right-12 top-3 h-12 w-12 text-accent/10" />
          <p className="text-[10px] uppercase tracking-[0.3em] text-accent">Advocate Profile</p>
        </div>
        <div className="px-6 pt-5 pb-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <LawyerAvatar path={lawyer.profile_image} name={name} className="w-24 h-24 text-3xl ring-4 ring-card shadow-xl" />
            <div className="flex-1 min-w-0">
              <h2 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
                {name} {lawyer.is_approved && <BadgeCheck className="h-5 w-5 text-accent" />}
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1">
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{[lawyer.city, lawyer.state].filter(Boolean).join(', ') || 'India'}</span>
                <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{lawyer.experience_years || 0} years experience</span>
              </div>
              <div className="mt-2">
                <LawyerRating lawyerId={lawyer.id} currentRating={lawyer.rating} totalRatings={reviews.length} showSubmit size="md" onRatingChange={() => setTick(t => t + 1)} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { l: 'Experience', v: `${lawyer.experience_years || 0} yrs` },
              { l: 'Rating', v: Number(lawyer.rating || 0).toFixed(1) },
              { l: 'Reviews', v: reviews.length },
            ].map(s => (
              <div key={s.l} className="rounded-xl border border-border bg-muted/40 p-3 text-center">
                <p className="font-display text-lg font-bold text-foreground">{s.v}</p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.l}</p>
              </div>
            ))}
          </div>

          {lawyer.bio && <Section icon={FileText} title="About"><p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">{lawyer.bio}</p></Section>}
          {lawyer.law_firm && <Section icon={Award} title="Law Firm"><p className="text-sm text-foreground">{lawyer.law_firm}</p></Section>}
          {(lawyer.practice_areas || []).length > 0 && (
            <Section icon={Scale} title="Practice Areas">
              <div className="flex flex-wrap gap-1.5">{lawyer.practice_areas.map((a: string) => <span key={a} className="px-2.5 py-1 rounded-full bg-accent/10 text-accent text-xs">{a}</span>)}</div>
            </Section>
          )}
          {(lawyer.courts || []).length > 0 && (
            <Section icon={Landmark} title="Courts">
              <div className="flex flex-wrap gap-1.5">{lawyer.courts.map((c: string) => <span key={c} className="px-2.5 py-1 rounded-full bg-muted text-foreground text-xs">{c}</span>)}</div>
            </Section>
          )}
          {lawyer.important_cases && <Section icon={Briefcase} title="Notable Cases"><p className="text-sm text-foreground/90 whitespace-pre-line">{lawyer.important_cases}</p></Section>}

          <Section icon={Quote} title={`Client Feedback (${reviews.length})`}>
            {reviews.length === 0 ? (
              <p className="text-xs text-muted-foreground">No feedback yet. Be the first to rate this lawyer.</p>
            ) : (
              <div className="space-y-2">
                {reviews.map(r => (
                  <div key={r.id} className="rounded-lg border border-border bg-muted/30 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">{r.name}</span>
                      <RatingStars rating={r.rating} />
                    </div>
                    {r.review && <p className="text-sm text-foreground/85 mt-1.5">{r.review}</p>}
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Button onClick={onContact} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
            <MessageSquare className="h-4 w-4 mr-2" /> Contact {name}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
