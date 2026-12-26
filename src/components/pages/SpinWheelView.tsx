import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Save,
  Shuffle,
  SlidersHorizontal,
  SortAsc,
  Square,
  Trash2,
  Undo2,
  Users,
  X,
  Play,
  Palette,
} from 'lucide-react';
import type { Language, PageRoute, ThemePalette, WheelData, WheelSlice } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { computeSliceArcs, pickMultipleWinners } from '../../utils/wheelMath';
import type { AssistantSuggestion } from '../../utils/smartAssistant';
import { WheelCanvas, type WheelCanvasHandle } from '../WheelCanvas';
import { SmartPastePanel } from '../SmartPastePanel';
import { SmartHelperCard } from '../SmartHelperCard';

interface SpinWheelViewProps {
  lang: Language;
  wheel: WheelData;
  theme: ThemePalette;
  globalSoundEnabled: boolean;
  globalVolume: number;
  canUndo: boolean;
  initialTab?: 'list' | 'paste';
  onUndo: () => void;
  onSpinEnd: (winner: WheelSlice, winnerColor: string, index: number) => void;
  onAddSingleItem: (label: string) => void;
  onApplyBulkItems: (items: string[], mode: 'append' | 'replace') => void;
  onUpdateSlice: (sliceId: string, patch: Partial<WheelSlice>) => void;
  onDeleteSlice: (sliceId: string) => void;
  onShuffle: () => void;
  onSort: () => void;
  onClearAll: () => void;
  onRestoreEliminated: () => void;
  onUpdateSettings: (patch: Partial<WheelData['settings']>) => void;
  onApplyAssistantSuggestion: (suggestion: AssistantSuggestion) => void;
  onOpenCropModal: (slice: WheelSlice) => void;
  onOpenSaveModal?: () => void;
  onNavigate: (route: PageRoute) => void;
}

