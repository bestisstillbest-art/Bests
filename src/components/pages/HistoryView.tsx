import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import type { Language, WheelData } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { downloadTextFile, exportHistoryToCsv } from '../../utils/storage';

interface HistoryViewProps {
  lang: Language;
  wheels: WheelData[];
  activeWheel: WheelData;
  onClearHistory: (scope: 'current' | 'all') => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  lang,
  wheels,
  activeWheel,
  onClearHistory,
}) => {
  const t = getT(lang);
  const [scope, setScope] = useState<'current' | 'all'>('all');
  const [query, setQuery] = useState('');

  const records = useMemo(() => {
    const raw =
      scope === 'current'
        ? activeWheel.history
        : wheels.flatMap((w) => w.history).sort((a, b) => b.timestamp - a.timestamp);
    const q = query.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (r) =>
        r.label.toLowerCase().includes(q) ||
        r.wheelName.toLowerCase().includes(q)
    );
  }, [scope, activeWheel.history, wheels, query]);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t.historyView.title}</h1>
          <p className="text-sm text-slate-400">{t.historyView.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={records.length === 0}
            onClick={() =>
              downloadTextFile('orbit-spin-history.csv', exportHistoryToCsv(records), 'text/csv;charset=utf-8')
            }
            className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            <span>{t.historyView.exportCsv}</span>
          </button>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={() =>
              downloadTextFile(
                'orbit-spin-history.json',
                JSON.stringify(records, null, 2),
                'application/json'
              )
            }
            className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            <span>{t.historyView.exportJson}</span>
          </button>
          <button
            type="button"
            disabled={records.length === 0}
            onClick={() => onClearHistory(scope)}
            className="flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.historyView.clearHistory}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl bg-black/35 p-1">
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              scope === 'all' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.historyView.scopeAll}
          </button>
          <button
            type="button"
            onClick={() => setScope('current')}
            className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
              scope === 'current' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.historyView.scopeCurrent}
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.search}
            className="w-full rounded-xl border border-white/12 bg-black/35 py-2 ps-9 pe-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Results Table */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        {records.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">{t.historyView.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 text-start font-semibold">{t.historyView.roundCol}</th>
                  <th className="px-5 py-3.5 text-start font-semibold">{t.historyView.winnerCol}</th>
                  <th className="px-5 py-3.5 text-start font-semibold">{t.historyView.wheelCol}</th>
                  <th className="px-5 py-3.5 text-start font-semibold">{t.historyView.statusCol}</th>
                  <th className="px-5 py-3.5 text-start font-semibold">{t.historyView.timeCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-white/[0.03]">
                    <td className="px-5 py-3.5 font-mono-num text-xs text-slate-300">
                      #{rec.roundNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: rec.color }}
                        />
                        <span className="font-bold text-white">{rec.label}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-300">{rec.wheelName}</td>
                    <td className="px-5 py-3.5 text-xs">
                      <span className={rec.eliminated ? 'text-rose-300' : 'text-emerald-300'}>
                        {rec.eliminated ? t.historyView.eliminatedTag : t.historyView.kept}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-400 font-mono-num">
                      {new Date(rec.timestamp).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
