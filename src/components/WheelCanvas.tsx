import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { PointerStyle, ThemePalette, WheelSettings, WheelSlice } from '../types/wheel';
import { darkenHex, getContrastTextColor, lightenHex } from '../utils/themes';
import {
  TWO_PI,
  calculateTargetRotation,
  computeSliceArcs,
  getSegmentBoundaryIndex,
  getWinnerIndexAtRotation,
  pickWinnerIndex,
  wheelEaseCurve,
} from '../utils/wheelMath';
import { audioEngine } from '../utils/audioEngine';

export interface WheelCanvasHandle {
  spin: (overrideSlices?: WheelSlice[]) => void;
  stopEarly: () => void;
  exportPng: (filename?: string) => void;
  isSpinning: () => boolean;
}

interface WheelCanvasProps {
  slices: WheelSlice[];
  settings: WheelSettings;
  theme: ThemePalette;
  globalSoundEnabled: boolean;
  globalVolume: number;
  sizePx?: number;
  interactive?: boolean;
  onSpinStart?: () => void;
  onSpinEnd?: (winnerSlice: WheelSlice, winnerColor: string, index: number) => void;
  onSpinStateChange?: (spinning: boolean) => void;
  onCountdownTick?: (value: number | null) => void;
  labelEmpty?: string;
}

function getSliceColor(slice: WheelSlice, index: number, theme: ThemePalette): string {
  if (slice.color) return slice.color;
  return theme.sliceColors[index % theme.sliceColors.length];
}

function drawPointer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  scale: number,
  style: PointerStyle,
  color: string,
  deflectionRad: number
) {
  ctx.save();
  ctx.translate(cx, topY);
  ctx.rotate(deflectionRad);

  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 14 * scale;
  ctx.shadowOffsetY = 5 * scale;

  const grad = ctx.createLinearGradient(-16 * scale, -18 * scale, 16 * scale, 32 * scale);
  grad.addColorStop(0, lightenHex(color, 0.35));
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, darkenHex(color, 0.32));
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.8 * scale;

  ctx.beginPath();
  if (style === 'diamond') {
    ctx.moveTo(0, 34 * scale);
    ctx.lineTo(-16 * scale, 0);
    ctx.lineTo(0, -22 * scale);
    ctx.lineTo(16 * scale, 0);
    ctx.closePath();
  } else if (style === 'needle') {
    ctx.moveTo(0, 38 * scale);
    ctx.lineTo(-9 * scale, -10 * scale);
    ctx.quadraticCurveTo(0, -22 * scale, 9 * scale, -10 * scale);
    ctx.closePath();
  } else if (style === 'crown') {
    ctx.moveTo(0, 34 * scale);
    ctx.lineTo(-20 * scale, -4 * scale);
    ctx.lineTo(-10 * scale, 2 * scale);
    ctx.lineTo(0, -18 * scale);
    ctx.lineTo(10 * scale, 2 * scale);
    ctx.lineTo(20 * scale, -4 * scale);
    ctx.closePath();
  } else {
    // Classic rounded luxury gold triangle pointer inspired by Reference 1
    ctx.moveTo(0, 34 * scale);
    ctx.quadraticCurveTo(-18 * scale, 4 * scale, -18 * scale, -6 * scale);
    ctx.quadraticCurveTo(-18 * scale, -16 * scale, -8 * scale, -16 * scale);
    ctx.lineTo(8 * scale, -16 * scale);
    ctx.quadraticCurveTo(18 * scale, -16 * scale, 18 * scale, -6 * scale);
    ctx.quadraticCurveTo(18 * scale, 4 * scale, 0, 34 * scale);
    ctx.closePath();
  }

  ctx.fill();
  ctx.stroke();

  // Pivot pin jewel
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(0, -2 * scale, 4.5 * scale, 0, TWO_PI);
  ctx.fillStyle = '#0B0F19';
  ctx.fill();
  ctx.lineWidth = 1.4 * scale;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();

  ctx.restore();
}

