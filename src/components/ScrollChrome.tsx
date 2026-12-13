'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react';
import gsaData from '@/data/gsa.json';
import { ScrollProgressOutline } from './originkit/ScrollProgressOutline';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  reducedMotion?: boolean;
}

export const MagneticButton: React.FC<MagneticButtonProps> = ({
  children,
  className = '',
  onClick,
  reducedMotion = false,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 22 });
  const springY = useSpring(y, { stiffness: 260, damping: 22 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (reducedMotion) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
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
      style={reducedMotion ? undefined : { x: springX, y: springY }}
      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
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
  const initializedRef = useRef(false);
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const ringX = useSpring(cursorX, { stiffness: 320, damping: 28 });
  const ringY = useSpring(cursorY, { stiffness: 320, damping: 28 });

  useEffect(() => {
    if (!enabled) return;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) return;

    const onMove = (e: PointerEvent) => {
      if (!initializedRef.current) {
        initializedRef.current = true;
        cursorX.jump(e.clientX);
        cursorY.jump(e.clientY);
        ringX.jump(e.clientX);
        ringY.jump(e.clientY);
      } else {
        cursorX.set(e.clientX);
        cursorY.set(e.clientY);
      }
      setVisible(true);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, input, select, textarea, [role="button"]')
      );
      setHoveringInteractive(interactive);
    };
    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, cursorX, cursorY, ringX, ringY]);

  if (!enabled || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] hidden lg:block" aria-hidden="true">
      <motion.div
        style={{ x: ringX, y: ringY, translateX: '-50%', translateY: '-50%' }}
        animate={{
          scale: hoveringInteractive ? 1.45 : 1,
          borderColor: hoveringInteractive ? '#C89B42' : 'rgba(20, 83, 45, 0.45)',
        }}
        transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
        className="fixed left-0 top-0 h-7 w-7 rounded-full border-[1.5px]"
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
  reducedMotion?: boolean;
}

export const CHAPTER_LABELS = [
  'Hero',
  'Certified Trust',
  'Services',
  'How We Build',
  'Projects',
  'Sustainability',
  'Contact',
];

export const StickyNav: React.FC<StickyNavProps> = ({
  activeChapter,
  onJumpChapter,
  reducedMotion = false,
}) => {
  const isNight = activeChapter >= 6;
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleSelectChapter = (idx: number) => {
    setMenuOpen(false);
    onJumpChapter(idx);
  };

  return (
    <header className="fixed left-0 right-0 top-0 z-50 px-4 pt-3 sm:px-6 lg:px-10">
      <div
        className={`mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 rounded-full px-4 transition-colors duration-300 sm:px-6 ${
          isNight ? 'glass-panel-dark text-[#F3F6EE]' : 'glass-panel text-[#2D162C]'
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelectChapter(0)}
          className="flex min-h-[44px] items-center rounded-full py-1 pr-2 text-left"
          aria-label="GSA PROJECTS Home"
        >
          <img
            src={isNight ? gsaData.company.logoLight : gsaData.company.logo}
            alt="GSA PROJECTS"
            className="h-9 w-auto object-contain sm:h-10"
          />
        </button>

        {/* Desktop (lg+) Navigation with OriginKit BouncingDot active pill instead of underlines */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Chapter Navigation">
          {CHAPTER_LABELS.map((label, idx) => {
            const chNum = idx + 1;
            const active = activeChapter === chNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleSelectChapter(idx)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium tracking-tight transition-colors duration-200 originkit-ease ${
                  active
                    ? isNight
                      ? 'text-[#F3F6EE]'
                      : 'text-[#14532D] font-semibold'
                    : isNight
                      ? 'text-[#D6DFDA] hover:text-white'
                      : 'text-[#331F32] hover:text-[#14532D]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
                    className={`absolute inset-0 rounded-full ${
                      isNight
                        ? 'border border-[#C89B42]/45 bg-white/10'
                        : 'border border-[#C89B42]/40 bg-white/80'
                    }`}
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-[#C89B42]" />}
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <MagneticButton
            type="button"
            reducedMotion={reducedMotion}
            onClick={() => handleSelectChapter(6)}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#14532D] px-4 py-2 text-xs font-semibold text-[#F3F6EE] transition-colors hover:bg-[#15803D]"
          >
            <span>{gsaData.hero.ctaLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5 stroke-[2]" />
          </MagneticButton>

          {/* Mobile & Tablet (<1024px) Chapter Menu Drawer Button */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-chapter-drawer"
            aria-label={menuOpen ? 'Close chapter menu' : 'Open chapter menu'}
            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors lg:hidden ${
              isNight
                ? 'border-white/25 bg-white/10 text-[#F3F6EE] hover:bg-white/20'
                : 'border-[#14532D]/20 bg-white/75 text-[#1D0F1E] hover:bg-white'
            }`}
          >
            {menuOpen ? <X className="h-4 w-4 stroke-[2]" /> : <Menu className="h-4 w-4 stroke-[2]" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer */}
      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.div
            id="mobile-chapter-drawer"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            className={`mx-auto mt-2 max-w-md rounded-2xl p-3 shadow-2xl lg:hidden ${
              isNight
                ? 'border border-white/20 bg-[#0B0F16] text-[#F3F6EE]'
                : 'border border-[#14532D]/18 bg-[#F3F6EE] text-[#1D0F1E]'
            }`}
          >
            <div className="grid gap-1" role="menu">
              {CHAPTER_LABELS.map((label, idx) => {
                const chNum = idx + 1;
                const active = activeChapter === chNum;
                return (
                  <button
                    key={label}
                    role="menuitem"
                    type="button"
                    onClick={() => handleSelectChapter(idx)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#14532D] text-[#F3F6EE]'
                        : isNight
                          ? 'text-[#DCE6E0] hover:bg-white/10'
                          : 'text-[#1D0F1E] hover:bg-white/80'
                    }`}
                  >
                    <span>{label}</span>
                    <span className="font-mono-label text-xs tabular-nums opacity-75">
                      0{chNum}
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              className={`mt-2.5 flex items-center justify-between border-t pt-2.5 text-xs ${
                isNight ? 'border-white/15 text-[#D6DFDA]' : 'border-[#14532D]/15 text-[#331F32]'
              }`}
            >
              <span>Vijayawada HQ &amp; Challapalli</span>
              <a
                href={`tel:${gsaData.company.contact.phones[0].tel}`}
                className={`font-mono-label inline-flex min-h-[40px] items-center gap-1.5 font-semibold ${
                  isNight ? 'text-[#86EFAC]' : 'text-[#14532D]'
                }`}
              >
                <Phone className="h-3.5 w-3.5" />
                +91 89784 67555
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

interface ScrollChromeProps {
  activeChapter: number;
  onJumpChapter: (chapterIdx: number) => void;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
}

export const ScrollChrome: React.FC<ScrollChromeProps> = ({
  activeChapter,
  onJumpChapter,
  progressBarRef,
}) => {
  return (
    <ScrollProgressOutline
      activeChapter={activeChapter}
      labels={CHAPTER_LABELS}
      onJumpChapter={onJumpChapter}
      progressBarRef={progressBarRef}
    />
  );
};
