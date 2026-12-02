import React from 'react';

interface LogoLoaderProps {
  message?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LogoLoader: React.FC<LogoLoaderProps> = ({
  message = 'Loading Bills & Stocks...',
  fullScreen = false,
  size = 'md',
  className = '',
}) => {
  const iconSizes = {
    sm: 'w-14 h-10',
    md: 'w-24 h-16',
    lg: 'w-32 h-20',
  };

  const wordSizes = {
    sm: 'text-sm',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div
      className={`${
        fullScreen
          ? 'min-h-[100dvh] w-full flex flex-col items-center justify-center bg-slate-50 px-4'
          : 'w-full py-12 flex flex-col items-center justify-center px-4'
      } ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex flex-col items-center gap-3.5">
        {/* Soft ambient glow */}
        <div className="absolute -inset-6 rounded-full bg-gradient-to-tr from-[#0A2E6E]/10 via-blue-400/10 to-[#0FA958]/15 blur-2xl animate-pulse pointer-events-none" />

        {/* Animated Bills & Stocks Infinity + Bars SVG */}
        <div className="relative flex items-center justify-center p-3 rounded-2xl bg-white/90 border border-slate-200/80 shadow-lg shadow-slate-900/5">
          <svg
            viewBox="0 0 140 90"
            className={`${iconSizes[size]} overflow-visible`}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Base faint track of the infinity loop */}
            <path
              d="M 42 64 C 24 64 14 52 14 38 C 14 23 26 14 40 14 C 52 14 60 22 70 36 C 80 50 88 58 100 58 C 114 58 126 48 126 33 C 126 18 114 10 98 10 C 82 10 72 22 62 36 C 53 49 48 64 42 64 Z"
              stroke="#E2E8F0"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Animated navy infinity ribbon */}
            <path
              d="M 42 64 C 24 64 14 52 14 38 C 14 23 26 14 40 14 C 52 14 60 22 70 36 C 80 50 88 58 100 58 C 114 58 126 48 126 33 C 126 18 114 10 98 10 C 82 10 72 22 62 36 C 53 49 48 64 42 64 Z"
              stroke="#0A2E6E"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="bs-loader-infinity"
            />

            {/* Rising green stock bars inside right arch */}
            <rect
              x="75"
              y="48"
              width="12"
              height="26"
              rx="3"
              fill="#0FA958"
              className="bs-loader-bar-1"
            />
            <rect
              x="93"
              y="34"
              width="12"
              height="40"
              rx="3"
              fill="#0FA958"
              className="bs-loader-bar-2"
            />
          </svg>
        </div>

        {/* Wordmark */}
        <div className="relative flex flex-col items-center text-center leading-none">
          <div className={`font-display font-extrabold tracking-tight ${wordSizes[size]}`}>
            <span className="text-[#0A2E6E]">Bills</span>
            <span className="text-[#0FA958]">&amp;Stocks</span>
          </div>
          <span className="text-[9px] font-bold text-slate-500 tracking-[0.2em] uppercase mt-1">
            LIMITLESS • BUSINESS
          </span>
        </div>

        {/* Loading status pill */}
        {message && (
          <div className="relative flex items-center gap-2 text-xs font-medium text-slate-500 mt-0.5">
            <span className="inline-flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0A2E6E] animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#0FA958] animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#0A2E6E] animate-bounce" />
            </span>
            <span>{message}</span>
          </div>
        )}
      </div>
    </div>
  );
};
