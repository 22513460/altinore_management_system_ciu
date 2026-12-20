import { useTranslation } from '../../context/LanguageContext';
import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Clock,
  User,
  FileText,
  AlertCircle,
  Eye,
  Plus,
  RefreshCw,
  ChevronDown,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { OrderWithItems, OrderItemStatus } from '../../types/database';
import { calculateDashboardStats, filterOrders, getOrderArchiveStatus, calculateOrderTotal } from '../../utils/orderCalculations';
import { OrderDetailModal } from './OrderDetailModal';
import { TABLE_OPTIONS, getTableLabel, isTakeawayTable } from '../../utils/tableMapping';

export const OrdersScreen: React.FC = () => {
  const { t, language } = useTranslation();
  const { orders, updateItemStatus, setActiveTab, isLoading, refreshData } = useRestaurant();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTable, setSelectedTable] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');
  const [inspectingOrder, setInspectingOrder] = useState<OrderWithItems | null>(null);
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({});

  // Stats calculation
  const activeOrders = useMemo(() => orders.filter(o => getOrderArchiveStatus(o) === 'active'), [orders]);
  const stats = useMemo(() => calculateDashboardStats(activeOrders), [activeOrders]);
  const activeItemCount = (order: OrderWithItems) => order.items.filter(item => item.status !== 'cancelled' && item.status !== 'canceled');

  // Table options derived dynamically from TABLE_OPTIONS mapping
  const tableOptions = useMemo(
    () => [
      { id: 'all', label: t('Tüm Masalar') },
      ...TABLE_OPTIONS.map((opt) => ({
        id: opt.value,
        label: opt.value === 'TW' ? t('Paket Servis') : `${language === 'tr' ? 'Masa' : 'Table'} ${opt.value.replace(/^m/, '')}`,
      })),
    ],
    [t, language]
  );

  // Filtered orders
  const filteredOrders = useMemo(
    () =>
      filterOrders(activeOrders, {
        searchTerm,
        tableFilter: selectedTable,
        statusFilter: selectedStatusFilter,
      }),
    [activeOrders, searchTerm, selectedTable, selectedStatusFilter]
  );

  const groupedTables = useMemo(() => {
    const groups = new Map<string, OrderWithItems[]>();
    for (const order of filteredOrders) {
      const key = isTakeawayTable(order.table_number) ? 'TW' : order.table_number;
      groups.set(key, [...(groups.get(key) || []), order]);
    }
    return Array.from(groups.entries()).map(([key, tableOrders]) => ({key, tableOrders}));
  }, [filteredOrders]);

  const statusPills: { id: OrderItemStatus; label: string; activeStyle: string }[] = [
    {
      id: 'pending',
      label: t('Bekliyor'),
      activeStyle: 'bg-[#F5EEDB] text-[#8C5325] border border-[#D99A2B]/60 font-bold shadow-xs',
    },
    {
      id: 'ready',
      label: t('Hazır'),
      activeStyle: 'bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold shadow-xs',
    },
    {
      id: 'served',
      label: t('Servis Edildi'),
      activeStyle: 'bg-blue-50 text-blue-800 border border-blue-300 font-bold shadow-xs',
    },
    {
      id: 'paid',
      label: t('Ödendi'),
      activeStyle: 'bg-[#FAF7F2] text-[#381907] border border-[#D99A2B]/80 font-bold shadow-xs',
    },
  ];

  return (
    <div className="pb-28 pt-4 px-4 sm:px-6 max-w-7xl mx-auto space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-[#381907]">
            {t('Sipariş Masası')}
          </h2>
          <p className="text-xs sm:text-sm text-[#754825]">
            {t('Canlı masa takibi, siparişler ve mutfak akışı')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 rounded-2xl border border-[#EBE3D5] bg-white p-1 shadow-xs">
            {([
              {id:'pending',label:t('Bekleyen'),count:stats.pendingCount,dot:'bg-[#D99A2B]'},
              {id:'ready',label:t('Hazır'),count:stats.readyCount,dot:'bg-emerald-500'},
              {id:'served',label:t('Servis Edildi'),count:stats.servedCount,dot:'bg-blue-500'}
            ] as const).map(({id,label,count,dot}) => (
              <button key={id} type="button" aria-pressed={selectedStatusFilter===id} onClick={()=>setSelectedStatusFilter(selectedStatusFilter===id?'all':id)}
                className={`flex items-center gap-1.5 rounded-xl px-2 sm:px-3 py-1.5 text-xs font-bold transition ${selectedStatusFilter===id?'bg-[#F5EEDB] ring-1 ring-[#D99A2B]/50':'hover:bg-[#FAF7F2]'}`}
                title={label}>
                <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`}/>
                <span className="hidden xl:inline text-[#754825]">{label}</span>
                <span className="font-mono text-sm text-[#381907]">{count}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
          <button
            onClick={() => refreshData()}
            className="p-2 rounded-xl border border-[#EBE3D5] bg-white text-[#754825] hover:text-[#381907] hover:bg-[#FAF7F2] transition cursor-pointer shadow-xs"
            title={t("Siparişleri Yenile")}
            aria-label={t("Siparişleri Yenile")}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#D99A2B]' : ''}`} />
          </button>

          <button
            onClick={() => setActiveTab('new-order')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl gold-btn-gradient text-xs sm:text-sm font-extrabold shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{t("Yeni Sipariş")}</span>
          </button>
          </div>
        </div>
      </div>

      {/* Compact status counters, aligned with title and page actions */}
      {/* Search & Filter Controls */}
      <div className="space-y-3">
        {/* Search input & Active status tabs */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#754825] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t("Sipariş kodu veya ürün ara...")}
              className="w-full pl-10 pr-12 py-2.5 rounded-2xl border border-[#EBE3D5] bg-white text-xs sm:text-sm text-[#381907] placeholder-[#754825]/50 focus:outline-none focus:ring-2 focus:ring-[#D99A2B]/30 focus:border-[#D99A2B] transition shadow-xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#D99A2B] hover:text-[#C6871F] cursor-pointer"
              >
                {t('Temizle')}
              </button>
            )}
          </div>

          {/* Quick status filter pills */}
          <div className="flex items-center gap-1.5 min-w-0 max-w-full overflow-x-auto pb-1 sm:pb-0">
            {['all', 'pending', 'ready', 'served'].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatusFilter(st)}
                className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                  selectedStatusFilter === st
                    ? 'gold-btn-gradient text-[#381907] shadow-xs'
                    : 'bg-white border border-[#EBE3D5] text-[#754825] hover:bg-[#FAF7F2] hover:text-[#381907]'
                }`}
              >
                {t(st === 'all' ? 'Tümü' : st === 'pending' ? 'Bekliyor' : st === 'ready' ? 'Hazır' : 'Servis Edildi')}
              </button>
            ))}
          </div>
        </div>

        {/* Horizontal Table Filter Scrollbar */}
        <div className="flex items-center gap-1.5 max-w-full overflow-x-auto pb-2 scrollbar-none text-xs">
          <span className="text-[#754825] font-bold uppercase tracking-wider text-[10px] pl-1 shrink-0 flex items-center gap-1">
            <Filter className="w-3 h-3 text-[#D99A2B]" /> {t('Masalar:')}
          </span>
          {tableOptions.map((tb) => (
            <button
              key={tb.id}
              onClick={() => setSelectedTable(tb.id)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                selectedTable.toLowerCase() === tb.id.toLowerCase()
                  ? 'bg-[#F5EEDB] border border-[#D99A2B]/60 text-[#381907] shadow-xs'
                  : 'bg-white border border-[#EBE3D5] text-[#754825] hover:bg-[#FAF7F2] hover:text-[#381907]'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Grid / Cards List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-14 px-4 rounded-3xl bg-white border border-dashed border-[#EBE3D5] space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FAF7F2] text-[#D99A2B] border border-[#EBE3D5] flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-display text-base font-bold text-[#381907]">{t("Filtreye uygun sipariş bulunamadı")}</h3>
          <p className="text-xs text-[#754825] max-w-sm mx-auto">
            {searchTerm || selectedTable !== 'all' || selectedStatusFilter !== 'all'
              ? t('Arama kriterini veya masa filtresini sıfırlayabilirsiniz.')
              : t('Yeni Sipariş ekranından ilk siparişi oluşturun.')}
          </p>
          {(searchTerm || selectedTable !== 'all' || selectedStatusFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedTable('all');
                setSelectedStatusFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] text-[#381907] text-xs font-bold hover:bg-[#F5EEDB] transition cursor-pointer"
            >
              {t('Filtreleri Sıfırla')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {groupedTables.map(({key,tableOrders}) => {
            const isExpanded = expandedTables[key] ?? false;
            const tableDisplay = key === 'TW' ? t('Paket Servis') : getTableLabel(key).replace(/^Table /, language === 'tr' ? 'Masa ' : 'Table ');
            const total = tableOrders.reduce((sum,o)=>sum+calculateOrderTotal(o.items,{}),0);
            const itemsCount = tableOrders.reduce((sum,o)=>sum+activeItemCount(o).reduce((n,i)=>n+i.quantity,0),0);
            return <div key={key} className="rounded-3xl bg-white border border-[#EBE3D5] shadow-xs overflow-hidden">
              <button type="button" aria-expanded={isExpanded} onClick={()=>setExpandedTables(p=>({...p,[key]:!isExpanded}))} className="w-full p-4 text-left flex items-center justify-between gap-2 hover:bg-[#FAF7F2]">
                <span className="flex flex-col gap-1"><strong className="text-[#381907]">{tableDisplay}</strong><span className="text-xs text-[#754825]">{tableOrders.length} {language==='tr'?'sipariş':'orders'} · {itemsCount} {language==='tr'?'ürün':'items'}</span></span>
                <span className="flex items-center gap-3"><strong className="text-[#381907] text-sm">₺{total}</strong><ChevronDown className={`w-5 h-5 text-[#A65F13] transition-transform ${isExpanded?'rotate-180':''}`}/></span>
              </button>
              {isExpanded && <div className="border-t border-[#EBE3D5] p-3 space-y-3">
              {tableOrders.map((order) => {
            const isTakeaway = isTakeawayTable(order.table_number);
            const tableDisplay = isTakeaway ? t('Paket Servis') : getTableLabel(order.table_number).replace(/^Table /, language === 'tr' ? 'Masa ' : 'Table ');
            return (
              <div
                key={order.order_code}
                className="rounded-3xl bg-white border border-[#EBE3D5] hover:border-[#D99A2B]/50 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden"
              >
                {/* Order Card Header */}
                <div className="p-4 border-b border-[#EBE3D5] bg-[#FDFBF7]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#381907]">
                          {order.order_code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            isTakeaway
                              ? 'bg-[#F5EEDB] text-[#5A2E0B] border-[#D99A2B]/40'
                              : 'bg-white text-[#381907] border-[#EBE3D5]'
                          }`}
                        >
                          {tableDisplay}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-[#754825] mt-1 font-medium">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-[#D99A2B]" />
                          {order.staff_name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#D99A2B]" />
                          {new Date(order.order_time).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setInspectingOrder(order)}
                      className="p-2 rounded-xl bg-white hover:bg-[#FAF7F2] text-[#381907] border border-[#EBE3D5] hover:border-[#D99A2B]/40 transition cursor-pointer shadow-xs"
                      title={t("Sipariş Detaylarını İncele")}
                      aria-label={`${t('Siparişi incele')} ${order.order_code}`}
                    >
                      <Eye className="w-4 h-4 text-[#754825]" />
                    </button>
                  </div>

                  {/* Order Note */}
                  {order.note && (
                    <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-white border border-[#EBE3D5] text-[11px] text-[#754825] flex items-start gap-1.5">
                      <FileText className="w-3 h-3 text-[#D99A2B] mt-0.5 shrink-0" />
                      <span className="italic line-clamp-2">{order.note}</span>
                    </div>
                  )}
                </div>

                {/* Ordered Menu Items List */}
                <div className="p-4 space-y-3 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#754825]">
                    {t('Sipariş Edilen Ürünler')} ({activeItemCount(order).length})
                  </div>

                  <div className="space-y-2">
                    {activeItemCount(order).map((item, itemIdx) => (
                      <div
                        key={item.order_menu_id}
                        className="p-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EBE3D5] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#F5EEDB] text-[#5A2E0B] border border-[#D99A2B]/30 text-xs font-bold flex items-center justify-center shrink-0">
                              {item.quantity}x
                            </span>
                            <span className="text-xs font-bold text-[#381907] leading-tight">
                              {item.menu_item}
                            </span>
                            {item.is_complimentary && <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[9px] font-black text-emerald-800 border border-emerald-300">{t('İkram')}</span>}
                            {item.is_custom && <span className="rounded-md bg-amber-200 px-1.5 py-0.5 text-[9px] font-black text-amber-950 border border-amber-500">CUSTOM</span>}
                          </div>
                          {(item.is_complimentary || item.fiyat != null) && (
                            <span className="text-xs font-mono font-bold text-[#D99A2B] shrink-0">
                              ₺{item.is_complimentary ? 0 : (item.unit_price ?? item.fiyat ?? 0) * item.quantity}
                            </span>
                          )}
                        </div>

                        {/* Four-option individual status selector */}
                        <div className="grid grid-cols-4 gap-1 bg-white p-1 rounded-xl border border-[#EBE3D5]">
                          {statusPills.map((sp) => {
                            const isCurrent = item.status === sp.id;
                            return (
                              <button
                                key={sp.id}
                                onClick={() => updateItemStatus(order.order_code, item.order_menu_id, sp.id)}
                                className={`py-1 rounded-lg text-[10px] transition cursor-pointer ${
                                  isCurrent
                                    ? sp.activeStyle
                                    : 'text-[#754825] hover:text-[#381907] hover:bg-[#FAF7F2]'
                                }`}
                                aria-label={`${t('Durumu')} ${sp.label} ${t('yap')}`}
                              >
                                {sp.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Card Footer */}
                <div className="p-3.5 bg-[#FDFBF7] border-t border-[#EBE3D5] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[#754825] font-medium">{t("Toplam:")}</span>
                    <span className="font-mono font-black text-[#381907] text-sm">
                      ₺{calculateOrderTotal(order.items, {})}
                    </span>
                  </div>

                  <button
                    onClick={() => setInspectingOrder(order)}
                    className="text-xs font-bold text-[#D99A2B] hover:text-[#C6871F] transition cursor-pointer"
                  >
                    {t('Detayları Gör')} →
                  </button>
                </div>
              </div>
            );
              })}
              </div>}
            </div>;
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      <OrderDetailModal
        order={inspectingOrder}
        onClose={() => setInspectingOrder(null)}
      />
    </div>
  );
};
