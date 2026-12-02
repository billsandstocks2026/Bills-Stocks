import React, { createContext, useContext, useEffect, useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface InstallContextValue {
  isStandalone: boolean;
  isIos: boolean;
  hasNativePrompt: boolean;
  triggerInstall: () => Promise<void>;
}

const InstallContext = createContext<InstallContextValue>({
  isStandalone: false,
  isIos: false,
  hasNativePrompt: false,
  triggerInstall: async () => {},
});

export function useInstallApp() {
  return useContext(InstallContext);
}

export const InstallPromptProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(() => sessionStorage.getItem('bs_install_dismissed') === '1');
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const mobile = ios || /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    setIsIos(ios);
    setIsMobile(mobile);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuideModal(true);
  };

  const dismissBanner = () => {
    sessionStorage.setItem('bs_install_dismissed', '1');
    setBannerDismissed(true);
  };

  const showFloatingBanner = !isStandalone && !bannerDismissed && (Boolean(deferredPrompt) || isMobile);

  return (
    <InstallContext.Provider
      value={{
        isStandalone,
        isIos,
        hasNativePrompt: Boolean(deferredPrompt),
        triggerInstall,
      }}
    >
      {children}

      {/* Mobile / PWA Floating Install Prompt */}
      {showFloatingBanner && (
        <div className="fixed bottom-4 inset-x-3 sm:left-auto sm:right-5 sm:w-96 z-50 rounded-2xl bg-white border border-slate-200 shadow-2xl p-3.5 flex items-center justify-between gap-3 animate-fade-up">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Bills & Stocks"
              className="w-11 h-11 rounded-xl border border-slate-200 shrink-0 object-contain bg-white p-0.5"
            />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-slate-900 truncate">Install Bills &amp; Stocks App</div>
              <div className="text-[11px] text-slate-500 truncate">
                {deferredPrompt ? 'Fast offline POS & instant access' : 'Add to your home screen'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={triggerInstall}
              className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm"
            >
              <Download size={13} />
              <span>Install</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              aria-label="Dismiss install prompt"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Manual Install Guide Modal (for iOS Safari or browsers without native prompt) */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-2xl animate-fade-up text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <Smartphone size={18} className="text-blue-600" />
                <h3 className="font-display font-extrabold text-base">Install Bills &amp; Stocks App</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {isIos ? (
              <ol className="space-y-3 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center shrink-0">1</span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1">Share <Share size={13} className="text-blue-600" /></strong> button at the bottom of Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center shrink-0">2</span>
                  <span>
                    Scroll down and tap <strong className="inline-flex items-center gap-1"><PlusSquare size={13} className="text-blue-600" /> Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center shrink-0">1</span>
                  <span>Open your browser menu (<strong>⋮</strong> in Chrome or Edge).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center shrink-0">2</span>
                  <span>Tap <strong>Install App</strong> or <strong>Add to Home screen</strong>.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </InstallContext.Provider>
  );
};

export const InstallAppButton: React.FC<{ className?: string; compact?: boolean }> = ({
  className = '',
  compact = false,
}) => {
  const { isStandalone, triggerInstall } = useInstallApp();
  if (isStandalone) return null;

  return (
    <button
      type="button"
      onClick={triggerInstall}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold transition-colors ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
      } ${className}`}
      title="Install Bills & Stocks App"
    >
      <Download size={14} />
      <span>Install App</span>
    </button>
  );
};
