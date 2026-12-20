import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';

type Profile = { user_id: string; full_name: string; username: string | null; is_active: boolean; must_change_password: boolean };
type AuthValue = {
  session: Session | null; profile: Profile | null; role: string | null; loading: boolean; error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (password: string) => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);
export const AuthProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [session,setSession] = useState<Session|null>(null);
  const [profile,setProfile] = useState<Profile|null>(null);
  const [role,setRole] = useState<string|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState<string|null>(null);
  const load = useCallback(async (next: Session|null) => {
    setSession(next);
    setProfile(null); setRole(null); setError(null);
    if (!next || !supabase) { setLoading(false); return; }
    setLoading(true);
    try {
      const [p,r] = await Promise.all([
        supabase.from('profiles').select('user_id,full_name,username,is_active,must_change_password').eq('user_id',next.user.id).single(),
        supabase.from('user_roles').select('roles(code)').eq('user_id',next.user.id).single()
      ]);
      if (p.error) throw new Error('Profile lookup failed: ' + p.error.message);
      if (r.error) throw new Error('Role lookup failed: ' + r.error.message);
      if (!p.data?.is_active) throw new Error('Account profile is missing or inactive.');
      const rawRole = r.data?.roles as unknown as {code:string}|{code:string}[]|null;
      const code = Array.isArray(rawRole) ? rawRole[0]?.code : rawRole?.code;
      if (!code) throw new Error('No role assigned to this account.');
      setProfile(p.data as Profile); setRole(code);
    } catch(e) {
      const detail = e instanceof Error ? e.message : 'Could not load account.';
      console.error('[ALTINORE AUTH] Profile initialization failed:', detail);
      setError(detail);
      // Keep the session for troubleshooting rather than silently signing out.
    } finally { setLoading(false); }
  },[]);
  useEffect(()=>{
    if (!supabase) { setError('Supabase is not configured.'); setLoading(false); return; }
    let alive = true;
    supabase.auth.getSession().then(({data})=>{ if(alive) void load(data.session); });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{
      // Avoid awaiting Supabase queries inside the auth callback.
      setTimeout(()=>{ if(alive) void load(s); },0);
    });
    return ()=>{alive=false; subscription.unsubscribe();};
  },[load]);
  // Temporary email sign-in for testing. Username sign-in requires a server-side resolver.
  const signIn=async(email:string,password:string)=>{
    if(!supabase) throw new Error('Supabase is not configured.');
    const normalized=email.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error('Enter your account email address.');
    const {error}=await supabase.auth.signInWithPassword({email:normalized,password});
    if(error) throw new Error(error.message);
  };
  const signOut=async()=>{if(supabase) await supabase.auth.signOut(); setSession(null);setProfile(null);setRole(null);};
  const changePassword=async(password:string)=>{
    if(!supabase||!session) throw new Error('Not signed in.');
    const {error}=await supabase.auth.updateUser({password});
    if(error) throw error;
    // Server-side RPC checks auth.uid(), not a caller-supplied user ID.
    const {error:rpcError}=await supabase.rpc('complete_password_change', { p_new_password: password });
    if(rpcError) throw rpcError;
    setProfile(p=>p?{...p,must_change_password:false}:p);
  };
  return <AuthContext.Provider value={{session,profile,role,loading,error,signIn,signOut,changePassword}}>{children}</AuthContext.Provider>;
};
export const useAuth=()=>{const v=useContext(AuthContext);if(!v)throw new Error('Missing AuthProvider');return v;};
