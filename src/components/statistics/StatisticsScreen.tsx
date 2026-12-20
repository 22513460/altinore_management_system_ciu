import { useTranslation } from '../../context/LanguageContext';
import React, { useMemo, useState } from 'react';
import { Search, ChartColumnIncreasing, CheckCircle2, Ban } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { getOrderArchiveStatus, getPaidRevenue } from '../../utils/orderCalculations';
import { getTableLabel } from '../../utils/tableMapping';
import { OrderDetailModal } from '../orders/OrderDetailModal';
import { OrderWithItems } from '../../types/database';

export const StatisticsScreen: React.FC = () => {
  const { t, language } = useTranslation();
  const { orders } = useRestaurant();
  const [filter, setFilter] = useState<'all' | 'paid' | 'cancelled'>('all');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState('');
  const [selected, setSelected] = useState<OrderWithItems | null>(null);
  const archived = useMemo(() => orders.filter(o => getOrderArchiveStatus(o) !== 'active'), [orders]);
  const cancelledItems = useMemo(() => orders.flatMap(order => order.items.filter(item => item.status === 'cancelled' || item.status === 'canceled').map(item => ({ order, item }))), [orders]);
  const visibleCancelledItems = cancelledItems.filter(({ order, item }) => (!date || new Date(order.order_time).toLocaleDateString('en-CA') === date) && (!search || [order.order_code, order.staff_name, order.table_number, item.menu_item].some(value => value.toLowerCase().includes(search.toLowerCase()))));
  const visible = archived.filter(o => {
    const status = getOrderArchiveStatus(o);
    return (filter === 'all' || status === filter) &&
      (!date || new Date(o.order_time).toLocaleDateString('en-CA') === date) &&
      (!search || [o.order_code, o.staff_name, o.table_number, ...o.items.map(i => i.menu_item)].some(s => s.toLowerCase().includes(search.toLowerCase())));
  });
  const revenue = visible.reduce((sum, o) => sum + getPaidRevenue(o), 0);
  const cancelled = visibleCancelledItems.length;
  return <div className="pb-28 pt-4 px-4 sm:px-6 max-w-7xl mx-auto space-y-5">
    <div className="flex items-center gap-2 text-[#381907]"><ChartColumnIncreasing className="text-[#D99A2B]" /><h2 className="font-display text-2xl font-black">{t("İstatistikler")}</h2></div>
    <p className="text-sm text-[#754825]">{t("Ödenen ve iptal edilen siparişlerin arşivi")}</p>
    <div className="grid grid-cols-3 gap-3">
      <div className="rounded-2xl bg-white border border-[#EBE3D5] p-3"><div className="text-xs text-[#754825]">{t("Kapanan")}</div><strong className="text-xl">{visible.length}</strong></div>
      <div className="rounded-2xl bg-white border border-[#EBE3D5] p-3"><div className="text-xs text-[#754825]">{t("Tahsilat")}</div><strong className="text-xl">₺{revenue.toLocaleString(language === 'tr' ? 'tr-TR' : 'en-GB')}</strong></div>
      <div className="rounded-2xl bg-white border border-[#EBE3D5] p-3"><div className="text-xs text-[#754825]">{t("İptal")}</div><strong className="text-xl">{cancelled}</strong></div>
    </div>
    <div className="flex flex-wrap gap-2">
      {(['all','paid','cancelled'] as const).map(s => <button key={s} onClick={() => setFilter(s)} className={`px-4 py-2 rounded-xl border text-sm font-bold ${filter === s ? 'bg-[#F5EEDB] border-[#D99A2B]' : 'bg-white border-[#EBE3D5]'}`}>{t(s === 'all' ? 'Tümü' : s === 'paid' ? 'Ödendi' : 'İptal')}</button>)}
      <label className="flex items-center gap-2 bg-white border border-[#EBE3D5] rounded-xl px-3"><Search className="w-4 h-4" /><input className="py-2 outline-none text-sm min-w-0" value={search} onChange={e => setSearch(e.target.value)} placeholder={t("Sipariş ara...")} /></label>
      <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border border-[#EBE3D5] rounded-xl px-3 py-2 text-sm" />
      {date && <button onClick={() => setDate('')} className="text-sm underline">{t("Tüm tarihler")}</button>}
    </div>
    <div className="space-y-2">{visible.map(o => <button key={o.order_code} onClick={() => setSelected(o)} className="w-full text-left rounded-2xl border border-[#EBE3D5] bg-white p-4 flex justify-between items-center gap-3 hover:border-[#D99A2B]">
      <div><div className="font-bold text-[#381907]">{o.order_code} · {t(getTableLabel(o.table_number).replace(/^Table /, language === 'tr' ? 'Masa ' : 'Table '))}</div><div className="text-xs text-[#754825]">{new Date(o.order_time).toLocaleString('tr-TR')} · {o.staff_name} {o.items.some(i => i.is_custom) && <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-black text-amber-950">CUSTOM</span>}</div></div>
      <div className="text-right">{getOrderArchiveStatus(o) === 'cancelled' ? <span className="text-rose-700 text-xs flex items-center gap-1"><Ban className="w-4 h-4"/>{t("İptal")}</span> : <span className="text-emerald-700 text-xs flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/>{t("Ödendi")}</span>}<strong className="block text-[#381907]">₺{getPaidRevenue(o)}</strong></div>
    </button>)}{visible.length === 0 && (filter === 'paid' || visibleCancelledItems.length === 0) && <p className="text-sm text-[#754825] py-8 text-center">{t("Arşivde eşleşen sipariş bulunamadı.")}</p>}</div>
    {(filter === 'all' || filter === 'cancelled') && visibleCancelledItems.length > 0 && <section className="space-y-2">
      <h3 className="text-sm font-extrabold text-[#381907]">{t('İptal Edilen Ürünler')} ({visibleCancelledItems.length})</h3>
      {visibleCancelledItems.map(({ order, item }) => <div key={item.order_menu_id} className="rounded-xl border border-rose-200 bg-white px-4 py-3 flex items-center justify-between gap-3">
        <div><div className="text-sm font-bold text-[#381907]">{item.menu_item} · {item.quantity}x {item.is_custom && <span className="ml-1 rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-black text-amber-950">CUSTOM</span>}</div><div className="text-xs text-[#754825]">{order.order_code} · {getTableLabel(order.table_number).replace(/^Table /, language === 'tr' ? 'Masa ' : 'Table ')}</div></div>
        <span className="text-xs font-bold text-rose-700">{t('İptal')}</span>
      </div>)}
    </section>}
    <OrderDetailModal order={selected} onClose={() => setSelected(null)} />
  </div>;
};