export const SpinWheelView: React.FC<SpinWheelViewProps> = ({
  lang,
  wheel,
  theme,
  globalSoundEnabled,
  globalVolume,
  canUndo,
  initialTab = 'list',
  onUndo,
  onSpinEnd,
  onAddSingleItem,
  onApplyBulkItems,
  onUpdateSlice,
  onDeleteSlice,
  onShuffle,
  onSort,
  onClearAll,
  onRestoreEliminated,
  onUpdateSettings,
  onApplyAssistantSuggestion,
  onOpenCropModal,
  onOpenSaveModal,
  onNavigate,
}) => {
  const t = getT(lang);
  const wheelRef = useRef<WheelCanvasHandle | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<'paste' | 'list'>(initialTab);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [singleInput, setSingleInput] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isStageMode, setIsStageMode] = useState(false);
  const [multiCount, setMultiCount] = useState(2);
  const [multiWinners, setMultiWinners] = useState<WheelSlice[] | null>(null);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const activeSlices = useMemo(() => wheel.slices.filter((s) => !s.eliminated), [wheel.slices]);
  const eliminatedCount = wheel.slices.length - activeSlices.length;
  const sliceArcs = useMemo(
    () => computeSliceArcs(activeSlices, wheel.settings.weightedMode),
    [activeSlices, wheel.settings.weightedMode]
  );

  const computedWheelSize = useMemo(() => {
    const baseMax = isStageMode
      ? Math.min(680, viewportWidth - 48)
      : viewportWidth >= 1280
        ? 530
        : viewportWidth >= 768
          ? 440
          : Math.min(350, viewportWidth - 36);
    return Math.round(Math.max(250, Math.min(720, baseMax * wheel.settings.wheelSizeScale)));
  }, [isStageMode, viewportWidth, wheel.settings.wheelSizeScale]);

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = singleInput.trim();
    if (!trimmed) return;
    onAddSingleItem(trimmed);
    setSingleInput('');
  };

  const handleFullscreen = () => {
    const next = !isStageMode;
    setIsStageMode(next);
    if (next && stageRef.current?.requestFullscreen) {
      stageRef.current.requestFullscreen().catch(() => {});
    } else if (!next && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleMultiDraw = () => {
    if (activeSlices.length === 0) return;
    const winners = pickMultipleWinners(
      activeSlices,
      multiCount,
      wheel.settings.weightedMode
    );
    setMultiWinners(winners);
  };

  return (
    <div ref={stageRef} className={`${isStageMode ? 'fixed inset-0 z-40 flex flex-col bg-[#06080e] p-6 overflow-y-auto' : ''}`}>
      {/* Compact stage header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold text-white">{wheel.name}</h1>
          <p className="text-xs text-slate-400">
            <span className="font-mono-num text-slate-200">{activeSlices.length}</span> {t.common.items}
            {eliminatedCount > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono-num text-amber-300">{eliminatedCount}</span> {t.common.eliminated}
              </>
            )}
            <span aria-hidden="true"> · </span>
            <span className="font-mono-num">{wheel.history.length}</span> {t.common.rounds}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenSaveModal && (
            <button
              type="button"
              onClick={onOpenSaveModal}
              data-testid="save-wheel-btn"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: theme.accent }}
            >
              <Save className="h-4 w-4" />
              <span className="whitespace-nowrap">{lang === 'ar' ? 'حفظ العجلة' : 'Save Wheel'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isSpinning}
            title={t.common.undo}
            aria-label={t.common.undo}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-40"
          >
            <Undo2 className="h-4 w-4" />
            <span className="hidden sm:inline whitespace-nowrap">{t.common.undo}</span>
          </button>

          <button
            type="button"
            onClick={() => wheelRef.current?.exportPng(`${wheel.name}.png`)}
            aria-label={t.common.downloadPng}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <Camera className="h-4 w-4" />
            <span className="hidden sm:inline whitespace-nowrap">{t.common.downloadPng}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('customize')}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <Palette className="h-4 w-4" />
            <span className="hidden sm:inline whitespace-nowrap">{t.nav.customize}</span>
          </button>

          <button
            type="button"
            onClick={handleFullscreen}
            aria-label={isStageMode ? t.common.exitFullscreen : t.common.fullscreen}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15"
          >
            {isStageMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden sm:inline whitespace-nowrap">
              {isStageMode ? t.common.exitFullscreen : t.common.stageMode}
            </span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className={`grid grid-cols-1 gap-6 ${isStageMode ? 'flex-1 place-items-center' : 'xl:grid-cols-12 items-start'}`}>
        {/* Centerpiece Wheel Stage */}
        <div className={`flex flex-col items-center justify-center ${isStageMode ? 'w-full' : 'xl:col-span-7'}`}>
          <div className="relative flex flex-col items-center justify-center">
            <WheelCanvas
              ref={wheelRef}
              slices={activeSlices}
              settings={wheel.settings}
              theme={theme}
              globalSoundEnabled={globalSoundEnabled}
              globalVolume={globalVolume}
              sizePx={computedWheelSize}
              onSpinEnd={onSpinEnd}
              onSpinStateChange={setIsSpinning}
              onCountdownTick={setCountdown}
              labelEmpty={t.common.noItems}
            />

            {countdown !== null && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-amber-300 bg-slate-950/85 text-6xl font-extrabold text-amber-300 shadow-2xl backdrop-blur-md font-mono-num">
                  {countdown}
                </div>
              </div>
            )}
          </div>

          {/* Primary Spin & Countdown Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-testid="primary-spin-btn"
              disabled={isSpinning || activeSlices.length < 2}
              onClick={() => wheelRef.current?.spin()}
              className="flex min-w-[164px] items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-xl transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: theme.accent,
                boxShadow: `0 12px 32px ${theme.accent}44`,
              }}
            >
              <Play className="h-5 w-5 fill-current" />
              <span className="whitespace-nowrap">{t.common.spinNow}</span>
            </button>

            {isSpinning && (
              <button
                type="button"
                onClick={() => wheelRef.current?.stopEarly()}
                className="flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/20 px-5 py-3.5 text-sm font-bold text-rose-100 hover:bg-rose-500/30"
              >
                <Square className="h-4 w-4 fill-current" />
                <span>{t.common.stop}</span>
              </button>
            )}

            <div className="flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
              <span className="px-2 text-[11px] text-slate-400">{t.spinView.countdownLabel}</span>
              {([0, 3, 5] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onUpdateSettings({ countdownSeconds: sec })}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors font-mono-num ${
                    wheel.settings.countdownSeconds === sec
                      ? 'bg-white/15 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {sec === 0 ? t.spinView.off : `${sec}s`}
                </button>
              ))}
            </div>
          </div>

          {activeSlices.length < 2 && (
            <p className="mt-3 text-xs font-medium text-amber-300">{t.common.noItems}</p>
          )}
        </div>

        {/* Right Control Studio: Smart Paste & Items List */}
        {!isStageMode && (
          <div className="glass-panel rounded-3xl p-5 xl:col-span-5 space-y-4">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-black/35 p-1">
              <button
                type="button"
                data-testid="tab-items-list"
                onClick={() => setActiveTab('list')}
                className={`rounded-xl py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'list' ? 'bg-white/15 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.spinView.itemsList} (<span className="font-mono-num">{wheel.slices.length}</span>)
              </button>
              <button
                type="button"
                data-testid="tab-smart-paste"
                onClick={() => setActiveTab('paste')}
                className={`rounded-xl py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                  activeTab === 'paste' ? 'bg-white/15 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.spinView.smartPaste}
              </button>
            </div>

            {activeTab === 'paste' ? (
              <SmartPastePanel
                lang={lang}
                accentColor={theme.accent}
                onApplyItems={(items, mode) => {
                  onApplyBulkItems(items, mode);
                  setActiveTab('list');
                }}
              />
            ) : (
              <div className="space-y-3">
                {/* Single Quick Add */}
                <form onSubmit={handleAddSingle} className="flex gap-2">
                  <input
                    type="text"
                    value={singleInput}
                    onChange={(e) => setSingleInput(e.target.value)}
                    placeholder={t.spinView.addItemPlaceholder}
                    className="flex-1 rounded-xl border border-white/12 bg-black/35 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label={t.common.add}
                    className="flex items-center justify-center rounded-xl px-4 py-2.5 text-slate-950 font-bold transition-transform hover:scale-[1.03]"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </form>

                {eliminatedCount > 0 && (
                  <button
                    type="button"
                    onClick={onRestoreEliminated}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>
                      {t.spinView.restoreEliminated} ({eliminatedCount})
                    </span>
                  </button>
                )}

                {/* Editable Slice Rows */}
                <div className="max-h-[320px] space-y-2 overflow-y-auto pe-1" data-testid="slice-list">
                  {wheel.slices.map((slice, idx) => {
                    const color = slice.color || theme.sliceColors[idx % theme.sliceColors.length];
                    const arcInfo = sliceArcs.find((a) => a.slice.id === slice.id);
                    const pct = arcInfo ? Math.round(arcInfo.probability * 1000) / 10 : 0;

                    return (
                      <div
                        key={slice.id}
                        className={`flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 p-2 transition-opacity ${
                          slice.eliminated ? 'opacity-45' : ''
                        }`}
                      >
                        <input
                          type="color"
                          aria-label={`Color for ${slice.label}`}
                          value={color}
                          onChange={(e) => onUpdateSlice(slice.id, { color: e.target.value })}
                          className="h-7 w-7 shrink-0 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                        />

                        <input
                          type="text"
                          value={slice.label}
                          aria-label={`Edit item ${idx + 1}`}
                          onChange={(e) => onUpdateSlice(slice.id, { label: e.target.value })}
                          className="min-w-0 flex-1 bg-transparent text-sm text-white focus:outline-none"
                        />

                        {wheel.settings.weightedMode && !slice.eliminated && (
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min="0.5"
                              max="100"
                              step="0.5"
                              aria-label={`Weight for ${slice.label}`}
                              value={slice.weight}
                              onChange={(e) =>
                                onUpdateSlice(slice.id, {
                                  weight: Math.max(0.5, Number(e.target.value) || 1),
                                })
                              }
                              className="w-12 rounded-lg border border-white/10 bg-slate-900 px-1.5 py-1 text-center text-xs text-white font-mono-num focus:border-amber-400/60 focus:outline-none"
                            />
                            <span className="w-10 text-end text-[11px] text-slate-400 font-mono-num">
                              {pct}%
                            </span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenCropModal(slice)}
                          aria-label={`${t.spinView.uploadImage} - ${slice.label}`}
                          className={`rounded-lg p-1.5 transition-colors ${
                            slice.image
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'text-slate-400 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <ImageIcon className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteSlice(slice.id)}
                          aria-label={`${t.common.delete} ${slice.label}`}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Collapsible Advanced Controls (keeps beginners uncluttered) */}
                <div className="border-t border-white/10 pt-3">
                  <button
                    type="button"
                    data-testid="toggle-advanced-btn"
                    onClick={() => setAdvancedOpen((v) => !v)}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/[0.07] hover:text-white"
                  >
                    <span className="inline-flex items-center gap-2">
                      <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: theme.accent }} />
                      {lang === 'ar' ? 'خيارات متقدمة (الخلط، الأوزان، سحب متعدد)' : 'Advanced Options (Weights, Multi-Draw)'}
                    </span>
                    {advancedOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </button>

                  {advancedOpen && (
                    <div className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-black/25 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={onShuffle}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-slate-200 hover:bg-white/10"
                          >
                            <Shuffle className="h-3.5 w-3.5" />
                            <span className="whitespace-nowrap">{t.common.shuffle}</span>
                          </button>
                          <button
                            type="button"
                            onClick={onSort}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-slate-200 hover:bg-white/10"
                          >
                            <SortAsc className="h-3.5 w-3.5" />
                            <span className="whitespace-nowrap">{t.spinView.sortAZ}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateSettings({ weightedMode: !wheel.settings.weightedMode })}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-semibold transition-colors ${
                              wheel.settings.weightedMode
                                ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
                                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            <span className="whitespace-nowrap">
                              {wheel.settings.weightedMode ? t.spinView.weightedMode : t.spinView.equalMode}
                            </span>
                          </button>
                        </div>

                        {wheel.slices.length > 0 && (
                          <button
                            type="button"
                            onClick={onClearAll}
                            className="text-rose-300 hover:text-rose-200 font-medium whitespace-nowrap"
                          >
                            {t.spinView.clearAll}
                          </button>
                        )}
                      </div>

                      {/* Quick Multi-Winner Draw */}
                      <div className="border-t border-white/10 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                            <Users className="h-4 w-4" style={{ color: theme.accent }} />
                            {t.spinView.quickDrawMulti}
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="1"
                              max={Math.max(1, activeSlices.length)}
                              value={multiCount}
                              onChange={(e) =>
                                setMultiCount(
                                  Math.max(1, Math.min(activeSlices.length || 1, Number(e.target.value) || 1))
                                )
                              }
                              aria-label={t.spinView.drawCount}
                              className="w-14 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-center text-xs text-white font-mono-num"
                            />
                            <button
                              type="button"
                              disabled={activeSlices.length === 0}
                              onClick={handleMultiDraw}
                              className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40 whitespace-nowrap"
                            >
                              {t.spinView.drawNow}
                            </button>
                          </div>
                        </div>

                        {multiWinners && (
                          <div className="mt-2.5 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3">
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className="text-xs font-bold text-amber-200">{t.spinView.multiResultTitle}</span>
                              <button
                                type="button"
                                onClick={() => setMultiWinners(null)}
                                aria-label={t.common.close}
                                className="text-amber-200/80 hover:text-white"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <ol className="space-y-1 text-xs text-white">
                              {multiWinners.map((w, i) => (
                                <li key={w.id} className="flex items-center gap-2">
                                  <span className="font-mono-num text-amber-300 font-bold">{i + 1}.</span>
                                  <span>{w.label}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Optional Beginner Smart Helper */}
            <SmartHelperCard
              lang={lang}
              wheel={wheel}
              theme={theme}
              onApplySuggestion={onApplyAssistantSuggestion}
            />
          </div>
        )}
      </div>
    </div>
  );
};
