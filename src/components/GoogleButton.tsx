import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { lovable } from '@/integrations/lovable/index';
import { toast } from 'sonner';

export const GOOGLE_ROLE_KEY = 'nk-google-role';

/** "Continue with Google". `role` is remembered so a brand-new Google user gets the account type they picked. */
export function GoogleButton({ role, onDone }: { role?: 'user' | 'lawyer'; onDone?: () => void }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (busy) return;
    setBusy(true);
    if (role) localStorage.setItem(GOOGLE_ROLE_KEY, role); else localStorage.removeItem(GOOGLE_ROLE_KEY);
    try {
      const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin });
      if (result.error) { console.error('[google]', result.error); toast.error('Google sign-in could not be completed. Please try again.'); localStorage.removeItem(GOOGLE_ROLE_KEY); return; }
      if (result.redirected) return;
      onDone?.();
    } catch (e) {
      console.error('[google]', e);
      toast.error('Google sign-in could not be completed. Please try again.');
    } finally { setBusy(false); }
  };
  return (
    <Button type="button" variant="outline" onClick={go} disabled={busy} className="w-full border-border bg-background/60 hover:bg-muted">
      {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : (
        <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" aria-hidden><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>
      )}
      {busy ? 'Connecting to Google...' : 'Continue with Google'}
    </Button>
  );
}

export const OrDivider = () => (
  <div className="flex items-center gap-3 my-5 text-xs text-muted-foreground">
    <span className="flex-1 h-px bg-border" /> or <span className="flex-1 h-px bg-border" />
  </div>
);
