import React, { useEffect, useRef, useState } from 'react';
import { CloudOff, Database, Download, HardDrive, Layers, Star, Upload, User, X } from 'lucide-react';
import type { AppSettings, Language, PageRoute, WheelData } from '../types/wheel';
import { getIndexedDbStats } from '../utils/indexedDb';
import { downloadTextFile } from '../utils/storage';

interface AccountModalProps {
  open: boolean;
  lang: Language;
  wheels: WheelData[];
  appSettings: AppSettings;
  accentColor: string;
  onClose: () => void;
  onImportAll: (wheels: WheelData[], settings?: AppSettings) => void;
  onNavigate: (route: PageRoute) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  lang,
  wheels,
  appSettings,
  accentColor,
  onClose,
  onImportAll,
  onNavigate,
}) => {
  const ar = lang === 'ar';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [stats, setStats] = useState<{ supported: boolean; count: number; estimatedKb: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    getIndexedDbStats().then(setStats).catch(() => {});
  }, [open, wheels.length]);

  if (!open) return null;

  const favoritesCount = wheels.filter((w) => w.favorite).length;

  const handleExport = () => {
    downloadTextFile(
      'bests-wheels-backup.json',
      JSON.stringify({ wheels, appSettings, exportedAt: Date.now() }, null, 2),
      'application/json'
    );
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed.wheels) && parsed.wheels.length > 0) {
        onImportAll(parsed.wheels, parsed.appSettings);
        onClose();
      }
    } catch {
      // ignore invalid JSON
    }
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      data-testid="account-modal"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-lg rounded-3xl border border-white/15 bg-[#0b101d] p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-slate-950"
              style={{ backgroundColor: accentColor }}
            >
              <User className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-white">
                {ar ? 'وضع الضيف والحفظ المحلي' : 'Guest Mode & Local Storage'}
              </h2>
              <p className="text-xs text-slate-400">
                {ar ? 'جميع عجلاتك محفوظة بأمان على هذا الجهاز' : 'All wheels are saved locally on this device'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Local Device Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <Layers className="mx-auto mb-1 h-4 w-4 text-sky-300" />
            <div className="text-lg font-extrabold text-white font-mono-num">{wheels.length}</div>
            <div className="text-[11px] text-slate-400">{ar ? 'عجلات محفوظة' : 'Saved Wheels'}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <Star className="mx-auto mb-1 h-4 w-4 text-amber-300" />
            <div className="text-lg font-extrabold text-white font-mono-num">{favoritesCount}</div>
            <div className="text-[11px] text-slate-400">{ar ? 'المفضلة' : 'Favorites'}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <HardDrive className="mx-auto mb-1 h-4 w-4 text-emerald-300" />
            <div className="text-sm font-extrabold text-white font-mono-num pt-1">
              {stats?.supported ? 'IndexedDB' : 'Local'}
            </div>
            <div className="text-[11px] text-slate-400">
              {stats?.estimatedKb ? (
                <span dir="ltr">{stats.estimatedKb} KB</span>
              ) : ar ? (
                'جاهز محلياً'
              ) : (
                'Active'
              )}
            </div>
          </div>
        </div>

        {/* Honest Cloud Account / Sync Status (no fake auth!) */}
        <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
            <CloudOff className="h-4 w-4 shrink-0" />
            <span>
              {ar
                ? 'الحسابات السحابية والمزامنة بين الأجهزة غير مفعّلة حالياً'
                : 'Cloud Accounts & Cross-Device Sync Not Connected'}
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {ar
              ? 'تم تخطي إعداد قاعدة البيانات السحابية، لذلك يعمل التطبيق حالياً بوضع الضيف الكامل مع حفظ فوري داخل IndexedDB دون إنترنت (ولا يتم عرض تسجيل دخول وهمي). لتفعيل تسجيل الدخول (البريد / Google) واستعادة كلمة المرور وحذف الحساب والمزامنة التلقائية لاحقاً، يمكنك:'
              : 'Cloud database setup was skipped, so the app currently runs in full Guest Mode backed by local IndexedDB (no fake login is shown). To enable real Email/Google sign-in, password reset, account deletion, and cross-device sync later, you can:'}
          </p>
          <ul className="space-y-1.5 text-xs text-slate-200 list-disc list-inside leading-relaxed">
            <li>
              {ar
                ? 'الموافقة على إعداد Firebase (Authentication + Firestore) داخل المنصة.'
                : 'Approve Firebase setup (Authentication + Firestore) in the studio.'}
            </li>
            <li>
              {ar
                ? 'أو تزويدي بمفاتيح Supabase (Project URL و Anon Key) مع تفعيل الجداول وسياسات الأمان RLS.'
                : 'Or provide a Supabase project (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY) with RLS policies.'}
            </li>
          </ul>
        </div>

        {/* Real Working Manual Transfer Between Devices Today */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Database className="h-3.5 w-3.5" style={{ color: accentColor }} />
            <span>
              {ar
                ? 'نقل عجلاتك بين الأجهزة الآن (نسخة احتياطية كاملة مع الصور)'
                : 'Transfer Wheels Across Devices Now (Full Backup incl. Images)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.01]"
              style={{ backgroundColor: accentColor }}
            >
              <Download className="h-4 w-4" />
              <span>{ar ? 'تصدير نسخة احتياطية' : 'Export Backup'}</span>
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/15"
            >
              <Upload className="h-4 w-4" />
              <span>{ar ? 'استيراد نسخة' : 'Import Backup'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('wheels');
            }}
            className="text-xs font-bold text-amber-300 hover:text-amber-200"
          >
            {ar ? 'فتح مكتبة عجلاتي ←' : 'Open My Wheels →'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15"
          >
            {ar ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
