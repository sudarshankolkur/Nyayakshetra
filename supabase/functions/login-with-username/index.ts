import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { z } from 'npm:zod@3';

const Body = z.object({ username: z.string().trim().min(1).max(64), password: z.string().min(1).max(200) });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Resolves a username to its account server-side and signs in — the email is never returned to the browser.
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: 'invalid_request' }, 400);
    const { username, password } = parsed.data;
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

    const { data: rows, error } = await admin.from('profiles').select('user_id').ilike('username', username.replace(/[%_\\]/g, '\\$&')).limit(2);
    if (error) { console.error(error); return json({ error: 'server_error' }, 500); }
    if (!rows || rows.length === 0) return json({ error: 'invalid_credentials' }, 401);
    if (rows.length > 1) return json({ error: 'ambiguous_username' }, 409);

    const { data: u, error: uErr } = await admin.auth.admin.getUserById(rows[0].user_id);
    if (uErr || !u.user?.email) { console.error(uErr); return json({ error: 'invalid_credentials' }, 401); }

    const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false } });
    const { data, error: sErr } = await anon.auth.signInWithPassword({ email: u.user.email, password });
    if (sErr || !data.session) return json({ error: sErr?.code === 'email_not_confirmed' ? 'email_not_confirmed' : 'invalid_credentials' }, 401);

    return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch (e) {
    console.error(e);
    return json({ error: 'server_error' }, 500);
  }
});
