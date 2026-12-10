'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import gsaData from '@/data/gsa.json';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  onClick,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20 });
  const springY = useSpring(y, { stiffness: 260, damping: 20 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    x.set(dx);
    y.set(dy);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      style={{ x: springX, y: springY }}
      whileTap={{ scale: 0.96 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
};

export const CustomCursor: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [visible, setVisible] = useState(false);
  const [hoveringInteractive, setHoveringInteractive] = useState(false);
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const ringX = useSpring(cursorX, { stiffness: 320, damping: 28 });
  const ringY = useSpring(cursorY, { stiffness: 320, damping: 28 });

  useEffect(() => {
    if (!enabled) return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    const onMove = (e: MouseEvent) => {
      setVisible(true);
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, input, select, textarea, [role="button"]')
      );
      setHoveringInteractive(interactive);
    };
    const onLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, cursorX, cursorY]);

  if (!enabled || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] hidden md:block" aria-hidden="true">
      <motion.div
        style={{ x: ringX, y: ringY, translateX: '-50%', translateY: '-50%' }}
        animate={{
          scale: hoveringInteractive ? 1.55 : 1,
          borderColor: hoveringInteractive ? '#C89B42' : 'rgba(20, 83, 45, 0.55)',
        }}
        transition={{ duration: 0.18 }}
        className="fixed left-0 top-0 h-8 w-8 rounded-full border-[1.5px]"
      />
      <motion.div
        style={{ x: cursorX, y: cursorY, translateX: '-50%', translateY: '-50%' }}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full bg-[#C89B42]"
      />
    </div>
  );
};

interface StickyNavProps {
  activeChapter: number;
  onJumpChapter: (chapterIdx: number) => void;
}

const CHAPTER_LABELS = [
  'Hero',
  'Certified Trust',
  'Services',
  'How We Build',
  'Projects',
  'Sustainability',
  'Contact',
];

export const StickyNav: React.FC<StickyNavProps> = ({ activeChapter, onJumpChapter }) => {
  const isNight = activeChapter >= 6;

  return (
    <header className="fixed left-0 right-0 top-0 z-50 px-4 pt-3 sm:px-6 lg:px-10">
      <div
        className={`mx-auto flex h-16 max-w-7xl items-center justify-between rounded-full px-4 transition-colors duration-300 sm:px-6 ${
          isNight ? 'glass-panel-dark text-[#F3F6EE]' : 'glass-panel text-[#2D162C]'
        }`}
      >
        <button
          type="button"
          onClick={() => onJumpChapter(0)}
          className="flex items-center gap-3 rounded-full py-1 pr-2 text-left"
          aria-label="GSA PROJECTS Home"
        >
          <img
            src={isNight ? gsaData.company.logoLight : gsaData.company.logo}
            alt="GSA PROJECTS"
            className="h-9 w-auto object-contain sm:h-10"
          />
        </button>

        <nav className="hidden items-center gap-5 lg:flex" aria-label="Chapter Navigation">
          {CHAPTER_LABELS.map((label, idx) => {
            const chNum = idx + 1;
            const active = activeChapter === chNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onJumpChapter(idx)}
                className={`press-tactile text-xs font-medium tracking-tight ${
                  active
                    ? isNight
                      ? 'text-[#E0B457]'
                      : 'text-[#14532D] underline decoration-[#C89B42] underline-offset-4'
                    : isNight
                      ? 'text-[#D6DFDA] hover:text-white'
                      : 'text-[#553B52] hover:text-[#2D162C]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <MagneticButton
          type="button"
          onClick={() => onJumpChapter(6)}
          className="press-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#F3F6EE] shadow-sm hover:bg-[#15803D]"
        >
          <span>{gsaData.hero.ctaLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.75]" />
        </MagneticButton>
      </div>
    </header>
  );
};

interface ScrollChromeProps {
  progress: number;
  activeChapter: number;
  onJumpChapter: (chapterIdx: number) => void;
}

export const ScrollChrome: React.FC<ScrollChromeProps> = ({
  progress,
  activeChapter,
  onJumpChapter,
}) => {
  const isNight = activeChapter >= 6;

  return (
    <>
      {/* Top Scroll Progress Gold Hairline */}
      <div
        className="pointer-events-none fixed left-0 right-0 top-0 z-[60] h-[2.5px] bg-transparent"
        aria-hidden="true"
      >
        <div
          className="h-full origin-left bg-[#C89B42] transition-transform duration-75"
          style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, progress))})` }}
        />
      </div>

      {/* Right Chapter Indicator (01 - 07) */}
      <aside
        className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-1.5 xl:right-5 xl:flex"
        aria-label="Chapter indicator"
      >
        <span
          className={`font-mono-label mb-1 text-[11px] tabular-nums ${
            isNight ? 'text-[#E0B457]' : 'text-[#2D162C]'
          }`}
        >
          0{activeChapter} / 07
        </span>
        {CHAPTER_LABELS.map((label, idx) => {
          const chNum = idx + 1;
          const active = activeChapter === chNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => onJumpChapter(idx)}
              aria-label={`Go to Chapter 0${chNum}: ${label}`}
              className="group flex min-h-[28px] items-center gap-2 py-1"
            >
              <span
                className={`font-mono-label text-[10px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${
                  isNight ? 'text-[#F3F6EE]' : 'text-[#2D162C]'
                }`}
              >
                {label}
              </span>
              <span
                className={`block rounded-full transition-all duration-200 ${
                  active
                    ? 'h-2 w-6 bg-[#C89B42]'
                    : isNight
                      ? 'h-2 w-2 bg-white/40 group-hover:bg-[#C89B42]'
                      : 'h-2 w-2 bg-[#2D162C]/30 group-hover:bg-[#C89B42]'
                }`}
              />
            </button>
          );
        })}
      </aside>
    </>
  );
};
