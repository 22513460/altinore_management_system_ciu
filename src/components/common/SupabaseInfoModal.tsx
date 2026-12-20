import { useTranslation } from '../../context/LanguageContext';
import React from 'react';
import { Database, CheckCircle, X, Shield, RefreshCw } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

declare const __APP_VERSION__: string;
declare const __APP_BRANCH__: string;
declare const __APP_COMMIT__: string;
declare const __APP_BUILD_TIME__: string;

export const SupabaseInfoModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const { isSupabaseMode, resetToSampleData } = useRestaurant();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-[#EBE3D5] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#EBE3D5] bg-[#FDFBF7]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F5EEDB] border border-[#D99A2B]/40 text-[#5A2E0B] flex items-center justify-center shadow-xs">
              <Database className="w-5 h-5 text-[#D99A2B]" />
            </div>
            <div>
              <h3 className="font-black text-[#381907] text-base font-display">
                Veritabanı & <span className="text-[#D99A2B]">{t("Supabase Durumu")}</span>
              </h3>
              <p className="text-xs text-[#754825]">{t("PostgreSQL Şeması & Sistem Mimarisi")}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[#FAF7F2] text-[#754825] hover:text-[#381907] transition"
            aria-label={t("Kapat")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto text-sm text-[#381907]">
          {/* Status badge */}
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3 ${
              isSupabaseMode
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-[#F5EEDB] border-[#D99A2B]/40 text-[#5A2E0B]'
            }`}
          >
            <div className="p-1 rounded-full bg-emerald-100 text-emerald-700 mt-0.5 border border-emerald-300">
              <CheckCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="font-black text-sm text-[#381907]">
                {t(isSupabaseMode ? 'Canlı Supabase PostgreSQL Bağlantısı Aktif' : 'Yerel / Çevrimdışı Mod')}
              </div>
              <p className="text-xs text-[#754825] mt-1 leading-relaxed">
                {isSupabaseMode
                  ? t('Uygulama doğrudan Supabase PostgreSQL tablolarınızdan gerçek zamanlı okuma ve yazma yapmaktadır.')
                  : 'Örnek veriler ve yerel depolama ile tam işlevsel çalışıyor.'}
              </p>
            </div>
          </div>

          {/* Version metadata is generated from the running build, not hardcoded. */}
          <div className="rounded-2xl border border-[#D99A2B]/40 bg-[#FAF7F2] p-4 text-xs text-[#381907] space-y-2">
            <h4 className="font-black">{t('Uygulama Sürümü')}</h4>
            <div className="flex justify-between gap-2"><span>{t('Sürüm')}</span><strong className="font-mono">v{__APP_VERSION__}</strong></div>
            <div className="flex justify-between gap-2"><span>{t('Git Dalı')}</span><strong className="font-mono break-all text-right">{__APP_BRANCH__}</strong></div>
            <div className="flex justify-between gap-2"><span>{t('Commit')}</span><strong className="font-mono">{__APP_COMMIT__}</strong></div>
            <div className="flex justify-between gap-2"><span>{t('Derleme Zamanı')}</span><strong className="font-mono text-right">{new Date(__APP_BUILD_TIME__).toLocaleString()}</strong></div>
            <p className="text-[11px] text-[#754825]">{t('Bu bilgiler çalışan uygulama derlemesine aittir.')}</p>
          </div>

          {/* Tables overview */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#754825] mb-2 font-mono">
              {t('Aktif Tablo Şeması')}
            </h4>
            <div className="grid grid-cols-1 gap-2 text-xs font-mono">
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] flex flex-col">
                <span className="font-bold text-[#381907]">orders</span>
                <span className="text-[#754825] text-[11px] mt-0.5">
                  (order_code [Seq PK], table_number, order_time, note, staff_name, reservation_code)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] flex flex-col">
                <span className="font-bold text-[#381907]">order_menu</span>
                <span className="text-[#754825] text-[11px] mt-0.5">
                  (order_code [PK], menu_item [PK], quantity, order_time, status)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] flex flex-col">
                <span className="font-bold text-[#381907]">menu</span>
                <span className="text-[#754825] text-[11px] mt-0.5">(itemid [PK], item, fiyat)</span>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] flex flex-col">
                <span className="font-bold text-[#381907]">reservations</span>
                <span className="text-[#754825] text-[11px] mt-0.5">
                  (reservation_code [PK], customer_name, phone, reservation_time, table_number)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EBE3D5] flex flex-col">
                <span className="font-bold text-[#381907]">staff</span>
                <span className="text-[#754825] text-[11px] mt-0.5">(staff_name, role)</span>
              </div>
            </div>
          </div>

          {/* Important rules check */}
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EBE3D5] text-xs text-[#381907] space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-[#381907]">
              <Shield className="w-3.5 h-3.5 text-[#D99A2B]" />
              <span>{t("Veritabanı Entegrasyon Uyumluluğu")}</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[#754825] text-[11px]">
              <li>{t("Kısa masa kodları (m1-m14, TW) eksiksiz doğrulanır ve gönderilir.")}</li>
              <li>{t("order_menu için (order_code, menu_item) bileşik birincil anahtarı korunur.")}</li>
              <li>{t("Otomatik artan sequence ile üretilen order_code yapısı korunur.")}</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EBE3D5] bg-[#FDFBF7] flex items-center justify-between">
          <button
            onClick={() => {
              resetToSampleData();
              onClose();
            }}
            className="flex items-center gap-1.5 text-xs text-[#754825] hover:text-[#381907] transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#D99A2B]" />
            <span>{t("Örnek Verileri Yenile")}</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl gold-btn-gradient text-[#381907] text-xs font-black shadow-xs cursor-pointer transition active:scale-95"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