export const WheelCanvas = React.forwardRef<WheelCanvasHandle, WheelCanvasProps>(
  (
    {
      slices,
      settings,
      theme,
      globalSoundEnabled,
      globalVolume,
      sizePx = 500,
      interactive = true,
      onSpinStart,
      onSpinEnd,
      onSpinStateChange,
      onCountdownTick,
      labelEmpty = 'Add items',
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const rotationRef = useRef(0);
    const pointerDeflectRef = useRef(0);
    const spinningRef = useRef(false);
    const rafRef = useRef<number | null>(null);
    const countdownTimerRef = useRef<number | null>(null);
    const stopRequestedRef = useRef(false);
    const activeSpinStateRef = useRef<{
      startTime: number;
      durationMs: number;
      startRotation: number;
      targetRotation: number;
      slicesSnapshot: WheelSlice[];
      lastSegIdx: number;
      weightedMode: boolean;
    } | null>(null);
    const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
    const [spinningUi, setSpinningUi] = useState(false);

    // Preload slice and center images so Canvas renders crisp photos immediately
    const [imageVersion, setImageVersion] = useState(0);
    useEffect(() => {
      const urls = new Set<string>();
      for (const s of slices) {
        if (s.image) urls.add(s.image);
      }
      if (settings.centerImage) urls.add(settings.centerImage);

      urls.forEach((url) => {
        if (!imageCacheRef.current.has(url)) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => setImageVersion((v) => v + 1);
          img.onerror = () => {};
          img.src = url;
          imageCacheRef.current.set(url, img);
        }
      });
    }, [slices, settings.centerImage]);

    const drawWheel = (currentRot: number, deflectRad: number, customSlices?: WheelSlice[]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelSize = Math.round(sizePx * dpr);
      if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
        canvas.width = pixelSize;
        canvas.height = pixelSize;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, sizePx, sizePx);

      const cx = sizePx / 2;
      const cy = sizePx / 2 + sizePx * 0.02;
      const outerRadius = sizePx * 0.435;
      const bezelWidth = settings.showBevel ? outerRadius * 0.088 : outerRadius * 0.045;
      const wheelRadius = outerRadius - bezelWidth;
      const hubRadius = interactive
        ? Math.max(22, wheelRadius * 0.19)
        : Math.max(6, wheelRadius * 0.19);
      const scale = sizePx / 500;

      const renderSlices = customSlices ?? slices;
      const arcs = computeSliceArcs(renderSlices, settings.weightedMode);

      // Soft ambient glow ring behind wheel
      if (settings.glowIntensity > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerRadius + 2, 0, TWO_PI);
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 34 * settings.glowIntensity * scale;
        ctx.fillStyle = theme.bezelOuter;
        ctx.fill();
        ctx.restore();
      }

      // Outer 3D metallic bezel ring (synthesized from Reference 1)
      ctx.save();
      const bezelGrad = ctx.createRadialGradient(
        cx - outerRadius * 0.2,
        cy - outerRadius * 0.25,
        wheelRadius * 0.9,
        cx,
        cy,
        outerRadius * 1.04
      );
      bezelGrad.addColorStop(0, lightenHex(theme.bezelOuter, 0.22));
      bezelGrad.addColorStop(0.55, theme.bezelOuter);
      bezelGrad.addColorStop(1, darkenHex(theme.bezelOuter, 0.38));

      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, TWO_PI);
      ctx.fillStyle = bezelGrad;
      ctx.fill();
      ctx.lineWidth = 2 * scale;
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.stroke();

      // Inner dark groove beneath wedges
      ctx.beginPath();
      ctx.arc(cx, cy, wheelRadius + 2, 0, TWO_PI);
      ctx.fillStyle = theme.bezelInner;
      ctx.fill();
      ctx.restore();

      // Rotating Wheel Content
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(currentRot);

      if (arcs.length === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, wheelRadius, 0, TWO_PI);
        ctx.fillStyle = '#111827';
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.font = `600 ${Math.round(16 * scale)}px Cairo, Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelEmpty, 0, wheelRadius * 0.55);
      } else {
        for (const arc of arcs) {
          const baseColor = getSliceColor(arc.slice, arc.index, theme);
          const darkerLip = darkenHex(baseColor, 0.28);
          const brighterInner = lightenHex(baseColor, 0.12);

          // Main wedge fill with subtle radial gradient
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, wheelRadius, arc.startAngle, arc.endAngle);
          ctx.closePath();

          const sliceGrad = ctx.createRadialGradient(0, 0, hubRadius * 0.85, 0, 0, wheelRadius);
          sliceGrad.addColorStop(0, brighterInner);
          sliceGrad.addColorStop(0.84, baseColor);
          sliceGrad.addColorStop(1, darkerLip);
          ctx.fillStyle = sliceGrad;
          ctx.fill();

          // Clipped wedge image if attached
          if (arc.slice.image) {
            const img = imageCacheRef.current.get(arc.slice.image);
            if (img && img.complete && img.naturalWidth > 0) {
              ctx.save();
              ctx.clip();
              const imgScale = arc.slice.imageScale ?? 1;
              const midR = (hubRadius + wheelRadius) * 0.54;
              const targetX = Math.cos(arc.midAngle) * midR + (arc.slice.imageOffsetX ?? 0) * scale;
              const targetY = Math.sin(arc.midAngle) * midR + (arc.slice.imageOffsetY ?? 0) * scale;
              const drawDim = Math.min(wheelRadius * 0.68, Math.max(48 * scale, arc.sweep * midR * 1.05)) * imgScale;

              ctx.translate(targetX, targetY);
              ctx.rotate(arc.midAngle + Math.PI / 2);

              const ratio = img.naturalWidth / img.naturalHeight;
              let dw = drawDim;
              let dh = drawDim;
              if (ratio > 1) {
                dw = drawDim * ratio;
              } else {
                dh = drawDim / ratio;
              }
              ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);

              // Subtle dark scrim under label overlay so text stays crisp over photos
              if (!settings.imageOnlyMode && arc.slice.showLabelWithImage !== false) {
                ctx.fillStyle = 'rgba(7, 9, 15, 0.35)';
                ctx.fillRect(-wheelRadius, -wheelRadius, wheelRadius * 2, wheelRadius * 2);
              }
              ctx.restore();
            }
          }

          // Colored outer bevel rim per wedge (synthesized from References 2 & 3)
          if (settings.showBevel) {
            ctx.beginPath();
            ctx.arc(0, 0, wheelRadius - 5 * scale, arc.startAngle, arc.endAngle);
            ctx.lineWidth = 10 * scale;
            ctx.strokeStyle = darkerLip;
            ctx.stroke();
          }

          // Crisp thin slice separator
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(arc.startAngle) * wheelRadius, Math.sin(arc.startAngle) * wheelRadius);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = arcs.length > 36 ? 0.8 * scale : 1.4 * scale;
          ctx.stroke();

          // Radial text label (crisp upright Arabic & English on both hemispheres)
          const showText =
            (interactive || sizePx >= 130) &&
            !settings.imageOnlyMode &&
            (!arc.slice.image || arc.slice.showLabelWithImage !== false);
          if (showText) {
            const count = arcs.length;
            const autoBase =
              count <= 6
                ? 20
                : count <= 10
                  ? 17
                  : count <= 16
                    ? 14
                    : count <= 26
                      ? 12
                      : count <= 45
                        ? 9.5
                        : 7.5;
            const arcClamp = Math.max(6.5, (arc.sweep * (wheelRadius * 0.62)) / 1.45);
            const fontSize = Math.min(autoBase * settings.fontSizeScale, arcClamp) * scale;

            if (fontSize >= 5.5 * scale) {
              ctx.save();
              const normMid = (((currentRot + arc.midAngle) % TWO_PI) + TWO_PI) % TWO_PI;
              const isLeftHalf = normMid > Math.PI / 2 && normMid < (Math.PI * 3) / 2;
              const textColor = arc.slice.image ? '#FFFFFF' : getContrastTextColor(baseColor);
              const hasArabic = /[\u0600-\u06FF]/.test(arc.slice.label);
              ctx.fillStyle = textColor;
              ctx.font = `700 ${fontSize.toFixed(1)}px Cairo, Outfit, sans-serif`;
              ctx.textBaseline = 'middle';
              ctx.direction = hasArabic ? 'rtl' : 'ltr';

              if (arc.slice.image) {
                ctx.shadowColor = 'rgba(0,0,0,0.85)';
                ctx.shadowBlur = 6 * scale;
              } else {
                ctx.shadowColor = textColor === '#FFFFFF' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.25)';
                ctx.shadowBlur = 2 * scale;
              }

              const outerPad = (settings.showBevel ? 16 : 10) * scale;
              const innerPad = 10 * scale;
              const maxTextWidth = Math.max(24, wheelRadius - hubRadius - outerPad - innerPad);
              const midRadius = hubRadius + innerPad + maxTextWidth / 2;
              let displayText = arc.slice.label;
              if (ctx.measureText(displayText).width > maxTextWidth) {
                while (displayText.length > 2 && ctx.measureText(displayText + '…').width > maxTextWidth) {
                  displayText = displayText.slice(0, -1);
                }
                displayText = displayText.trim() + '…';
              }

              ctx.textAlign = 'center';
              if (isLeftHalf) {
                ctx.rotate(arc.midAngle + Math.PI);
                ctx.fillText(displayText, -midRadius, 0);
              } else {
                ctx.rotate(arc.midAngle);
                ctx.fillText(displayText, midRadius, 0);
              }
              ctx.restore();
            }
          }

          ctx.restore();
        }
      }

      // Peg light bulbs along outer rim (synthesized from Reference 1)
      if (settings.showPegs && arcs.length > 0) {
        const pegCount = Math.min(arcs.length, 32);
        const pegRadiusPos = outerRadius - bezelWidth * 0.5;
        const pegStep = TWO_PI / pegCount;
        for (let i = 0; i < pegCount; i++) {
          const angle = arcs.length <= 32 ? arcs[i].startAngle : i * pegStep;
          const px = Math.cos(angle) * pegRadiusPos;
          const py = Math.sin(angle) * pegRadiusPos;
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, (arcs.length > 20 ? 3.2 : 4.2) * scale, 0, TWO_PI);
          ctx.fillStyle = theme.pegColor;
          ctx.shadowColor = theme.pegGlow;
          ctx.shadowBlur = 8 * scale;
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();

      // Subtle glossy sheen across upper face of wheel
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, wheelRadius, 0, TWO_PI);
      const sheen = ctx.createLinearGradient(cx, cy - wheelRadius, cx, cy + wheelRadius);
      sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0.01)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = sheen;
      ctx.fill();
      ctx.restore();

      // Draw Center Hub Ring backing (plus full decorative hub on non-interactive showcase/mini wheels)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubRadius + Math.max(1.5, 5 * scale), 0, TWO_PI);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fill();

      if (!interactive) {
        const hubGrad = ctx.createLinearGradient(cx, cy - hubRadius, cx, cy + hubRadius);
        if (settings.hubStyle === 'bright-classic') {
          hubGrad.addColorStop(0, '#FFFFFF');
          hubGrad.addColorStop(1, '#CBD5E1');
        } else if (settings.hubStyle === 'obsidian-gold') {
          hubGrad.addColorStop(0, '#1E2433');
          hubGrad.addColorStop(1, '#080B12');
        } else {
          hubGrad.addColorStop(0, '#334155');
          hubGrad.addColorStop(0.5, '#0F172A');
          hubGrad.addColorStop(1, '#020617');
        }

        ctx.beginPath();
        ctx.arc(cx, cy, hubRadius, 0, TWO_PI);
        ctx.fillStyle = hubGrad;
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, 4 * scale);
        ctx.strokeStyle =
          settings.hubStyle === 'bright-classic' ? theme.bezelOuter : theme.hubBorder;
        ctx.stroke();

        if (settings.centerImage) {
          const cImg = imageCacheRef.current.get(settings.centerImage);
          if (cImg && cImg.complete && cImg.naturalWidth > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, Math.max(1, hubRadius - (sizePx >= 150 ? 2 : 1)), 0, TWO_PI);
            ctx.clip();
            ctx.drawImage(cImg, cx - hubRadius, cy - hubRadius, hubRadius * 2, hubRadius * 2);
            ctx.restore();
          }
        } else if (sizePx >= 150) {
          ctx.fillStyle = settings.hubStyle === 'bright-classic' ? '#0F172A' : theme.hubText;
          ctx.font = `800 ${Math.max(12, Math.round(hubRadius * 0.42))}px Outfit, Cairo, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.direction = 'ltr';
          ctx.fillText(settings.centerLabel || 'SPIN', cx, cy + 1);
        } else {
          ctx.beginPath();
          ctx.arc(cx, cy, hubRadius * 0.36, 0, TWO_PI);
          ctx.fillStyle = theme.accent;
          ctx.fill();
        }
      }
      ctx.restore();

      // Top pointer with live spring deflection
      drawPointer(
        ctx,
        cx,
        cy - outerRadius + bezelWidth * 0.45,
        scale,
        settings.pointerStyle,
        theme.pointerColor,
        deflectRad
      );

      ctx.restore();
    };

    useEffect(() => {
      drawWheel(rotationRef.current, pointerDeflectRef.current);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slices, settings, theme, sizePx, imageVersion]);

    // Cleanup RAF / timers on unmount
    useEffect(() => {
      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);
      };
    }, []);

    const executeSpin = (overrideSlices?: WheelSlice[]) => {
      const pool = overrideSlices ?? slices;
      if (spinningRef.current || pool.length < 2) return;

      const winnerIndex = pickWinnerIndex(pool, settings.weightedMode);
      if (winnerIndex < 0) return;

      const targetRotation = calculateTargetRotation(
        rotationRef.current,
        pool,
        settings.weightedMode,
        winnerIndex,
        settings.spinRevolutions
      );

      stopRequestedRef.current = false;
      spinningRef.current = true;
      setSpinningUi(true);
      onSpinStateChange?.(true);
      onSpinStart?.();

      const startRotation = rotationRef.current;
      const durationMs = Math.max(1800, settings.spinDurationSec * 1000);
      const startTime = performance.now();
      const lastSegIdx = getSegmentBoundaryIndex(pool, settings.weightedMode, startRotation);

      activeSpinStateRef.current = {
        startTime,
        durationMs,
        startRotation,
        targetRotation,
        slicesSnapshot: pool,
        lastSegIdx,
        weightedMode: settings.weightedMode,
      };

      const step = (now: number) => {
        const state = activeSpinStateRef.current;
        if (!state) return;

        let elapsed = now - state.startTime;
        if (stopRequestedRef.current) {
          // Fast smooth stop by accelerating remaining progress toward 1
          elapsed = Math.max(elapsed, state.durationMs * 0.86);
          state.durationMs = Math.min(state.durationMs, elapsed + 650);
          stopRequestedRef.current = false;
        }

        const t = Math.min(1, elapsed / state.durationMs);
        const eased = wheelEaseCurve(t);
        const newRot = state.startRotation + (state.targetRotation - state.startRotation) * eased;
        rotationRef.current = newRot;

        const segIdx = getSegmentBoundaryIndex(state.slicesSnapshot, state.weightedMode, newRot);
        if (segIdx !== state.lastSegIdx) {
          state.lastSegIdx = segIdx;
          const speedRatio = 1 - t;
          pointerDeflectRef.current = -0.32 - speedRatio * 0.22;
          if (globalSoundEnabled && settings.soundEnabled) {
            audioEngine.playTick(globalVolume * settings.soundVolume, speedRatio);
          }
          if (settings.vibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
              navigator.vibrate(8);
            } catch {
              // ignore unsupported browsers
            }
          }
        }

        // Smooth spring return for pointer deflection
        pointerDeflectRef.current *= 0.82;

        drawWheel(newRot, pointerDeflectRef.current, state.slicesSnapshot);

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          // Exact final landing frame
          rotationRef.current = state.targetRotation;
          pointerDeflectRef.current = 0;
          drawWheel(state.targetRotation, 0, state.slicesSnapshot);

          const finalIndex = getWinnerIndexAtRotation(
            state.slicesSnapshot,
            state.weightedMode,
            state.targetRotation
          );
          const safeIdx = finalIndex >= 0 ? finalIndex : winnerIndex;
          const winnerSlice = state.slicesSnapshot[safeIdx];
          const winnerColor = getSliceColor(winnerSlice, safeIdx, theme);

          activeSpinStateRef.current = null;
          spinningRef.current = false;
          setSpinningUi(false);
          onSpinStateChange?.(false);

          if (globalSoundEnabled && settings.soundEnabled) {
            audioEngine.playWinFanfare(globalVolume * settings.soundVolume);
          }
          if (settings.vibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
              navigator.vibrate([25, 40, 25]);
            } catch {
              // ignore
            }
          }

          onSpinEnd?.(winnerSlice, winnerColor, safeIdx);
        }
      };

      rafRef.current = requestAnimationFrame(step);
    };

    const startSpinWithOptionalCountdown = (overrideSlices?: WheelSlice[]) => {
      const pool = overrideSlices ?? slices;
      if (spinningRef.current || pool.length < 2) return;

      if (settings.countdownSeconds > 0 && interactive) {
        let count = settings.countdownSeconds;
        onCountdownTick?.(count);
        if (globalSoundEnabled && settings.soundEnabled) {
          audioEngine.playCountdown(globalVolume * settings.soundVolume, false);
        }
        const tick = () => {
          count -= 1;
          if (count > 0) {
            onCountdownTick?.(count);
            if (globalSoundEnabled && settings.soundEnabled) {
              audioEngine.playCountdown(globalVolume * settings.soundVolume, false);
            }
            countdownTimerRef.current = window.setTimeout(tick, 900);
          } else {
            onCountdownTick?.(null);
            if (globalSoundEnabled && settings.soundEnabled) {
              audioEngine.playCountdown(globalVolume * settings.soundVolume, true);
            }
            executeSpin(overrideSlices);
          }
        };
        countdownTimerRef.current = window.setTimeout(tick, 900);
      } else {
        executeSpin(overrideSlices);
      }
    };

    const stopEarly = () => {
      if (spinningRef.current) {
        stopRequestedRef.current = true;
      }
    };

    const exportPng = (filename = 'orbit-spin-wheel.png') => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    useImperativeHandle(ref, () => ({
      spin: startSpinWithOptionalCountdown,
      stopEarly,
      exportPng,
      isSpinning: () => spinningRef.current,
    }));

    const outerRadius = sizePx * 0.435;
    const bezelWidth = settings.showBevel ? outerRadius * 0.088 : outerRadius * 0.045;
    const wheelRadius = outerRadius - bezelWidth;
    const hubDiameter =
      (interactive ? Math.max(22, wheelRadius * 0.19) : Math.max(6, wheelRadius * 0.19)) * 2;
    const hubTopOffset = sizePx * 0.02;

    const hubVisualClass = (() => {
      switch (settings.hubStyle) {
        case 'bright-classic':
          return 'bg-gradient-to-b from-white to-slate-200 text-slate-900 border-[4px] border-[#132639] shadow-[0_10px_28px_rgba(0,0,0,0.45),inset_0_2px_6px_rgba(255,255,255,0.9)]';
        case 'glass-ring':
          return 'bg-slate-950/65 backdrop-blur-md text-white border-[3px] border-white/45 shadow-[0_10px_30px_rgba(0,0,0,0.55),inset_0_0_20px_rgba(255,255,255,0.18)]';
        case 'obsidian-gold':
          return 'bg-gradient-to-b from-[#1e2433] to-[#080b12] text-amber-200 border-[4px] border-amber-400 shadow-[0_12px_32px_rgba(0,0,0,0.68),0_0_20px_rgba(245,158,11,0.32),inset_0_2px_5px_rgba(255,255,255,0.18)]';
        case 'metallic-3d':
        default:
          return 'bg-gradient-to-b from-slate-700 via-slate-900 to-black text-white border-[4px] border-slate-200/80 shadow-[0_12px_32px_rgba(0,0,0,0.72),inset_0_3px_8px_rgba(255,255,255,0.35)]';
      }
    })();

    return (
      <div
        className="relative flex items-center justify-center select-none"
        style={{ width: sizePx, height: sizePx }}
        data-testid="wheel-stage"
        data-spinning={spinningUi ? 'true' : 'false'}
        data-slice-count={slices.length}
      >
        <canvas
          ref={canvasRef}
          style={{ width: sizePx, height: sizePx }}
          className="block touch-manipulation"
          data-testid="wheel-canvas"
          aria-label="Spin wheel"
        />

        {interactive && (
          <button
            type="button"
            onClick={() => startSpinWithOptionalCountdown()}
            disabled={spinningUi || slices.length < 2}
            aria-label={settings.centerLabel || 'SPIN'}
            data-testid="center-spin-btn"
            style={{
              width: hubDiameter,
              height: hubDiameter,
              transform: `translate(-50%, calc(-50% + ${hubTopOffset}px))`,
              borderColor:
                settings.hubStyle === 'bright-classic' ? theme.bezelOuter : theme.hubBorder,
            }}
            className={`absolute left-1/2 top-1/2 rounded-full flex items-center justify-center overflow-hidden font-extrabold tracking-wider transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/60 ${hubVisualClass} ${
              spinningUi || slices.length < 2
                ? 'cursor-not-allowed opacity-90'
                : 'cursor-pointer hover:scale-105 active:scale-95'
            }`}
          >
            {settings.centerImage ? (
              <img
                src={settings.centerImage}
                alt={settings.centerLabel || 'Center hub'}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span
                style={{ fontSize: Math.max(12, Math.round(hubDiameter * 0.21)) }}
                className="whitespace-nowrap px-2 leading-none"
              >
                {settings.centerLabel || 'SPIN'}
              </span>
            )}
          </button>
        )}
      </div>
    );
  }
);

WheelCanvas.displayName = 'WheelCanvas';
