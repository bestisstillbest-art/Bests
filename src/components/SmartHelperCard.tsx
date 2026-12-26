import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Lightbulb, Sparkles, Wand2, AlertCircle } from 'lucide-react';
import type { Language, ThemePalette, WheelData } from '../types/wheel';
import { analyzeWheelForSuggestions, type AssistantSuggestion } from '../utils/smartAssistant';

interface SmartHelperCardProps {
  lang: Language;
  wheel: WheelData;
  theme: ThemePalette;
  onApplySuggestion: (suggestion: AssistantSuggestion) => void;
}

export const SmartHelperCard: React.FC<SmartHelperCardProps> = ({
  lang,
  wheel,
  theme,
  onApplySuggestion,
}) => {
  const isAr = lang === 'ar';
  const [expanded, setExpanded] = useState(true);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const suggestions = useMemo(
    () =>
      analyzeWheelForSuggestions(wheel.slices, wheel.settings.themeId, lang).filter(
        (s) => !dismissedIds.includes(s.id)
      ),
    [wheel.slices, wheel.settings.themeId, lang, dismissedIds]
  );

  if (suggestions.length === 0) return null;

  return (
    <div className="glass-panel rounded-2xl p-4" data-testid="smart-helper-card">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-start"
      >
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-950"
            style={{ backgroundColor: theme.accent }}
          >
            <Lightbulb className="h-4 w-4" />
          </span>
          <div>
            <span className="text-xs font-bold text-white block">
              {isAr ? 'المساعد الذكي للمبتدئين' : 'Smart Beginner Helper'}
            </span>
            <span className="text-[11px] text-slate-400">
              {isAr
                ? `${suggestions.length} اقتراح اختياري · لا يتغير شيء دون موافقتك`
                : `${suggestions.length} optional tip(s) · nothing changes automatically`}
            </span>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          {suggestions.map((sug) => (
            <div
              key={sug.id}
              className="flex flex-wrap items-start justify-between gap-2.5 rounded-xl border border-white/10 bg-black/25 p-3"
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                {sug.kind === 'warning' ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                ) : sug.kind === 'theme' ? (
                  <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                ) : (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">{sug.title}</p>
                  <p className="text-[11px] leading-relaxed text-slate-400">{sug.reason}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {sug.actionLabel && sug.patch && (
                  <button
                    type="button"
                    onClick={() => onApplySuggestion(sug)}
                    className="rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition-transform hover:scale-[1.02] whitespace-nowrap"
                    style={{ backgroundColor: theme.accent }}
                  >
                    {sug.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDismissedIds((prev) => [...prev, sug.id])}
                  className="rounded-lg px-2 py-1.5 text-[11px] text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  {isAr ? 'تجاهل' : 'Dismiss'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
