import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Send } from 'lucide-react';

interface Props {
  lawyer: any;
  caseId?: string | null;
  onClose: () => void;
}

export function LawyerContactDialog({ lawyer, caseId, onClose }: Props) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const { t } = useLanguage();
  const name = lawyer.profiles?.full_name || lawyer.profiles?.username || 'Lawyer';

  const handleSend = async () => {
    if (!user) { toast.error(t('toast.signin_first')); return; }
    if (!message.trim()) { toast.error(t('toast.enter_message')); return; }
    setSending(true);
    try {
      // Reuse an open request (pending/accepted); rejected or closed ones allow a fresh request
      const { data: rows } = await supabase
        .from('lawyer_contacts')
        .select('id, status')
        .eq('user_id', user.id)
        .eq('lawyer_id', lawyer.id)
        .order('created_at', { ascending: false })
        .limit(5);
      const existing = (rows || []).find((r: any) => (r.status || 'pending') === 'pending' || r.status === 'accepted');

      if (existing) {
        if (existing.status === 'accepted') {
          const { error: mErr } = await supabase.from('messages').insert({
            contact_id: existing.id,
            sender_id: user.id,
            content: message.trim(),
          } as any);
          if (mErr) throw mErr;
          toast.success(t('toast.message_sent_existing'));
        } else {
          toast.info(t('toast.pending_request'));
        }
        onClose();
        return;
      }

      const { error } = await supabase.from('lawyer_contacts').insert({
        user_id: user.id,
        lawyer_id: lawyer.id,
        case_id: caseId || null,
        message: message.trim(),
      } as any);
      if (error) throw error;
      toast.success(t('marketplace.contact_sent'));
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to send');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="glass-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Contact {name}</DialogTitle>
        </DialogHeader>
        <Textarea placeholder="Describe your legal issue briefly..." value={message} onChange={e => setMessage(e.target.value)}
          rows={4} className="bg-muted border-border resize-none text-sm" />
        <Button onClick={handleSend} disabled={sending} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
          <Send className="h-4 w-4 mr-2" /> {sending ? 'Sending...' : 'Send Message'}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
