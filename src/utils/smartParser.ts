import type { DelimiterMode, ParseResult } from '../types/wheel';

const LEADING_LIST_MARKER =
  /^\s*(?:(?:\d+|[\u0660-\u0669]+)\s*[\.\)\-–—:\/]|[-–—•●▪︎◦▸►*+]|\([a-zA-Z0-9\u0621-\u064A]+\)|\[[a-zA-Z0-9\u0621-\u064A]+\])\s*/;

const TRAILING_PUNCTUATION = /[\s,;،؛|]+$/;
const ZERO_WIDTH_CHARS = /[\u200B-\u200D\uFEFF]/g;

/**
 * Normalize raw pasted text from Excel, Word, Notes, WhatsApp, or plain text.
 */
export function normalizeRawText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(ZERO_WIDTH_CHARS, '')
    .replace(/\u00A0/g, ' ');
}

export function detectDelimiter(raw: string): DelimiterMode {
  const text = normalizeRawText(raw).trim();
  if (!text) return 'newline';

  const lines = text.split('\n').filter((l) => l.trim().length > 0);
  const tabCount = (text.match(/\t/g) || []).length;
  const pipeCount = (text.match(/\|/g) || []).length;
  const semiCount = (text.match(/[;؛]/g) || []).length;
  const commaCount = (text.match(/[,،]/g) || []).length;

  // Multi-line text with tabs usually comes from Excel or Google Sheets
  if (tabCount >= 2 && lines.length === 1) return 'tab';
  if (lines.length >= 2) {
    // Check if lines are actually comma-separated on a single block
    if (lines.length === 1 && commaCount >= 2) return 'comma';
    // Even if there are multiple lines, if every line looks like a separate entry keep newline
    return 'newline';
  }
  if (pipeCount >= 1) return 'pipe';
  if (semiCount >= 1) return 'semicolon';
  if (commaCount >= 1) return 'comma';
  if (tabCount >= 1) return 'tab';
  return 'newline';
}

export function cleanSingleItem(entry: string): string {
  let s = entry.replace(ZERO_WIDTH_CHARS, '').trim();
  // Strip repeated leading numbering / bullets (e.g. "1. ", "• ", "١) ")
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s.replace(LEADING_LIST_MARKER, '').trim();
  }
  // Collapse internal multi-spaces while keeping multi-word phrases intact
  s = s.replace(/\s{2,}/g, ' ');
  s = s.replace(TRAILING_PUNCTUATION, '').trim();
  return s;
}

export function splitByDelimiter(text: string, mode: DelimiterMode): string[] {
  switch (mode) {
    case 'newline':
      return text.split(/\n+/);
    case 'comma':
      return text.split(/[,،]+/);
    case 'semicolon':
      return text.split(/[;؛]+/);
    case 'pipe':
      return text.split(/\|+/);
    case 'tab':
      return text.split(/\t+|\n+/);
    case 'auto':
    default: {
      const detected = detectDelimiter(text);
      return splitByDelimiter(text, detected);
    }
  }
}

export function findDuplicates(items: string[]): { value: string; count: number }[] {
  const counts = new Map<string, { display: string; count: number }>();
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (!key) continue;
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { display: item.trim(), count: 1 });
    }
  }
  return Array.from(counts.values())
    .filter((v) => v.count > 1)
    .map((v) => ({ value: v.display, count: v.count }));
}

export function removeDuplicates(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item.trim());
  }
  return result;
}

/**
 * Parse arbitrary pasted text into clean, ordered, multi-word-safe wheel items
 * with duplicate detection and automatic Excel/Word/numbered list handling.
 */
