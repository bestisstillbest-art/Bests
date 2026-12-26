import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ClipboardPaste,
  Crop,
  GripVertical,
  Link2,
  ListOrdered,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ImageArrangeMode,
  Language,
  PageRoute,
  ThemePalette,
  WheelData,
  WheelSlice,
} from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { compressImageFile } from '../../utils/storage';
import { generateId } from '../../utils/wheelMath';
import { parseSmartList } from '../../utils/smartParser';
import { arrangeItemsByMode, pairImagesWithNames, reorderItem } from '../../utils/smartAssistant';
import { WheelCanvas } from '../WheelCanvas';

interface StagedItem {
  id: string;
  label: string;
  description?: string;
  image?: string;
}

interface ImageWheelViewProps {
  lang: Language;
  wheel: WheelData;
  theme: ThemePalette;
  onAddSlices: (newSlices: WheelSlice[]) => void;
  onReorderSlices: (nextSlices: WheelSlice[]) => void;
  onUpdateSettings: (patch: Partial<WheelData['settings']>) => void;
  onUpdateSlice: (sliceId: string, patch: Partial<WheelSlice>) => void;
  onDeleteSlice: (sliceId: string) => void;
  onOpenCropModal: (slice: WheelSlice) => void;
  onNavigate: (route: PageRoute) => void;
}

