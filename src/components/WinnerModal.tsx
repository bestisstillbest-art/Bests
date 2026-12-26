import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Check, RotateCw, Share2, Trash2, Trophy, X, Copy } from 'lucide-react';
import type { Language, ThemePalette, WheelSlice } from '../types/wheel';
import { getT } from '../utils/i18n';

interface WinnerModalProps {
  open: boolean;
  winner: WheelSlice | null;
  winnerColor: string;
  roundNumber: number;
  wheelName: string;
  lang: Language;
  theme: ThemePalette;
  confettiEnabled: boolean;
  autoEliminate: boolean;
  onClose: () => void;
  onSpinAgain: () => void;
  onEliminate: (sliceId: string) => void;
  onKeep: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  open,
  winner,
  winnerColor,
  roundNumber,
  wheelName,
  lang,
  theme,
  confettiEnabled,
  autoEliminate,
  onClose,
  onSpinAgain,
  onEliminate,
  onKeep,
}) => {
  const t = getT(lang);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !winner || !confettiEnabled) return;
    const colors = [theme.accent, theme.accentSecondary, winnerColor, '#FFFFFF', '#FDE68A'];
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.56 },
      colors,
    });
    const timer = window.setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors,
      });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [open, winner, confettiEnabled, theme.accent, theme.accentSecondary, winnerColor]);

  const handleShare = async () => {
    if (!winner) return;
    const text = `${t.winnerModal.shareText} "${wheelName}" (${t.winnerModal.round} ${roundNumber}): ${winner.label}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: wheelName, text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <AnimatePresence>
      {open && winner && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={t.winnerModal.congrats}
          data-testid="winner-modal"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="glass-panel-elevated relative w-full max-w-md overflow-hidden rounded-3xl p-6 text-center shadow-2xl"
            style={{ boxShadow: `0 25px 70px rgba(0,0,0,0.65), 0 0 40px ${winnerColor}33` }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top accent hairline */}
            <div
              className="absolute inset-x-0 top-0 h-1.5"
              style={{ background: `linear-gradient(90deg, transparent, ${winnerColor}, transparent)` }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="absolute top-4 end-4 rounded-xl p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
              <Trophy className="h-7 w-7" style={{ color: theme.accent }} />
            </div>

            <p className="text-sm font-medium text-slate-400">
              {t.winnerModal.congrats} · {t.winnerModal.round}{' '}
              <span className="font-mono-num text-slate-200">{roundNumber}</span>
            </p>

            {winner.image && (
              <div className="mx-auto mt-5 h-36 w-36 overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-lg">
                <img
                  src={winner.image}
                  alt={winner.label}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4">
              <div className="mx-auto mb-2 h-2 w-12 rounded-full" style={{ backgroundColor: winnerColor }} />
              <h2
                className="text-2xl sm:text-3xl font-extrabold text-white leading-snug break-words"
                data-testid="winner-label"
              >
                {winner.label}
              </h2>
              <p className="mt-1 text-xs text-slate-400">{wheelName}</p>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onSpinAgain}
                className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-slate-950 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                style={{ backgroundColor: theme.accent }}
              >
                <RotateCw className="h-4 w-4" />
                <span className="whitespace-nowrap">{t.winnerModal.spinAgain}</span>
              </button>

              {autoEliminate ? (
                <button
                  type="button"
                  onClick={onKeep}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                >
                  <Check className="h-4 w-4 text-emerald-400" />
                  <span className="whitespace-nowrap">{t.winnerModal.keepWinner}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onEliminate(winner.id)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200 transition-colors hover:bg-rose-500/25"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="whitespace-nowrap">{t.winnerModal.eliminateWinner}</span>
                </button>
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleShare}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
              >
                {copied ? <Copy className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5" />}
                <span>{copied ? t.common.copied : t.winnerModal.shareResult}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/10"
              >
                {t.common.close}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
