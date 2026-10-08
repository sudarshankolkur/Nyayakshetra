import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Not signed in' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data: u, error: uErr } = await admin.auth.getUser(token);
  if (uErr || !u?.user) return json({ error: 'Not signed in' }, 401);
  const uid = u.user.id;

  try {
    const { data: lawyerRows } = await admin.from('lawyers').select('id, profile_image').eq('user_id', uid);
    const lawyerIds = (lawyerRows || []).map((l) => l.id);
    const { data: contacts } = await admin.from('lawyer_contacts').select('id')
      .or(lawyerIds.length ? `user_id.eq.${uid},lawyer_id.in.(${lawyerIds.join(',')})` : `user_id.eq.${uid}`);
    const contactIds = (contacts || []).map((c) => c.id);
    if (contactIds.length) await admin.from('messages').delete().in('contact_id', contactIds);
    await admin.from('messages').delete().eq('sender_id', uid);
    if (contactIds.length) await admin.from('lawyer_contacts').delete().in('id', contactIds);
    await admin.from('lawyer_ratings').delete().eq('user_id', uid);
    if (lawyerIds.length) {
      await admin.from('lawyer_ratings').delete().in('lawyer_id', lawyerIds);
      await admin.from('lawyers').delete().in('id', lawyerIds);
    }
    await admin.from('cases').delete().eq('user_id', uid);

    // Remove stored photos
    const { data: files } = await admin.storage.from('lawyer-photos').list(uid);
    if (files?.length) await admin.storage.from('lawyer-photos').remove(files.map((f) => `${uid}/${f.name}`));

    await admin.from('profiles').delete().eq('user_id', uid);
    await admin.from('user_roles').delete().eq('user_id', uid);
    const { error: delErr } = await admin.auth.admin.deleteUser(uid);
    if (delErr) throw delErr;
    return json({ ok: true });
  } catch (e) {
    console.error('delete-account failed', e);
    return json({ error: 'Could not delete the account. Please try again.' }, 500);
  }
});
