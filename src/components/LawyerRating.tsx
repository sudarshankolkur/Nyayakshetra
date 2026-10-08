import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface LawyerRatingProps {
  lawyerId: string;
  currentRating: number | null;
  totalRatings?: number;
  showSubmit?: boolean;
  size?: 'sm' | 'md';
}

export function RatingStars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const starSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`${starSize} ${i <= Math.round(rating) ? 'text-accent fill-accent' : 'text-muted-foreground/30'}`}
        />
      ))}
    </div>
  );
}

export function LawyerRating({ lawyerId, currentRating, totalRatings, showSubmit = false, size = 'sm', onRatingChange }: LawyerRatingProps & { onRatingChange?: () => void }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(0);
  const [selected, setSelected] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [displayRating, setDisplayRating] = useState(currentRating);

  useEffect(() => {
    setDisplayRating(currentRating);
  }, [currentRating]);

  const handleSubmit = async () => {
    if (!user || selected === 0) return;
    setSubmitting(true);
    const { error } = await supabase.from('lawyer_ratings' as any).upsert({
      lawyer_id: lawyerId,
      user_id: user.id,
      rating: selected,
      review: review || null,
    } as any, { onConflict: 'lawyer_id,user_id' });
    if (error) {
      toast.error(t('toast.rating_failed'));
    } else {
      toast.success(t('toast.rating_success'));
      // Fetch updated rating
      const { data } = await supabase.from('lawyers').select('rating').eq('id', lawyerId).maybeSingle();
      if (data) setDisplayRating(data.rating);
      onRatingChange?.();
      setOpen(false);
      setSelected(0);
      setReview('');
    }
    setSubmitting(false);
  };

  const starSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-5 w-5';

  return (
    <div className="flex items-center gap-2">
      <RatingStars rating={displayRating || 0} size={size} />
      <span className="text-xs text-muted-foreground">
        {(displayRating || 0).toFixed(1)}
        {totalRatings !== undefined && ` (${totalRatings})`}
      </span>

      {showSubmit && user && (
        <Dialog open={open} onOpenChange={async (o) => {
          setOpen(o);
          if (o && user) {
            const { data } = await supabase.from('lawyer_ratings' as any).select('rating, review').eq('lawyer_id', lawyerId).eq('user_id', user.id).maybeSingle();
            if (data) { setSelected((data as any).rating || 0); setReview((data as any).review || ''); }
          }
        }}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-xs text-accent hover:text-accent h-6 px-2">
              Rate
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border max-w-sm">
            <DialogHeader>
              <DialogTitle className="font-display text-foreground">Rate this Lawyer</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex justify-center gap-1">
                {[1, 2, 3, 4, 5].map(i => (
                  <button
                    key={i}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setSelected(i)}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star className={`h-8 w-8 transition-colors ${
                      i <= (hover || selected) ? 'text-accent fill-accent' : 'text-muted-foreground/30'
                    }`} />
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Feedback & suggestions for this lawyer</label>
                <Textarea
                  value={review}
                  onChange={e => setReview(e.target.value)}
                  placeholder="Share your experience or any suggestions for this lawyer..."
                  rows={4}
                  maxLength={1000}
                  className="bg-muted border-border resize-none text-sm"
                />
                <p className="text-[10px] text-muted-foreground text-right">{review.length}/1000</p>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={selected === 0 || submitting}
                className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90"
              >
                {submitting ? 'Submitting...' : 'Submit Rating'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
