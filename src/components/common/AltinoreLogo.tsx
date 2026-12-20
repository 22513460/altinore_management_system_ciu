import React, { useState } from 'react';

interface AltinoreLogoProps {
  variant?: 'header' | 'badge' | 'full' | 'icon';
  className?: string;
  showSubtitle?: boolean;
}

export const AltinoreLogo: React.FC<AltinoreLogoProps> = ({
  variant = 'header',
  className = '',
  showSubtitle = true,
}) => {
  const [imgError, setImgError] = useState(false);

  // Icon / compact variant for avatars or tabs
  if (variant === 'icon') {
    return (
      <div className={`relative inline-flex items-center justify-center ${className}`}>
        <div className="w-10 h-10 flex items-center justify-center overflow-hidden shrink-0">
          {!imgError ? (
            <img
              src="/altinore-circular-logo.png"
              alt="ALTİNÖRE"
              className="w-full h-full object-contain select-none"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="font-display font-extrabold text-[#D99A2B] text-sm tracking-widest">
              AÖ
            </span>
          )}
        </div>
      </div>
    );
  }

  // Header variant (Horizontal layout: circular logo on left, ALTİNÖRE on right, subtitle directly underneath)
  if (variant === 'header') {
    return (
      <div className={`flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 sm:flex-none ${className}`}>
        {/* Complete Circular Logo on the Left */}
        <div className="h-8 w-8 min-[390px]:h-10 min-[390px]:w-10 sm:h-11 sm:w-11 flex items-center justify-center shrink-0">
          {!imgError ? (
            <img
              src="/altinore-circular-logo.png"
              alt="ALTİNÖRE Logo"
              className="w-full h-full object-contain select-none"
              onError={() => setImgError(true)}
              loading="eager"
            />
          ) : (
            <div className="w-10 h-10 rounded-full border border-[#D99A2B]/40 bg-[#F5EEDB] flex items-center justify-center text-[#5A2E0B] font-bold text-xs">
              AÖ
            </div>
          )}
        </div>

        {/* Brand Text on the Right */}
        <div className="flex flex-col justify-center min-w-0">
          <div className="flex items-center">
            <span className="font-display font-black text-[12px] min-[390px]:text-sm sm:text-lg tracking-tight sm:tracking-wider text-[#381907] leading-none uppercase">
              ALTİNÖRE
            </span>
          </div>
          {showSubtitle && (
            <span className="hidden min-[390px]:block text-[9px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.2em] font-semibold text-[#754825] uppercase mt-1 leading-none">
              Restaurant POS
            </span>
          )}
        </div>
      </div>
    );
  }

  // Full / Modal display
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center mb-2 overflow-hidden">
        <img
          src="/altinore-circular-logo.png"
          alt="ALTİNÖRE"
          className="w-full h-full object-contain select-none"
        />
      </div>
      <span className="font-display font-black text-lg sm:text-xl tracking-wider text-[#381907] leading-none uppercase">
        ALTİNÖRE
      </span>
      {showSubtitle && (
        <span className="text-[11px] tracking-[0.2em] font-semibold text-[#754825] uppercase mt-1 leading-none">
          Restaurant POS
        </span>
      )}
    </div>
  );
};
