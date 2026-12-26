import React, { useEffect, useRef } from 'react';
import type { BackgroundStyle, ThemePalette } from '../types/wheel';

interface ParticleBackgroundProps {
  theme: ThemePalette;
  style: BackgroundStyle;
  reducedMotion?: boolean;
}

export const ParticleBackground: React.FC<ParticleBackgroundProps> = ({
  theme,
  style,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (style !== 'particles' || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(48, Math.max(24, Math.floor(width / 32)));
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.25,
      alpha: 0.16 + Math.random() * 0.42,
      tint: Math.random() > 0.5 ? theme.accent : theme.accentSecondary,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.tint;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [style, theme.accent, theme.accentSecondary, reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: theme.bgBase }}
      aria-hidden="true"
    >
      {/* Ambient radial lighting tailored to the active theme */}
      {(style === 'particles' || style === 'mesh' || style === 'aurora') && (
        <>
          <div
            className={`absolute -top-40 left-1/2 -translate-x-1/2 h-[540px] w-[820px] rounded-full blur-[120px] ${
              style === 'aurora' && !reducedMotion ? 'animate-ambient-glow' : ''
            }`}
            style={{ background: theme.bgGlowA }}
          />
          <div
            className={`absolute bottom-0 right-0 h-[420px] w-[620px] rounded-full blur-[130px] ${
              style === 'aurora' && !reducedMotion ? 'animate-ambient-glow' : ''
            }`}
            style={{ background: theme.bgGlowB }}
          />
        </>
      )}

      {style === 'grid' && (
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
      )}

      {style === 'particles' && !reducedMotion && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      )}

      {/* Subtle vignette for luxury framing */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, transparent 0%, rgba(4,6,12,0.55) 100%)',
        }}
      />
    </div>
  );
};
