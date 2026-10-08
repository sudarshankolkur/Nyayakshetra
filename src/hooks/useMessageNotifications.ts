import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const KEY = 'nk-notifications';
export const getNotifPref = () => localStorage.getItem(KEY) === 'on';
export const setNotifPref = async (on: boolean) => {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on && 'Notification' in window && Notification.permission === 'default') {
    try { await Notification.requestPermission(); } catch { /* ignore */ }
  }
  window.dispatchEvent(new Event('notif-pref-changed'));
};

const notify = (title: string, body: string, onClick?: () => void) => {
  if (!getNotifPref()) return;
  toast(title, { description: body, action: onClick ? { label: 'Open', onClick } : undefined });
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    try { const n = new Notification(title, { body }); if (onClick) n.onclick = () => { window.focus(); onClick(); }; } catch { /* ignore */ }
  }
};

/** Returns the number of conversations (one per client/lawyer) with unread messages, and pops notifications when enabled. */
export function useMessageNotifications(userId: string | undefined, go: (path: string) => void) {
  const [unreadChats, setUnreadChats] = useState(0);

  const refresh = useCallback(async () => {
    if (!userId) { setUnreadChats(0); return; }
    const { data } = await supabase.from('messages').select('contact_id').neq('sender_id', userId).is('read_at', null).limit(1000);
    setUnreadChats(new Set((data || []).map((m: any) => m.contact_id)).size);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    refresh();
    let lawyerId: string | null = null;
    supabase.from('lawyers').select('id').eq('user_id', userId).maybeSingle().then(({ data }) => { lawyerId = (data as any)?.id ?? null; });

    const ch = supabase.channel(`notif-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p: any) => {
        const m = p.new;
        if (m.sender_id === userId) return;
        refresh();
        if (!window.location.pathname.startsWith(`/messages/${m.contact_id}`)) {
          notify('New message', String(m.content || '').slice(0, 80), () => go(`/messages/${m.contact_id}`));
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'messages' }, () => refresh())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lawyer_contacts' }, (p: any) => {
        if (lawyerId && p.new.lawyer_id === lawyerId) notify('New client request', String(p.new.message || 'A client wants to contact you').slice(0, 80), () => go('/lawyer-dashboard'));
      })
      .subscribe();
    const iv = setInterval(refresh, 30000);
    return () => { supabase.removeChannel(ch); clearInterval(iv); };
  }, [userId, refresh, go]);

  return unreadChats;
}
