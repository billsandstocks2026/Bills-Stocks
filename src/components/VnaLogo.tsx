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
}) => {
  const iconSizes = {
    sm: 28,
    md: 36,
    lg: 44,
    xl: 60,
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
      {/* Modern Bills & Stocks Vector Emblem */}
      <div
        className="shrink-0 flex items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-subtle border border-blue-500/20"
        style={{ width: px, height: px }}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-3/5 h-3/5"
        >
          {/* Bill / Invoice */}
          <path
            d="M6 5C6 3.89543 6.89543 3 8 3H18L24 9V27C24 28.1046 23.1046 29 22 29H8C6.89543 29 6 28.1046 6 27V5Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M18 3V9H24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Stock Growth / Inventory Bars */}
          <rect x="9" y="19" width="2" height="6" rx="1" fill="currentColor" />
          <rect x="13" y="15" width="2" height="10" rx="1" fill="currentColor" />
          <rect x="17" y="12" width="2" height="13" rx="1" fill="#93C5FD" />
          <path
            d="M9 16L13.5 12L17.5 10L21 7"
            stroke="#BFDBFE"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-black tracking-tight text-text ${textSizes[size]}`}>
              BILLS & STOCKS
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold text-accent tracking-widest mt-0.5">
            Billing & Inventory
          </span>
        </div>
      )}
    </div>
  );
};

// Export semantic alias
export const BillsStocksLogo = VnaLogo;
export default VnaLogo;
