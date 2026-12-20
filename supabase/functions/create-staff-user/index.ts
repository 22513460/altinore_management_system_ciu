import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !secret) return json({ error: 'Server configuration missing' }, 500);
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Unauthorized' }, 401);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: 'Bearer ' + token } }, auth: { persistSession: false } });
  const { data: auth, error: authError } = await userClient.auth.getUser(token);
  if (authError || !auth.user) return json({ error: 'Unauthorized' }, 401);
  const { data: permitted, error: permissionError } = await userClient.rpc('has_permission', { p_permission_code: 'users.create' });
  if (permissionError || permitted !== true) return json({ error: 'Permission denied' }, 403);
  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return json({ error: 'Invalid JSON' }, 400); }
  const admin = createClient(url, secret, { auth: { persistSession: false } });
  if (input.action === 'list_roles') {
    const { data, error } = await admin.from('roles').select('id,code').order('id');
    return error ? json({ error: 'Could not list roles' }, 500) : json({ roles: data });
  }
  const username = String(input.username ?? '').trim().toLowerCase();
  const fullName = String(input.full_name ?? '').trim();
  const email = String(input.email ?? '').trim().toLowerCase();
  const password = String(input.password ?? '');
  const roleCode = String(input.role ?? '');
  if (!/^[a-z][a-z0-9_]{2,29}$/.test(username) || fullName.length < 2 || fullName.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128 ||
      !/^[a-z_]+$/.test(roleCode)) return json({ error: 'Invalid user details; password must be at least 12 characters' }, 400);
  const { data: roleData, error: roleError } = await admin.from('roles').select('id,code').eq('code', roleCode).single();
  if (roleError || !roleData) return json({ error: 'Invalid role' }, 400);
  // Prevent a user manager from granting roles with more privileges than their own.
  const { data: requestedPermissions, error: requestedError } = await admin.from('role_permissions').select('permissions(code)').eq('role_id', roleData.id);
  if (requestedError) return json({ error: 'Cannot validate role permissions' }, 500);
  for (const item of requestedPermissions ?? []) {
    const p = item.permissions as unknown as { code: string } | { code: string }[] | null;
    const code = Array.isArray(p) ? p[0]?.code : p?.code;
    if (!code) continue;
    const { data: allowed, error } = await userClient.rpc('has_permission', { p_permission_code: code });
    if (error || allowed !== true) return json({ error: 'Cannot assign a role with permissions you do not have' }, 403);
  }
  const { data: existing } = await admin.from('profiles').select('user_id').ilike('username', username).maybeSingle();
  if (existing) return json({ error: 'Username already exists' }, 409);
  const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (createError || !created.user) return json({ error: createError?.message ?? 'Could not create account' }, 400);
  const userId = created.user.id;
  const { error: profileError } = await admin.from('profiles').insert({ user_id: userId, username, full_name: fullName, is_active: true, must_change_password: true });
  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    return json({ error: 'Could not create profile: ' + profileError.message }, 400);
  }
  const { error: assignmentError } = await admin.from('user_roles').insert({ user_id: userId, role_id: roleData.id });
  if (assignmentError) {
    await admin.auth.admin.deleteUser(userId);
    return json({ error: 'Could not assign role: ' + assignmentError.message }, 400);
  }
  return json({ user_id: userId, username, role: roleCode }, 201);
});
