import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, RefreshCw, Sparkles, X } from 'lucide-react';
import type { DelimiterMode, Language } from '../types/wheel';
import { getT } from '../utils/i18n';
import { parseSmartList, SMART_SUGGESTIONS } from '../utils/smartParser';

interface SmartPastePanelProps {
  lang: Language;
  accentColor: string;
  onApplyItems: (items: string[], mode: 'append' | 'replace') => void;
  compact?: boolean;
}

export const SmartPastePanel: React.FC<SmartPastePanelProps> = ({
  lang,
  accentColor,
  onApplyItems,
  compact = false,
}) => {
  const t = getT(lang);
  const [rawText, setRawText] = useState('');
  const [delimiter, setDelimiter] = useState<DelimiterMode>('auto');
  const [deduplicate, setDeduplicate] = useState(false);

  const parsed = useMemo(
    () => parseSmartList(rawText, delimiter, { deduplicate }),
    [rawText, delimiter, deduplicate]
  );

  const apply = (mode: 'append' | 'replace') => {
    if (parsed.items.length === 0) return;
    onApplyItems(parsed.items, mode);
    setRawText('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="smart-paste-textarea" className="text-xs font-semibold text-slate-300">
          {t.spinView.smartPaste}
        </label>
        <div className="flex items-center gap-2">
          <label htmlFor="smart-delimiter-select" className="text-[11px] text-slate-400">
            {t.spinView.delimiterLabel}
          </label>
          <select
            id="smart-delimiter-select"
            value={delimiter}
            onChange={(e) => setDelimiter(e.target.value as DelimiterMode)}
            className="rounded-lg border border-white/10 bg-slate-900/90 px-2.5 py-1 text-xs text-slate-200 focus:border-amber-400/60 focus:outline-none"
          >
            {(Object.keys(t.spinView.delimiters) as DelimiterMode[]).map((key) => (
              <option key={key} value={key}>
                {t.spinView.delimiters[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <textarea
        id="smart-paste-textarea"
        data-testid="smart-paste-input"
        rows={compact ? 4 : 6}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder={t.spinView.pastePlaceholder}
        className="w-full resize-y rounded-2xl border border-white/12 bg-black/35 p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
      />

      {/* Quick suggestions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 me-1">
          <Sparkles className="h-3.5 w-3.5" />
          {t.spinView.suggestions}:
        </span>
        {SMART_SUGGESTIONS[lang].map((sug) => (
          <button
            key={sug.title}
            type="button"
            onClick={() => setRawText(sug.items.join('\n'))}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap"
          >
            {sug.title}
          </button>
        ))}
      </div>

      {/* Live Preview */}
      {rawText.trim().length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <Check className="h-4 w-4 text-emerald-400" />
              <span>
                {t.spinView.previewDetected}{' '}
                <strong className="font-mono-num text-white">{parsed.items.length}</strong>{' '}
                {t.common.items}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">{t.spinView.delimiters[parsed.detectedDelimiter]}</span>
            </div>
            <button
              type="button"
              onClick={() => setRawText('')}
              aria-label={t.common.clear}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {parsed.duplicates.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  <span className="font-mono-num">{parsed.duplicates.length}</span>{' '}
                  {t.spinView.duplicatesFound}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setDeduplicate((d) => !d)}
                className="rounded-lg bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-400/30"
              >
                {deduplicate ? t.common.restore : t.spinView.removeDuplicates}
              </button>
            </div>
          )}

          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pe-1">
            {parsed.items.slice(0, 48).map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="max-w-[180px] truncate rounded-lg bg-white/[0.07] px-2 py-1 text-[11px] text-slate-200"
              >
                {item}
              </span>
            ))}
            {parsed.items.length > 48 && (
              <span className="rounded-lg px-2 py-1 text-[11px] text-slate-400 font-mono-num">
                +{parsed.items.length - 48}
              </span>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              data-testid="smart-paste-append"
              onClick={() => apply('append')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-white/15"
            >
              <Plus className="h-4 w-4" />
              <span className="whitespace-nowrap">{t.spinView.addToWheel}</span>
            </button>
            <button
              type="button"
              data-testid="smart-paste-replace"
              onClick={() => apply('replace')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-950 transition-transform hover:scale-[1.01]"
              style={{ backgroundColor: accentColor }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">{t.spinView.replaceWheel}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
