import { useTranslation } from '../../context/LanguageContext';
import React, { useState } from 'react';
import { Download, Share2, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { AltinoreLogo } from './AltinoreLogo';

export const PWAInstallButton: React.FC = () => {
  const { t } = useTranslation();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already installed in standalone mode, hide button
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="hidden sm:flex items-center gap-1.5 rounded-xl gold-btn-gradient px-3 py-1.5 text-xs font-black text-[#381907] shadow-xs hover:opacity-95 transition active:scale-95 cursor-pointer"
        aria-label={t("ALTİNÖRE Uygulamasını Yükle")}
      >
        <Download className="w-3.5 h-3.5 stroke-[2.5]" />
        <span>{t("Uygulamayı Yükle")}</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="hidden sm:flex items-center gap-1.5 rounded-xl border border-[#EBE3D5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#381907] hover:bg-[#F5EEDB] transition active:scale-95 cursor-pointer shadow-xs"
          aria-label={t("iOS Cihazına Yükle")}
        >
          <Download className="w-3.5 h-3.5 text-[#D99A2B]" />
          <span>{t("Yükle")}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-[#EBE3D5]">
              <div className="flex items-center justify-between pb-3.5 border-b border-[#EBE3D5]">
                <div className="flex items-center gap-2.5">
                  <AltinoreLogo variant="icon" />
                  <div>
                    <h3 className="text-base font-black text-[#381907] font-display">
                      ALTİNÖRE <span className="text-[#D99A2B]">{t("Uygulaması")}</span>
                    </h3>
                    <p className="text-xs text-[#754825]">{t("Ana Ekrana Ekleme Rehberi")}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-full p-1 text-[#754825] hover:text-[#381907] hover:bg-[#FAF7F2] transition"
                  aria-label={t("Kapat")}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm text-[#381907]">
                <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF7F2] border border-[#EBE3D5]">
                  <div className="p-2 rounded-xl bg-[#F5EEDB] border border-[#D99A2B]/30 text-[#D99A2B] shrink-0">
                    <Share2 className="w-4 h-4" />
                  </div>
                  <p className="text-xs leading-relaxed text-[#381907]">
                    1. Safari alt menüsündeki <strong className="text-[#381907]">{t("Paylaş")}</strong> (Share) butonuna dokunun.
                  </p>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#FAF7F2] border border-[#EBE3D5]">
                  <div className="p-2 rounded-xl bg-[#F5EEDB] border border-[#D99A2B]/30 text-[#D99A2B] shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </div>
                  <p className="text-xs leading-relaxed text-[#381907]">
                    2. Listeyi aşağı kaydırıp <strong className="text-[#381907]">{t("Ana Ekrana Ekle")}</strong> seçeneğini seçin.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-2xl gold-btn-gradient py-3 text-sm font-black text-[#381907] hover:opacity-95 transition cursor-pointer shadow-xs"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
