import { useEffect, useState } from 'react';
import { Scale } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { getPhotoUrl } from '@/lib/lawyerPhoto';
import { cn } from '@/lib/utils';

interface Props {
  path?: string | null;
  /** Direct preview URL (e.g. object URL) — takes priority over path */
  src?: string | null;
  name: string;
  className?: string;
  /** Click to open a large preview (only when a real photo exists). Default true. */
  enlargeable?: boolean;
}

/** Uploaded photo → default lawyer avatar → initials if image fails. */
export function LawyerAvatar({ path, src, name, className, enlargeable = true }: Props) {
  const [url, setUrl] = useState<string | null>(src ?? null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (src) { setUrl(src); return; }
    let alive = true;
    getPhotoUrl(path).then((u) => alive && setUrl(u));
    return () => { alive = false; };
  }, [path, src]);

  const base = cn('rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 bg-gradient-gold text-secondary-foreground font-display font-bold border-2 border-accent/40', className);

  if (url && !failed) {
    return (
      <>
        <div
          className={cn(base, enlargeable && 'cursor-zoom-in')}
          role={enlargeable ? 'button' : undefined}
          aria-label={enlargeable ? `View ${name}'s photo` : undefined}
          onClick={enlargeable ? (e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); } : undefined}
        >
          <img src={url} alt={name} loading="lazy" onError={() => setFailed(true)} className="w-full h-full object-cover" />
        </div>
        {enlargeable && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="max-w-[min(90vw,640px)] p-2 bg-card border-accent/30" onClick={(e) => e.stopPropagation()}>
              <DialogTitle className="sr-only">{name}</DialogTitle>
              <img src={url} alt={name} className="w-full max-h-[80vh] object-contain rounded-lg" />
              <p className="text-center text-sm font-display text-foreground pb-1">{name}</p>
            </DialogContent>
          </Dialog>
        )}
      </>
    );
  }
  if (failed) {
    return <div className={base}>{(name || '?').charAt(0).toUpperCase()}</div>;
  }
  return (
    <div className={base} aria-label={name}>
      <Scale className="w-1/2 h-1/2" />
    </div>
  );
}
