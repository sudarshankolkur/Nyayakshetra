import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PasswordInput, PasswordRequirements, passwordError, friendlyAuthError } from '@/components/PasswordInput';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = passwordError(pw);
    if (err) { toast.error(err); return; }
    if (pw !== pw2) { toast.error('Passwords do not match.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast.error(friendlyAuthError(error, 'This reset link is invalid or expired. Please request a new one.')); return; }
    toast.success('Password updated. You are now logged in.');
    navigate('/analyzer');
  };
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
      <form onSubmit={submit} className="glass-card rounded-2xl p-8 w-full max-w-md shadow-card animate-fade-in space-y-4">
        <div className="text-center">
          <KeyRound className="h-10 w-10 text-accent mx-auto mb-3" />
          <h1 className="font-display text-2xl font-bold text-foreground">Set a new password</h1>
        </div>
        <div>
          <Label className="text-sm text-muted-foreground">New password</Label>
          <PasswordInput value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" className="mt-1 bg-muted border-border" />
          <PasswordRequirements value={pw} />
        </div>
        <div>
          <Label className="text-sm text-muted-foreground">Confirm password</Label>
          <PasswordInput value={pw2} onChange={e => setPw2(e.target.value)} autoComplete="new-password" className="mt-1 bg-muted border-border" />
        </div>
        <Button type="submit" disabled={busy} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
          {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Update password
        </Button>
      </form>
    </div>
  );
}
