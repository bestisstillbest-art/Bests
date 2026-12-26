import React, { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { Language, ThemeId, WheelData } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { DEFAULT_WHEEL_SETTINGS, THEME_LIST, WHEEL_THEMES } from '../../utils/themes';
import { QUICK_TEMPLATES } from '../../utils/presets';
import { generateId } from '../../utils/wheelMath';
import { SmartPastePanel } from '../SmartPastePanel';
import { WheelCanvas } from '../WheelCanvas';

interface CreateWheelViewProps {
  lang: Language;
  onCreateWheel: (wheel: WheelData) => void;
}

export const CreateWheelView: React.FC<CreateWheelViewProps> = ({ lang, onCreateWheel }) => {
  const t = getT(lang);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [themeId, setThemeId] = useState<ThemeId>('luxury-gold');
  const [items, setItems] = useState<string[]>(
    lang === 'ar'
      ? ['فاكهة الضوء', 'فاكهة التنين', 'فاكهة النار', 'فاكهة الثلج', 'فاكهة الظلام', 'فاكهة البرق']
      : ['Light Fruit', 'Dragon Fruit', 'Flame Fruit', 'Ice Fruit', 'Dark Fruit', 'Rumble Fruit']
  );
  const [error, setError] = useState('');

  const previewTheme = WHEEL_THEMES[themeId];
  const previewSlices = useMemo(
    () => items.map((label, i) => ({ id: `prev_${i}`, label, weight: 1 })),
    [items]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.createView.errorName);
      return;
    }
    const now = Date.now();
    const wheel: WheelData = {
      id: generateId('wheel'),
      name: trimmed,
      description: desc.trim() || undefined,
      slices: items.map((label) => ({
        id: generateId('sl'),
        label,
        weight: 1,
        showLabelWithImage: true,
        eliminated: false,
      })),
      settings: {
        ...DEFAULT_WHEEL_SETTINGS,
        themeId,
      },
      history: [],
      roundCounter: 0,
      createdAt: now,
      updatedAt: now,
    };
    onCreateWheel(wheel);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.createView.title}</h1>
        <p className="text-sm text-slate-400">{t.createView.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 space-y-5 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-300">{t.createView.wheelName}</span>
              <input
                type="text"
                data-testid="create-wheel-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder={t.createView.wheelNamePlaceholder}
                className="w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
              {error && <span className="text-xs text-rose-300 block">{error}</span>}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-300">{t.createView.wheelDesc}</span>
              <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder={t.createView.wheelDescPlaceholder}
                className="w-full rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
            </label>
          </div>

          {/* Theme Picker */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">{t.createView.selectTheme}</span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {THEME_LIST.map((th) => {
                const selected = th.id === themeId;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setThemeId(th.id)}
                    className={`flex flex-col items-start gap-2 rounded-xl border p-2.5 text-start transition-colors ${
                      selected
                        ? 'border-amber-400 bg-white/10'
                        : 'border-white/10 bg-black/25 hover:border-white/25'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <div className="flex -space-x-1 rtl:space-x-reverse">
                        {th.sliceColors.slice(0, 3).map((c, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-3.5 rounded-full border border-slate-950"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-amber-300" />}
                    </div>
                    <span className="truncate w-full text-[11px] font-semibold text-slate-200">
                      {lang === 'ar' ? th.nameAr : th.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Templates */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 block">{t.createView.loadPreset}</span>
            <div className="flex flex-wrap gap-2">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setName(lang === 'ar' ? tpl.nameAr : tpl.nameEn);
                    setThemeId(tpl.themeId);
                    setItems(lang === 'ar' ? tpl.itemsAr : tpl.itemsEn);
                  }}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  {lang === 'ar' ? tpl.nameAr : tpl.nameEn}
                </button>
              ))}
            </div>
          </div>

          {/* Smart Paste Builder */}
          <div className="border-t border-white/10 pt-4">
            <SmartPastePanel
              lang={lang}
              accentColor={previewTheme.accent}
              compact
              onApplyItems={(newItems, mode) => {
                setItems((prev) => (mode === 'replace' ? newItems : [...prev, ...newItems]));
              }}
            />
          </div>

          <button
            type="submit"
            data-testid="create-wheel-submit"
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-slate-950 transition-transform hover:scale-[1.01]"
            style={{ backgroundColor: previewTheme.accent }}
          >
            <Plus className="h-4 w-4" />
            <span>{t.createView.createAndOpen}</span>
          </button>
        </form>

        {/* Live Preview */}
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-6 lg:col-span-5">
          <WheelCanvas
            slices={previewSlices}
            settings={{ ...DEFAULT_WHEEL_SETTINGS, themeId }}
            theme={previewTheme}
            globalSoundEnabled={false}
            globalVolume={0}
            sizePx={340}
            interactive={false}
          />
          <p className="mt-4 text-sm font-bold text-white">{name.trim() || t.common.preview}</p>
          <p className="text-xs text-slate-400">
            <span className="font-mono-num">{items.length}</span> {t.common.items} ·{' '}
            {lang === 'ar' ? previewTheme.nameAr : previewTheme.nameEn}
          </p>
        </div>
      </div>
    </div>
  );
};
