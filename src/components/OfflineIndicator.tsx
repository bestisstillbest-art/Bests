import React from 'react';
import { WifiOff } from 'lucide-react';
import type { Language } from '../types/wheel';
import { useOnlineStatus } from '../hooks/usePWAInstall';

interface OfflineIndicatorProps {
  lang: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      className="fixed bottom-16 start-4 z-50 flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-500/95 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xl backdrop-blur-md lg:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — يتم استخدام البيانات المحفوظة محلياً.'
          : 'Offline mode — using locally cached wheels.'}
      </span>
    </div>
  );
};
