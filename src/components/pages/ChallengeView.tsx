import React, { useMemo, useRef, useState } from 'react';
import { Award, Play, RotateCcw, Trophy } from 'lucide-react';
import type { Language, ThemePalette, WheelData, WheelSlice } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { WheelCanvas, type WheelCanvasHandle } from '../WheelCanvas';

interface ChallengeViewProps {
  lang: Language;
  wheel: WheelData;
  theme: ThemePalette;
  globalSoundEnabled: boolean;
  globalVolume: number;
  onUpdateSettings: (patch: Partial<WheelData['settings']>) => void;
  onChallengeSpinEnd: (winner: WheelSlice, winnerColor: string, index: number) => void;
  onRestoreSlice: (sliceId: string) => void;
  onRestoreAll: () => void;
}

export const ChallengeView: React.FC<ChallengeViewProps> = ({
  lang,
  wheel,
  theme,
  globalSoundEnabled,
  globalVolume,
  onUpdateSettings,
  onChallengeSpinEnd,
  onRestoreSlice,
  onRestoreAll,
}) => {
  const t = getT(lang);
  const wheelRef = useRef<WheelCanvasHandle | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  const activeSlices = useMemo(() => wheel.slices.filter((s) => !s.eliminated), [wheel.slices]);
  const eliminatedSlices = useMemo(() => wheel.slices.filter((s) => s.eliminated), [wheel.slices]);
  const challengeWinners = useMemo(
    () => wheel.history.filter((h) => h.isChallengeWinner).slice().reverse(),
    [wheel.history]
  );

  const isTargetReached =
    challengeWinners.length >= wheel.settings.targetWinnersCount || activeSlices.length <= 1;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.challengeView.title}</h1>
          <p className="text-sm text-slate-400 max-w-2xl">{t.challengeView.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onRestoreAll}
          className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15"
        >
          <RotateCcw className="h-4 w-4" />
          <span className="whitespace-nowrap">{t.challengeView.resetChallenge}</span>
        </button>
      </div>

      {/* Controls Strip */}
      <div className="glass-panel grid grid-cols-1 gap-4 rounded-2xl p-4 sm:grid-cols-3">
        <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
          <span>{t.challengeView.autoEliminate}</span>
          <input
            type="checkbox"
            checked={wheel.settings.autoEliminate}
            onChange={(e) => onUpdateSettings({ autoEliminate: e.target.checked })}
            className="h-4 w-4 accent-amber-400"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
          <span>{t.challengeView.autoAdvance}</span>
          <input
            type="checkbox"
            checked={wheel.settings.autoAdvanceChallenge}
            onChange={(e) => onUpdateSettings({ autoAdvanceChallenge: e.target.checked })}
            className="h-4 w-4 accent-amber-400"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-200">
          <span>{t.challengeView.targetWinners}</span>
          <input
            type="number"
            min="1"
            max={Math.max(1, wheel.slices.length)}
            value={wheel.settings.targetWinnersCount}
            onChange={(e) =>
              onUpdateSettings({
                targetWinnersCount: Math.max(1, Number(e.target.value) || 1),
              })
            }
            className="w-16 rounded-lg border border-white/12 bg-black/40 px-2 py-1 text-center text-xs text-white font-mono-num"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Stage Wheel */}
        <div className="flex flex-col items-center justify-center xl:col-span-6">
          <WheelCanvas
            ref={wheelRef}
            slices={activeSlices}
            settings={wheel.settings}
            theme={theme}
            globalSoundEnabled={globalSoundEnabled}
            globalVolume={globalVolume}
            sizePx={typeof window !== 'undefined' && window.innerWidth < 640 ? 310 : 420}
            onSpinEnd={(slice, color, idx) => {
              onChallengeSpinEnd(slice, color, idx);
              if (
                wheel.settings.autoAdvanceChallenge &&
                activeSlices.length > 2 &&
                challengeWinners.length + 1 < wheel.settings.targetWinnersCount
              ) {
                window.setTimeout(() => {
                  const nextPool = activeSlices.filter((s) =>
                    wheel.settings.autoEliminate ? s.id !== slice.id : true
                  );
                  if (nextPool.length >= 2) {
                    wheelRef.current?.spin(nextPool);
                  }
                }, 1700);
              }
            }}
            onSpinStateChange={setIsSpinning}
            labelEmpty={t.common.noItems}
          />

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isSpinning || activeSlices.length < 2}
              onClick={() => wheelRef.current?.spin()}
              className="flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-extrabold text-slate-950 transition-transform hover:scale-[1.02] disabled:opacity-45"
              style={{ backgroundColor: theme.accent }}
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{t.common.spinNow}</span>
            </button>
            <div className="text-xs text-slate-400">
              <span className="font-mono-num text-white font-bold">{activeSlices.length}</span>{' '}
              {t.common.remaining} ·{' '}
              <span className="font-mono-num text-amber-300 font-bold">{eliminatedSlices.length}</span>{' '}
              {t.common.eliminated}
            </div>
          </div>

          {isTargetReached && activeSlices.length === 1 && (
            <div className="mt-5 w-full max-w-md rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-center">
              <Trophy className="mx-auto mb-1.5 h-6 w-6 text-amber-300" />
              <p className="text-xs font-semibold text-amber-200">{t.challengeView.finalSurvivor}</p>
              <p className="mt-1 text-xl font-extrabold text-white">{activeSlices[0].label}</p>
            </div>
          )}
        </div>

        {/* Podium & Eliminated Panel */}
        <div className="space-y-4 xl:col-span-6">
          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5" style={{ color: theme.accent }} />
              <h2 className="text-base font-bold text-white">{t.challengeView.podium}</h2>
            </div>

            {challengeWinners.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">{t.challengeView.noWinnersYet}</p>
            ) : (
              <ol className="space-y-2">
                {challengeWinners.map((rec, idx) => (
                  <li
                    key={rec.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold font-mono-num text-slate-950"
                        style={{
                          backgroundColor:
                            idx === 0 ? '#FBBF24' : idx === 1 ? '#CBD5E1' : idx === 2 ? '#D97706' : '#64748B',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate text-sm font-bold text-white">{rec.label}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono-num shrink-0">
                      #{rec.roundNumber}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white">
                {t.challengeView.eliminatedList} ({eliminatedSlices.length})
              </h2>
              {eliminatedSlices.length > 0 && (
                <button
                  type="button"
                  onClick={onRestoreAll}
                  className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  {t.challengeView.restoreAll}
                </button>
              )}
            </div>

            {eliminatedSlices.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">{t.challengeView.noEliminatedYet}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {eliminatedSlices.map((sl) => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => onRestoreSlice(sl.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-white"
                  >
                    <span className="line-through opacity-75">{sl.label}</span>
                    <RotateCcw className="h-3 w-3 text-emerald-300" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
