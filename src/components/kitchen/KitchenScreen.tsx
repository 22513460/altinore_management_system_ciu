import { useTranslation } from '../../context/LanguageContext';
import React, { useState, useMemo } from 'react';
import {
  ChefHat,
  CheckCircle2,
  Flame,
  ArrowRight,
  RotateCcw,
  Volume2,
  VolumeX,
  FileText,
  Timer,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { extractKitchenItems } from '../../utils/orderCalculations';
import { OrderItemStatus } from '../../types/database';
import { getTableLabel } from '../../utils/tableMapping';

export const KitchenScreen: React.FC = () => {
  const { t } = useTranslation();
  const { orders, updateItemStatus, showToast } = useRestaurant();
  const [activeKitchenTab, setActiveKitchenTab] = useState<'pending' | 'ready' | 'served'>('pending');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Group items by status
  const { pendingItems, readyItems, servedItems } = useMemo(
    () => extractKitchenItems(orders),
    [orders]
  );

  const handleBumpStatus = async (
    orderCode: string,
    orderMenuId: string,
    currentStatus: OrderItemStatus,
    targetStatus: OrderItemStatus
  ) => {
    await updateItemStatus(orderCode, orderMenuId, targetStatus);
  };

  const currentList =
    activeKitchenTab === 'pending'
      ? pendingItems
      : activeKitchenTab === 'ready'
      ? readyItems
      : servedItems;

  return (
    <div className="pb-28 pt-4 px-4 sm:px-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#F5EEDB] border border-[#D99A2B]/40 text-[#5A2E0B] shadow-xs">
              <ChefHat className="w-5 h-5 text-[#D99A2B]" />
            </span>
            <div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#381907] font-display">
                {t('Mutfak Ekranı (KDS)')}
              </h2>
              <p className="text-xs text-[#754825]">
                {t('Canlı mutfak hazırlık hattı ve servis koordinasyonu')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              showToast(soundEnabled ? t('Mutfak zili sessize alındı') : t('Mutfak zili aktif'), 'info');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer shadow-xs ${
              soundEnabled
                ? 'bg-white border-[#EBE3D5] text-[#381907] hover:bg-[#FAF7F2]'
                : 'bg-[#FAF7F2] border-[#EBE3D5] text-slate-400'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#D99A2B]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? t('Zil Açık') : t('Sessiz')}</span>
          </button>
        </div>
      </div>

      {/* Large Touch Tab Switchers for Cooks / Mobile / Tablet */}
      <div className="grid grid-cols-3 gap-2 p-1.5 bg-[#F5EEDB] rounded-2xl border border-[#EBE3D5] shadow-xs">
        <button
          onClick={() => setActiveKitchenTab('pending')}
          className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
            activeKitchenTab === 'pending'
              ? 'bg-white text-[#381907] border border-[#D99A2B]/50 shadow-sm'
              : 'text-[#754825] hover:text-[#381907]'
          }`}
        >
          <Flame className="w-4 h-4 text-[#D99A2B] shrink-0" />
          <span>{t("Hazırlanacak")}</span>
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#D99A2B] text-[#381907] font-mono font-black">
            {pendingItems.length}
          </span>
        </button>

        <button
          onClick={() => setActiveKitchenTab('ready')}
          className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
            activeKitchenTab === 'ready'
              ? 'bg-white text-emerald-800 border border-emerald-400 shadow-sm'
              : 'text-[#754825] hover:text-[#381907]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{t("Hazır")}</span>
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-600 text-white font-mono font-bold">
            {readyItems.length}
          </span>
        </button>

        <button
          onClick={() => setActiveKitchenTab('served')}
          className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
            activeKitchenTab === 'served'
              ? 'bg-white text-blue-800 border border-blue-400 shadow-sm'
              : 'text-[#754825] hover:text-[#381907]'
          }`}
        >
          <Timer className="w-4 h-4 text-blue-600 shrink-0" />
          <span>{t("Servis Edildi")}</span>
          <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-600 text-white font-mono font-bold">
            {servedItems.length}
          </span>
        </button>
      </div>

      {/* Items Grid */}
      {currentList.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl bg-white border border-dashed border-[#EBE3D5] space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#EBE3D5] text-[#D99A2B] flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#381907] font-display">
            {activeKitchenTab === 'pending'
              ? t('Tüm siparişler hazırlandı! Mutfak hattı temiz.')
              : activeKitchenTab === 'ready'
              ? t('Servis bekleyen sipariş bulunmuyor.')
              : t('Bu oturumda henüz servis edilen ürün kaydedilmedi.')}
          </h3>
          <p className="text-xs text-[#754825] max-w-sm mx-auto">
            {activeKitchenTab === 'pending'
              ? t('Masalardan yeni sipariş girildiğinde anında bu ekrana yansır.')
              : t('Yukarıdaki sekmelerden diğer aşamaları kontrol edebilirsiniz.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentList.map((item, idx) => {
            const urgencyBorder =
              item.urgency === 'urgent'
                ? 'border-rose-300 bg-rose-50/40 ring-1 ring-rose-200'
                : item.urgency === 'warning'
                ? 'border-amber-300 bg-amber-50/40 ring-1 ring-amber-200'
                : 'border-[#EBE3D5] bg-white';

            return (
              <div
                key={item.order_menu_id}
                className={`p-5 rounded-3xl shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 border ${urgencyBorder}`}
              >
                {/* Top Row: Table & Elapsed Time */}
                <div className="flex items-start justify-between gap-2 border-b border-[#EBE3D5] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-xl text-xs font-bold bg-[#F5EEDB] border border-[#D99A2B]/30 text-[#5A2E0B] font-mono shadow-xs">
                        {getTableLabel(item.table_number)}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#754825]">
                        {item.order_code}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#754825] mt-1 block font-medium">
                      {t('Garson')}: {item.staff_name}
                    </span>
                  </div>

                  <div className="flex flex-col items-end">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono flex items-center gap-1 ${
                        item.urgency === 'urgent'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : item.urgency === 'warning'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-[#FAF7F2] text-[#381907] border border-[#EBE3D5]'
                      }`}
                    >
                      <Timer className="w-3 h-3" />
                      {item.elapsedMinutes} {t('dk önce')}
                    </span>
                  </div>
                </div>

                {/* Main Item Info */}
                <div className="space-y-2">
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-black text-[#D99A2B] font-mono leading-none">
                      {item.quantity}x
                    </span>
                    <h3 className="text-lg font-black text-[#381907] leading-snug">
                      {item.menu_item}
                    </h3>
                    {item.is_complimentary && <span className="rounded-md bg-emerald-100 px-2 py-1 text-[10px] font-black text-emerald-900 border border-emerald-400">{t('İkram')}</span>}
                    {item.is_custom && <span className="rounded-md bg-amber-200 px-2 py-1 text-[10px] font-black text-amber-950 border border-amber-500">{t('Özel Ürün')}</span>}
                  </div>

                  {item.note && (
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] text-[#381907] text-xs font-medium flex items-start gap-2">
                      <FileText className="w-3.5 h-3.5 text-[#D99A2B] mt-0.5 shrink-0" />
                      <span className="leading-relaxed">{item.note}</span>
                    </div>
                  )}
                </div>

                {/* Large Action Buttons */}
                <div className="pt-2">
                  {activeKitchenTab === 'pending' && (
                    <button
                      onClick={() =>
                        handleBumpStatus(item.order_code, item.order_menu_id, 'pending', 'ready')
                      }
                      className="w-full py-3.5 px-4 rounded-2xl gold-btn-gradient text-[#381907] font-black text-sm flex items-center justify-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                      <span>{t("Hazır Olarak İşaretle")}</span>
                    </button>
                  )}

                  {activeKitchenTab === 'ready' && (
                    <div className="grid grid-cols-4 gap-2">
                      <button
                        onClick={() =>
                          handleBumpStatus(item.order_code, item.order_menu_id, 'ready', 'pending')
                        }
                        className="py-3 px-2 rounded-2xl bg-[#FAF7F2] hover:bg-[#F5EEDB] text-[#754825] border border-[#EBE3D5] font-bold text-xs flex items-center justify-center transition cursor-pointer shadow-xs"
                        title={t("Ocağa geri al")}
                      >
                        <RotateCcw className="w-4 h-4 text-[#754825]" />
                      </button>
                      <button
                        onClick={() =>
                          handleBumpStatus(item.order_code, item.order_menu_id, 'ready', 'served')
                        }
                        className="col-span-3 py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                        <span>{t("Masaya Servis Edildi")}</span>
                      </button>
                    </div>
                  )}

                  {activeKitchenTab === 'served' && (
                    <div className="flex items-center justify-between text-xs text-[#754825] px-1">
                      <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {t('Masaya servis tamamlandı')}
                      </span>
                      <button
                        onClick={() =>
                          handleBumpStatus(item.order_code, item.order_menu_id, 'served', 'ready')
                        }
                        className="text-xs text-[#D99A2B] hover:text-[#C6871F] flex items-center gap-1 font-bold cursor-pointer transition"
                      >
                        <RotateCcw className="w-3 h-3" /> {t('Geri Al')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
