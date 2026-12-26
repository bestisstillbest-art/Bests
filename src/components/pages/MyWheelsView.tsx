import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  HardDrive,
  Pencil,
  Play,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Language, PageRoute, ThemePalette, WheelData } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { WHEEL_THEMES } from '../../utils/themes';
import { downloadTextFile } from '../../utils/storage';
import { filterAndSortWheels, type WheelSortMode } from '../../utils/wheelsLibrary';
import { WheelCanvas } from '../WheelCanvas';
import { SaveWheelModal } from '../SaveWheelModal';

interface MyWheelsViewProps {
  lang: Language;
  wheels: WheelData[];
  activeWheelId: string;
  theme: ThemePalette;
  onSelectWheel: (id: string) => void;
  onDuplicateWheel: (id: string) => void;
  onDeleteWheel: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onEditWheelMeta: (id: string, patch: { name: string; description: string; favorite: boolean }) => void;
  onImportWheels: (imported: WheelData[]) => void;
  onNavigate: (route: PageRoute) => void;
}

export const MyWheelsView: React.FC<MyWheelsViewProps> = ({
  lang,
  wheels,
  activeWheelId,
  theme,
  onSelectWheel,
  onDuplicateWheel,
  onDeleteWheel,
  onToggleFavorite,
  onEditWheelMeta,
  onImportWheels,
  onNavigate,
}) => {
  const t = getT(lang);
  const ar = lang === 'ar';
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortMode, setSortMode] = useState<WheelSortMode>('favorites');
  const [editingWheel, setEditingWheel] = useState<WheelData | null>(null);
  const [confirmDeleteWheel, setConfirmDeleteWheel] = useState<WheelData | null>(null);

  const favoriteCount = useMemo(() => wheels.filter((w) => w.favorite).length, [wheels]);
  const visibleWheels = useMemo(
    () => filterAndSortWheels(wheels, searchQuery, onlyFavorites, sortMode),
    [wheels, searchQuery, onlyFavorites, sortMode]
  );

  const handleExport = () => {
    downloadTextFile(
      'orbit-spin-wheels.json',
      JSON.stringify(wheels, null, 2),
      'application/json'
    );
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const valid = list.filter((w) => w && typeof w.name === 'string' && Array.isArray(w.slices));
      if (valid.length > 0) onImportWheels(valid);
    } catch {
      // invalid JSON ignored safely
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.wheelsView.title}</h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
              <HardDrive className="h-3 w-3" />
              {ar ? 'محفوظة محلياً (IndexedDB)' : 'Saved Locally (IndexedDB)'}
            </span>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl">{t.wheelsView.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Upload className="h-4 w-4" />
            <span className="whitespace-nowrap">{t.wheelsView.importJson}</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <Download className="h-4 w-4" />
            <span className="whitespace-nowrap">{t.wheelsView.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.02]"
            style={{ backgroundColor: theme.accent }}
          >
            <Plus className="h-4 w-4" />
            <span className="whitespace-nowrap">{t.wheelsView.newWheel}</span>
          </button>
        </div>
      </div>

      {/* Search, Favorites Filter & Sort Bar */}
      <div className="glass-panel flex flex-wrap items-center gap-3 rounded-2xl p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="wheels-search-input"
            placeholder={ar ? 'ابحث باسم العجلة أو وصفها أو خياراتها...' : 'Search by name, description, or item...'}
            className="w-full rounded-xl border border-white/10 bg-black/35 py-2 ps-9 pe-8 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.common.clear}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-black/35 p-1">
          <button
            type="button"
            onClick={() => setOnlyFavorites(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              !onlyFavorites ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {ar ? 'الكل' : 'All'} (<span className="font-mono-num">{wheels.length}</span>)
          </button>
          <button
            type="button"
            data-testid="wheels-filter-favorites"
            onClick={() => setOnlyFavorites(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              onlyFavorites ? 'bg-amber-400/20 text-amber-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-amber-300 text-amber-300' : ''}`} />
            <span>{ar ? 'المفضلة' : 'Favorites'}</span>
            (<span className="font-mono-num">{favoriteCount}</span>)
          </button>
        </div>

        <select
          value={sortMode}
          onChange={(e) => setSortMode(e.target.value as WheelSortMode)}
          aria-label={ar ? 'ترتيب العجلات' : 'Sort wheels'}
          className="rounded-xl border border-white/10 bg-black/35 ps-3.5 pe-4 py-2 text-xs font-semibold text-slate-200 focus:border-amber-400/60 focus:outline-none"
        >
          <option value="favorites">{ar ? 'المفضلة أولاً' : 'Favorites First'}</option>
          <option value="updated">{ar ? 'الأحدث تعديلاً' : 'Recently Updated'}</option>
          <option value="name">{ar ? 'حسب الاسم' : 'By Name'}</option>
        </select>
      </div>

      {visibleWheels.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center text-sm text-slate-400">
          {onlyFavorites
            ? ar
              ? 'لا توجد عجلات في المفضلة بعد. اضغط على النجمة لإضافة أي عجلة.'
              : 'No favorite wheels yet. Tap the star icon on any wheel.'
            : searchQuery
              ? ar
                ? 'لا توجد نتائج مطابقة لبحثك.'
                : 'No wheels match your search.'
              : t.wheelsView.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3" data-testid="my-wheels-grid">
          {visibleWheels.map((w) => {
            const wTheme = WHEEL_THEMES[w.settings.themeId] ?? WHEEL_THEMES.rainbow;
            const isActive = w.id === activeWheelId;
            return (
              <div
                key={w.id}
                data-testid={`wheel-card-${w.id}`}
                className={`glass-panel flex flex-col justify-between rounded-3xl p-5 transition-colors ${
                  isActive ? 'ring-2 ring-amber-400/60' : 'hover:border-white/20'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="shrink-0">
                    <WheelCanvas
                      slices={w.slices.filter((s) => !s.eliminated)}
                      settings={w.settings}
                      theme={wTheme}
                      globalSoundEnabled={false}
                      globalVolume={0}
                      sizePx={96}
                      interactive={false}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-base font-bold text-white">{w.name}</h3>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(w.id)}
                        data-testid={`fav-btn-${w.id}`}
                        aria-label={
                          w.favorite
                            ? ar
                              ? `إزالة ${w.name} من المفضلة`
                              : `Remove ${w.name} from favorites`
                            : ar
                              ? `إضافة ${w.name} إلى المفضلة`
                              : `Add ${w.name} to favorites`
                        }
                        className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-amber-300"
                      >
                        <Star
                          className={`h-4 w-4 ${w.favorite ? 'fill-amber-300 text-amber-300' : ''}`}
                        />
                      </button>
                    </div>
                    {w.description && (
                      <p className="line-clamp-1 text-xs text-slate-400">{w.description}</p>
                    )}
                    <p className="text-xs text-slate-400">
                      {lang === 'ar' ? wTheme.nameAr : wTheme.nameEn}
                      {isActive ? ` · ${t.wheelsView.activeBadge}` : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      <span className="font-mono-num text-slate-200">{w.slices.length}</span> {t.common.items}{' '}
                      · <span className="font-mono-num text-slate-200">{w.history.length}</span> {t.common.rounds}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWheel(w.id);
                      onNavigate('spin');
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-slate-950 transition-transform hover:scale-[1.01]"
                    style={{ backgroundColor: isActive ? theme.accent : '#E2E8F0' }}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span className="whitespace-nowrap">{t.home.openWheel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingWheel(w)}
                    aria-label={`${t.common.edit} ${w.name}`}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateWheel(w.id)}
                    aria-label={`${t.common.duplicate} ${w.name}`}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <Copy className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={wheels.length <= 1}
                    onClick={() => setConfirmDeleteWheel(w)}
                    aria-label={`${t.common.delete} ${w.name}`}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-35"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Wheel Metadata Modal */}
      {editingWheel && (
        <SaveWheelModal
          open={Boolean(editingWheel)}
          wheel={editingWheel}
          lang={lang}
          accentColor={theme.accent}
          mode="edit"
          onClose={() => setEditingWheel(null)}
          onConfirm={({ name, description, favorite }) => {
            onEditWheelMeta(editingWheel.id, { name, description, favorite });
          }}
        />
      )}

      {/* Delete Confirmation Modal (never uses window.confirm) */}
      {confirmDeleteWheel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          data-testid="delete-confirm-modal"
          onClick={() => setConfirmDeleteWheel(null)}
        >
          <div
            className="glass-panel w-full max-w-sm rounded-3xl border border-white/15 bg-[#0b101d] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-extrabold text-white">
              {ar ? 'تأكيد حذف العجلة' : 'Confirm Delete Wheel'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {ar
                ? `هل أنت متأكد من حذف «${confirmDeleteWheel.name}» وجميع عناصرها وصورها وسجلها؟`
                : `Are you sure you want to delete “${confirmDeleteWheel.name}” along with its items, images, and history?`}
            </p>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteWheel(null)}
                className="flex-1 rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                data-testid="confirm-delete-wheel-btn"
                onClick={() => {
                  onDeleteWheel(confirmDeleteWheel.id);
                  setConfirmDeleteWheel(null);
                }}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-500"
              >
                {t.common.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
