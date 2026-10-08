import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { MessageSquare, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LawyerAvatar } from '@/components/LawyerAvatar';
import { clientAvatarPath } from '@/lib/lawyerPhoto';
import PageBackdrop from '@/components/PageBackdrop';

interface Contact {
  id: string;
  lawyer_id: string;
  case_id: string | null;
  message: string | null;
  status: string | null;
  created_at: string | null;
  lawyer_name?: string;
  user_name?: string;
  is_lawyer_view?: boolean;
  photo?: string | null;
}

export default function Messages() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [unread, setUnread] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user) return;
    loadContacts();
  }, [user]);

  const loadContacts = async () => {
    if (!user) return;
    setLoading(true);

    const { data: userContacts } = await supabase
      .from('lawyer_contacts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    const { data: lawyerProfile } = await supabase
      .from('lawyers')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    let lawyerContacts: any[] = [];
    if (lawyerProfile) {
      const { data } = await supabase
        .from('lawyer_contacts')
        .select('*')
        .eq('lawyer_id', lawyerProfile.id)
        .order('created_at', { ascending: false });
      lawyerContacts = data || [];
    }

    const allContacts: Contact[] = [];

    if (userContacts && userContacts.length > 0) {
      const lawyerIds = userContacts.map(c => c.lawyer_id);
      const { data: lawyers } = await supabase.from('lawyers').select('id, user_id, profile_image').in('id', lawyerIds);
      const lawyerUserIds = (lawyers || []).map(l => l.user_id);
      const { data: profiles } = await supabase.from('profiles').select('user_id, full_name, username').in('user_id', lawyerUserIds);
      const lawyerMap = new Map((lawyers || []).map(l => [l.id, l.user_id]));
      const photoMap = new Map((lawyers || []).map((l: any) => [l.id, l.profile_image]));
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

      for (const c of userContacts) {
        const lawyerUserId = lawyerMap.get(c.lawyer_id);
        const profile = lawyerUserId ? profileMap.get(lawyerUserId) : null;
        allContacts.push({
          ...c,
          lawyer_name: profile?.full_name || profile?.username || t('messages.lawyer'),
          is_lawyer_view: false,
          photo: photoMap.get(c.lawyer_id) ?? null,
        });
      }
    }

    if (lawyerContacts.length > 0) {
      const userIds = lawyerContacts.map((c: any) => c.user_id);
      const { data: profiles } = await supabase.from('profiles').select('user_id, full_name, username').in('user_id', userIds);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

      for (const c of lawyerContacts) {
        if (allContacts.find(ac => ac.id === c.id)) continue;
        if (c.status !== 'accepted') continue; // waiting/rejected/closed live in My Practice blocks
        const profile = profileMap.get(c.user_id);
        allContacts.push({
          ...c,
          user_name: profile?.full_name || profile?.username || t('messages.client'),
          is_lawyer_view: true,
          photo: clientAvatarPath(c.user_id),
        });
      }
    }

    if (allContacts.length) {
      const { data: um } = await supabase.from('messages').select('contact_id').in('contact_id', allContacts.map(c => c.id)).neq('sender_id', user.id).is('read_at', null);
      const counts: Record<string, number> = {};
      (um || []).forEach((m: any) => { counts[m.contact_id] = (counts[m.contact_id] || 0) + 1; });
      setUnread(counts);
    }
    setContacts(allContacts);
    setLoading(false);
  };

  const statusIcon = (status: string | null) => {
    if (status === 'accepted') return <CheckCircle className="h-4 w-4 text-emerald-500" />;
    if (status === 'rejected') return <XCircle className="h-4 w-4 text-destructive" />;
    return <Clock className="h-4 w-4 text-amber-500" />;
  };

  const statusLabel = (status: string | null) => {
    if (status === 'accepted') return t('messages.accepted');
    if (status === 'rejected') return t('messages.declined');
    return t('messages.pending');
  };

  if (loading) return <div className="text-center py-20 text-muted-foreground">Loading...</div>;

  return (
    <PageBackdrop>
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-8 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-gradient-gold flex items-center justify-center shadow-gold ring-1 ring-accent/30">
            <MessageSquare className="h-6 w-6 text-secondary-foreground" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-gradient-gold">{t('messages.title')}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{t('messages.subtitle')}</p>
          </div>
        </div>
      </div>

      {contacts.length === 0 ? (
        <div className="text-center py-20 glass-card rounded-2xl animate-fade-in border border-accent/20">
          <div className="h-16 w-16 rounded-full bg-accent/10 mx-auto mb-4 flex items-center justify-center">
            <MessageSquare className="h-8 w-8 text-accent" />
          </div>
          <p className="text-foreground font-medium">{t('messages.empty')}</p>
          <p className="text-xs text-muted-foreground mt-1">{t('messages.empty_hint')}</p>
        </div>
      ) : (
        <div className="space-y-3 animate-fade-in">
          {contacts.map(c => {
            const name = c.is_lawyer_view ? (c.user_name || t('messages.client')) : (c.lawyer_name || t('messages.lawyer'));
            const canChat = c.status === 'accepted';
            const statusColor =
              c.status === 'accepted' ? 'border-emerald-500/30 hover:border-emerald-500/60'
              : c.status === 'rejected' ? 'border-destructive/20'
              : 'border-amber-500/30 hover:border-amber-500/60';
            return (
              <div
                key={c.id}
                className={`group relative overflow-hidden rounded-xl p-4 flex items-center gap-4 bg-card/80 backdrop-blur border ${statusColor} transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer`}
                onClick={() => navigate(`/messages/${c.id}`)}
              >
                {/* Accent stripe */}
                <span className={`absolute left-0 top-0 bottom-0 w-1 ${
                  c.status === 'accepted' ? 'bg-emerald-500'
                  : c.status === 'rejected' ? 'bg-destructive'
                  : 'bg-amber-500'
                }`} />

                <div className="relative shrink-0">
                  <LawyerAvatar path={c.photo} name={name} className="w-12 h-12 text-lg" />
                  {canChat && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-background" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-foreground truncate">{name}</p>
                    {unread[c.id] > 0 && <span className="text-[10px] font-bold px-1.5 min-w-[18px] text-center rounded-full bg-accent text-accent-foreground">{unread[c.id]}</span>}
                    <span className="text-[10px] font-medium text-accent px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20">
                      {c.is_lawyer_view ? t('messages.client') : t('messages.lawyer')}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-1">{c.message || t('messages.no_message')}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    {statusIcon(c.status)}
                    <span className="text-[10px] font-medium text-muted-foreground">{statusLabel(c.status)}</span>
                    {c.created_at && (
                      <span className="text-[10px] text-muted-foreground">• {new Date(c.created_at).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>

                <div className="flex-shrink-0">
                  {canChat ? (
                    <Button
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); navigate(`/messages/${c.id}`); }}
                      className="bg-gradient-gold text-secondary-foreground hover:opacity-90 text-xs rounded-lg shadow-gold"
                    >
                      <MessageSquare className="h-3.5 w-3.5 mr-1" /> {t('messages.chat')}
                    </Button>
                  ) : c.status === 'pending' && c.is_lawyer_view ? (
                    <span className="text-[10px] font-medium text-accent px-2 py-1 rounded-full bg-accent/10 border border-accent/30">Accept / Reject</span>
                  ) : c.status === 'pending' ? (
                    <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 px-2 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
                      {t('messages.awaiting')}
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium text-muted-foreground px-2 py-1 rounded-full bg-muted">
                      {t('messages.declined')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
    </PageBackdrop>
  );
}
