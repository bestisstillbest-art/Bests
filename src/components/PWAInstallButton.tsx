import React, { useState } from 'react';
import { CheckCircle2, Download, Laptop, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import type { Language } from '../types/wheel';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'header' | 'card' | 'menu';
  accentColor?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'header',
  accentColor = '#F59E0B',
}) => {
  const { isInstallable, isInstalled, isIOS, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const ar = lang === 'ar';

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  if (isInstalled && variant === 'header') {
    return null;
  }

  return (
    <>
      {variant === 'header' && (
        <button
          type="button"
          onClick={handleAction}
          data-testid="header-install-btn"
          aria-label={ar ? 'تثبيت Bests' : 'Install Bests'}
          className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 sm:px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
          <span className="hidden md:inline">{ar ? 'تثبيت Bests' : 'Install Bests'}</span>
        </button>
      )}

      {variant === 'menu' && !isInstalled && (
        <button
          type="button"
          onClick={handleAction}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/12 px-3 py-2.5 text-xs font-bold text-amber-200"
        >
          <Download className="h-4 w-4" />
          <span>{ar ? 'تثبيت تطبيق Bests' : 'Install Bests App'}</span>
        </button>
      )}

      {variant === 'card' && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <img
              src="/pwa-192x192.png"
              alt="Bests"
              className="h-12 w-12 rounded-2xl border border-white/15 shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">
                  {ar ? 'تثبيت تطبيق Bests المستقل' : 'Install Bests Standalone App'}
                </h3>
                {isInstalled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    {ar ? 'مثبّت' : 'Installed'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {ar
                  ? 'يعمل كتطبيق مستقل على Android وiPhone وiPad وWindows وmacOS مع حفظ محلي ودعم العمل دون إنترنت.'
                  : 'Runs standalone on Android, iPhone, iPad, Windows, and macOS with local IndexedDB storage and offline support.'}
              </p>
            </div>
          </div>

          {!isInstalled && (
            <button
              type="button"
              onClick={handleAction}
              data-testid="settings-install-btn"
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.02] whitespace-nowrap"
              style={{ backgroundColor: accentColor }}
            >
              <Download className="h-4 w-4" />
              <span>
                {isInstallable
                  ? ar
                    ? 'تثبيت الآن'
                    : 'Install Now'
                  : isIOS
                    ? ar
                      ? 'طريقة التثبيت على iOS'
                      : 'How to Install on iOS'
                    : ar
                      ? 'عرض خطوات التثبيت'
                      : 'Install Instructions'}
              </span>
            </button>
          )}
        </div>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          data-testid="install-guide-modal"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="glass-panel w-full max-w-md rounded-3xl border border-white/15 bg-[#0b101d] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Bests"
                  className="h-11 w-11 rounded-2xl border border-white/15"
                />
                <div>
                  <h2 className="text-lg font-extrabold text-white">
                    {ar ? 'تثبيت تطبيق Bests' : 'Install Bests App'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {ar ? 'وضع مستقل (Standalone) + دعم دون إنترنت' : 'Standalone Mode + Offline Ready'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={ar ? 'إغلاق' : 'Close'}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4 space-y-2.5 text-sm text-slate-100">
                <div className="flex items-center gap-2 font-bold text-amber-200">
                  <Smartphone className="h-4 w-4" />
                  <span>{ar ? 'خطوات التثبيت على iPhone و iPad' : 'iPhone & iPad (Safari)'}</span>
                </div>
                <ol className="space-y-2 text-xs text-slate-200 list-decimal list-inside leading-relaxed">
                  <li>
                    {ar
                      ? 'افتح التطبيق في متصفح Safari.'
                      : 'Open this app in Safari.'}
                  </li>
                  <li className="inline-flex flex-wrap items-center gap-1">
                    <span>{ar ? 'اضغط على زر المشاركة' : 'Tap the Share button'}</span>
                    <Share className="h-3.5 w-3.5 text-amber-300 inline" />
                    <span>{ar ? '(Share) في شريط المتصفح.' : 'in the Safari toolbar.'}</span>
                  </li>
                  <li className="inline-flex flex-wrap items-center gap-1">
                    <span>{ar ? 'اختر' : 'Scroll down and tap'}</span>
                    <PlusSquare className="h-3.5 w-3.5 text-amber-300 inline" />
                    <strong>{ar ? 'إضافة إلى الشاشة الرئيسية (Add to Home Screen)' : 'Add to Home Screen'}</strong>
                    <span>{ar ? 'ثم اضغط إضافة.' : 'then tap Add.'}</span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-200">
                <div
                  className={`rounded-2xl border p-3.5 space-y-1.5 ${
                    platform === 'android'
                      ? 'border-amber-400/35 bg-amber-400/10'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Smartphone className="h-4 w-4 text-amber-300" />
                    <span>Android (Chrome / Edge)</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {ar
                      ? 'اضغط قائمة المتصفح (⋮) ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
                      : 'Open the browser menu (⋮) and choose “Install app” or “Add to Home screen”.'}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Smartphone className="h-4 w-4 text-sky-300" />
                    <span>iPhone & iPad (Safari)</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {ar
                      ? 'افتح الرابط عبر Safari ← اضغط Share (المشاركة) ← Add to Home Screen (إضافة إلى الشاشة الرئيسية).'
                      : 'Open in Safari → tap Share → tap Add to Home Screen.'}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-3.5 space-y-1.5 ${
                    platform === 'windows' || platform === 'macos'
                      ? 'border-amber-400/35 bg-amber-400/10'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Laptop className="h-4 w-4 text-emerald-300" />
                    <span>Windows & macOS</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {ar
                      ? 'في Chrome أو Edge اضغط أيقونة التثبيت في شريط العنوان. في Safari على macOS اختر File ← Add to Dock.'
                      : 'In Chrome or Edge click the install icon in the address bar. In Safari on macOS choose File → Add to Dock.'}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-white/12 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition-colors"
            >
              {ar ? 'حسناً، فهمت' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
