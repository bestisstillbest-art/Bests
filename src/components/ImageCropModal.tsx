import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link2, Trash2, Upload, X } from 'lucide-react';
import type { Language, WheelSlice } from '../types/wheel';
import { getT } from '../utils/i18n';
import { compressImageFile } from '../utils/storage';

interface ImageCropModalProps {
  open: boolean;
  slice: WheelSlice | null;
  lang: Language;
  onClose: () => void;
  onSave: (sliceId: string, patch: Partial<WheelSlice>) => void;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  open,
  slice,
  lang,
  onClose,
  onSave,
}) => {
  const t = getT(lang);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [image, setImage] = useState<string>(slice?.image ?? '');
  const [urlInput, setUrlInput] = useState('');
  const [scale, setScale] = useState<number>(slice?.imageScale ?? 1);
  const [offsetX, setOffsetX] = useState<number>(slice?.imageOffsetX ?? 0);
  const [offsetY, setOffsetY] = useState<number>(slice?.imageOffsetY ?? 0);
  const [showLabel, setShowLabel] = useState<boolean>(slice?.showLabelWithImage ?? true);

  React.useEffect(() => {
    if (slice) {
      setImage(slice.image ?? '');
      setScale(slice.imageScale ?? 1);
      setOffsetX(slice.imageOffsetX ?? 0);
      setOffsetY(slice.imageOffsetY ?? 0);
      setShowLabel(slice.showLabelWithImage ?? true);
      setUrlInput('');
    }
  }, [slice]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setImage(dataUrl);
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  const applyUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    setImage(clean);
    setUrlInput('');
  };

  return (
    <AnimatePresence>
      {open && slice && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={t.cropModal.title}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            className="glass-panel-elevated w-full max-w-md rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">{t.cropModal.title}</h3>
                <p className="text-xs text-slate-400 truncate max-w-[260px]">{slice.label}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Live Preview */}
            <div className="relative mx-auto mb-5 flex h-44 w-44 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-slate-900">
              {image ? (
                <img
                  src={image}
                  alt={slice.label}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-100"
                  style={{
                    transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
                  }}
                />
              ) : (
                <div className="text-center text-xs text-slate-500 px-4">
                  <Upload className="mx-auto mb-2 h-6 w-6 opacity-60" />
                  <span>{t.cropModal.uploadNew}</span>
                </div>
              )}
              {image && showLabel && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 py-2 text-center text-xs font-bold text-white">
                  {slice.label}
                </div>
              )}
            </div>

            {/* Upload or URL */}
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15"
                >
                  <Upload className="h-4 w-4" />
                  <span>{t.cropModal.uploadNew}</span>
                </button>
                {image && (
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    aria-label={t.cropModal.removeImage}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder={t.cropModal.imageUrl}
                    className="w-full rounded-xl border border-white/10 bg-black/30 py-2 ps-9 pe-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={applyUrl}
                  className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
                >
                  {t.common.add}
                </button>
              </div>

              {/* Crop sliders */}
              {image && (
                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  <label className="block">
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>{t.cropModal.zoom}</span>
                      <span className="font-mono-num">{scale.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.6"
                      max="2.2"
                      step="0.05"
                      value={scale}
                      onChange={(e) => setScale(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>{t.cropModal.offsetX}</span>
                      <span className="font-mono-num">{offsetX}px</span>
                    </div>
                    <input
                      type="range"
                      min="-60"
                      max="60"
                      step="2"
                      value={offsetX}
                      onChange={(e) => setOffsetX(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>{t.cropModal.offsetY}</span>
                      <span className="font-mono-num">{offsetY}px</span>
                    </div>
                    <input
                      type="range"
                      min="-60"
                      max="60"
                      step="2"
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showLabel}
                      onChange={(e) => setShowLabel(e.target.checked)}
                      className="h-4 w-4 accent-amber-400"
                    />
                    <span>{t.cropModal.showLabel}</span>
                  </label>
                </div>
              )}
            </div>

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/10"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSave(slice.id, {
                    image: image || undefined,
                    imageScale: scale,
                    imageOffsetX: offsetX,
                    imageOffsetY: offsetY,
                    showLabelWithImage: showLabel,
                  });
                  onClose();
                }}
                className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                {t.common.save}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
