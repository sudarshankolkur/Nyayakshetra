import { useState } from 'react';
import { Eye, EyeOff, Check, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type Props = React.ComponentProps<typeof Input>;

/** Password field with a show/hide eye toggle (frontend-only visibility). */
export function PasswordInput({ className, ...props }: Props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? 'text' : 'password'} className={cn('pr-10', className)} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-accent transition-colors">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export const PASSWORD_RULES = [
  { label: '8+ characters', test: (p: string) => p.length >= 8, msg: 'Password must contain at least 8 characters.' },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p), msg: 'Password must contain at least one uppercase letter.' },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p), msg: 'Password must contain at least one lowercase letter.' },
  { label: 'Number', test: (p: string) => /\d/.test(p), msg: 'Password must contain at least one number.' },
];

/** Returns the first unmet rule's message, or null when the password is acceptable. */
export const passwordError = (p: string) => PASSWORD_RULES.find(r => !r.test(p))?.msg ?? null;

export function PasswordRequirements({ value }: { value: string }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
      {PASSWORD_RULES.map(r => {
        const ok = r.test(value);
        return (
          <span key={r.label} className={cn('flex items-center gap-1.5 text-xs transition-colors', ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
            {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />} {r.label}
          </span>
        );
      })}
    </div>
  );
}

/** Maps raw auth errors to friendly messages; keeps the technical error in the console. */
export function friendlyAuthError(err: any, fallback: string): string {
  console.error('[auth]', err);
  const code = err?.code || err?.error_code || '';
  const msg = String(err?.message || '').toLowerCase();
  if (code === 'weak_password' || msg.includes('weak') || msg.includes('pwned') || msg.includes('easy to guess'))
    return 'This password is too common and has appeared in data leaks. Please choose a more unique password.';
  if (code === 'user_already_exists' || msg.includes('already registered') || msg.includes('already exists'))
    return 'This email is already registered. Try logging in instead.';
  if (code === 'invalid_credentials' || msg.includes('invalid login'))
    return 'Incorrect email or password. Please try again.';
  if (code === 'email_not_confirmed' || msg.includes('not confirmed'))
    return 'Please confirm your email first — check your inbox for the confirmation link.';
  if (msg.includes('email address') && (msg.includes('invalid') || msg.includes('not allowed')))
    return 'Please enter a valid email address you can receive mail at.';
  if (code === 'over_email_send_rate_limit' || msg.includes('rate limit'))
    return 'Too many attempts. Please wait a few minutes and try again.';
  return fallback;
}
