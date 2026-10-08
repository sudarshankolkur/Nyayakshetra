import { useState } from 'react';
import { Seo } from '@/components/Seo';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Scale, UserPlus, MailCheck, Loader2 } from 'lucide-react';
import { GoogleButton, OrDivider } from '@/components/GoogleButton';
import { PasswordInput, PasswordRequirements, passwordError, friendlyAuthError } from '@/components/PasswordInput';
import { toast } from 'sonner';
import { LawyerPhotoPicker } from '@/components/LawyerPhotoPicker';
import { uploadLawyerPhoto, uploadClientAvatar } from '@/lib/lawyerPhoto';

const PRACTICE_AREAS = ['Criminal', 'Civil', 'Corporate', 'Family', 'Cyber', 'Constitutional', 'Tax', 'Labour', 'Property', 'Consumer'];
const COURTS = ['Supreme Court', 'High Court', 'District Court', 'Sessions Court'];
const STATES = ['Karnataka', 'Maharashtra', 'Delhi', 'Tamil Nadu', 'Kerala', 'Telangana', 'Andhra Pradesh', 'Uttar Pradesh', 'Gujarat', 'Rajasthan', 'West Bengal', 'Madhya Pradesh', 'Bihar', 'Punjab', 'Haryana', 'Other'];

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmSentTo, setConfirmSentTo] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'user' | 'lawyer'>('user');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Lawyer-specific fields
  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [barRegistration, setBarRegistration] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [practiceAreas, setPracticeAreas] = useState<string[]>([]);
  const [courts, setCourts] = useState<string[]>([]);
  const [importantCases, setImportantCases] = useState('');
  const [lawFirm, setLawFirm] = useState('');
  const [bio, setBio] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const toggleArrayItem = (arr: string[], setArr: (v: string[]) => void, item: string) => {
    setArr(arr.includes(item) ? arr.filter(a => a !== item) : [...arr, item]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const uname = username.trim();
    if (!/^[A-Za-z0-9_.]{3,30}$/.test(uname)) { toast.error('Username must be 3–30 characters: letters, numbers, dot or underscore.'); return; }
    const pErr = passwordError(password);
    if (pErr) { toast.error(pErr); return; }
    if (password !== confirmPassword) { toast.error('Passwords do not match.'); return; }
    const { data: available, error: aErr } = await (supabase as any).rpc('username_available', { _username: uname });
    if (aErr) console.error('[register] username check', aErr);
    else if (available === false) { toast.error('This username is already taken. Please choose another.'); return; }
    if (role === 'lawyer' && !barRegistration.trim()) {
      toast.error(t('toast.bar_required'));
      return;
    }
    setLoading(true);
    try {
      const lawyer_details = role === 'lawyer' ? {
        bar_registration: barRegistration.trim(),
        mobile: mobile.trim() || null,
        state: state || null,
        city: city.trim() || null,
        experience_years: parseInt(experienceYears) || 0,
        practice_areas: practiceAreas,
        courts,
        important_cases: importantCases.trim() || null,
        law_firm: lawFirm.trim() || null,
        bio: bio.trim() || null,
      } : undefined;
      const { session, user } = await signUp(email.trim(), password, { username: uname, full_name: fullName.trim(), role, ...(lawyer_details ? { lawyer_details } : {}) });

      if (!session || !user) {
        // Email confirmation required — lawyer profile is created automatically on first sign-in.
        setConfirmSentTo(email.trim());
        if (photoFile) toast.message('You can add your profile photo from your Profile after confirming your email.');
        return;
      }

      if (role === 'lawyer') {
        let photoPath: string | null = null;
        if (photoFile) {
          try { photoPath = await uploadLawyerPhoto(user.id, photoFile); }
          catch (err) { console.error(err); toast.error('Profile photo upload failed. You can add it later from your Profile.'); }
        }
        const { data: existing } = await supabase.from('lawyers').select('id').eq('user_id', user.id).maybeSingle();
        const { error } = existing
          ? await supabase.from('lawyers').update({ profile_image: photoPath } as any).eq('id', existing.id)
          : await supabase.from('lawyers').insert({ user_id: user.id, profile_image: photoPath, is_approved: true, ...lawyer_details } as any);
        if (error) console.error('[register] lawyer profile', error);
      } else if (photoFile) {
        try { await uploadClientAvatar(user.id, photoFile); }
        catch (err) { console.error(err); toast.error('Profile photo upload failed. You can add it later from your Profile.'); }
      }

      toast.success(t('toast.account_created'));
      navigate(role === 'lawyer' ? '/lawyer-dashboard' : '/analyzer');
    } catch (err: any) {
      toast.error(friendlyAuthError(err, 'Unable to create your account right now. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  if (confirmSentTo) return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <div className="glass-card rounded-2xl p-8 w-full max-w-md shadow-card text-center animate-scale-in">
        <MailCheck className="h-12 w-12 text-accent mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-foreground">Check your email</h1>
        <p className="text-sm text-muted-foreground mt-3">We sent a confirmation link to <span className="text-foreground font-medium">{confirmSentTo}</span>. Click it to activate your account, then log in.</p>
        <Link to="/login"><Button className="mt-6 w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">Go to Login</Button></Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-8">
      <Seo
        title="Create Your Account — Nyaya Kshetra"
        description="Register as a citizen or a verified advocate to use AI case analysis and the Nyaya Kshetra advocate marketplace."
        path="/register"
      />
      <div className="glass-card rounded-2xl p-8 w-full max-w-2xl shadow-card animate-fade-in">
        <div className="text-center mb-8">
          <Scale className="h-10 w-10 text-accent mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-foreground">{t('auth.register')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Selector */}
          <div>
            <Label className="text-sm text-muted-foreground">{t('auth.role')}</Label>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => setRole('user')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all border ${role === 'user' ? 'bg-gradient-gold text-secondary-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>
                {t('auth.user')}
              </button>
              <button type="button" onClick={() => setRole('lawyer')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all border ${role === 'lawyer' ? 'bg-gradient-gold text-secondary-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>
                {t('auth.lawyer')}
              </button>
            </div>
          </div>

          {/* Common Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm text-muted-foreground">{t('auth.fullname')}</Label>
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 bg-muted border-border" />
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">{t('auth.username')}</Label>
              <Input required value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1 bg-muted border-border" />
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">{t('auth.email')}</Label>
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 bg-muted border-border" />
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">{t('auth.password')}</Label>
              <PasswordInput required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 bg-muted border-border" />
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Confirm Password</Label>
              <PasswordInput required autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1 bg-muted border-border" />
              {confirmPassword && confirmPassword !== password && <p className="text-xs text-destructive mt-1">Passwords do not match.</p>}
            </div>
            <div className="md:col-span-2 -mt-2">
              <PasswordRequirements value={password} />
            </div>
          </div>

          {role !== 'lawyer' && (
            <div className="border-t border-border pt-4 mt-4">
              <Label className="text-sm text-muted-foreground mb-2 block">Profile Photo (optional)</Label>
              <LawyerPhotoPicker name={fullName || 'User'} previewUrl={photoPreview} onSelect={(f, p) => { setPhotoFile(f); setPhotoPreview(p); }} />
              <p className="text-xs text-muted-foreground mt-2">You can add your profile photo now or later — just skip it and create your account.</p>
            </div>
          )}

          {/* Lawyer-specific Fields */}
          {role === 'lawyer' && (
            <div className="space-y-4 border-t border-border pt-4 mt-4">
              <h3 className="font-display text-lg font-semibold text-foreground">{t('auth.lawyer_details')}</h3>
              <div>
                <Label className="text-sm text-muted-foreground mb-2 block">Profile Photo (optional)</Label>
                <LawyerPhotoPicker name={fullName || 'Lawyer'} previewUrl={photoPreview} onSelect={(f, p) => { setPhotoFile(f); setPhotoPreview(p); }} />
              </div>

              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">{t('auth.bar_registration')}</Label>
                  <Input required value={barRegistration} onChange={(e) => setBarRegistration(e.target.value)} placeholder="e.g., KAR/1234/2020" className="mt-1 bg-muted border-border" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">{t('auth.mobile')}</Label>
                  <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 9876543210" className="mt-1 bg-muted border-border" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">{t('auth.state')}</Label>
                  <select value={state} onChange={(e) => setState(e.target.value)}
                    className="w-full mt-1 rounded-lg bg-muted border border-border px-3 py-2 text-sm text-foreground">
                    <option value="">Select State</option>
                    {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">{t('auth.city')}</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Bengaluru" className="mt-1 bg-muted border-border" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">{t('auth.experience')}</Label>
                  <Input type="number" min="0" max="60" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} placeholder="Years" className="mt-1 bg-muted border-border" />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">{t('auth.law_firm')}</Label>
                  <Input value={lawFirm} onChange={(e) => setLawFirm(e.target.value)} placeholder="Firm name or Independent" className="mt-1 bg-muted border-border" />
                </div>
              </div>

              <div>
                <Label className="text-sm text-muted-foreground">{t('auth.practice_areas')}</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {PRACTICE_AREAS.map(area => (
                    <button key={area} type="button" onClick={() => toggleArrayItem(practiceAreas, setPracticeAreas, area)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${practiceAreas.includes(area) ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>
                      {area}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm text-muted-foreground">{t('auth.courts')}</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {COURTS.map(court => (
                    <button key={court} type="button" onClick={() => toggleArrayItem(courts, setCourts, court)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${courts.includes(court) ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>
                      {court}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm text-muted-foreground">{t('auth.important_cases')}</Label>
                <Textarea value={importantCases} onChange={(e) => setImportantCases(e.target.value)} placeholder="Describe notable cases you've handled..." rows={3} className="mt-1 bg-muted border-border resize-none text-sm" />
              </div>

              <div>
                <Label className="text-sm text-muted-foreground">{t('auth.bio')}</Label>
                <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Short professional bio..." rows={3} className="mt-1 bg-muted border-border resize-none text-sm" />
              </div>
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
            {loading ? 'Creating account...' : t('auth.register')}
          </Button>
        </form>

        <OrDivider />
        <GoogleButton role={role} onDone={() => navigate(role === 'lawyer' ? '/complete-lawyer' : '/analyzer')} />
        {role === 'lawyer' && <p className="text-[11px] text-muted-foreground text-center mt-2">With Google, you'll add your Bar Council details on the next screen.</p>}

        <p className="text-center text-sm text-muted-foreground mt-6">
          {t('auth.has_account')}{' '}
          <Link to="/login" className="text-accent hover:underline">{t('auth.login')}</Link>
        </p>
      </div>
    </div>
  );
}
