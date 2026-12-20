import { useTranslation } from '../../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { Languages } from 'lucide-react';
import {
  Database,
  ClipboardList,
  PlusCircle,
  ChefHat,
  CalendarCheck,
  ChartColumnIncreasing,
  Package,
  UserPlus,
  LogOut,
  UserRound,
  Bell,
  KeyRound,
  X,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useAuth } from '../../context/AuthContext';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { SupabaseInfoModal } from '../common/SupabaseInfoModal';
import { AltinoreLogo } from '../common/AltinoreLogo';
import { ReadyStockCounters } from './ReadyStockCounters';

const ChevronDownIcon: React.FC<{open:boolean}> = ({open}) => <span aria-hidden="true" className={`text-[10px] transition-transform ${open?'rotate-180':''}`}>⌄</span>;
export const Header: React.FC = () => {
  const { t, language, setLanguage } = useTranslation();
  const {
    activeTab,
    setActiveTab,
    isSupabaseMode,
    orders,
  } = useRestaurant();

  const { profile, role, signOut, changePassword } = useAuth();
  const [showDbModal, setShowDbModal] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [accountError, setAccountError] = useState('');
  const [accountSuccess, setAccountSuccess] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    try { return localStorage.getItem('altinore.notifications.enabled') !== 'false'; } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem('altinore.notifications.enabled', String(notificationsEnabled)); } catch { /* storage unavailable */ }
  }, [notificationsEnabled]);
  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault(); setAccountError(''); setAccountSuccess('');
    if (password.length < 8) { setAccountError(language === 'tr' ? 'Şifre en az 8 karakter olmalı.' : 'Password must be at least 8 characters.'); return; }
    if (password !== passwordConfirm) { setAccountError(language === 'tr' ? 'Şifreler eşleşmiyor.' : 'Passwords do not match.'); return; }
    setPasswordBusy(true);
    try { await changePassword(password); setPassword(''); setPasswordConfirm(''); setAccountSuccess(language === 'tr' ? 'Şifre değiştirildi.' : 'Password updated.'); }
    catch (e) { setAccountError(e instanceof Error ? e.message : String(e)); }
    finally { setPasswordBusy(false); }
  };



  const pendingKitchenCount = orders.reduce(
    (acc, o) => acc + o.items.filter((i) => i.status === 'pending').reduce((a, b) => a + b.quantity, 0),
    0
  );

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FCFCFC] border-b border-[#EBE3D5] shadow-xs">
        <div className="w-full mx-auto px-3 sm:px-5 min-h-16 flex flex-wrap xl:flex-nowrap items-center gap-2 min-w-0">
          {/* Brand Logo & Name (Entire uncropped logo on seamless background) */}
          <AltinoreLogo variant="header" />

          {/* Desktop navigation: always-visible labels, no hover expansion. Mobile uses BottomNav. */}
          <nav aria-label={language === 'tr' ? 'Sayfalar' : 'Pages'} className="hidden xl:flex items-center gap-1 min-w-0 mx-auto bg-[#FAF7F2] p-1 rounded-2xl border border-[#EBE3D5]">
            {([
              {id:'orders',label:t('Siparişler'),Icon:ClipboardList},
              {id:'new-order',label:t('Yeni Sipariş'),Icon:PlusCircle},
              {id:'kitchen',label:t('Mutfak (KDS)'),Icon:ChefHat},
              {id:'reservations',label:t('Rezervasyon'),Icon:CalendarCheck},
              {id:'statistics',label:t('İstatistikler'),Icon:ChartColumnIncreasing},
              {id:'stock',label:'Stok',Icon:Package},
            ] as const).map(({id,label,Icon}) =>
              <button key={id} type="button" aria-label={label} aria-current={activeTab===id?'page':undefined} onClick={()=>setActiveTab(id)}
                className={`relative flex items-center justify-center gap-1.5 h-9 px-2.5 2xl:px-3 rounded-xl border transition-colors whitespace-nowrap shrink-0 ${activeTab===id?'bg-white border-[#D99A2B]/50 text-[#381907] shadow-xs':'border-transparent text-[#754825] hover:bg-white hover:border-[#EBE3D5]'}`}>
                <Icon className="w-4 h-4 shrink-0"/>
                <span className="text-[11px] font-bold">{label}</span>
                {id==='kitchen' && pendingKitchenCount>0 && <span className="absolute -top-2 -right-1 z-10 min-w-4 text-center text-[9px] bg-[#D99A2B] rounded-full px-1 ring-2 ring-white">{pendingKitchenCount}</span>}
              </button>
            )}
          </nav>

          {/* Right Header Actions: Language, PWA Install, DB Status, Role Selector */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0 ml-auto flex-wrap justify-end">
            <ReadyStockCounters />
            {/* PWA Install Button */}
            <PWAInstallButton />

            {/* Compact database mode indicator. Mode does not guarantee network reachability. */}
            <button type="button" onClick={() => setShowDbModal(true)}
              className="relative flex items-center justify-center h-9 w-9 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] hover:bg-[#F5EEDB] transition"
              title={language==='tr'?'Veritabanı ayrıntıları':'Database details'}
              aria-label={language==='tr'?'Veritabanı ayrıntıları':'Database details'}>
              <Database className="w-4 h-4 text-[#754825]"/>
              <span className={`absolute -right-0.5 -top-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${isSupabaseMode?'bg-emerald-500':'bg-slate-400'}`}/>
            </button>

            <div className="relative" onMouseEnter={()=>setAccountOpen(true)} onMouseLeave={()=>setAccountOpen(false)}>
              <button type="button" aria-label={language==='tr'?'Hesap menüsü':'Account menu'} aria-expanded={accountOpen} onClick={()=>setAccountOpen(v=>!v)} className="flex items-center gap-2 rounded-xl border border-[#EBE3D5] px-2.5 py-2 text-[#5A2E0B] hover:bg-[#F5EEDB]">
                <UserRound className="w-4 h-4"/>
                <span className="hidden 2xl:block max-w-32 truncate text-xs font-bold">{profile?.full_name}</span>
                <ChevronDownIcon open={accountOpen}/>
              </button>
              {accountOpen && <div className="absolute right-0 top-full pt-2 z-50 w-64">
                <div className="rounded-2xl bg-white border border-[#EBE3D5] shadow-xl p-2 text-xs text-[#381907]">
                  <div className="px-3 py-2 border-b border-[#EBE3D5]"><div className="font-black truncate">{profile?.full_name || '—'}</div><div className="text-[#754825]">{role}</div></div>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#FAF7F2]">
                    <Languages className="w-4 h-4"/>
                    <span>{language==='tr'?'Dil':'Language'}</span>
                    <select aria-label={language==='tr'?'Dil Seçimi':'Language selection'} value={language} onChange={e=>setLanguage(e.target.value as 'tr'|'en')} className="ml-auto rounded-lg border border-[#EBE3D5] bg-white px-2 py-1 text-xs">
                      <option value="tr">🇹🇷 Türkçe</option>
                      <option value="en">🇬🇧 English</option>
                    </select>
                  </label>
                  <button type="button" onClick={()=>{setPasswordOpen(true);setAccountOpen(false);setAccountError('');setAccountSuccess('');}} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#FAF7F2]"><KeyRound className="w-4 h-4"/>{language==='tr'?'Şifre Değiştir':'Change password'}</button>
                  {(role==='admin'||role==='owner') && <button type="button" onClick={()=>{setActiveTab('users');setAccountOpen(false);}} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#FAF7F2]"><UserPlus className="w-4 h-4"/>{language==='tr'?'Kullanıcı Yönetimi':'Manage users'}</button>}
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg hover:bg-[#FAF7F2]"><span className="flex items-center gap-2"><Bell className="w-4 h-4"/>{language==='tr'?'Bildirim Tercihi':'Notification preference'}</span><input type="checkbox" checked={notificationsEnabled} onChange={e=>setNotificationsEnabled(e.target.checked)}/></label>
                  <div className="px-3 pb-2 text-[10px] text-[#754825]">{language==='tr'?'Bu tercih yalnızca bu tarayıcıda saklanır.':'Saved only in this browser.'}</div>
                  <button type="button" onClick={()=>void signOut()} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-rose-50 text-rose-700"><LogOut className="w-4 h-4"/>{language==='tr'?'Çıkış':'Sign out'}</button>
                </div>
              </div>}
            </div>
          </div>
        </div>
      </header>

      {passwordOpen && <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" onClick={()=>setPasswordOpen(false)}>
        <form onClick={e=>e.stopPropagation()} onSubmit={submitPassword} className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl space-y-4">
          <div className="flex justify-between items-center"><h2 className="font-black text-[#381907]">{language==='tr'?'Şifre Değiştir':'Change password'}</h2><button type="button" aria-label="Close" onClick={()=>setPasswordOpen(false)}><X className="w-5 h-5"/></button></div>
          <input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder={language==='tr'?'Yeni şifre':'New password'} className="w-full rounded-xl border border-[#EBE3D5] p-3"/>
          <input type="password" autoComplete="new-password" required minLength={8} value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)} placeholder={language==='tr'?'Yeni şifre tekrar':'Confirm new password'} className="w-full rounded-xl border border-[#EBE3D5] p-3"/>
          {accountError && <p role="alert" className="text-xs text-rose-700">{accountError}</p>}
          {accountSuccess && <p role="status" className="text-xs text-emerald-700">{accountSuccess}</p>}
          <button disabled={passwordBusy} type="submit" className="gold-btn-gradient rounded-xl p-3 w-full font-bold disabled:opacity-50">{language==='tr'?'Kaydet':'Save'}</button>
        </form>
      </div>}
      <SupabaseInfoModal isOpen={showDbModal} onClose={() => setShowDbModal(false)} />
    </>
  );
};
