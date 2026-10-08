import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Gavel, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const PRACTICE_AREAS = ['Criminal', 'Civil', 'Corporate', 'Family', 'Cyber', 'Constitutional', 'Tax', 'Labour', 'Property', 'Consumer'];
const COURTS = ['Supreme Court', 'High Court', 'District Court', 'Sessions Court'];

/** Finishes lawyer registration for users who signed up with Google. */
export default function CompleteLawyer() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ bar_registration: '', mobile: '', state: '', city: '', experience_years: '', law_firm: '', bio: '' });
  const [areas, setAreas] = useState<string[]>([]);
  const [courts, setCourts] = useState<string[]>([]);
  const tog = (a: string[], s: (v: string[]) => void, x: string) => s(a.includes(x) ? a.filter(i => i !== x) : [...a, x]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || busy) return;
    if (!f.bar_registration.trim()) { toast.error('Bar Council registration number is required.'); return; }
    setBusy(true);
    try {
      const { error: rErr } = await (supabase as any).rpc('claim_lawyer_role');
      if (rErr) throw rErr;
      const { error } = await supabase.from('lawyers').insert({
        user_id: user.id, is_approved: true,
        bar_registration: f.bar_registration.trim(), mobile: f.mobile.trim() || null, state: f.state.trim() || null,
        city: f.city.trim() || null, experience_years: parseInt(f.experience_years) || 0, law_firm: f.law_firm.trim() || null,
        bio: f.bio.trim() || null, practice_areas: areas, courts,
      } as any);
      if (error) throw error;
      toast.success('Lawyer profile created');
      navigate('/lawyer-dashboard');
    } catch (err) {
      console.error('[complete-lawyer]', err);
      toast.error('Unable to complete your lawyer profile right now. Please try again.');
    } finally { setBusy(false); }
  };

  const field = (k: keyof typeof f, label: string, ph = '') => (
    <div>
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <Input value={f[k]} placeholder={ph} onChange={e => setF({ ...f, [k]: e.target.value })} className="mt-1 bg-muted border-border" />
    </div>
  );
  const chips = (list: string[], sel: string[], set: (v: string[]) => void) => (
    <div className="flex flex-wrap gap-2 mt-2">
      {list.map(x => (
        <button key={x} type="button" onClick={() => tog(sel, set, x)}
          className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${sel.includes(x) ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>{x}</button>
      ))}
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-8">
      <form onSubmit={submit} className="glass-card rounded-2xl p-8 w-full max-w-2xl shadow-card animate-fade-in space-y-4">
        <div className="text-center mb-4">
          <Gavel className="h-10 w-10 text-accent mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-foreground">Complete your lawyer profile</h1>
          <p className="text-sm text-muted-foreground mt-1">A few professional details so clients can find you.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {field('bar_registration', 'Bar Council Registration No. *', 'e.g., KAR/1234/2020')}
          {field('mobile', 'Mobile', '+91 9876543210')}
          {field('state', 'State')}
          {field('city', 'City')}
          {field('experience_years', 'Years of experience')}
          {field('law_firm', 'Law firm', 'Firm name or Independent')}
        </div>
        <div><Label className="text-sm text-muted-foreground">Practice areas</Label>{chips(PRACTICE_AREAS, areas, setAreas)}</div>
        <div><Label className="text-sm text-muted-foreground">Courts</Label>{chips(COURTS, courts, setCourts)}</div>
        <div>
          <Label className="text-sm text-muted-foreground">Short bio</Label>
          <Textarea value={f.bio} onChange={e => setF({ ...f, bio: e.target.value })} rows={3} className="mt-1 bg-muted border-border resize-none text-sm" />
        </div>
        <Button type="submit" disabled={busy} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
          {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}{busy ? 'Saving...' : 'Complete Registration'}
        </Button>
      </form>
    </div>
  );
}
