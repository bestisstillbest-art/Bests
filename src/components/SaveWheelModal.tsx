import React, { useEffect, useState } from 'react';
import { Copy, Save, Star, X } from 'lucide-react';
import type { Language, WheelData } from '../types/wheel';

interface SaveWheelModalProps {
  open: boolean;
  wheel: WheelData;
  lang: Language;
  accentColor: string;
  mode?: 'save' | 'edit';
  onClose: () => void;
  onConfirm: (input: { name: string; description: string; favorite: boolean; saveAsCopy: boolean }) => void;
}

export const SaveWheelModal: React.FC<SaveWheelModalProps> = ({
  open,
  wheel,
  lang,
  accentColor,
  mode = 'save',
  onClose,
  onConfirm,
}) => {
  const ar = lang === 'ar';
  const [name, setName] = useState(wheel.name);
  const [description, setDescription] = useState(wheel.description ?? '');
  const [favorite, setFavorite] = useState(Boolean(wheel.favorite));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(wheel.name);
      setDescription(wheel.description ?? '');
      setFavorite(Boolean(wheel.favorite));
      setError('');
    }
  }, [open, wheel]);

  if (!open) return null;

  const submit = (saveAsCopy: boolean) => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(ar ? 'يرجى إدخال اسم للعجلة' : 'Please enter a wheel name');
      return;
    }
    onConfirm({
      name: trimmed,
      description: description.trim(),
      favorite,
      saveAsCopy,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      data-testid="save-wheel-modal"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-md rounded-3xl border border-white/15 bg-[#0b101d] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              {mode === 'edit'
                ? ar
                  ? 'تعديل بيانات العجلة'
                  : 'Edit Wheel Details'
                : ar
                  ? 'حفظ العجلة في عجلاتي'
                  : 'Save Wheel to My Wheels'}
            </h2>
            <p className="text-xs text-slate-400">
              {ar
                ? 'يحفظ جميع النصوص والصور والترتيب والألوان والتصميم والإعدادات.'
                : 'Saves all items, images, order, colors, theme, and settings.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              {ar ? 'اسم العجلة' : 'Wheel Name'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              data-testid="save-wheel-name-input"
              placeholder={ar ? 'مثال: عجلة المسابقة الكبرى' : 'e.g., Prize Giveaway Wheel'}
              className="w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
            {error && <p className="text-xs font-medium text-rose-300">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              {ar ? 'وصف اختياري' : 'Description (optional)'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={ar ? 'ملاحظة قصيرة حول هذه العجلة' : 'Short note about this wheel'}
              className="w-full rounded-xl border border-white/12 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setFavorite((v) => !v)}
            className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
              favorite
                ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
            }`}
          >
            <span>{ar ? 'إضافة إلى المفضلة' : 'Add to Favorites'}</span>
            <Star className={`h-4 w-4 ${favorite ? 'fill-amber-300 text-amber-300' : 'text-slate-400'}`} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => submit(false)}
            data-testid="confirm-save-wheel-btn"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.01]"
            style={{ backgroundColor: accentColor }}
          >
            <Save className="h-4 w-4" />
            <span>{mode === 'edit' ? (ar ? 'حفظ التغييرات' : 'Save Changes') : ar ? 'حفظ العجلة' : 'Save Wheel'}</span>
          </button>

          {mode === 'save' && (
            <button
              type="button"
              onClick={() => submit(true)}
              data-testid="save-as-copy-btn"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/15"
            >
              <Copy className="h-4 w-4" />
              <span>{ar ? 'حفظ كنسخة' : 'Save as Copy'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