export const ImageWheelView: React.FC<ImageWheelViewProps> = ({
  lang,
  wheel,
  theme,
  onAddSlices,
  onReorderSlices,
  onUpdateSettings,
  onUpdateSlice,
  onDeleteSlice,
  onOpenCropModal,
  onNavigate,
}) => {
  const isAr = lang === 'ar';
  const t = getT(lang);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = useRef<string | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [pairNamesInput, setPairNamesInput] = useState('');
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [arrangeMode, setArrangeMode] = useState<ImageArrangeMode>('preserve');
  const [stagedItems, setStagedItems] = useState<StagedItem[]>([]);
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);

  const flashFeedback = (msg: string) => {
    setPasteFeedback(msg);
    window.setTimeout(() => setPasteFeedback(null), 2600);
  };

  /**
   * Process an ordered array of image Files and optional paired text lines
   * without altering their original order.
   */
  const ingestFilesAndText = async (files: File[], rawText?: string) => {
    const imageFiles = files.filter((f) => /image\/(png|jpeg|webp|gif)/.test(f.type));
    const parsedNames = rawText?.trim() ? parseSmartList(rawText, 'auto').items : [];

    const nextStaged: StagedItem[] = [];

    // Sequential await strictly preserves original pasted/selected image order
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      try {
        const dataUrl = await compressImageFile(file, 420, 0.82);
        const fallbackName = file.name
          ? file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
          : isAr
            ? `صورة ${wheel.slices.length + stagedItems.length + i + 1}`
            : `Photo ${wheel.slices.length + stagedItems.length + i + 1}`;
        nextStaged.push({
          id: generateId('stg'),
          label: parsedNames[i] || fallbackName || (isAr ? `صورة ${i + 1}` : `Image ${i + 1}`),
          image: dataUrl,
        });
      } catch {
        // skip corrupt image
      }
    }

    // Mixed paste: extra text lines beyond image count become text-only items
    if (parsedNames.length > imageFiles.length) {
      for (let i = imageFiles.length; i < parsedNames.length; i++) {
        nextStaged.push({
          id: generateId('stg'),
          label: parsedNames[i],
        });
      }
    }

    if (nextStaged.length > 0) {
      setStagedItems((prev) => [...prev, ...nextStaged]);
      flashFeedback(
        isAr
          ? `تم تجهيز ${nextStaged.length} عنصر للمعاينة بالترتيب الأصلي`
          : `Staged ${nextStaged.length} item(s) in original order`
      );
    }
  };

  // Global Ctrl+V / Cmd+V listener while on the Image Wheel Studio
  useEffect(() => {
    const handleWindowPaste = (e: ClipboardEvent) => {
      // Allow normal typing/pasting inside text inputs unless clipboard carries image files
      const target = e.target as HTMLElement | null;
      const isFormField =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      const items = Array.from(e.clipboardData?.items || []);
      const files: File[] = [];
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
      const text = e.clipboardData?.getData('text/plain') || '';

      if (files.length > 0) {
        e.preventDefault();
        ingestFilesAndText(files, isFormField ? undefined : text);
      } else if (!isFormField && text.trim()) {
        // Mixed paste support: plain text pasted directly onto the paste zone
        e.preventDefault();
        ingestFilesAndText([], text);
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheel.slices.length, stagedItems.length, isAr]);

  const handleClipboardButton = async () => {
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const clipItems = await navigator.clipboard.read();
        const files: File[] = [];
        let collectedText = '';
        for (const ci of clipItems) {
          for (const type of ci.types) {
            if (type.startsWith('image/')) {
              const blob = await ci.getType(type);
              files.push(new File([blob], `pasted-${files.length + 1}.png`, { type }));
            } else if (type === 'text/plain') {
              const blob = await ci.getType(type);
              collectedText += (collectedText ? '\n' : '') + (await blob.text());
            }
          }
        }
        if (files.length > 0 || collectedText.trim()) {
          await ingestFilesAndText(files, collectedText);
          return;
        }
      }
      flashFeedback(
        isAr
          ? 'اضغط Ctrl+V مباشرة في هذه الصفحة أو اختر الصور من جهازك.'
          : 'Press Ctrl+V directly here, or choose images from your device.'
      );
    } catch {
      flashFeedback(
        isAr
          ? 'اضغط Ctrl+V للّصق السريع أو استخدم زر اختيار الصور.'
          : 'Use Ctrl+V to paste directly, or tap Choose Images.'
      );
    }
  };

  const commitStagedItems = (mode: 'append' | 'replace') => {
    if (stagedItems.length === 0) return;
    const slices: WheelSlice[] = stagedItems.map((it) => ({
      id: generateId('img'),
      label: it.label,
      description: it.description,
      weight: 1,
      image: it.image,
      imageScale: 1,
      showLabelWithImage: !wheel.settings.imageOnlyMode,
    }));
    if (mode === 'replace') {
      onReorderSlices(slices);
    } else {
      onAddSlices(slices);
    }
    setStagedItems([]);
    flashFeedback(
      isAr ? `تم اعتماد ${slices.length} عنصر في العجلة!` : `Added ${slices.length} item(s) to wheel!`
    );
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = urlInput.trim();
    if (!clean) return;
    setStagedItems((prev) => [
      ...prev,
      {
        id: generateId('stg'),
        label: isAr
          ? `صورة ${wheel.slices.length + prev.length + 1}`
          : `Photo ${wheel.slices.length + prev.length + 1}`,
        image: clean,
      },
    ]);
    setUrlInput('');
  };

  const handleReplaceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replaceTargetIdRef.current;
    if (!file || !targetId) return;
    try {
      const dataUrl = await compressImageFile(file, 420, 0.82);
      onUpdateSlice(targetId, { image: dataUrl });
      flashFeedback(isAr ? 'تم استبدال الصورة دون تغيير البقية' : 'Image replaced in place');
    } catch {
      // ignore invalid file
    }
    replaceTargetIdRef.current = null;
    e.target.value = '';
  };

  const handleApplyArrangement = (mode: ImageArrangeMode) => {
    setArrangeMode(mode);
    if (mode === 'preserve') {
      flashFeedback(isAr ? 'تم تفعيل حفظ الترتيب الأصلي' : 'Original order preserved');
      return;
    }
    const arranged = arrangeItemsByMode(wheel.slices, mode);
    onReorderSlices(arranged);
    flashFeedback(
      mode === 'smart'
        ? isAr
          ? 'تم الترتيب الذكي للصور'
          : 'Smart arrange applied'
        : isAr
          ? 'تم خلط الصور عشوائياً'
          : 'Images shuffled'
    );
  };

  const handleApplyPairing = () => {
    const names = parseSmartList(pairNamesInput, 'auto').items;
    if (names.length === 0) return;
    const paired = pairImagesWithNames(wheel.slices, names);
    onReorderSlices(paired);
    setPairNamesInput('');
    flashFeedback(
      isAr
        ? `تم ربط ${Math.min(names.length, wheel.slices.length)} اسم بالصور بالترتيب`
        : `Paired ${Math.min(names.length, wheel.slices.length)} name(s) in exact order`
    );
  };

  const previewNames = parseSmartList(pairNamesInput, 'auto').items;
  const imageCount = wheel.slices.filter((s) => Boolean(s.image)).length;

  return (
    <div className="space-y-6 pb-12">
      {/* Hidden input for replacing a single image in-place */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleReplaceFileSelected}
        className="hidden"
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {isAr ? 'لصق وإدارة الصور المتعددة' : 'Smart Multi-Image Paste'}
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            {isAr
              ? 'الصق عدة صور بـ Ctrl+V أو ارفعها من هاتفك. يتم الحفاظ على الترتيب الأصلي تلقائياً ويمكنك ربط الأسماء والسحب لإعادة الترتيب.'
              : 'Paste multiple photos with Ctrl+V or upload from your phone. Original order is preserved automatically.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('spin')}
          className="flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-slate-950 transition-transform hover:scale-[1.02]"
          style={{ backgroundColor: theme.accent }}
        >
          <Play className="h-4 w-4 fill-current" />
          <span className="whitespace-nowrap">{t.imagesView.openOnStage}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="space-y-5 xl:col-span-7">
          {/* Smart Multi-Image & Mixed Paste Zone */}
          <div
            data-testid="multi-image-paste-zone"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFiles(true);
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFiles(false);
              const files = Array.from(e.dataTransfer.files);
              const text = e.dataTransfer.getData('text/plain');
              ingestFilesAndText(files, text);
            }}
            className={`glass-panel rounded-3xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
              isDraggingFiles ? 'border-amber-400 bg-amber-400/10' : 'border-white/20'
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                if (e.target.files) ingestFilesAndText(Array.from(e.target.files));
                e.target.value = '';
              }}
              className="hidden"
            />
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
              <ClipboardPaste className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-white">
              {isAr
                ? 'الصق صوراً ونصوصاً هنا (Ctrl+V) أو اسحب وأفلت'
                : 'Paste images & text here (Ctrl+V) or drag & drop'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {isAr
                ? 'يدعم لصق صور متعددة · نصوص فقط · صور مع أسماء · يحفظ نفس الترتيب الأصلي'
                : 'Supports multi-image paste, text only, or mixed image + name paste in original order'}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                data-testid="clipboard-paste-btn"
                onClick={handleClipboardButton}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: theme.accent }}
              >
                <ClipboardPaste className="h-4 w-4" />
                <span>{isAr ? 'لصق من الحافظة (Paste)' : 'Paste from Clipboard'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/15"
              >
                <Upload className="h-4 w-4" />
                <span>{isAr ? 'رفع صور من الجهاز' : 'Upload Photos'}</span>
              </button>
            </div>

            {pasteFeedback && (
              <p className="mt-3 text-xs font-semibold text-emerald-300">{pasteFeedback}</p>
            )}
          </div>

          {/* Staged Preview Before Approving Items */}
          {stagedItems.length > 0 && (
            <div className="glass-panel-elevated rounded-3xl p-5 space-y-3 border border-amber-400/35">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">
                  {isAr
                    ? `معاينة قبل الاعتماد (${stagedItems.length} عنصر)`
                    : `Preview before adding (${stagedItems.length} item(s))`}
                </span>
                <button
                  type="button"
                  onClick={() => setStagedItems([])}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  {t.common.clear}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 max-h-56 overflow-y-auto pe-1">
                {stagedItems.map((it, idx) => (
                  <div
                    key={it.id}
                    className="relative rounded-xl border border-white/10 bg-black/35 overflow-hidden p-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => setStagedItems((p) => p.filter((x) => x.id !== it.id))}
                      aria-label={t.common.delete}
                      className="absolute top-1 end-1 z-10 rounded-full bg-black/75 p-1 text-slate-300 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    {it.image && (
                      <img
                        src={it.image}
                        alt={it.label}
                        referrerPolicy="no-referrer"
                        className="h-16 w-full rounded-lg object-cover mb-1.5"
                      />
                    )}
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-mono-num text-amber-300 font-bold">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={it.label}
                        onChange={(e) =>
                          setStagedItems((prev) =>
                            prev.map((x) => (x.id === it.id ? { ...x, label: e.target.value } : x))
                          )
                        }
                        className="min-w-0 flex-1 bg-transparent text-[11px] text-white focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => commitStagedItems('append')}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold text-slate-950"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Check className="h-4 w-4" />
                  <span>{isAr ? 'إضافة إلى العجلة' : 'Approve & Append'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => commitStagedItems('replace')}
                  className="rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15"
                >
                  {isAr ? 'استبدال العجلة' : 'Replace Wheel'}
                </button>
              </div>
            </div>
          )}

          {/* URL Add + Order Modes + Image-Only Switch */}
          <div className="glass-panel rounded-2xl p-4 space-y-4">
            <form onSubmit={handleAddUrl} className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={t.imagesView.addUrlPlaceholder}
                  className="w-full rounded-xl border border-white/12 bg-black/35 py-2.5 ps-9 pe-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap"
              >
                {t.imagesView.bulkUrlBtn}
              </button>
            </form>

            {/* 3 Explicit Image Ordering Modes */}
            <div className="space-y-2 border-t border-white/10 pt-3">
              <span className="text-[11px] font-semibold text-slate-400 block">
                {isAr
                  ? 'نظام ترتيب الصور (لا يتغير تلقائياً إلا عند اختيارك):'
                  : 'Image Order Mode (never changes unless you click):'}
              </span>
              <div className="grid grid-cols-3 gap-2" data-testid="image-order-modes">
                <button
                  type="button"
                  onClick={() => handleApplyArrangement('preserve')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-[11px] font-bold transition-colors ${
                    arrangeMode === 'preserve'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <ListOrdered className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isAr ? 'حفظ الترتيب' : 'Preserve Order'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleApplyArrangement('smart')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-[11px] font-bold transition-colors ${
                    arrangeMode === 'smart'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isAr ? 'ترتيب ذكي' : 'Smart Arrange'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleApplyArrangement('shuffle')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-[11px] font-bold transition-colors ${
                    arrangeMode === 'shuffle'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-black/25 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{isAr ? 'خلط عشوائي' : 'Random Shuffle'}</span>
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-white/10">
              <span className="text-xs font-semibold text-slate-200">{t.imagesView.imageOnlyToggle}</span>
              <input
                type="checkbox"
                checked={wheel.settings.imageOnlyMode}
                onChange={(e) => onUpdateSettings({ imageOnlyMode: e.target.checked })}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>

          {/* Strict 1-to-1 Image <-> Name Pairing Tool */}
          <div className="glass-panel rounded-2xl p-4 space-y-3" data-testid="image-pairing-box">
            <div>
              <h3 className="text-xs font-bold text-white">
                {isAr ? 'ربط الأسماء بالصور حسب الترتيب' : 'Pair Names to Images in Order'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isAr
                  ? 'الصق الأسماء (الصورة #1 ← الاسم الأول، الصورة #2 ← الاسم الثاني...)'
                  : 'Paste names line by line (#1 → Image 1, #2 → Image 2...)'}
              </p>
            </div>
            <textarea
              rows={3}
              value={pairNamesInput}
              onChange={(e) => setPairNamesInput(e.target.value)}
              placeholder={isAr ? 'التنين\nالضوء\nالثلج' : 'Dragon\nLight\nIce'}
              className="w-full rounded-xl border border-white/12 bg-black/35 p-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
            {previewNames.length > 0 && wheel.slices.length > 0 && (
              <div className="space-y-1.5 rounded-xl bg-black/30 p-2.5 text-[11px] text-slate-300">
                {previewNames.slice(0, Math.min(4, wheel.slices.length)).map((nm, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="font-mono-num text-amber-300 font-bold">#{i + 1}</span>
                    <span className="truncate opacity-70">{wheel.slices[i]?.label}</span>
                    <span>←</span>
                    <span className="font-bold text-white truncate">{nm}</span>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              disabled={previewNames.length === 0 || wheel.slices.length === 0}
              onClick={handleApplyPairing}
              className="w-full rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-white hover:bg-white/15 disabled:opacity-40"
            >
              {isAr ? 'تطبيق ربط الأسماء بالترتيب' : 'Apply Ordered Name Pairing'}
            </button>
          </div>

          {/* Numbered Draggable Grid Gallery */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold">
                {isAr
                  ? `المعرض المرتب (${wheel.slices.length} عنصر · ${imageCount} صورة)`
                  : `Ordered Gallery (${wheel.slices.length} items · ${imageCount} photos)`}
              </span>
              <span className="text-[11px] text-slate-400">
                {isAr ? 'اسحب لتغيير الترتيب' : 'Drag to reorder'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {wheel.slices.map((slice, idx) => (
                <div
                  key={slice.id}
                  draggable
                  onDragStart={() => setDraggedIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedIdx !== null && draggedIdx !== idx) {
                      onReorderSlices(reorderItem(wheel.slices, draggedIdx, idx));
                    }
                    setDraggedIdx(null);
                  }}
                  onDragEnd={() => setDraggedIdx(null)}
                  className={`glass-panel overflow-hidden rounded-2xl transition-all ${
                    draggedIdx === idx ? 'opacity-50 ring-2 ring-amber-400' : ''
                  }`}
                >
                  <div className="relative h-28 bg-slate-900 flex items-center justify-center">
                    <span className="absolute top-2 start-2 z-10 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-0.5 text-[11px] font-bold font-mono-num text-amber-300">
                      <GripVertical className="h-3 w-3 opacity-70" />#{idx + 1}
                    </span>
                    {slice.image ? (
                      <img
                        src={slice.image}
                        alt={slice.label}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="px-2 text-center text-xs text-slate-500">{slice.label}</span>
                    )}
                  </div>

                  <div className="p-2.5 space-y-2">
                    <input
                      type="text"
                      value={slice.label}
                      aria-label={isAr ? `اسم العنصر ${idx + 1}` : `Name for item ${idx + 1}`}
                      onChange={(e) => onUpdateSlice(slice.id, { label: e.target.value })}
                      placeholder={isAr ? 'اسم اختياري...' : 'Optional name...'}
                      className="w-full rounded-lg bg-black/25 px-2 py-1 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400/50"
                    />
                    <input
                      type="text"
                      value={slice.description || ''}
                      aria-label={isAr ? `وصف العنصر ${idx + 1}` : `Description for item ${idx + 1}`}
                      onChange={(e) => onUpdateSlice(slice.id, { description: e.target.value })}
                      placeholder={isAr ? 'وصف اختياري...' : 'Optional note...'}
                      className="w-full rounded-lg bg-black/15 px-2 py-1 text-[11px] text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-white/20"
                    />

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenCropModal(slice)}
                        aria-label={t.imagesView.cropAdjust}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-white/10 py-1.5 text-[10px] font-semibold text-slate-200 hover:bg-white/15"
                      >
                        <Crop className="h-3 w-3" />
                        <span>{isAr ? 'قص' : 'Crop'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          replaceTargetIdRef.current = slice.id;
                          replaceInputRef.current?.click();
                        }}
                        aria-label={t.imagesView.replaceImg}
                        title={t.imagesView.replaceImg}
                        className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/15"
                      >
                        <RefreshCw className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onReorderSlices(reorderItem(wheel.slices, idx, idx - 1))}
                        aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                        className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/15 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === wheel.slices.length - 1}
                        onClick={() => onReorderSlices(reorderItem(wheel.slices, idx, idx + 1))}
                        aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                        className="rounded-lg bg-white/10 p-1.5 text-slate-200 hover:bg-white/15 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSlice(slice.id)}
                        aria-label={`${t.common.delete} ${slice.label}`}
                        className="rounded-lg bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Live Image Wheel Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-20">
          <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-6">
            <WheelCanvas
              slices={wheel.slices.filter((s) => !s.eliminated)}
              settings={wheel.settings}
              theme={theme}
              globalSoundEnabled={false}
              globalVolume={0}
              sizePx={typeof window !== 'undefined' && window.innerWidth < 640 ? 300 : 380}
              interactive={false}
            />
            <p className="mt-4 text-sm font-bold text-white">{wheel.name}</p>
            <p className="text-xs text-slate-400">
              <span className="font-mono-num text-white font-semibold">{imageCount}</span>{' '}
              {isAr ? 'صورة مضافة' : 'photo(s)'} ·{' '}
              <span className="font-mono-num">{wheel.slices.length}</span> {t.common.items}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
