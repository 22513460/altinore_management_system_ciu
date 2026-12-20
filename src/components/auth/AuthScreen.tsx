import React,{useState} from 'react';
import { Eye, EyeOff, LockKeyhole, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/LanguageContext';
import { AltinoreLogo } from '../common/AltinoreLogo';
export const AuthScreen:React.FC=()=>{
 const {profile,session,signIn,changePassword,signOut,error:accountError}=useAuth();
 const {language,setLanguage}=useTranslation(); const tr=language==='tr';
 const [username,setUsername]=useState(''); const [password,setPassword]=useState('');
 const [newPassword,setNewPassword]=useState('');const [confirm,setConfirm]=useState('');
 const [show,setShow]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const mustChange=!!session&&!!profile?.must_change_password;
 const submit=async(e:React.FormEvent)=>{e.preventDefault();setError('');setBusy(true);try{
  if(mustChange){if(newPassword.length<12)throw new Error(tr?'Yeni şifre en az 12 karakter olmalı.':'New password must have at least 12 characters.');
   if(newPassword!==confirm)throw new Error(tr?'Şifreler eşleşmiyor.':'Passwords do not match.');
   await changePassword(newPassword);setNewPassword('');setConfirm('');
  }else await signIn(username,password);
 }catch(e){setError(e instanceof Error?e.message:'Error');}finally{setBusy(false);}};
 return <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#FAF7F2]">
 <div className="w-full max-w-md rounded-[28px] bg-white border border-[#E9DDC8] shadow-[0_22px_80px_rgba(56,25,7,.10)] overflow-hidden">
 <div className="bg-[#1A0B03] text-[#F5D9A8] px-8 py-7 flex flex-col items-center gap-2">
 <AltinoreLogo variant="header"/><p className="text-xs tracking-[.24em] uppercase text-[#D99A2B]">Restaurant Management</p>
 </div>
 <div className="p-7 sm:p-9">
 <div className="flex justify-between items-center mb-6"><div className="flex gap-2 items-center"><ShieldCheck className="w-5 h-5 text-[#B47C1E]"/><h1 className="text-xl font-extrabold text-[#381907]">{mustChange?(tr?'Şifre Değiştir':'Change password'):(tr?'Personel Girişi':'Staff Sign In')}</h1></div>
 <select className="border rounded-lg p-1.5 text-xs" value={language} onChange={e=>setLanguage(e.target.value as 'tr'|'en')}><option value="tr">TR</option><option value="en">EN</option></select></div>
 {mustChange&&<p className="text-sm text-[#754825] mb-5">{tr?'Devam etmek için geçici şifrenizi değiştirin.':'Change your temporary password to continue.'}</p>}
 <form onSubmit={submit} className="space-y-4">
 {!mustChange&&<><label className="block text-sm font-bold text-[#5A2E0B]">{tr?'E-posta':'Email'}<input autoComplete="email" type="email" autoCapitalize="none" spellCheck={false} required value={username} onChange={e=>setUsername(e.target.value)} placeholder="name@example.com" className="mt-1.5 w-full rounded-xl border border-[#E3D5BF] bg-[#FDFBF7] px-4 py-3 outline-none focus:border-[#D99A2B]"/></label>
 <label className="block text-sm font-bold text-[#5A2E0B]">{tr?'Şifre':'Password'}<div className="relative mt-1.5"><input autoComplete="current-password" type={show?'text':'password'} required value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-[#E3D5BF] bg-[#FDFBF7] px-4 py-3 pr-12 outline-none focus:border-[#D99A2B]"/><button type="button" onClick={()=>setShow(v=>!v)} className="absolute right-3 top-3 text-[#754825]" aria-label="Show password">{show?<EyeOff/>:<Eye/>}</button></div></label></>}
 {mustChange&&<><label className="block text-sm font-bold">{tr?'Yeni şifre':'New password'}<input autoComplete="new-password" type="password" minLength={12} required value={newPassword} onChange={e=>setNewPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[#E3D5BF] p-3"/></label>
 <label className="block text-sm font-bold">{tr?'Yeni şifreyi doğrula':'Confirm new password'}<input autoComplete="new-password" type="password" required value={confirm} onChange={e=>setConfirm(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[#E3D5BF] p-3"/></label></>}
 {(error||accountError)&&<p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{error||accountError}</p>}
 <button disabled={busy} type="submit" className="gold-btn-gradient w-full rounded-xl py-3.5 flex justify-center items-center gap-2 disabled:opacity-60">{mustChange?<LockKeyhole size={18}/>:<LogIn size={18}/>} {busy?(tr?'Bekleyin...':'Please wait...'):mustChange?(tr?'Şifreyi Güncelle':'Update password'):(tr?'Giriş Yap':'Sign in')}</button>
 </form>
 {mustChange&&<button onClick={()=>void signOut()} className="text-sm underline mt-5 text-[#754825]">{tr?'Çıkış yap':'Sign out'}</button>}
 <p className="mt-6 text-center text-xs text-[#8C775F]">{tr?'Test sürümü: E-posta ile giriş. Kullanıcı adı ile giriş yakında.':'Test mode: Sign in with email. Username sign-in is coming next.'}</p>
 </div></div></div>;
};
