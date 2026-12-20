import React, { useEffect, useState } from 'react';
import { supabase } from '../../services/supabaseClient';
import { useTranslation } from '../../context/LanguageContext';

type Role = { id: number; code: string };
export const UsersScreen: React.FC = () => {
 const { language } = useTranslation(); const tr = language === 'tr';
 const [roles,setRoles] = useState<Role[]>([]);
 const [form,setForm] = useState({full_name:'',username:'',email:'',password:'',role:''});
 const [busy,setBusy] = useState(false); const [message,setMessage] = useState(''); const [error,setError] = useState('');
 useEffect(()=>{let active=true;void (async()=>{if(!supabase)return;const {data,error}=await supabase.functions.invoke('create-staff-user',{body:{action:'list_roles'}});if(active){if(error||data?.error)setError(data?.error||error?.message||'Cannot load roles');else{const items=(data?.roles??[]) as Role[];setRoles(items);setForm(f=>({...f,role:f.role||(items[0]?.code??'')}));}}})();return()=>{active=false}},[]);
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');setMessage('');
  try {if(!supabase)throw new Error('Supabase is not configured');
   const {data,error}=await supabase.functions.invoke('create-staff-user',{body:form});
   if(error) {const response=(error as {context?:Response}).context;let detail=error.message;try{if(response)detail=(await response.json()).error||detail}catch{}throw new Error(detail)}
   if(data?.error)throw new Error(data.error);
   setMessage(tr?'Kullanıcı oluşturuldu. İlk girişte şifresini değiştirmesi gerekecek.':'User created. They must change their password on first login.');
   setForm(f=>({...f,full_name:'',username:'',email:'',password:''}));
  }catch(e){setError(e instanceof Error?e.message:'Request failed')}finally{setBusy(false)}};
 const field=(key:'full_name'|'username'|'email'|'password',label:string,type='text')=><label className="block text-sm font-semibold text-[#5A2E0B]">{label}<input className="mt-1 w-full rounded-xl border border-[#E3D5BF] px-3 py-2.5 bg-white" required minLength={key==='password'?12:undefined} autoComplete="off" type={type} value={form[key]} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}/></label>;
 return <section className="max-w-xl mx-auto p-5 sm:p-8"><div className="rounded-2xl bg-white border border-[#EBE3D5] p-6 shadow-sm"><h1 className="text-2xl font-bold text-[#381907] mb-2">{tr?'Yeni Kullanıcı':'Create User'}</h1><p className="text-sm text-[#754825] mb-6">{tr?'Personel hesabı oluşturun ve rol atayın.':'Create a staff account and assign a role.'}</p>
 <form onSubmit={submit} className="space-y-4">{field('full_name',tr?'Ad Soyad':'Full name')}{field('username',tr?'Kullanıcı adı':'Username')}{field('email',tr?'E-posta (giriş için)':'Email (for sign-in)','email')}{field('password',tr?'Geçici şifre (en az 12 karakter)':'Temporary password (12+ characters)','password')}
 <label className="block text-sm font-semibold text-[#5A2E0B]">{tr?'Rol':'Role'}<select required value={form.role} onChange={e=>setForm(f=>({...f,role:e.target.value}))} className="mt-1 w-full rounded-xl border border-[#E3D5BF] p-3 bg-white">{roles.map(r=><option key={r.id} value={r.code}>{r.code}</option>)}</select></label>
 {error&&<p role="alert" className="rounded-xl bg-red-50 text-red-700 p-3 text-sm">{error}</p>}{message&&<p role="status" className="rounded-xl bg-green-50 text-green-800 p-3 text-sm">{message}</p>}
 <button disabled={busy||!form.role} className="gold-btn-gradient w-full rounded-xl py-3 font-bold disabled:opacity-50">{busy?(tr?'Oluşturuluyor...':'Creating...'):(tr?'Kullanıcı Oluştur':'Create User')}</button></form>
 <p className="text-xs text-[#754825] mt-5">{tr?'Giriş şu anda e-posta ile yapılır.':'Sign-in currently uses email, not username.'}</p></div></section>
};
