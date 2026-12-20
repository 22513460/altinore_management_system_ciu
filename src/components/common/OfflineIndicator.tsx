import { useTranslation } from '../../context/LanguageContext';
import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const { t } = useTranslation();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 md:left-auto md:right-6 md:bottom-6 z-50 flex items-center gap-2.5 rounded-2xl bg-[#F5EEDB] border border-[#D99A2B]/40 px-4 py-3 text-xs font-bold text-[#381907] shadow-lg animate-in slide-in-from-bottom"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#D99A2B] animate-pulse" />
      <span>{t("Çevrimdışı Mod — İşlemler yerel belleğe kaydedilir ve bağlantı gelince senkronize edilir.")}</span>
    </div>
  );
};