export function parseSmartList(
  raw: string,
  delimiterMode: DelimiterMode = 'auto',
  options?: { deduplicate?: boolean }
): ParseResult {
  const normalized = normalizeRawText(raw);
  const detectedDelimiter = delimiterMode === 'auto' ? detectDelimiter(normalized) : delimiterMode;

  if (!normalized.trim()) {
    return {
      items: [],
      duplicates: [],
      detectedDelimiter,
      rawCount: 0,
      cleanedCount: 0,
    };
  }

  let tokens = splitByDelimiter(normalized, detectedDelimiter);

  // Special case: Excel paste where lines contain tab-separated columns (e.g. "Item\tWeight" or multiple cells)
  if (detectedDelimiter === 'newline' && tokens.some((t) => t.includes('\t'))) {
    const expanded: string[] = [];
    for (const line of tokens) {
      const cells = line.split('\t').map((c) => c.trim()).filter(Boolean);
      if (cells.length === 1) {
        expanded.push(cells[0]);
      } else if (cells.length > 1) {
        // If second cell is purely numeric ignore it as row index/weight, else flatten cells
        const isAllText = cells.some((c) => isNaN(Number(c)));
        if (isAllText && cells.every((c) => isNaN(Number(c)))) {
          expanded.push(...cells);
        } else {
          // Prefer the non-numeric label cell
          const textCells = cells.filter((c) => isNaN(Number(c)));
          expanded.push(...(textCells.length ? textCells : cells));
        }
      }
    }
    tokens = expanded;
  }

  const rawCount = tokens.filter((t) => t.trim().length > 0).length;
  const cleaned = tokens.map(cleanSingleItem).filter((item) => item.length > 0);
  const duplicates = findDuplicates(cleaned);
  const finalItems = options?.deduplicate ? removeDuplicates(cleaned) : cleaned;

  return {
    items: finalItems,
    duplicates,
    detectedDelimiter,
    rawCount,
    cleanedCount: finalItems.length,
  };
}

export function sortItemsSmart(items: string[], locale: 'ar' | 'en' = 'ar'): string[] {
  return [...items].sort((a, b) => a.localeCompare(b, locale === 'ar' ? 'ar' : 'en', { numeric: true }));
}

export const SMART_SUGGESTIONS: Record<'ar' | 'en', { title: string; items: string[] }[]> = {
  ar: [
    {
      title: 'فواكه بلوكس فروت',
      items: [
        'فاكهة الضوء',
        'فاكهة التنين',
        'فاكهة النار',
        'فاكهة الثلج',
        'فاكهة الظلام',
        'فاكهة البوذا',
        'فاكهة البرق',
        'فاكهة العجين',
      ],
    },
    {
      title: 'تحديات السهرة',
      items: [
        'تحدي بدون ضحك لمدة دقيقة',
        'تقليد صوت شخصية مشهورة',
        'الإجابة على سؤال صريح',
        'اختيار عضو لتنفيذ حكم',
        'رسم شيء وأنت مغمض العينين',
        'تحدث بالفصحى لمدة 5 دقائق',
      ],
    },
    {
      title: 'ماذا نأكل اليوم؟',
      items: ['شاورما دجاج', 'بيتزا مارجريتا', 'برجر لحم', 'سوشي', 'باستا ألفريدو', 'كبسة سعودية', 'تاكو مكسيكي', 'مندي لحم'],
    },
    {
      title: 'جوائز المسابقة',
      items: ['بطاقة هدية 100$', 'سماعة لاسلكية', 'اشتراك شهري VIP', 'حظ أوفر المرة القادمة', 'قسيمة خصم 50%', 'جائزة كبرى مفاجئة'],
    },
  ],
  en: [
    {
      title: 'Elemental Fruits',
      items: ['Light Fruit', 'Dragon Fruit', 'Flame Fruit', 'Ice Fruit', 'Dark Fruit', 'Buddha Fruit', 'Rumble Fruit', 'Dough Fruit'],
    },
    {
      title: 'Party Challenges',
      items: [
        'No laughing for 60 seconds',
        'Do a famous voice impression',
        'Answer a truth question',
        'Pick someone for a dare',
        'Draw blindfolded',
        'Speak in rhyme for 2 mins',
      ],
    },
    {
      title: 'Dinner Picker',
      items: ['Shawarma', 'Wood-Fired Pizza', 'Smash Burger', 'Sushi Roll', 'Pasta Alfredo', 'Spicy Ramen', 'Street Tacos', 'Thai Curry'],
    },
    {
      title: 'Giveaway Prizes',
      items: ['$100 Gift Card', 'Wireless Headset', 'VIP Membership', 'Try Again', '50% Discount Code', 'Grand Mystery Box'],
    },
  ],
};
