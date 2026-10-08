import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { LawyerAvatar } from '@/components/LawyerAvatar';
import { ArrowLeft, Send, Check, X, Clock, CheckCircle, XCircle, CheckCheck, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { clientAvatarPath } from '@/lib/lawyerPhoto';

interface Msg { id: string; contact_id: string; sender_id: string; content: string; created_at: string; read_at?: string | null }
interface Contact { id: string; user_id: string; lawyer_id: string; message: string | null; status: string | null; created_at: string | null }

export default function Conversation() {
  const { conversationId = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [contact, setContact] = useState<Contact | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [isLawyer, setIsLawyer] = useState(false);
  const [other, setOther] = useState<{ name: string; photo: string | null }>({ name: '', photo: null });
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !conversationId) return;
    let alive = true;
    (async () => {
      const { data: c, error } = await supabase.from('lawyer_contacts')
        .select('id, user_id, lawyer_id, message, status, created_at').eq('id', conversationId).maybeSingle();
      if (!alive) return;
      if (error) { setErr('Could not load this conversation. Please check your connection and try again.'); return; }
      if (!c) { setErr('Conversation not found, or you do not have access to it.'); return; }
      setContact(c as Contact);
      const { data: lw } = await supabase.from('lawyers').select('id, user_id, profile_image').eq('id', c.lawyer_id).maybeSingle();
      const meLawyer = lw?.user_id === user.id;
      setIsLawyer(meLawyer);
      const otherId = meLawyer ? c.user_id : lw?.user_id;
      const { data: p } = otherId
        ? await supabase.from('profiles').select('full_name, username').eq('user_id', otherId).maybeSingle()
        : { data: null };
      if (!alive) return;
      setOther({ name: p?.full_name || p?.username || (meLawyer ? 'Client' : 'Lawyer'), photo: meLawyer ? clientAvatarPath(c.user_id) : lw?.profile_image ?? null });
      const { data: m } = await supabase.from('messages').select('*').eq('contact_id', conversationId).order('created_at');
      if (alive) setMsgs((m as Msg[]) || []);
    })();

    const ch = supabase.channel(`conv-${conversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `contact_id=eq.${conversationId}` },
        (pl) => setMsgs(prev => prev.some(x => x.id === (pl.new as Msg).id) ? prev : [...prev, pl.new as Msg]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'lawyer_contacts', filter: `id=eq.${conversationId}` },
        (pl) => setContact(prev => prev ? { ...prev, status: (pl.new as Contact).status } : prev))
      .subscribe();
    return () => { alive = false; supabase.removeChannel(ch); };
  }, [user, conversationId]);

  // Mark incoming as read
  useEffect(() => {
    if (!user) return;
    const unread = msgs.filter(m => m.sender_id !== user.id && !m.read_at).map(m => m.id);
    if (unread.length) supabase.from('messages').update({ read_at: new Date().toISOString() } as any).in('id', unread).then(() => {});
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, user]);

  const decide = async (status: 'accepted' | 'rejected') => {
    setBusy(true);
    const { error } = await supabase.from('lawyer_contacts').update({ status } as any).eq('id', conversationId);
    setBusy(false);
    if (error) { toast.error(status === 'accepted' ? 'Could not accept the request. Please try again.' : 'Could not reject the request. Please try again.'); return; }
    setContact(c => c ? { ...c, status } : c);
    toast.success(status === 'accepted' ? 'Conversation request accepted.' : 'Conversation request rejected.');
  };

  const send = async () => {
    const content = text.trim();
    if (!content) { toast.error('Please type a message first.'); return; }
    if (!user || contact?.status !== 'accepted') return;
    setBusy(true);
    const { data, error } = await supabase.from('messages')
      .insert({ contact_id: conversationId, sender_id: user.id, content, sender_role: isLawyer ? 'lawyer' : 'client' } as any)
      .select().single();
    setBusy(false);
    if (error) { toast.error('Message could not be sent. Please try again.'); return; }
    setText('');
    setMsgs(prev => prev.some(x => x.id === data.id) ? prev : [...prev, data as Msg]);
  };

  if (err) return (
    <div className="container mx-auto px-4 py-20 max-w-xl text-center">
      <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
      <p className="text-foreground mb-6">{err}</p>
      <Button asChild className="bg-gradient-gold text-secondary-foreground"><Link to="/messages">Back to Conversations</Link></Button>
    </div>
  );
  if (!contact) return <div className="text-center py-20 text-muted-foreground">Loading...</div>;

  const status = contact.status || 'pending';
  const canSend = status === 'accepted';
  const roleLabel = isLawyer ? 'Client' : 'Lawyer';

  const StatusPill = () => (
    <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
      status === 'accepted' ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10'
      : status === 'rejected' ? 'text-destructive border-destructive/30 bg-destructive/10'
      : 'text-amber-500 border-amber-500/30 bg-amber-500/10'}`}>
      {status === 'accepted' ? <CheckCircle className="h-3 w-3" /> : status === 'rejected' ? <XCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
      {status === 'accepted' ? 'Accepted' : status === 'rejected' ? 'Rejected' : (isLawyer ? 'Pending' : 'Waiting for lawyer response')}
    </span>
  );

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 max-w-3xl">
      <div className="flex flex-col h-[calc(100vh-7rem)] rounded-2xl border border-accent/25 bg-card/80 backdrop-blur shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border/60 bg-gradient-to-r from-accent/15 via-accent/5 to-transparent">
          <button onClick={() => navigate('/messages')} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-accent mb-2">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Conversations
          </button>
          <div className="flex items-center gap-3">
            <LawyerAvatar path={other.photo} name={other.name} className="h-12 w-12 text-lg" />
            <div className="min-w-0 flex-1">
              <p className="font-display font-semibold text-foreground truncate">{other.name}</p>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                <span className="text-[11px] text-accent">{roleLabel}</span>
                <StatusPill />
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {contact.message && (
            <div className="mx-auto max-w-md rounded-xl border border-accent/25 bg-accent/5 p-3 text-center">
              <p className="text-[10px] uppercase tracking-wider text-accent mb-1 flex items-center justify-center gap-1"><Scale className="h-3 w-3" /> Initial request</p>
              <p className="text-sm text-foreground whitespace-pre-wrap">{contact.message}</p>
            </div>
          )}

          {status === 'accepted' && !isLawyer && (
            <p className="text-center text-xs text-emerald-500">✓ Lawyer accepted your conversation request. You can now send messages.</p>
          )}

          {msgs.length === 0 && status === 'accepted' && (
            <p className="text-center text-sm text-muted-foreground py-8">Start your conversation with this {roleLabel.toLowerCase()}.</p>
          )}

          {msgs.map((m, i) => {
            const me = m.sender_id === user?.id;
            const cons = i > 0 && msgs[i - 1].sender_id === m.sender_id;
            return (
              <div key={m.id} className={`flex ${me ? 'justify-end' : 'justify-start'} ${cons ? '!mt-1' : ''}`}>
                <div className={`max-w-[78%] px-4 py-2.5 shadow-sm ${me
                  ? 'bg-gradient-gold text-secondary-foreground rounded-2xl rounded-br-sm'
                  : 'bg-muted text-foreground border border-border/60 rounded-2xl rounded-bl-sm'}`}>
                  <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                  <div className={`flex items-center gap-1 mt-1 text-[10px] opacity-70 ${me ? 'justify-end' : ''}`}>
                    {new Date(m.created_at).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    {me && <CheckCheck className={`h-3 w-3 ${m.read_at ? 'text-primary' : ''}`} />}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Footer */}
        <div className="border-t border-border/60 px-4 py-3 bg-background/40">
          {status === 'pending' && isLawyer && (
            <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
              <p className="text-sm text-muted-foreground">Review this request before chatting.</p>
              <div className="flex gap-2">
                <Button disabled={busy} onClick={() => decide('accepted')} className="bg-emerald-600 hover:bg-emerald-700 text-primary-foreground"><Check className="h-4 w-4 mr-1" /> Accept</Button>
                <Button disabled={busy} variant="outline" onClick={() => decide('rejected')} className="border-destructive/50 text-destructive hover:bg-destructive/10"><X className="h-4 w-4 mr-1" /> Reject</Button>
              </div>
            </div>
          )}
          {status === 'pending' && !isLawyer && (
            <p className="text-center text-sm text-muted-foreground"><Clock className="inline h-4 w-4 mr-1 text-amber-500" />Your request is waiting for the lawyer's response.</p>
          )}
          {status === 'rejected' && (isLawyer ? (
            <p className="text-center text-sm text-muted-foreground">This conversation has been rejected. Messaging disabled.</p>
          ) : (
            <div className="text-center space-y-2">
              <p className="font-semibold text-destructive">Conversation Request Rejected</p>
              <p className="text-sm text-muted-foreground">This conversation is closed because the lawyer rejected the request. You can contact another lawyer for assistance.</p>
              <Button asChild className="bg-gradient-gold text-secondary-foreground"><Link to="/lawyers">Find Another Lawyer</Link></Button>
            </div>
          ))}
          {canSend && (
            <div className="flex gap-2 items-end">
              <Textarea value={text} onChange={e => setText(e.target.value)} rows={1}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder="Type your message..." className="min-h-[44px] max-h-32 resize-none rounded-xl bg-muted/60" />
              <Button onClick={send} disabled={busy || !text.trim()} size="icon" className="h-11 w-11 rounded-full bg-gradient-gold text-secondary-foreground shrink-0" aria-label="Send">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
