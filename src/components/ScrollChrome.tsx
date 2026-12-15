'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Compass,
  Layers,
  MapPin,
  Menu,
  Phone,
  X,
} from 'lucide-react';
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

export const CHAPTER_DIRECTORY = [
  {
    code: '01',
    shortLabel: 'Overview',
    title: 'Engineering Overview',
    meta: 'ISO 9001 · 14001 · 45001 Infrastructure',
  },
  {
    code: '02',
    shortLabel: 'Standards',
    title: 'Certified Trust',
    meta: 'Quality, Environment & Zero-Harm Safety',
  },
  {
    code: '03',
    shortLabel: 'Disciplines',
    title: 'Engineering Disciplines',
    meta: '9 Civil, Highway, PEB & Fleet Pillars',
  },
  {
    code: '04',
    shortLabel: 'Process',
    title: 'Execution Process',
    meta: '5-Stage Datum to Handover Sequence',
  },
  {
    code: '05',
    shortLabel: 'Impact',
    title: 'Track Record & Integrity',
    meta: 'Established 2015 Across Andhra Pradesh',
  },
  {
    code: '06',
    shortLabel: 'Desk',
    title: 'Project Desk',
    meta: 'Vijayawada HQ & Challapalli Dispatch',
  },
];

export const CHAPTER_LABELS = CHAPTER_DIRECTORY.map((c) => c.title);

interface StickyNavProps {
  activeBeat: number;
  visible: boolean;
  progressRef?: React.MutableRefObject<number>;
  onJumpBeat: (beatIdx: number) => void;
  reducedMotion?: boolean;
  isMobile?: boolean;
}

/**
 * 21st.dev Spotlight Top Bar + Expandable Architectural Side Rail + Directory Sheet:
 * - Completely hidden at p = 0 on desktop cover so the Z-sandwiched title breathes cleanly
 * - Reveals top brass-emerald progress hairline, Spotlight nav capsule, high-contrast nocturnal states
 * - Adds floating desktop right Chapter Rail + mobile progressive header scrim & quick-step bar
 */
