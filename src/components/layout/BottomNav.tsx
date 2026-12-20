import { useTranslation } from '../../context/LanguageContext';
import React from 'react';
import { ClipboardList, PlusCircle, ChefHat, CalendarCheck, ChartColumnIncreasing, Package } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { getOrderArchiveStatus } from '../../utils/orderCalculations';

export const BottomNav: React.FC = () => {
  const { t } = useTranslation();
  const { activeTab, setActiveTab, orders } = useRestaurant();

  // Calculate kitchen pending items
  const pendingKitchenCount = orders.reduce(
    (acc, o) => acc + o.items.filter((i) => i.status === 'pending').reduce((a, b) => a + b.quantity, 0),
    0
  );

  const activeOrdersCount = orders.filter((o) => getOrderArchiveStatus(o) === 'active').length;

  return (
    <nav
      className="xl:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EBE3D5] px-2 py-1.5 shadow-[0_-4px_20px_rgba(56,25,7,0.06)]"
      aria-label={t("Mobil Alt Navigasyon")}
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {/* Orders Tab */}
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all duration-200 cursor-pointer ${
            activeTab === 'orders'
              ? 'text-[#381907] font-extrabold scale-105'
              : 'text-[#8C5325]/70 hover:text-[#381907]'
          }`}
          aria-label={t("Siparişler Sekmesi")}
        >
          <div className="relative">
            <ClipboardList className={`w-5 h-5 ${activeTab === 'orders' ? 'stroke-[2.5] text-[#D99A2B]' : 'stroke-2'}`} />
            {activeOrdersCount > 0 && (
              <span className="absolute -top-1 -right-2 px-1.5 py-0.2 min-w-[16px] text-center rounded-full text-[9px] font-bold bg-[#D99A2B] text-[#381907]">
                {activeOrdersCount}
              </span>
            )}
          </div>
          <span className="text-[11px] mt-1 tracking-tight font-display">{t("Siparişler")}</span>
        </button>

        {/* New Order Tab (Prominent central gold action) */}
        <button
          onClick={() => setActiveTab('new-order')}
          className={`flex-1 flex flex-col items-center justify-center py-1 px-2 rounded-2xl transition-all duration-200 cursor-pointer ${
            activeTab === 'new-order'
              ? 'text-[#381907] font-extrabold'
              : 'text-[#8C5325]/80 hover:text-[#381907]'
          }`}
          aria-label={t("Yeni Sipariş Sekmesi")}
        >
          <div
            className={`p-1.5 rounded-full transition-all ${
              activeTab === 'new-order'
                ? 'gold-btn-gradient scale-110 shadow-md ring-2 ring-[#D99A2B]/40'
                : 'bg-[#FAF7F2] text-[#D99A2B] border border-[#EBE3D5] hover:bg-[#F5EEDB]'
            }`}
          >
            <PlusCircle className="w-5 h-5 stroke-[2.4]" />
          </div>
          <span className="text-[11px] mt-0.5 tracking-tight font-display font-bold">{t("Yeni Sipariş")}</span>
        </button>

        {/* Kitchen Tab */}
        <button
          onClick={() => setActiveTab('kitchen')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all duration-200 cursor-pointer ${
            activeTab === 'kitchen'
              ? 'text-[#381907] font-extrabold scale-105'
              : 'text-[#8C5325]/70 hover:text-[#381907]'
          }`}
          aria-label={t("Mutfak Sekmesi")}
        >
          <div className="relative">
            <ChefHat className={`w-5 h-5 ${activeTab === 'kitchen' ? 'stroke-[2.5] text-[#D99A2B]' : 'stroke-2'}`} />
            {pendingKitchenCount > 0 && (
              <span className="absolute -top-1 -right-2 px-1.5 py-0.2 min-w-[16px] text-center rounded-full text-[9px] font-bold bg-[#D99A2B] text-[#381907] animate-pulse">
                {pendingKitchenCount}
              </span>
            )}
          </div>
          <span className="text-[11px] mt-1 tracking-tight font-display">{t("Mutfak")}</span>
        </button>

        {/* Reservations Tab */}
        <button
          onClick={() => setActiveTab('reservations')}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl transition-all duration-200 cursor-pointer ${
            activeTab === 'reservations'
              ? 'text-[#381907] font-extrabold scale-105'
              : 'text-[#8C5325]/70 hover:text-[#381907]'
          }`}
          aria-label={t("Rezervasyon Sekmesi")}
        >
          <div className="relative">
            <CalendarCheck className={`w-5 h-5 ${activeTab === 'reservations' ? 'stroke-[2.5] text-[#D99A2B]' : 'stroke-2'}`} />
          </div>
          <span className="text-[11px] mt-1 tracking-tight font-display">{t("Rezervasyon")}</span>
        </button>
        <button onClick={() => setActiveTab('statistics')} className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[10px] ${activeTab === 'statistics' ? 'text-[#381907] font-extrabold' : 'text-[#8C5325]/70'}`}><ChartColumnIncreasing className="w-5 h-5" /><span className="mt-1">{t("İstatistik")}</span></button>
        <button onClick={() => setActiveTab('stock')} className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] ${activeTab === 'stock' ? 'text-[#381907] font-extrabold' : 'text-[#8C5325]/70'}`}><Package className="w-5 h-5" /><span className="mt-1">Stok</span></button>
      </div>
    </nav>
  );
};
