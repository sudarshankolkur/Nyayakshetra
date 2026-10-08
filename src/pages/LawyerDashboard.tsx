import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Briefcase, MessageSquare, Star, CheckCircle, Clock, Eye, XCircle, BadgeCheck, ArrowRight, Gavel, Lock } from 'lucide-react';
import PageBackdrop from '@/components/PageBackdrop';
import { toast } from 'sonner';
import { Link, useNavigate } from 'react-router-dom';
import { RatingStars } from '@/components/LawyerRating';

type Tab = 'inquiries' | 'pending' | 'accepted' | 'rejected' | 'closed' | 'ratings' | 'approved';

export default function LawyerDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: lawyerData } = await supabase.from('lawyers')
        .select('id, user_id, experience_years, rating, is_approved, created_at')
        .eq('user_id', user.id).maybeSingle();
      setProfile(lawyerData);
      if (!lawyerData) { setLoading(false); return; }
      const [{ data: contactData }, { data: ratingData }] = await Promise.all([
        supabase.from('lawyer_contacts').select('*, cases(title)').eq('lawyer_id', lawyerData.id).order('created_at', { ascending: false }),
        supabase.from('lawyer_ratings' as any).select('id, user_id, rating, review, created_at').eq('lawyer_id', lawyerData.id).order('created_at', { ascending: false }),
      ]);
      const cs = (contactData as any[]) || [];
      const rs = (ratingData as any[]) || [];
      const ids = [...new Set([...cs.map(c => c.user_id), ...rs.map(r => r.user_id)])];
      if (ids.length) {
        const { data: profs } = await supabase.from('profiles').select('user_id, full_name, username').in('user_id', ids);
        const m = new Map((profs || []).map((p: any) => [p.user_id, p]));
        const nm = (id: string, fb: string) => { const p: any = m.get(id); return p?.full_name || p?.username || fb; };
        cs.forEach(c => { c.name = nm(c.user_id, 'User'); });
        rs.forEach(r => { r.name = nm(r.user_id, 'Client'); });
      }
      setContacts(cs);
      setReviews(rs);
      setLoading(false);
    })();
  }, [user]);

  const updateStatus = async (id: string, status: string) => {
    if (status === 'closed' && !window.confirm('Close this case? The conversation with this client will end and move to Closed Cases.')) return;
    const { error } = await supabase.from('lawyer_contacts').update({ status } as any).eq('id', id);
    if (error) { toast.error(error.message); return; }
    toast.success(status === 'accepted' ? 'Request accepted' : status === 'closed' ? 'Case closed — conversation ended' : 'Request moved to Rejected');
    setContacts(prev => prev.map(c => c.id === id ? { ...c, status } : c));
  };

  if (loading) return <div className="text-center py-20 text-muted-foreground">Loading...</div>;
  if (!profile) return (
    <div className="container mx-auto px-4 py-20 text-center">
      <Briefcase className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
      <p className="text-muted-foreground mb-4">{t('lawyer_dash.no_profile')}</p>
      <Link to="/register"><Button className="bg-gradient-gold text-secondary-foreground hover:opacity-90">Register as Lawyer</Button></Link>
    </div>
  );

  const pending = contacts.filter(c => c.status === 'pending');
  const accepted = contacts.filter(c => c.status === 'accepted');
  const rejected = contacts.filter(c => c.status === 'rejected');
  const closed = contacts.filter(c => c.status === 'closed');

  const stats: { key: Tab; icon: any; label: string; value: any; color: string }[] = [
    { key: 'inquiries', icon: MessageSquare, label: t('lawyer_dash.inquiries'), value: contacts.length, color: 'text-accent' },
    { key: 'pending', icon: Clock, label: 'Waiting', value: pending.length, color: 'text-amber-500' },
    { key: 'accepted', icon: CheckCircle, label: 'Active Chats', value: accepted.length, color: 'text-emerald-500' },
    { key: 'rejected', icon: XCircle, label: 'Rejected', value: rejected.length, color: 'text-destructive' },
    { key: 'closed', icon: Lock, label: 'Closed Cases', value: closed.length, color: 'text-muted-foreground' },
    { key: 'ratings', icon: Star, label: t('lawyer_dash.rating'), value: Number(profile.rating || 0).toFixed(1), color: 'text-accent' },
    { key: 'approved', icon: BadgeCheck, label: t('lawyer_dash.status'), value: profile.is_approved ? 'Approved' : 'Pending', color: profile.is_approved ? 'text-emerald-500' : 'text-amber-500' },
  ];

  const list = tab === 'pending' ? pending : tab === 'accepted' ? accepted : tab === 'rejected' ? rejected : tab === 'closed' ? closed : contacts;

  const badge = (s: string) =>
    s === 'pending' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
    : s === 'accepted' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
    : s === 'closed' ? 'bg-muted text-muted-foreground'
    : 'bg-destructive/15 text-destructive';
  const statusText = (s: string) => s === 'pending' ? 'waiting' : s === 'accepted' ? 'active' : s;

  return (
    <PageBackdrop>
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="text-center mb-8 animate-fade-in">
        <div className="relative mx-auto mb-4 h-16 w-16">
          <div className="absolute inset-0 rounded-2xl bg-gradient-gold rotate-45 shadow-lg animate-pulse" />
          <Gavel className="relative h-16 w-16 p-4 text-secondary-foreground" />
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">{t('lawyer_dash.title')}</h1>
        <p className="text-sm text-muted-foreground mt-2">Click any block to see its details.</p>
        <div className="mx-auto mt-4 h-px w-40 bg-gradient-to-r from-transparent via-accent to-transparent" />
        <div className="flex justify-center gap-2 mt-5">
          <Link to="/messages"><Button variant="outline" className="border-accent text-accent hover:bg-accent/10"><MessageSquare className="h-4 w-4 mr-2" /> My Conversations</Button></Link>
          <Link to="/profile"><Button variant="outline" className="border-accent text-accent hover:bg-accent/10"><Eye className="h-4 w-4 mr-2" /> Edit Profile</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4 mb-8">
        {stats.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setTab(tab === s.key ? null : s.key)}
            className={`group relative overflow-hidden glass-card rounded-2xl p-4 text-center animate-fade-in transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:border-accent/50 ${tab === s.key ? 'ring-2 ring-accent border-accent' : ''}`}
            style={{ animationDelay: `${i * 0.06}s`, animationFillMode: 'both' }}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-gold" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none" />
            <s.icon className={`h-5 w-5 ${s.color} mx-auto mb-2 transition-transform group-hover:scale-125`} />
            <p className="text-xl font-bold text-foreground">{s.value}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.label}</p>
          </button>
        ))}
      </div>

      {tab && (
        <div key={tab} className="glass-card rounded-2xl p-6 animate-scale-in border-accent/20">
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">
            {stats.find(s => s.key === tab)?.label}
          </h2>

          {tab === 'approved' ? (
            <div className="flex items-start gap-3">
              <BadgeCheck className={`h-8 w-8 ${profile.is_approved ? 'text-emerald-500' : 'text-amber-500'}`} />
              <div className="text-sm text-foreground space-y-1">
                <p className="font-semibold">{profile.is_approved ? 'Your profile is approved' : 'Your profile is awaiting approval'}</p>
                <p className="text-muted-foreground">{profile.is_approved ? 'Clients can find you in Find Lawyers and send you requests.' : 'Clients will see you once your profile is approved.'}</p>
                <p className="text-xs text-muted-foreground">Registered on {new Date(profile.created_at).toLocaleDateString()} · {profile.experience_years || 0} years experience</p>
              </div>
            </div>
          ) : tab === 'ratings' ? (
            reviews.length === 0 ? <p className="text-sm text-muted-foreground">No ratings yet.</p> : (
              <div className="space-y-3">
                {reviews.map(r => (
                  <div key={r.id} className="rounded-lg border border-border bg-muted/30 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{r.name}</span>
                      <RatingStars rating={r.rating} />
                    </div>
                    {r.review ? <p className="text-sm text-foreground/85 mt-2">{r.review}</p> : <p className="text-xs text-muted-foreground italic mt-2">No written feedback</p>}
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )
          ) : list.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing here yet.</p>
          ) : (
            <div className="space-y-3">
              {list.map(c => (
                <div key={c.id} className="p-4 rounded-xl border border-border/60 bg-card/80 backdrop-blur animate-fade-in flex flex-col md:flex-row md:items-center gap-3 transition-all hover:shadow-md hover:border-accent/40">
                  <div className="w-10 h-10 rounded-full bg-gradient-gold flex items-center justify-center text-secondary-foreground font-display font-bold flex-shrink-0">
                    {c.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-foreground">{c.name}</p>
                      <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${badge(c.status)}`}>{statusText(c.status)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.message || 'No message provided'}</p>
                    {c.cases?.title && <p className="text-xs text-accent mt-1 truncate">📋 {c.cases.title}</p>}
                    <p className="text-[10px] text-muted-foreground/70 mt-1">{new Date(c.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    {c.status === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => updateStatus(c.id, 'accepted')} className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8">Accept</Button>
                        <Button size="sm" variant="outline" onClick={() => updateStatus(c.id, 'rejected')} className="border-destructive/40 text-destructive hover:bg-destructive/10 text-xs h-8">Reject</Button>
                      </>
                    )}
                    {c.status === 'closed' && (
                      <Button size="sm" variant="outline" onClick={() => navigate(`/messages/${c.id}`)} className="text-xs h-8">View History</Button>
                    )}
                    {c.status === 'accepted' && (
                      <Button size="sm" onClick={() => navigate(`/messages/${c.id}`)} className="bg-gradient-gold text-secondary-foreground text-xs h-8">
                        Open Chat <ArrowRight className="h-3.5 w-3.5 ml-1" />
                      </Button>
                    )}
                    {c.status === 'accepted' && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(c.id, 'closed')} className="border-destructive/40 text-destructive hover:bg-destructive/10 text-xs h-8">
                        <Lock className="h-3.5 w-3.5 mr-1" /> Close Case
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
    </PageBackdrop>
  );
}
