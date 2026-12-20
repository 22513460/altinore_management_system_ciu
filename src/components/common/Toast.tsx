import { useTranslation } from '../../context/LanguageContext';
import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

export const Toast: React.FC = () => {
  const { t } = useTranslation();
  const { toast, dismissToast } = useRestaurant();

  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />,
    info: <Info className="w-5 h-5 text-[#D99A2B] shrink-0" />,
  };

  const borders = {
    success: 'border-emerald-300 bg-white/95 text-emerald-950 shadow-emerald-900/10',
    error: 'border-rose-300 bg-white/95 text-rose-950 shadow-rose-900/10',
    info: 'border-[#D99A2B]/40 bg-white/95 text-[#381907] shadow-stone-900/10',
  };

  return (
    <div className="fixed top-4 left-4 right-4 md:left-auto md:right-6 md:top-6 z-50 flex justify-center pointer-events-none">
      <div
        className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-2xl shadow-xl border backdrop-blur-md transition-all duration-300 max-w-md w-full ${borders[toast.type]}`}
        role="alert"
      >
        {icons[toast.type]}
        <div className="flex-1 text-xs sm:text-sm font-bold leading-snug">{toast.message}</div>
        <button
          onClick={dismissToast}
          className="p-1 rounded-lg hover:bg-[#FAF7F2] text-[#754825] hover:text-[#381907] transition"
          aria-label={t("Bildirimi Kapat")}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
