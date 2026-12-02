import React from 'react';

interface VnaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  imageClassName?: string;
}

export const VnaLogo: React.FC<VnaLogoProps> = ({
  size = 'md',
  showText = true,
  className = '',
  imageClassName = '',
}) => {
  if (size === 'xl' && showText) {
    return (
      <div className={`inline-flex items-center justify-center rounded-2xl bg-white/95 px-4 py-2.5 shadow-sm border border-slate-200/70 select-none ${className}`}>
        <img
          src="/bills-stocks-logo.png"
          alt="Bills & Stocks — Limitless Business"
          className={`h-20 w-auto object-contain ${imageClassName}`}
        />
      </div>
    );
  }

  const iconSizes = {
    sm: 30,
    md: 36,
    lg: 44,
    xl: 56,
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
    xl: 'text-lg',
  };

  const px = iconSizes[size];

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <div
        className="shrink-0 flex items-center justify-center rounded-lg bg-white p-1 shadow-xs border border-slate-200/80"
        style={{ width: px, height: px }}
      >
        <img
          src="/bills-stocks-icon.png"
          alt="Bills & Stocks"
          className={`w-full h-full object-contain ${imageClassName}`}
        />
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-display font-extrabold tracking-tight ${textSizes[size]}`}>
            <span className="text-[#0A2E6E] dark:text-blue-400">Bills</span>
            <span className="text-[#10A34A] dark:text-emerald-400">&amp;Stocks</span>
          </span>
          <span className="text-[9px] font-semibold text-text-muted tracking-[0.16em] uppercase mt-0.5">
            LIMITLESS • BUSINESS
          </span>
        </div>
      )}
    </div>
  );
};
