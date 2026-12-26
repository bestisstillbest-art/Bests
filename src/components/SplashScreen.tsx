import React, { useEffect, useState } from 'react';
import type { Language } from '../types/wheel';

interface SplashScreenProps {
  lang: Language;
  reducedMotion: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ lang, reducedMotion }) => {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeDelay = reducedMotion ? 120 : 480;
    const hideDelay = reducedMotion ? 180 : 780;

    const t1 = window.setTimeout(() => setFading(true), fadeDelay);
    const t2 = window.setTimeout(() => setVisible(false), hideDelay);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reducedMotion]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#07090f] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center gap-4">
        <div className="relative">
          <div className="absolute -inset-4 rounded-full bg-amber-500/20 blur-2xl" />
          <img
            src="/pwa-192x192.png"
            alt="Bests"
            className="relative h-20 w-20 rounded-3xl border border-amber-300/30 shadow-2xl"
          />
        </div>
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Bests</h1>
          <p className="text-xs font-medium text-slate-400">
            {lang === 'ar' ? 'استوديو عجلة الحظ الذكي' : 'Smart Spin Wheel Studio'}
          </p>
        </div>
      </div>
    </div>
  );
};
