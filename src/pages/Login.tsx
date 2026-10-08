import { useState } from 'react';
import { Seo } from '@/components/Seo';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Scale, LogIn, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PasswordInput, friendlyAuthError } from '@/components/PasswordInput';
import { GoogleButton, OrDivider } from '@/components/GoogleButton';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const goHome = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return navigate('/analyzer');
    const { data } = await supabase.from('user_roles').select('role').eq('user_id', user.id);
    navigate(data?.some(r => r.role === 'lawyer') ? '/lawyer-dashboard' : '/analyzer');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const id = identifier.trim();
    if (!id || !password) { toast.error('Please enter your email or username and password.'); return; }
    setLoading(true);
    try {
      if (id.includes('@')) {
        await signIn(id, password);
      } else {
        const { data, error } = await supabase.functions.invoke('login-with-username', { body: { username: id, password } });
        const code = (data as any)?.error || (error as any)?.context?.status;
        if (error || !data?.access_token) {
          let errCode = (data as any)?.error;
          try { errCode = errCode || (await (error as any)?.context?.json())?.error; } catch { /* ignore */ }
          console.error('[login-username]', error, code);
          if (errCode === 'ambiguous_username') throw new Error('More than one account uses this username. Please log in with your email.');
          if (errCode === 'email_not_confirmed') throw Object.assign(new Error('not confirmed'), { code: 'email_not_confirmed' });
          if (errCode === 'invalid_credentials') throw new Error('Incorrect username or password. Please try again.');
          throw new Error('Unable to log in right now. Please try again.');
        }
        const { error: sErr } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
        if (sErr) throw sErr;
      }
      toast.success(t('toast.signed_in'));
      await goHome();
    } catch (err: any) {
      const plain = typeof err?.message === 'string' && /username|email\.|try again\.$/.test(err.message) && !err.code ? err.message : null;
      toast.error(plain || friendlyAuthError(err, 'Unable to log in right now. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const forgot = async () => {
    const email = identifier.trim();
    if (!email.includes('@')) { toast.error('Enter your email address above, then click Forgot Password.'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error(friendlyAuthError(error, 'Could not send the reset email. Please try again.'));
    else toast.success('If an account exists for this email, a reset link has been sent.');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <Seo
        title="Log In — Nyaya Kshetra"
        description="Log in to Nyaya Kshetra to analyse your legal cases and message verified advocates."
        path="/login"
      />
      <div className="glass-card rounded-2xl p-8 w-full max-w-md shadow-card animate-fade-in">
        <div className="text-center mb-8">
          <Scale className="h-10 w-10 text-accent mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-foreground">{t('auth.login')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('app.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="identifier" className="text-sm text-muted-foreground">Email or Username</Label>
            <Input id="identifier" autoComplete="username" required value={identifier} onChange={(e) => setIdentifier(e.target.value)}
              className="mt-1 bg-muted border-border focus:ring-accent" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-sm text-muted-foreground">{t('auth.password')}</Label>
              <button type="button" onClick={forgot} className="text-xs text-accent hover:underline">Forgot Password?</button>
            </div>
            <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 bg-muted border-border focus:ring-accent" />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <LogIn className="h-4 w-4 mr-2" />}
            {loading ? 'Logging in...' : t('auth.login')}
          </Button>
        </form>

        <OrDivider />
        <GoogleButton onDone={goHome} />

        <p className="text-center text-sm text-muted-foreground mt-6">
          {t('auth.no_account')}{' '}
          <Link to="/register" className="text-accent hover:underline">{t('auth.register')}</Link>
        </p>
      </div>
    </div>
  );
}
