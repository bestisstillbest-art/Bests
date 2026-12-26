import React, { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Dice5,
  FileText,
  Gamepad2,
  HelpCircle,
  ImagePlus,
  LayoutGrid,
  Palette,
  Scale,
  Shuffle,
  Sparkles,
  Swords,
  Hash,
  Users,
  Apple,
  ArrowLeft,
  ArrowRight,
  Play,
} from 'lucide-react';
import type { Language, PageRoute, ThemeId, ThemePalette, WheelData } from '../../types/wheel';
import { getT } from '../../utils/i18n';
import { QUICK_TEMPLATES } from '../../utils/presets';
import { DEFAULT_WHEEL_SETTINGS, DESIGN_PRESET_IDS, WHEEL_THEMES } from '../../utils/themes';
import { WheelCanvas } from '../WheelCanvas';

interface HomeViewProps {
  lang: Language;
  wheels: WheelData[];
  activeWheel: WheelData;
  theme: ThemePalette;
  onNavigate: (route: PageRoute) => void;
  onQuickStartText: () => void;
  onQuickStartImages: () => void;
  onSelectWheel: (wheelId: string) => void;
  onApplyPresetTemplate: (templateId: string) => void;
  onApplyDesignTheme: (themeId: ThemeId) => void;
  onRandomDesign: () => void;
}