export const StickyNav: React.FC<StickyNavProps> = ({
  activeBeat,
  visible,
  progressRef,
  onJumpBeat,
  reducedMotion = false,
  isMobile = false,
}) => {
  const isNight = activeBeat >= 5;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hoveredRailIdx, setHoveredRailIdx] = useState<number | null>(null);
  const [railExpanded, setRailExpanded] = useState(false);

  const spotlightDockRef = useRef<HTMLElement | null>(null);
  const topProgressBarRef = useRef<HTMLDivElement | null>(null);
  const sideProgressLineRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  // Sync top hairline & vertical side rail fill Imperatively without React re-renders
  useEffect(() => {
    let rafId = 0;
    const syncBars = () => {
      const p = progressRef
        ? Math.max(0, Math.min(1, progressRef.current))
        : isMobile
          ? Math.max(
              0,
              Math.min(
                1,
                window.scrollY /
                  Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
              )
            )
          : 0;

      if (topProgressBarRef.current) {
        topProgressBarRef.current.style.transform = `scaleX(${Math.max(0.015, p).toFixed(4)})`;
      }
      if (sideProgressLineRef.current) {
        sideProgressLineRef.current.style.transform = `scaleY(${Math.max(0.03, p).toFixed(4)})`;
      }
      rafId = requestAnimationFrame(syncBars);
    };

    rafId = requestAnimationFrame(syncBars);
    return () => cancelAnimationFrame(rafId);
  }, [progressRef, isMobile]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        triggerBtnRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleSelectBeat = (idx: number) => {
    setDrawerOpen(false);
    onJumpBeat(idx);
  };

  const handleDockPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const dock = spotlightDockRef.current;
    if (!dock || reducedMotion) return;
    const rect = dock.getBoundingClientRect();
    dock.style.setProperty('--spotlight-x', `${(e.clientX - rect.left).toFixed(1)}px`);
  };

  const showChrome = isMobile || visible;
  const activeChapter = CHAPTER_DIRECTORY[activeBeat] || CHAPTER_DIRECTORY[0];

  return (
    <>
      {/* Top 2px GPU-Composited Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 right-0 top-0 z-[60] h-[2px] transition-opacity duration-300 ${
          showChrome ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className={`h-full w-full ${isNight ? 'bg-white/10' : 'bg-[#0F6A31]/10'}`}
        />
        <div
          ref={topProgressBarRef}
          className="absolute inset-0 origin-left"
          style={{
            transform: 'scaleX(0.02)',
            background: isNight
              ? 'linear-gradient(90deg, #74D395 0%, #D4A95B 100%)'
              : 'linear-gradient(90deg, #0F6A31 0%, #B5893E 100%)',
          }}
        />
      </div>

      {/* Top Architectural Header */}
      <header
        className={`fixed left-0 right-0 top-0 z-50 transition-opacity duration-300 ${
          showChrome ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!showChrome}
        {...(!showChrome ? { inert: true as unknown as boolean } : {})}
      >
        {/* Mobile Soft Top Protection Gradient Scrim so scrolled content never collides behind buttons */}
        {isMobile && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24"
            style={{
              background: isNight
                ? 'linear-gradient(180deg, rgba(8,22,14,0.98) 0%, rgba(8,22,14,0.88) 58%, transparent 100%)'
                : 'linear-gradient(180deg, rgba(246,250,245,0.98) 0%, rgba(246,250,245,0.88) 58%, transparent 100%)',
            }}
          />
        )}

        <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 pt-3.5 sm:px-8 sm:pt-4 lg:px-12">
          {/* Top-Left Brand Wordmark Anchor (Guaranteed high contrast in both Day & Beat 5 Night) */}
          <button
            type="button"
            onClick={() => handleSelectBeat(0)}
            className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 py-1.5 transition-transform duration-150 active:scale-[0.96] ${
              isNight
                ? 'border-[#74D395]/32 bg-[#122D1E] text-[#F6FAF5] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.65)] hover:border-[#74D395]/60'
                : 'border-[#0F6A31]/16 bg-[#F6FAF5]/95 text-[#0B2315] shadow-[0_10px_24px_-10px_rgba(11,35,21,0.16)] backdrop-blur-md hover:border-[#0F6A31]/35'
            }`}
            aria-label="GSA PROJECTS Return to Top"
          >
            <img
              src={isNight ? gsaData.company.logoLight : gsaData.company.logo}
              alt="GSA PROJECTS"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </button>

          {/* Center 21st.dev + Vengeance Spotlight Floating Chapter Dock (Desktop lg+) */}
          <nav
            ref={spotlightDockRef}
            onPointerMove={handleDockPointerMove}
            data-night={isNight ? 'true' : 'false'}
            aria-label="Primary chapters"
            className={`spotlight-dock hidden items-center gap-0.5 rounded-full border p-1 lg:flex ${
              isNight
                ? 'border-[#74D395]/28 bg-[#10291B] text-[#E6F1EA] shadow-[0_14px_32px_-12px_rgba(0,0,0,0.65)]'
                : 'border-[#0F6A31]/14 bg-[#F6FAF5]/95 text-[#244030] shadow-[0_12px_28px_-12px_rgba(11,35,21,0.14)] backdrop-blur-xl'
            }`}
          >
            {CHAPTER_DIRECTORY.map((item, idx) => {
              const active = activeBeat === idx;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelectBeat(idx)}
                  aria-current={active ? 'page' : undefined}
                  className={`type-meta originkit-ease relative flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 font-medium ${
                    active
                      ? isNight
                        ? 'text-[#F6FAF5]'
                        : 'font-semibold text-[#0B2315]'
                      : isNight
                        ? 'text-[#CFE3D6] hover:text-[#F6FAF5]'
                        : 'text-[#244030] hover:text-[#0B2315]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="top-dock-active-pill"
                      transition={{
                        duration: reducedMotion ? 0.01 : 0.24,
                        ease: [0.32, 0.72, 0, 1],
                      }}
                      className={`absolute inset-0 rounded-full ${
                        isNight
                          ? 'border border-[#74D395]/45 bg-[#1B432C]'
                          : 'border border-[#0F6A31]/22 bg-[#E5F1E8]'
                      }`}
                    />
                  )}
                  <span
                    className={`font-tabular relative z-10 text-[11px] font-semibold ${
                      active
                        ? isNight
                          ? 'text-[#D4A95B]'
                          : 'text-[#B5893E]'
                        : 'opacity-55'
                    }`}
                  >
                    {item.code}
                  </span>
                  <span className="relative z-10">{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Top-Right Clean Action Corner (Index Sheet Toggle + Primary CTA) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              ref={triggerBtnRef}
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-expanded={drawerOpen}
              aria-controls="chapter-drawer-menu"
              aria-label={drawerOpen ? 'Close site directory' : 'Open site directory'}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-transform duration-150 active:scale-[0.96] sm:px-4 ${
                isNight
                  ? 'border-[#74D395]/35 bg-[#122D1E] text-[#F6FAF5] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.6)] hover:border-[#74D395] hover:bg-[#19402B]'
                  : 'border-[#0F6A31]/20 bg-[#F6FAF5]/95 text-[#0B2315] shadow-[0_10px_24px_-10px_rgba(11,35,21,0.14)] backdrop-blur-md hover:border-[#0F6A31] hover:bg-white'
              }`}
            >
              {drawerOpen ? (
                <X className="h-4 w-4 shrink-0 stroke-[1.75]" />
              ) : (
                <Menu className="h-4 w-4 shrink-0 stroke-[1.75]" />
              )}
              <span className="hidden sm:inline">{drawerOpen ? 'Close' : 'Index'}</span>
            </button>

            <MagneticButton
              type="button"
              reducedMotion={reducedMotion}
              onClick={() => handleSelectBeat(5)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium sm:px-5 ${
                isNight
                  ? 'border border-[#A7E6BD]/35 bg-[#0F6A31] text-[#F6FAF5] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.55)] hover:bg-[#168743]'
                  : 'bg-[#0F6A31] text-[#F6FAF5] shadow-[0_10px_24px_-8px_rgba(15,106,49,0.4)] hover:bg-[#0A4D23]'
              }`}
            >
              <span>{gsaData.hero.ctaLabel}</span>
              <ArrowUpRight className="h-4 w-4 stroke-[2]" />
            </MagneticButton>
          </div>
        </div>
      </header>

      {/* Right Floating Expandable Side Chapter Rail (Slim margin-safe capsule) */}
      {!isMobile && (
        <aside
          aria-label="Chapter progress rail"
          aria-hidden={!visible}
          {...(!visible ? { inert: true as unknown as boolean } : {})}
          onMouseEnter={() => setRailExpanded(true)}
          onMouseLeave={() => {
            setRailExpanded(false);
            setHoveredRailIdx(null);
          }}
          className={`fixed right-3.5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end transition-opacity duration-200 xl:flex ${
            visible ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <div
            className={`relative flex flex-col gap-1 rounded-2xl border p-1.5 ${
              isNight
                ? 'border-[#74D395]/28 bg-[#10291B] text-[#F6FAF5] shadow-[0_18px_38px_-14px_rgba(0,0,0,0.65)]'
                : 'border-[#0F6A31]/14 bg-[#F6FAF5]/95 text-[#0B2315] shadow-[0_14px_32px_-14px_rgba(11,35,21,0.16)] backdrop-blur-xl'
            }`}
          >
            {/* Vertical continuous SVG-style progress spine */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-3.5 right-[16px] top-3.5 w-[2px] rounded-full ${
                isNight ? 'bg-white/12' : 'bg-[#0F6A31]/12'
              }`}
            >
              <div
                ref={sideProgressLineRef}
                className="h-full w-full origin-top rounded-full"
                style={{
                  transform: 'scaleY(0.03)',
                  background: isNight ? '#74D395' : '#0F6A31',
                }}
              />
            </div>

            {CHAPTER_DIRECTORY.map((item, idx) => {
              const active = activeBeat === idx;
              const showLabel = railExpanded || hoveredRailIdx === idx;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelectBeat(idx)}
                  onMouseEnter={() => setHoveredRailIdx(idx)}
                  onFocus={() => setHoveredRailIdx(idx)}
                  onBlur={() => setHoveredRailIdx(null)}
                  aria-label={`Jump to chapter ${item.code}: ${item.title}`}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative z-10 flex min-h-[30px] items-center justify-end gap-2 rounded-xl px-1.5 py-1 text-right ${
                    active
                      ? isNight
                        ? 'text-[#F6FAF5]'
                        : 'text-[#0B2315]'
                      : isNight
                        ? 'text-[#CFE3D6]/75 hover:text-[#F6FAF5]'
                        : 'text-[#244030]/75 hover:text-[#0B2315]'
                  }`}
                >
                  {/* Expandable sidebar title slide */}
                  <span
                    className={`type-meta overflow-hidden whitespace-nowrap font-medium transition-[max-width,opacity] duration-150 ${
                      showLabel ? 'max-w-[140px] opacity-100' : 'max-w-0 opacity-0'
                    }`}
                  >
                    {item.shortLabel}
                  </span>

                  <span
                    className={`font-tabular text-[11px] font-semibold ${
                      active
                        ? isNight
                          ? 'text-[#86EFAC]'
                          : 'text-[#0F6A31]'
                        : 'opacity-70'
                    }`}
                  >
                    {item.code}
                  </span>

                  {/* Precision node marker */}
                  <span
                    className={`flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? isNight
                          ? 'scale-125 border-[#D4A95B] bg-[#D4A95B]'
                          : 'scale-125 border-[#B5893E] bg-[#B5893E]'
                        : isNight
                          ? 'border-[#74D395]/45 bg-[#10291B] group-hover:border-[#74D395]'
                          : 'border-[#0F6A31]/30 bg-[#F6FAF5] group-hover:border-[#0F6A31]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Mobile Bottom Floating Chapter Stepper Pill */}
      {isMobile && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-4"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div
            className={`pointer-events-auto flex items-center gap-1 rounded-full border p-1 shadow-[0_14px_32px_-8px_rgba(8,22,14,0.28)] backdrop-blur-xl transition-colors duration-200 ${
              isNight
                ? 'border-[#74D395]/28 bg-[#10291B]/95 text-[#F6FAF5]'
                : 'border-[#0F6A31]/16 bg-[#F6FAF5]/95 text-[#0B2315]'
            }`}
          >
            <button
              type="button"
              onClick={() => handleSelectBeat(Math.max(0, activeBeat - 1))}
              disabled={activeBeat === 0}
              aria-label="Previous chapter"
              className="press-tactile flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4 stroke-[1.75]" />
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className="type-meta flex min-h-[36px] items-center gap-2 rounded-full px-3 font-medium"
            >
              <span
                className={`font-tabular font-semibold ${
                  isNight ? 'text-[#D4A95B]' : 'text-[#B5893E]'
                }`}
              >
                {activeChapter.code}/06
              </span>
              <span className="truncate">{activeChapter.shortLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectBeat(Math.min(5, activeBeat + 1))}
              disabled={activeBeat === 5}
              aria-label="Next chapter"
              className="press-tactile flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-35"
            >
              <ArrowDown className="h-4 w-4 stroke-[1.75]" />
            </button>
          </div>
        </div>
      )}

      {/* Slide-Over Architectural Directory Sidebar Sheet */}
      <AnimatePresence initial={false}>
        {drawerOpen && (
          <motion.div
            key="directory-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
            className="fixed inset-0 z-[75] flex justify-end bg-[#08160E]/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.aside
              id="chapter-drawer-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Site chapter directory"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className={`flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto border-l p-5 shadow-2xl sm:p-6 ${
                isNight
                  ? 'dark-scrollbar border-white/16 bg-[#0B1E13] text-[#F6FAF5]'
                  : 'border-[#0F6A31]/16 bg-[#F6FAF5] text-[#0B2315]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between border-b border-current/12 pb-4">
                  <div className="flex items-center gap-2.5">
                    <Compass
                      className={`h-4 w-4 stroke-[1.75] ${
                        isNight ? 'text-[#74D395]' : 'text-[#0F6A31]'
                      }`}
                    />
                    <span className="font-serif-display text-xl font-medium">
                      Site Architecture
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close directory"
                    className={`press-tactile flex h-10 w-10 items-center justify-center rounded-full border ${
                      isNight
                        ? 'border-white/18 bg-white/5 text-[#F6FAF5] hover:bg-white/15'
                        : 'border-[#0F6A31]/18 bg-white text-[#0B2315] hover:border-[#0F6A31]'
                    }`}
                  >
                    <X className="h-4 w-4 stroke-[1.75]" />
                  </button>
                </div>

                <nav className="mt-4 space-y-1.5" aria-label="Chapter directory">
                  {CHAPTER_DIRECTORY.map((item, idx) => {
                    const active = activeBeat === idx;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => handleSelectBeat(idx)}
                        aria-current={active ? 'page' : undefined}
                        className={`originkit-ease group flex w-full items-start gap-3.5 rounded-2xl border p-3.5 text-left transition-colors duration-200 ${
                          active
                            ? 'border-[#0F6A31] bg-[#0F6A31] text-[#F6FAF5]'
                            : isNight
                              ? 'border-white/10 bg-white/[0.03] text-[#E6F1EA] hover:border-[#74D395]/35 hover:bg-white/[0.08]'
                              : 'border-[#0F6A31]/12 bg-white/80 text-[#0B2315] hover:border-[#0F6A31]/35 hover:bg-white'
                        }`}
                      >
                        <span
                          className={`font-tabular mt-0.5 text-xs font-semibold ${
                            active
                              ? 'text-[#E7C88B]'
                              : isNight
                                ? 'text-[#86EFAC]'
                                : 'text-[#B5893E]'
                          }`}
                        >
                          {item.code}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="type-body font-medium leading-tight">{item.title}</div>
                          <div
                            className={`type-meta mt-0.5 ${
                              active
                                ? 'text-[#DCECE1]'
                                : isNight
                                  ? 'text-[#CFE3D6]/75'
                                  : 'text-[#244030]/80'
                            }`}
                          >
                            {item.meta}
                          </div>
                        </div>
                        <Layers
                          className={`mt-1 h-4 w-4 shrink-0 stroke-[1.5] transition-opacity ${
                            active ? 'opacity-100' : 'opacity-30 group-hover:opacity-80'
                          }`}
                        />
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Footer Contact & HQ Strip Inside Directory */}
              <div className="mt-6 space-y-3 border-t border-current/12 pt-4">
                <div className="type-meta flex items-center gap-2 font-medium opacity-85">
                  <MapPin className="h-3.5 w-3.5 shrink-0 stroke-[1.5]" />
                  <span>Vijayawada HQ · Challapalli Branch</span>
                </div>
                <div className="grid gap-2">
                  {gsaData.company.contact.phones.map((phone) => (
                    <a
                      key={phone.tel}
                      href={`tel:${phone.tel}`}
                      className={`type-meta font-tabular flex min-h-[42px] items-center justify-between rounded-xl border px-3.5 py-2 transition-colors ${
                        isNight
                          ? 'border-white/14 bg-white/[0.04] text-[#86EFAC] hover:border-[#74D395]'
                          : 'border-[#0F6A31]/16 bg-white text-[#0F6A31] hover:border-[#0F6A31]'
                      }`}
                    >
                      <span className="truncate font-normal opacity-85">{phone.label}</span>
                      <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold">
                        <Phone className="h-3.5 w-3.5 stroke-[1.5]" />
                        {phone.display}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
