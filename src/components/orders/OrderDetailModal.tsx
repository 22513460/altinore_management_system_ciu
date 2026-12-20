import { useTranslation } from '../../context/LanguageContext';
import React from 'react';
import {
  X,
  Printer,
  User,
  MapPin,
  FileText,
  Calendar,
  Ban,
} from 'lucide-react';
import { OrderWithItems, OrderItemStatus } from '../../types/database';
import { useRestaurant } from '../../context/RestaurantContext';
import { getTableLabel, isTakeawayTable } from '../../utils/tableMapping';

interface OrderDetailModalProps {
  order: OrderWithItems | null;
  onClose: () => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({ order, onClose }) => {
  const { t, language } = useTranslation();
  const { updateItemStatus, cancelOrder, showToast, currentRole } = useRestaurant();

  if (!order) return null;

  const isTakeaway = isTakeawayTable(order.table_number);
  const tableDisplay = getTableLabel(order.table_number).replace(/^Table /, language === 'tr' ? 'Masa ' : 'Table ').replace('Takeaway', t('Paket Servis'));

  const statusColors: Record<OrderItemStatus, string> = {
    pending: 'bg-[#F5EEDB] text-[#8C5325] border border-[#D99A2B]/50',
    ready: 'bg-emerald-50 text-emerald-800 border border-emerald-300',
    served: 'bg-blue-50 text-blue-800 border border-blue-300',
    paid: 'bg-[#FAF7F2] text-[#381907] border border-[#D99A2B]/70',
    cancelled: 'bg-rose-50 text-rose-700 border border-rose-300',
  };

  const handleBatchStatus = async (status: OrderItemStatus) => {
    if (order.items.every(i => i.status === 'cancelled' || i.status === 'canceled' || i.status === 'paid')) return;
    for (const item of order.items) {
      if (item.status !== status && item.status !== 'cancelled' && item.status !== 'canceled') {
        await updateItemStatus(order.order_code, item.order_menu_id, status);
      }
    }
    showToast(`${t('Tüm ürünler')} ${t(status)} ${t('olarak güncellendi')}`, 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCancel = async () => {
    if (window.confirm(`${t('Sipariş')} ${order.order_code} ${t('iptal edilsin mi?')}`)) {
      await cancelOrder(order.order_code);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#EBE3D5] overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-5 bg-[#FDFBF7] border-b border-[#EBE3D5] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F5EEDB] border border-[#D99A2B]/40 text-[#381907] flex flex-col items-center justify-center shadow-xs">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#754825]">{t("Sipariş")}</span>
              <span className="font-mono font-bold text-xs">{order.order_code.replace('ORD-', '#')}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-black text-[#381907] text-base">{order.order_code}</h3>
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
              <p className="text-xs text-[#754825] mt-0.5">
                {new Date(order.order_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(order.order_time).toLocaleDateString('tr-TR')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#FAF7F2] text-[#754825] hover:text-[#381907] transition cursor-pointer"
            aria-label={t("Kapat")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAF7F2] p-3.5 rounded-2xl border border-[#EBE3D5]">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-[#D99A2B] shrink-0" />
              <div>
                <span className="text-[#754825] block text-[10px] uppercase font-bold">{t("Personel")}</span>
                <span className="font-bold text-[#381907]">{order.staff_name}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D99A2B] shrink-0" />
              <div>
                <span className="text-[#754825] block text-[10px] uppercase font-bold">{t("Masa / Konum")}</span>
                <span className="font-bold text-[#381907]">{tableDisplay}</span>
              </div>
            </div>

            {order.reservation_code && (
              <div className="col-span-2 flex items-center gap-2 pt-2 border-t border-[#EBE3D5]">
                <Calendar className="w-4 h-4 text-[#D99A2B] shrink-0" />
                <div>
                  <span className="text-[#754825] block text-[10px] uppercase font-bold">{t("Bağlı Rezervasyon")}</span>
                  <span className="font-bold text-[#381907] font-mono">{order.reservation_code}</span>
                </div>
              </div>
            )}

            {order.note && (
              <div className="col-span-2 flex items-start gap-2 pt-2 border-t border-[#EBE3D5]">
                <FileText className="w-4 h-4 text-[#D99A2B] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#754825] block text-[10px] uppercase font-bold">{t("Mutfak Notu")}</span>
                  <span className="text-[#381907] italic">{order.note}</span>
                </div>
              </div>
            )}
          </div>

          {/* Items breakdown with status controls */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#754825]">
                {t('Sipariş Edilen Ürünler')} ({order.items.length})
              </h4>
              <span className="text-xs text-[#754825]/70">{t("Durumu değiştirmek için dokunun")}</span>
            </div>

            <div className="space-y-2.5">
              {order.items.map((item, idx) => {
                const itemTotal = item.is_complimentary || item.status === 'cancelled' ? 0 : (item.unit_price ?? item.fiyat ?? 0) * (item.quantity || 1);
                return (
                  <div
                    key={item.order_menu_id}
                    className="p-3.5 rounded-2xl border border-[#EBE3D5] bg-white hover:border-[#D99A2B]/40 transition shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#F5EEDB] text-[#5A2E0B] border border-[#D99A2B]/30 font-bold text-xs flex items-center justify-center shrink-0">
                            {item.quantity}x
                          </span>
                          <span className="font-bold text-[#381907] text-sm leading-snug">
                            {item.menu_item}
                          </span>
                          {item.is_complimentary && <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-800 border border-emerald-300">{t('İkram')}</span>}
                          {item.is_custom && <span className="rounded-md bg-amber-200 px-1.5 py-0.5 text-[10px] font-black text-amber-950 border border-amber-500">{t('Özel Ürün')}</span>}
                        </div>
                        {(item.is_complimentary || item.fiyat != null) && (
                          <p className="text-xs text-[#754825] mt-1 pl-8">
                            {item.is_complimentary ? t('İkram') : `₺${item.unit_price ?? item.fiyat ?? 0} ${t('adet')}`} • {t('Ara toplam:')} <strong className="text-[#381907]">₺{itemTotal}</strong>
                          </p>
                        )}
                      </div>

                      {/* Status Selector Pills */}
                      <div className="flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[#EBE3D5] shrink-0">
                        {(['pending', 'ready', 'served', 'paid', 'cancelled'] as OrderItemStatus[]).map((st) => (
                          <button
                            key={t(st === 'cancelled' ? 'İptal' : st === 'pending' ? 'Bekliyor' : st === 'ready' ? 'Hazır' : st === 'served' ? 'Servis Edildi' : 'Ödendi')}
                            disabled={order.items.every(i => i.status === 'cancelled' || i.status === 'canceled' || i.status === 'paid') || (item.status === 'cancelled' || item.status === 'canceled')}
                            onClick={() => { if (st !== 'cancelled' || window.confirm(`${item.menu_item} ${t('iptal edilsin mi?')}`)) void updateItemStatus(order.order_code, item.order_menu_id, st); }}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold capitalize transition cursor-pointer ${
                              item.status === st
                                ? statusColors[st] + ' shadow-xs scale-105'
                                : 'text-[#754825] hover:text-[#381907]'
                            }`}
                            aria-label={`${t('Durumu')} ${t(st)} ${t('yap')}`}
                          >
                            {t(st)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Financial Summary */}
          <div className="p-4 rounded-2xl bg-[#F5EEDB] border border-[#D99A2B]/35 text-[#381907] flex items-center justify-between shadow-xs">
            <div>
              <span className="text-[#754825] text-xs font-bold block uppercase tracking-wider">{t("Toplam Hesap Tutarı")}</span>
              <span className="text-xs text-[#5A2E0B] font-semibold">
                {order.statusSummary.isFullyPaid ? t('✓ Tamamı Ödendi') : t('Ödeme Bekleniyor')}
              </span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black font-mono tracking-tight text-[#381907]">
                ₺{order.totalAmount}
              </span>
            </div>
          </div>

          {/* Quick Batch Actions */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#754825] block">
              {t('Toplu Durum Değişikliği')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleBatchStatus('ready')}
                className="py-2.5 px-3 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 font-bold text-xs hover:bg-emerald-100 transition cursor-pointer"
              >
                {t('Hepsini Hazır Yap')}
              </button>
              <button
                onClick={() => handleBatchStatus('served')}
                className="py-2.5 px-3 rounded-xl border border-blue-300 bg-blue-50 text-blue-800 font-bold text-xs hover:bg-blue-100 transition cursor-pointer"
              >
                {t('Hepsini Servis Edildi Yap')}
              </button>
              <button
                onClick={() => handleBatchStatus('paid')}
                className="col-span-2 py-2.5 px-3 rounded-xl border border-[#D99A2B]/50 bg-[#FAF7F2] text-[#381907] font-bold text-xs hover:bg-[#F5EEDB] transition cursor-pointer"
              >
                {t('Tüm Hesabı Ödendi Olarak Kapat')}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#FDFBF7] border-t border-[#EBE3D5] flex items-center justify-between gap-2">
          {currentRole === 'Manager' && !order.items.some(i => i.status === 'paid') ? (
            <button
              onClick={handleCancel}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold transition cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              <span>{t("Siparişi İptal Et")}</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EBE3D5] bg-white text-[#381907] text-xs font-semibold hover:bg-[#FAF7F2] transition cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4 text-[#754825]" />
              <span>{t("Adisyon Yazdır")}</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl gold-btn-gradient text-[#381907] text-xs font-extrabold shadow-sm transition active:scale-95 cursor-pointer"
            >
              {t('Tamam')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