const PRESET_ICON_MAP: Record<string, typeof Users> = {
  tpl_names: Users,
  tpl_fruits: Apple,
  tpl_games: Gamepad2,
  tpl_challenges: Swords,
  tpl_colors: Palette,
  tpl_numbers: Hash,
  tpl_questions: HelpCircle,
  tpl_images: ImagePlus,
  tpl_decisions: Scale,
  tpl_random: Shuffle,
};

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  wheels,
  activeWheel,
  theme,
  onNavigate,
  onQuickStartText,
  onQuickStartImages,
  onSelectWheel,
  onApplyPresetTemplate,
  onApplyDesignTheme,
  onRandomDesign,
}) => {
  const isAr = lang === 'ar';
  const t = getT(lang);
  const presetsRef = useRef<HTMLElement | null>(null);
  const DirArrow = isAr ? ArrowLeft : ArrowRight;

  const sampleSlices = useMemo(
    () =>
      (isAr ? ['1', '2', '3', '4', '5', '6'] : ['1', '2', '3', '4', '5', '6']).map((label, idx) => ({
        id: `demo_${idx}`,
        label,
        weight: 1,
      })),
    [isAr]
  );

  const scrollToPresets = () => {
    presetsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Ultra-Simple Quick Start Hero */}
      <section className="mx-auto max-w-5xl space-y-8 pt-2 sm:pt-4">
        <div className="text-center space-y-3">
          <h1 className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {isAr ? 'أنشئ عجلة حظ جميلة في ثوانٍ' : 'Create a stunning wheel in seconds'}
          </h1>
          <p className="mx-auto max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
            {isAr
              ? 'اختر طريقة البداية التي تناسبك. يمكنك تعديل كل شيء لاحقاً بسهولة.'
              : 'Pick how you want to start. You can customize every detail afterward.'}
          </p>
        </div>

        {/* 3 Big Clear Quick Start Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" data-testid="quick-start-cards">
          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            onClick={onQuickStartText}
            data-testid="quickstart-text-btn"
            className="glass-panel-elevated group flex flex-col items-start justify-between rounded-3xl p-6 text-start transition-colors hover:border-amber-400/50"
          >
            <div className="space-y-4">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-slate-950 shadow-lg"
                style={{ backgroundColor: theme.accent }}
              >
                <FileText className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-white">
                  {isAr ? 'إنشاء عجلة من النصوص' : 'Create from Text'}
                </h2>
                <p className="text-xs leading-relaxed text-slate-400">
                  {isAr
                    ? 'الصق قائمة أسماء أو خيارات من الملاحظات أو Excel دفعة واحدة.'
                    : 'Paste a list of names or items from Notes or Excel in one click.'}
                </p>
              </div>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 group-hover:text-amber-200">
              <span>{isAr ? 'ابدأ اللصق الذكي' : 'Open Smart Paste'}</span>
              <DirArrow className="h-4 w-4" />
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            onClick={onQuickStartImages}
            data-testid="quickstart-images-btn"
            className="glass-panel-elevated group flex flex-col items-start justify-between rounded-3xl p-6 text-start transition-colors hover:border-sky-400/50"
          >
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-400 text-slate-950 shadow-lg">
                <ImagePlus className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-white">
                  {isAr ? 'إنشاء عجلة من الصور' : 'Create from Images'}
                </h2>
                <p className="text-xs leading-relaxed text-slate-400">
                  {isAr
                    ? 'الصق عدة صور بـ Ctrl+V أو ارفعها من هاتفك مع حفظ الترتيب الأصلي.'
                    : 'Paste multiple photos with Ctrl+V or upload from your phone in order.'}
                </p>
              </div>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 group-hover:text-sky-200">
              <span>{isAr ? 'افتح لصق الصور' : 'Open Image Paste'}</span>
              <DirArrow className="h-4 w-4" />
            </span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.99 }}
            onClick={scrollToPresets}
            data-testid="quickstart-presets-btn"
            className="glass-panel-elevated group flex flex-col items-start justify-between rounded-3xl p-6 text-start transition-colors hover:border-purple-400/50"
          >
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-400 text-slate-950 shadow-lg">
                <LayoutGrid className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-extrabold text-white">
                  {isAr ? 'اختيار تصميم جاهز' : 'Choose a Ready Design'}
                </h2>
                <p className="text-xs leading-relaxed text-slate-400">
                  {isAr
                    ? 'تصفح 10 أنواع عجلات و10 تصميمات جاهزة بمعاينة حقيقية قبل الاختيار.'
                    : 'Browse 10 wheel types and 10 luxury designs with live previews.'}
                </p>
              </div>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-purple-300 group-hover:text-purple-200">
              <span>{isAr ? 'تصفح الاقتراحات' : 'Browse Presets'}</span>
              <DirArrow className="h-4 w-4" />
            </span>
          </motion.button>
        </div>

        {/* Quiet quick action strip */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('spin')}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-white/15"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>
              {isAr ? `متابعة: ${activeWheel.name}` : `Continue: ${activeWheel.name}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onRandomDesign}
            data-testid="random-design-btn"
            className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <Dice5 className="h-4 w-4" style={{ color: theme.accent }} />
            <span>{isAr ? 'تصميم عشوائي (Random Design)' : 'Random Design'}</span>
          </button>
        </div>
      </section>

      {/* 10 Smart Wheel Type Presets */}
      <section ref={presetsRef} className="space-y-4 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              {isAr ? 'اقتراحات أنواع العجلات الجاهزة' : 'Smart Wheel Presets'}
            </h2>
            <p className="text-xs text-slate-400">
              {isAr
                ? 'اضغط على أي قالب لإنشاء العجلة وتطبيق الألوان والاختيارات تلقائياً.'
                : 'Click any preset to create the wheel with matching colors and starter items.'}
            </p>
          </div>
        </div>

        <div
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5"
          data-testid="wheel-presets-grid"
        >
          {QUICK_TEMPLATES.map((tpl) => {
            const tplTheme = WHEEL_THEMES[tpl.themeId];
            const Icon = PRESET_ICON_MAP[tpl.id] || Sparkles;
            const previewSlices = (isAr ? tpl.itemsAr : tpl.itemsEn)
              .slice(0, 6)
              .map((label, idx) => ({
                id: `${tpl.id}_${idx}`,
                label,
                weight: 1,
                color: tpl.colors?.[idx],
              }));

            return (
              <button
                key={tpl.id}
                type="button"
                data-testid={`preset-card-${tpl.id}`}
                onClick={() => onApplyPresetTemplate(tpl.id)}
                className="glass-panel group flex flex-col items-center rounded-2xl p-4 text-center transition-all hover:border-white/25 hover:bg-white/[0.06]"
              >
                <div className="mb-3 transition-transform duration-200 group-hover:scale-105">
                  <WheelCanvas
                    slices={previewSlices}
                    settings={{ ...DEFAULT_WHEEL_SETTINGS, themeId: tpl.themeId }}
                    theme={tplTheme}
                    globalSoundEnabled={false}
                    globalVolume={0}
                    sizePx={98}
                    interactive={false}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: tplTheme.accent }} />
                  <span className="whitespace-nowrap">{isAr ? tpl.nameAr : tpl.nameEn}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-400 line-clamp-2">
                  {isAr ? tpl.descAr : tpl.descEn}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 10 Design Style Presets with Real Canvas Previews */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">
              {isAr ? 'مكتبة التصميمات الجاهزة (معاينة حية)' : 'Ready Design Themes'}
            </h2>
            <p className="text-xs text-slate-400">
              {isAr
                ? 'اضغط على أي تصميم لتطبيقه فوراً على عجلتك الحالية.'
                : 'Click any theme to preview and apply it immediately to your active wheel.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onRandomDesign}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/15"
          >
            <Dice5 className="h-4 w-4" />
            <span>{isAr ? 'Random Design' : 'Random Design'}</span>
          </button>
        </div>

        <div
          className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5"
          data-testid="design-presets-grid"
        >
          {DESIGN_PRESET_IDS.map((themeId) => {
            const palette = WHEEL_THEMES[themeId];
            const isSelected = activeWheel.settings.themeId === themeId;
            return (
              <button
                key={themeId}
                type="button"
                data-testid={`home-design-${themeId}`}
                onClick={() => onApplyDesignTheme(themeId)}
                className={`glass-panel group flex flex-col items-center rounded-2xl p-3.5 text-center transition-all ${
                  isSelected
                    ? 'ring-2 ring-amber-400/75 bg-white/[0.08]'
                    : 'hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <div className="mb-2.5 transition-transform duration-200 group-hover:scale-105">
                  <WheelCanvas
                    slices={sampleSlices}
                    settings={{ ...DEFAULT_WHEEL_SETTINGS, themeId }}
                    theme={palette}
                    globalSoundEnabled={false}
                    globalVolume={0}
                    sizePx={88}
                    interactive={false}
                  />
                </div>
                <span className="text-xs font-bold text-white whitespace-nowrap">
                  {isAr ? palette.nameAr : palette.nameEn}
                </span>
                <div className="mt-1.5 flex -space-x-1 rtl:space-x-reverse">
                  {palette.sliceColors.slice(0, 4).map((c, idx) => (
                    <span
                      key={idx}
                      className="h-2.5 w-2.5 rounded-full border border-slate-950"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiet Recent Wheels Strip */}
      {wheels.length > 0 && (
        <section className="space-y-3 border-t border-white/10 pt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">{t.home.yourWheels}</h2>
            <button
              type="button"
              onClick={() => onNavigate('wheels')}
              className="text-xs font-semibold text-slate-400 hover:text-white"
            >
              {t.nav.wheels}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {wheels.slice(0, 4).map((w) => {
              const wTheme = WHEEL_THEMES[w.settings.themeId];
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    onSelectWheel(w.id);
                    onNavigate('spin');
                  }}
                  className="glass-panel flex items-center gap-3 rounded-2xl p-3 text-start transition-colors hover:border-white/25"
                >
                  <WheelCanvas
                    slices={w.slices.filter((s) => !s.eliminated)}
                    settings={w.settings}
                    theme={wTheme}
                    globalSoundEnabled={false}
                    globalVolume={0}
                    sizePx={56}
                    interactive={false}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">{w.name}</p>
                    <p className="text-[11px] text-slate-400">
                      <span className="font-mono-num">{w.slices.length}</span> {t.common.items}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
