import React, { useRef } from 'react';
import { Check, RotateCcw, Upload, Volume2 } from 'lucide-react';
import type {
  BackgroundStyle,
  HubStyle,
  Language,
  PointerStyle,
  ThemePalette,
  WheelData,
  WheelSlice,
} from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { THEME_LIST } from '../../utils/themes';
import { compressImageFile } from '../../utils/storage';
import { audioEngine } from '../../utils/audioEngine';
import { WheelCanvas } from '../WheelCanvas';

interface CustomizationViewProps {
  lang: Language;
  wheel: WheelData;
  theme: ThemePalette;
  onUpdateSettings: (patch: Partial<WheelData['settings']>) => void;
  onUpdateSlice: (sliceId: string, patch: Partial<WheelSlice>) => void;
  onResetSliceColors: () => void;
}

export const CustomizationView: React.FC<CustomizationViewProps> = ({
  lang,
  wheel,
  theme,
  onUpdateSettings,
  onUpdateSlice,
  onResetSliceColors,
}) => {
  const t = getT(lang);
  const centerImgRef = useRef<HTMLInputElement | null>(null);

  const handleCenterImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 260, 0.85);
      onUpdateSettings({ centerImage: dataUrl });
    } catch {
      // ignore invalid
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.customizeView.title}</h1>
        <p className="text-sm text-slate-400">{t.customizeView.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Controls Column */}
        <div className="space-y-5 xl:col-span-7">
          {/* 9 Preset Themes */}
          <section className="glass-panel rounded-3xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">{t.customizeView.themes}</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {THEME_LIST.map((th) => {
                const selected = th.id === wheel.settings.themeId;
                return (
                  <button
                    key={th.id}
                    type="button"
                    data-testid={`theme-btn-${th.id}`}
                    onClick={() => onUpdateSettings({ themeId: th.id })}
                    className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-start transition-colors ${
                      selected
                        ? 'border-amber-400 bg-white/10'
                        : 'border-white/10 bg-black/25 hover:border-white/25'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <div className="flex -space-x-1 rtl:space-x-reverse">
                        {th.sliceColors.slice(0, 4).map((c, i) => (
                          <span
                            key={i}
                            className="h-3.5 w-3.5 rounded-full border border-slate-950"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-amber-300" />}
                    </div>
                    <span className="truncate w-full text-xs font-semibold text-white">
                      {lang === 'ar' ? th.nameAr : th.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Pointer, Hub & Background */}
          <section className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-200 block">{t.customizeView.pointer}</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(t.customizeView.pointers) as PointerStyle[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateSettings({ pointerStyle: st })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      wheel.settings.pointerStyle === st
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {t.customizeView.pointers[st]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-200 block">{t.customizeView.hub}</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(t.customizeView.hubStyles) as HubStyle[]).map((hb) => (
                  <button
                    key={hb}
                    type="button"
                    onClick={() => onUpdateSettings({ hubStyle: hb })}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      wheel.settings.hubStyle === hb
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {t.customizeView.hubStyles[hb]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
              <label className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-300 block">
                  {t.customizeView.centerText}
                </span>
                <input
                  type="text"
                  maxLength={10}
                  value={wheel.settings.centerLabel}
                  onChange={(e) => onUpdateSettings({ centerLabel: e.target.value })}
                  className="w-full rounded-xl border border-white/12 bg-black/35 px-3 py-2 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-300 block">
                  {t.customizeView.centerImage}
                </span>
                <div className="flex gap-2">
                  <input
                    ref={centerImgRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleCenterImage}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => centerImgRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t.common.add}</span>
                  </button>
                  {wheel.settings.centerImage && (
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ centerImage: undefined })}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                    >
                      {t.customizeView.removeCenterImg}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <span className="text-xs font-bold text-slate-200 block">{t.customizeView.background}</span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(t.customizeView.bgStyles) as BackgroundStyle[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => onUpdateSettings({ backgroundStyle: bg })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      wheel.settings.backgroundStyle === bg
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {t.customizeView.bgStyles[bg]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Physics & Visual Sliders */}
          <section className="glass-panel rounded-3xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-white">{t.customizeView.physics}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{t.customizeView.spinDuration}</span>
                  <span className="font-mono-num">{wheel.settings.spinDurationSec.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="10"
                  step="0.2"
                  value={wheel.settings.spinDurationSec}
                  onChange={(e) => onUpdateSettings({ spinDurationSec: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{t.customizeView.spinRevs}</span>
                  <span className="font-mono-num">{wheel.settings.spinRevolutions}</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="14"
                  step="1"
                  value={wheel.settings.spinRevolutions}
                  onChange={(e) => onUpdateSettings({ spinRevolutions: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{t.customizeView.fontSize}</span>
                  <span className="font-mono-num">{Math.round(wheel.settings.fontSizeScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.7"
                  max="1.4"
                  step="0.05"
                  value={wheel.settings.fontSizeScale}
                  onChange={(e) => onUpdateSettings({ fontSizeScale: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{t.customizeView.glowIntensity}</span>
                  <span className="font-mono-num">{Math.round(wheel.settings.glowIntensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={wheel.settings.glowIntensity}
                  onChange={(e) => onUpdateSettings({ glowIntensity: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{t.customizeView.wheelSize}</span>
                  <span className="font-mono-num">{Math.round(wheel.settings.wheelSizeScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.75"
                  max="1.15"
                  step="0.05"
                  value={wheel.settings.wheelSizeScale}
                  onChange={(e) => onUpdateSettings({ wheelSizeScale: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
              <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
                <span>{t.customizeView.showPegs}</span>
                <input
                  type="checkbox"
                  checked={wheel.settings.showPegs}
                  onChange={(e) => onUpdateSettings({ showPegs: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
                <span>{t.customizeView.showBevel}</span>
                <input
                  type="checkbox"
                  checked={wheel.settings.showBevel}
                  onChange={(e) => onUpdateSettings({ showBevel: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
                <span>{t.customizeView.sound}</span>
                <input
                  type="checkbox"
                  checked={wheel.settings.soundEnabled}
                  onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
                <span>{t.customizeView.confetti}</span>
                <input
                  type="checkbox"
                  checked={wheel.settings.confettiEnabled}
                  onChange={(e) => onUpdateSettings({ confettiEnabled: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                aria-label={t.customizeView.volume}
                value={wheel.settings.soundVolume}
                onChange={(e) => onUpdateSettings({ soundVolume: Number(e.target.value) })}
                className="flex-1 accent-amber-400"
              />
              <button
                type="button"
                onClick={() => audioEngine.playWinFanfare(wheel.settings.soundVolume)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{t.customizeView.testSound}</span>
              </button>
            </div>
          </section>

          {/* Individual Slice Colors */}
          <section className="glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">{t.customizeView.sliceColors}</h2>
              <button
                type="button"
                onClick={onResetSliceColors}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.customizeView.resetColors}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {wheel.slices.slice(0, 24).map((sl, idx) => {
                const c = sl.color || theme.sliceColors[idx % theme.sliceColors.length];
                return (
                  <label
                    key={sl.id}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-2.5 py-2 cursor-pointer"
                  >
                    <input
                      type="color"
                      value={c}
                      onChange={(e) => onUpdateSlice(sl.id, { color: e.target.value })}
                      className="h-6 w-6 shrink-0 rounded border-0 bg-transparent p-0"
                    />
                    <span className="truncate text-xs text-slate-200">{sl.label}</span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Live Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-6">
          <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-6">
            <WheelCanvas
              slices={wheel.slices.filter((s) => !s.eliminated)}
              settings={wheel.settings}
              theme={theme}
              globalSoundEnabled={wheel.settings.soundEnabled}
              globalVolume={wheel.settings.soundVolume}
              sizePx={typeof window !== 'undefined' && window.innerWidth < 640 ? 300 : 400}
              interactive
            />
            <p className="mt-4 text-sm font-bold text-white">{wheel.name}</p>
            <p className="text-xs text-slate-400">
              {lang === 'ar' ? theme.nameAr : theme.nameEn} ·{' '}
              {t.customizeView.pointers[wheel.settings.pointerStyle]}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
