import React, { useRef } from 'react';
import { Download, Globe, History, RotateCcw, Upload, User } from 'lucide-react';
import type { AppSettings, WheelData } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { downloadTextFile } from '../../utils/storage';
import { PWAInstallButton } from '../PWAInstallButton';

interface SettingsViewProps {
  appSettings: AppSettings;
  wheels: WheelData[];
  hasBackup: boolean;
  onUpdateAppSettings: (patch: Partial<AppSettings>) => void;
  onRestoreBackup: () => void;
  onImportAll: (wheels: WheelData[], settings?: AppSettings) => void;
  onResetFactory: () => void;
  onOpenAccount?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  appSettings,
  wheels,
  hasBackup,
  onUpdateAppSettings,
  onRestoreBackup,
  onImportAll,
  onResetFactory,
  onOpenAccount,
}) => {
  const t = getT(appSettings.language);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleExportAll = () => {
    downloadTextFile(
      'orbit-spin-workspace.json',
      JSON.stringify({ wheels, appSettings, exportedAt: Date.now() }, null, 2),
      'application/json'
    );
  };

  const handleImportAll = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.wheels) && parsed.wheels.length > 0) {
        onImportAll(parsed.wheels, parsed.appSettings);
      }
    } catch {
      // ignore invalid JSON
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.settingsView.title}</h1>
        <p className="text-sm text-slate-400">{t.settingsView.subtitle}</p>
      </div>

      {/* Language & Direction */}
      <section className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Globe className="mt-0.5 h-5 w-5 text-amber-300 shrink-0" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">{t.settingsView.language}</h2>
            <p className="text-xs text-slate-400">{t.settingsView.langDesc}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            data-testid="lang-ar-btn"
            onClick={() => onUpdateAppSettings({ language: 'ar' })}
            className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
              appSettings.language === 'ar'
                ? 'border-amber-400 bg-amber-400/15 text-white'
                : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
            }`}
          >
            العربية (RTL)
          </button>
          <button
            type="button"
            data-testid="lang-en-btn"
            onClick={() => onUpdateAppSettings({ language: 'en' })}
            className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
              appSettings.language === 'en'
                ? 'border-amber-400 bg-amber-400/15 text-white'
                : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
            }`}
          >
            English (LTR)
          </button>
        </div>
      </section>

      {/* Audio & Motion */}
      <section className="glass-panel rounded-3xl p-6 space-y-4">
        <h2 className="text-base font-bold text-white">{t.settingsView.audioDefaults}</h2>
        <div className="space-y-3">
          <label className="flex items-center justify-between text-sm text-slate-200 cursor-pointer">
            <span>{t.settingsView.globalSound}</span>
            <input
              type="checkbox"
              checked={appSettings.globalSoundEnabled}
              onChange={(e) => onUpdateAppSettings({ globalSoundEnabled: e.target.checked })}
              className="h-4 w-4 accent-amber-400"
            />
          </label>
          <label className="flex items-center justify-between text-sm text-slate-200 cursor-pointer">
            <span>{t.settingsView.reducedMotion}</span>
            <input
              type="checkbox"
              checked={appSettings.reducedMotion}
              onChange={(e) => onUpdateAppSettings({ reducedMotion: e.target.checked })}
              className="h-4 w-4 accent-amber-400"
            />
          </label>
        </div>
      </section>

      {/* Auto-Save & Session Recovery */}
      <section className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white">{t.settingsView.autoSaveTitle}</h2>
          <p className="text-xs text-slate-400">{t.settingsView.autoSaveDesc}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={!hasBackup}
            onClick={onRestoreBackup}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40"
          >
            <History className="h-4 w-4" />
            <span>{t.settingsView.restoreSnapshot}</span>
          </button>

          <button
            type="button"
            onClick={handleExportAll}
            className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Download className="h-4 w-4" />
            <span>{t.settingsView.exportAll}</span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportAll}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Upload className="h-4 w-4" />
            <span>{t.settingsView.importAll}</span>
          </button>

          <button
            type="button"
            onClick={onResetFactory}
            className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t.settingsView.resetFactory}</span>
          </button>
        </div>
      </section>

      {/* Install Standalone PWA App */}
      <section className="glass-panel rounded-3xl p-6">
        <PWAInstallButton lang={appSettings.language} variant="card" />
      </section>

      {/* Guest Mode & Cloud Sync Status */}
      {onOpenAccount && (
        <section className="glass-panel rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">
              {appSettings.language === 'ar' ? 'الحساب والمزامنة (وضع الضيف)' : 'Account & Sync (Guest Mode)'}
            </h2>
            <p className="text-xs text-slate-400">
              {appSettings.language === 'ar'
                ? 'استعرض حالة التخزين المحلي (IndexedDB) وخطوات ربط المزامنة السحابية لاحقاً.'
                : 'Inspect local IndexedDB storage status and options to connect cloud sync later.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15"
          >
            <User className="h-4 w-4" />
            <span>{appSettings.language === 'ar' ? 'عرض التفاصيل' : 'View Details'}</span>
          </button>
        </section>
      )}
    </div>
  );
};
