import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, MessageCircle, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';

interface ChatDialogProps {
  contactId: string;
  otherName: string;
  onClose: () => void;
}

interface Message {
  id: string;
  contact_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export function ChatDialog({ contactId, otherName, onClose }: ChatDialogProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [sending, setSending] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load messages
  useEffect(() => {
    const loadMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('contact_id', contactId)
        .order('created_at', { ascending: true });
      setMessages((data as Message[]) || []);
    };
    loadMessages();

    // Realtime subscription
    const channel = supabase
      .channel(`chat-${contactId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `contact_id=eq.${contactId}`,
      }, (payload) => {
        setMessages(prev => [...prev, payload.new as Message]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [contactId]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input on open
  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 300);
  }, []);

  const handleSend = async () => {
    if (!newMsg.trim() || !user) return;
    setSending(true);
    const { error } = await supabase.from('messages').insert({
      contact_id: contactId,
      sender_id: user.id,
      content: newMsg.trim(),
    } as any);
    if (error) {
      toast.error(t('chat.send_failed'));
    }
    setNewMsg('');
    setSending(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const initial = otherName.charAt(0).toUpperCase();

  // Group messages by date
  const groupedMessages: { date: string; msgs: Message[] }[] = [];
  messages.forEach(msg => {
    const date = new Date(msg.created_at).toLocaleDateString();
    const last = groupedMessages[groupedMessages.length - 1];
    if (last && last.date === date) {
      last.msgs.push(msg);
    } else {
      groupedMessages.push({ date, msgs: [msg] });
    }
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="border-border sm:max-w-xl p-0 flex flex-col h-[80vh] max-h-[720px] overflow-hidden rounded-2xl shadow-2xl bg-gradient-to-b from-background via-background to-muted/30">
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b border-border/60 flex-shrink-0 bg-gradient-to-r from-accent/15 via-accent/5 to-transparent backdrop-blur-md">
          <DialogTitle className="font-display text-foreground flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-11 w-11 ring-2 ring-accent/40 shadow-md">
                <AvatarFallback className="bg-gradient-to-br from-accent to-accent/70 text-accent-foreground text-base font-bold">{initial}</AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-background animate-pulse" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{otherName}</p>
              <p className="text-[11px] text-muted-foreground font-normal flex items-center gap-1.5">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t('chat.online')}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Messages area */}
        <ScrollArea className="flex-1 px-4 py-4" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="h-20 w-20 rounded-full bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center mb-4 ring-1 ring-accent/20">
                <MessageCircle className="h-10 w-10 text-accent" />
              </div>
              <p className="text-sm font-semibold text-foreground">{t('chat.no_messages')}</p>
              <p className="text-xs text-muted-foreground mt-1">{t('chat.start_conversation')}</p>
            </div>
          ) : (
            <div className="space-y-1">
              {groupedMessages.map((group) => (
                <div key={group.date}>
                  <div className="flex justify-center my-4">
                    <span className="text-[10px] font-medium text-muted-foreground bg-muted/80 backdrop-blur px-3 py-1 rounded-full border border-border/40">
                      {group.date}
                    </span>
                  </div>
                  {group.msgs.map((msg, idx) => {
                    const isMe = msg.sender_id === user?.id;
                    const prevMsg = idx > 0 ? group.msgs[idx - 1] : null;
                    const isConsecutive = prevMsg && prevMsg.sender_id === msg.sender_id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMe ? 'justify-end' : 'justify-start'} ${isConsecutive ? 'mt-1' : 'mt-3'} animate-fade-in`}
                      >
                        <div
                          className={`max-w-[78%] px-4 py-2.5 shadow-sm transition-all hover:shadow-md ${
                            isMe
                              ? 'bg-gradient-to-br from-accent to-accent/85 text-accent-foreground rounded-2xl rounded-br-sm'
                              : 'bg-card text-foreground border border-border/60 rounded-2xl rounded-bl-sm'
                          }`}
                        >
                          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                          <div className={`flex items-center gap-1 mt-1 ${isMe ? 'justify-end' : ''}`}>
                            <p className={`text-[10px] ${isMe ? 'text-accent-foreground/70' : 'text-muted-foreground'}`}>
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            {isMe && <CheckCheck className="h-3 w-3 text-accent-foreground/70" />}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input area */}
        <div className="px-4 py-3 border-t border-border/60 flex-shrink-0 bg-gradient-to-r from-accent/5 via-transparent to-accent/5 backdrop-blur-md">
          <div className="flex gap-2 items-center">
            <Input
              ref={inputRef}
              value={newMsg}
              onChange={(e) => setNewMsg(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('chat.type_message')}
              className="bg-muted/70 border-border/60 text-sm rounded-full px-5 h-11 focus-visible:ring-accent/50 transition-all"
              disabled={sending}
            />
            <Button
              onClick={handleSend}
              disabled={sending || !newMsg.trim()}
              size="icon"
              className={`rounded-full h-11 w-11 flex-shrink-0 transition-all duration-200 ${
                newMsg.trim()
                  ? 'bg-gradient-to-br from-accent to-accent/80 text-accent-foreground hover:scale-105 hover:shadow-lg shadow-md'
                  : 'bg-muted text-muted-foreground scale-90'
              }`}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
