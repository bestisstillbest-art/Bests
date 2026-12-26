import type { ImageArrangeMode, Language, ThemeId, WheelSlice } from '../types/wheel';
import { findDuplicates } from './smartParser';
import { smartShuffle } from './wheelMath';

export interface AssistantSuggestion {
  id: string;
  kind: 'theme' | 'cleanup' | 'font' | 'warning' | 'mode';
  title: string;
  reason: string;
  actionLabel?: string;
  patch?: {
    themeId?: ThemeId;
    fontSizeScale?: number;
    deduplicate?: boolean;
    imageOnlyMode?: boolean;
  };
}

/**
 * Pure beginner-friendly smart assistant.
 * Strictly advisory — never mutates user wheels unless explicitly accepted.
 */
export function analyzeWheelForSuggestions(
  slices: WheelSlice[],
  currentThemeId: ThemeId,
  lang: Language
): AssistantSuggestion[] {
  const isAr = lang === 'ar';
  const suggestions: AssistantSuggestion[] = [];
  const active = slices.filter((s) => !s.eliminated);
  const labels = active.map((s) => s.label.trim());
  const combined = labels.join(' ').toLowerCase();

  // 1. Input error check: too few items
  if (active.length < 2) {
    suggestions.push({
      id: 'warn-few',
      kind: 'warning',
      title: isAr ? 'أضف عنصرين على الأقل' : 'Add at least 2 items',
      reason: isAr
        ? 'العجلة تحتاج عنصرين أو أكثر لتتمكن من الدوران.'
        : 'The wheel needs two or more choices before spinning.',
    });
    return suggestions;
  }

  // 2. Input error check: duplicate entries
  const dupes = findDuplicates(labels);
  if (dupes.length > 0) {
    suggestions.push({
      id: 'cleanup-dupes',
      kind: 'cleanup',
      title: isAr
        ? `تم اكتشاف ${dupes.length} عنصر مكرر`
        : `Found ${dupes.length} duplicate entry`,
      reason: isAr
        ? `مثل "${dupes[0].value}". إزالة التكرار تجعل الفرص متساوية ونظيفة.`
        : `Such as "${dupes[0].value}". Removing duplicates keeps odds fair and clean.`,
      actionLabel: isAr ? 'إزالة التكرار' : 'Remove Duplicates',
      patch: { deduplicate: true },
    });
  }

  // 3. Input error check: empty/blank labels
  const emptyCount = active.filter((s) => !s.label.trim() && !s.image).length;
  if (emptyCount > 0) {
    suggestions.push({
      id: 'warn-empty',
      kind: 'warning',
      title: isAr
        ? `توجد ${emptyCount} خانات فارغة`
        : `${emptyCount} blank item(s) detected`,
      reason: isAr
        ? 'أضف اسماً أو صورة لكل قسم حتى يظهر بشكل واضح على العجلة.'
        : 'Add a label or image to every slice so nothing looks blank.',
    });
  }

  // 4. Image-heavy wheel advice
  const imageCount = active.filter((s) => Boolean(s.image)).length;
  if (imageCount >= 2 && imageCount >= active.length * 0.6) {
    if (currentThemeId !== 'dark-premium' && currentThemeId !== 'minimal') {
      suggestions.push({
        id: 'theme-images',
        kind: 'theme',
        title: isAr ? 'تصميم مقترح لعجلة الصور' : 'Best design for photo wheels',
        reason: isAr
          ? 'تصميم "داكن فاخر" يبرز الصور بوضوح دون تشتيت الألوان.'
          : 'Dark Premium keeps your photos bold and distraction-free.',
        actionLabel: isAr ? 'تجربة داكن فاخر' : 'Try Dark Premium',
        patch: { themeId: 'dark-premium' },
      });
    }
    suggestions.push({
      id: 'mode-img-only',
      kind: 'mode',
      title: isAr ? 'إظهار الصور فقط' : 'Focus on images only',
      reason: isAr
        ? 'يمكنك إخفاء النصوص لعرض صور أكبر وأنقى داخل كل قسم.'
        : 'Hide slice labels to give every photo maximum space.',
      actionLabel: isAr ? 'إخفاء الأسماء' : 'Images Only',
      patch: { imageOnlyMode: true },
    });
  } else {
    // 5. Smart theme suggestion based on content / item count
    if (active.length >= 14 && currentThemeId !== 'rainbow' && currentThemeId !== 'colorful-3d') {
      suggestions.push({
        id: 'theme-many',
        kind: 'theme',
        title: isAr ? 'تصميم أفضل للقوائم الطويلة' : 'Clearer theme for long lists',
        reason: isAr
          ? `لديك ${active.length} عنصراً. تصميم "ألوان ثلاثية الأبعاد" يميز كل قسم بوضوح.`
          : `With ${active.length} items, Colorful 3D makes adjacent slices pop cleanly.`,
        actionLabel: isAr ? 'تطبيق Colorful 3D' : 'Apply Colorful 3D',
        patch: { themeId: 'colorful-3d', fontSizeScale: 0.9 },
      });
    } else if (/فاكه|fruit|dragon|fire|ice|نار|ثلج|تنين/.test(combined) && currentThemeId !== 'fire') {
      suggestions.push({
        id: 'theme-fruits',
        kind: 'theme',
        title: isAr ? 'تصميم مقترح لعجلة الفواكه' : 'Suggested theme for fruits',
        reason: isAr
          ? 'الألوان الدافئة في تصميم "لهب ناري" تناسب عناصر القوة والفواكه.'
          : 'Warm energetic tones in Fire match fruit and elemental themes.',
        actionLabel: isAr ? 'تطبيق لهب ناري' : 'Apply Fire',
        patch: { themeId: 'fire' },
      });
    } else if (/game|minecraft|roblox|valorant|لعبة|ألعاب|فيفا|ماين/.test(combined) && currentThemeId !== 'neon') {
      suggestions.push({
        id: 'theme-gaming',
        kind: 'theme',
        title: isAr ? 'تصميم مقترح لعجلة الألعاب' : 'Suggested theme for gaming',
        reason: isAr
          ? 'تصميم "نيون جيمنج" يمنح عجلة الألعاب طابعاً حماسياً واضحاً.'
          : 'Neon Gaming gives game night wheels crisp energy.',
        actionLabel: isAr ? 'تطبيق نيون جيمنج' : 'Apply Neon Gaming',
        patch: { themeId: 'neon' },
      });
    }
  }

  // 6. Long labels readability hint
  const hasLongLabel = labels.some((l) => l.length > 22);
  if (hasLongLabel) {
    suggestions.push({
      id: 'font-long',
      kind: 'font',
      title: isAr ? 'تحسين وضوح الأسماء الطويلة' : 'Improve long text fit',
      reason: isAr
        ? 'بعض الخيارات طويلة؛ تصغير الخط قليلاً يمنع القص داخل القسم.'
        : 'A few labels are long; slightly smaller text fits cleanly inside each wedge.',
      actionLabel: isAr ? 'ضبط حجم الخط' : 'Adjust Font Size',
      patch: { fontSizeScale: 0.85 },
    });
  }

  return suggestions.slice(0, 3);
}

