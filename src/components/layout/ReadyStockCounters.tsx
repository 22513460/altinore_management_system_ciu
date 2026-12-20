import React, { useEffect, useState } from 'react';
import { supabase } from '../../services/supabaseClient';
import { useTranslation } from '../../context/LanguageContext';

/** Read-only preview: balances remain unavailable until daily preparation is integrated. */
export const ReadyStockCounters: React.FC = () => {
  const { language } = useTranslation();
  const [counts, setCounts] = useState<Record<string, number | null> | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const refresh = async () => {
      const { data, error: readError } = await supabase!.from('stock_catalog').select('item_name,quantity').in('item_name',['firinKebab','kelle']).is('archived_at',null);
      if (!active) return;
      if (readError) { setError(true); setCounts(null); return; }
      setError(false);
      setCounts(Object.fromEntries((data || []).map(row => [row.item_name==='firinKebab'?'meat':'head', Number(row.quantity)])));
    };
    void refresh();
    const channel = supabase.channel('ready-stock-header').on('postgres_changes', { event: '*', schema: 'public', table: 'stock_catalog' }, () => { void refresh(); }).subscribe();
    const interval = window.setInterval(() => { void refresh(); }, 15000);
    return () => { active = false; window.clearInterval(interval); void supabase!.removeChannel(channel); };
  }, []);
  return <div className="flex items-center gap-1 sm:gap-2" aria-label={language === 'tr' ? 'Satılabilir et ve kelle stoku' : 'Available meat and head stock'}>
    {([{key:'meat',icon:'🥩',tr:'Et',en:'Meat'},{key:'head',icon:'🍖',tr:'Kelle',en:'Head'}] as const).map(p =>
      <div key={p.key} title={language === 'tr' ? p.tr : p.en} className="flex items-center gap-1 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] px-2 py-1 text-xs font-bold text-[#381907]">
        <span aria-hidden="true">{p.icon}</span><span className="hidden sm:inline">{language === 'tr' ? p.tr : p.en}</span>
        <span className="font-mono">{error || counts === null ? '—' : counts[p.key] ?? '—'}</span>
      </div>)}
  </div>;
};
