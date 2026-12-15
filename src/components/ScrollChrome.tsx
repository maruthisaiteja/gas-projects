'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowUpRight, Menu, Phone, X } from 'lucide-react';
import gsaData from '@/data/gsa.json';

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
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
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

export const CHAPTER_LABELS = [
  'Overview',
  'Certified Trust',
  'Engineering Disciplines',
  'Execution Process',
  'Track Record & Integrity',
  'Project Desk',
];

interface StickyNavProps {
  activeBeat: number;
  visible: boolean;
  onJumpBeat: (beatIdx: number) => void;
  reducedMotion?: boolean;
  isMobile?: boolean;
}

/**
 * DemoLab Minimal Corner Chrome:
 * - Completely hidden at p = 0 on desktop cover so title card stays unobstructed
 * - Reveals cleanly as a bar-free corner header once scrolling begins (wordmark left + actions right)
 */
export const StickyNav: React.FC<StickyNavProps> = ({
  activeBeat,
  visible,
  onJumpBeat,
  reducedMotion = false,
  isMobile = false,
}) => {
  const isNight = activeBeat >= 5;
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleSelectBeat = (idx: number) => {
    setDrawerOpen(false);
    onJumpBeat(idx);
  };

  const showChrome = isMobile || visible;

  return (
    <header
      className={`fixed left-0 right-0 top-0 z-50 px-5 pt-4 transition-opacity duration-300 sm:px-8 lg:px-12 ${
        showChrome ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!showChrome}
      {...(!showChrome ? { inert: true as unknown as boolean } : {})}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        {/* Top-Left Brand Wordmark Anchor */}
        <button
          type="button"
          onClick={() => handleSelectBeat(0)}
          className={`inline-flex min-h-[44px] items-center rounded-full border px-3.5 py-1.5 transition-colors ${
            isNight
              ? 'border-white/18 bg-[#08160E] text-[#F6FAF5]'
              : 'border-[#0F6A31]/16 bg-[#F6FAF5] text-[#0B2315]'
          }`}
          aria-label="GSA PROJECTS Return to Top"
        >
          <img
            src={isNight ? gsaData.company.logoLight : gsaData.company.logo}
            alt="GSA PROJECTS"
            className="h-9 w-auto object-contain sm:h-10"
          />
        </button>

        {/* Top-Right Clean Action Corner (Menu Drawer + Primary Get a Quote CTA) */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-expanded={drawerOpen}
            aria-controls="chapter-drawer-menu"
            aria-label={drawerOpen ? 'Close navigation drawer' : 'Open navigation drawer'}
            className={`press-tactile inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors sm:px-4 ${
              isNight
                ? 'border-white/22 bg-[#08160E] text-[#F6FAF5] hover:bg-[#0F6A31]'
                : 'border-[#0F6A31]/20 bg-[#F6FAF5] text-[#0B2315] hover:border-[#0F6A31]'
            }`}
          >
            {drawerOpen ? (
              <X className="h-4 w-4 shrink-0 stroke-[2]" />
            ) : (
              <Menu className="h-4 w-4 shrink-0 stroke-[2]" />
            )}
            <span className="hidden sm:inline">{drawerOpen ? 'Close' : 'Chapters'}</span>
          </button>

          <MagneticButton
            type="button"
            reducedMotion={reducedMotion}
            onClick={() => handleSelectBeat(5)}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0F6A31] px-5 py-2 text-sm font-medium text-[#F6FAF5] transition-colors hover:bg-[#0A4D23]"
          >
            <span>{gsaData.hero.ctaLabel}</span>
            <ArrowUpRight className="h-4 w-4 stroke-[2]" />
          </MagneticButton>
        </div>
      </div>

      {/* Clean Compact Slide-Down Navigation Sheet (avoids obstructing center stage) */}
      <AnimatePresence initial={false}>
        {drawerOpen && (
          <motion.div
            id="chapter-drawer-menu"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`ml-auto mt-2.5 w-full max-w-xs rounded-2xl p-3 shadow-2xl ${
              isNight
                ? 'border border-white/18 bg-[#08160E] text-[#F6FAF5]'
                : 'border border-[#0F6A31]/18 bg-[#F6FAF5] text-[#0B2315]'
            }`}
          >
            <nav className="grid gap-1" aria-label="Chapter directory">
              {CHAPTER_LABELS.map((label, idx) => {
                const active = activeBeat === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleSelectBeat(idx)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-4 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#0F6A31] text-[#F6FAF5]'
                        : isNight
                          ? 'text-[#CFE3D6] hover:bg-white/10'
                          : 'text-[#0B2315] hover:bg-[#E5F1E8]'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <div
              className={`mt-2.5 flex items-center justify-between border-t pt-2.5 text-sm ${
                isNight ? 'border-white/14 text-[#CFE3D6]' : 'border-[#0F6A31]/14 text-[#244030]'
              }`}
            >
              <span>Direct line</span>
              <a
                href={`tel:${gsaData.company.contact.phones[0].tel}`}
                className={`font-tabular inline-flex min-h-[40px] items-center gap-1.5 font-medium ${
                  isNight ? 'text-[#86EFAC]' : 'text-[#0F6A31]'
                }`}
              >
                <Phone className="h-3.5 w-3.5 stroke-[1.75]" />
                +91 89784 67555
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