/**
 * Strictly maps image items[i] to names[i] in original sequential order without shuffling.
 */
export function pairImagesWithNames<T extends { label: string }>(
  items: T[],
  names: string[]
): T[] {
  return items.map((item, idx) => {
    const candidate = names[idx]?.trim();
    return candidate ? { ...item, label: candidate } : item;
  });
}

/**
 * Arrange an ordered array of images/slices ONLY when explicitly invoked by the user.
 * - preserve: returns identical shallow copy in original order
 * - smart: interleaves items with/without labels and alternates halves for visual variety
 * - shuffle: crypto-backed Fisher-Yates shuffle
 */
export function arrangeItemsByMode<T extends { label?: string; image?: string }>(
  items: T[],
  mode: ImageArrangeMode,
  rngFn?: () => number
): T[] {
  if (mode === 'preserve' || items.length <= 2) {
    return [...items];
  }
  if (mode === 'shuffle') {
    return smartShuffle(items, rngFn);
  }
  // Smart arrange: interleave first half & second half to space adjacent pasted frames evenly
  const mid = Math.ceil(items.length / 2);
  const firstHalf = items.slice(0, mid);
  const secondHalf = items.slice(mid);
  const result: T[] = [];
  for (let i = 0; i < firstHalf.length; i++) {
    result.push(firstHalf[i]);
    if (secondHalf[i]) result.push(secondHalf[i]);
  }
  return result;
}

/**
 * Move an item cleanly from fromIndex to toIndex preserving all other item positions.
 */
export function reorderItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}
