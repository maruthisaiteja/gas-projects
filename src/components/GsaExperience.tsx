'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronRight,
  Compass,
  HardHat,
  Layers,
  Leaf,
  MapPin,
  Ruler,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react';
import gsaData from '@/data/gsa.json';
import { StageVideoLayer } from './StageVideoLayer';
import { StageR3FLayer } from './StageR3FLayer';
import { CustomCursor, MagneticButton, ScrollChrome, StickyNav } from './ScrollChrome';
import { ServiceDetailSheet, type ServiceItem } from './ServiceDetailSheet';
import { ContactChapter } from './ContactChapter';
import { BouncingDotTabs } from './originkit/BouncingDotTabs';
import { RollingCounter } from './originkit/RollingCounter';
import { MilestoneTrack } from './originkit/MilestoneTrack';

gsap.registerPlugin(ScrollTrigger);

const CHAPTER_TIMINGS = [
  { id: 1, holdStart: 0.0, holdEnd: 0.1 },
  { id: 2, holdStart: 0.145, holdEnd: 0.245 },
  { id: 3, holdStart: 0.29, holdEnd: 0.39 },
  { id: 4, holdStart: 0.435, holdEnd: 0.535 },
  { id: 5, holdStart: 0.58, holdEnd: 0.68 },
  { id: 6, holdStart: 0.725, holdEnd: 0.82 },
  { id: 7, holdStart: 0.855, holdEnd: 1.0 },
];

const CHAPTER_MIDPOINTS = CHAPTER_TIMINGS.slice(1).map((ch, i) => {
  const prev = CHAPTER_TIMINGS[i];
  return prev.holdEnd + (ch.holdStart - prev.holdEnd) / 2;
});

const PROJECT_SHORT_LABELS: Record<string, string> = {
  'highways-canals': 'Highways',
  'excavator-fleet': 'Fleet',
  'peb-industrial': 'PEB Steel',
  'commercial-rcc': 'Commercial',
};

const ISO_ICONS = [ShieldCheck, Leaf, HardHat];
const BUILD_ICONS = [Compass, Layers, Building2, ShieldCheck, Check];
const SERVICE_ICONS = [
  Truck,
  Building2,
  Layers,
  Ruler,
  Compass,
  Building2,
  Wrench,
  Ruler,
  Truck,
];

export const GsaExperience: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeChapter, setActiveChapter] = useState(1);

  const [activeIsoIdx, setActiveIsoIdx] = useState(0);
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [activeBuildIdx, setActiveBuildIdx] = useState(0);
  const [activeProjectIdx, setActiveProjectIdx] = useState(0);

  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [preselectedQuoteType, setPreselectedQuoteType] = useState<string | undefined>(undefined);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  const progressRef = useRef(0);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const chapterPanelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const lenisRef = useRef<Lenis | null>(null);
  const activeChapterRef = useRef(1);
  const lastScrollBucketRef = useRef<{ ch: number; idx: number }>({ ch: 1, idx: -1 });
  const isProgrammaticJumpRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    const mqMobile = window.matchMedia('(max-width: 767px)');
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMedia = () => {
      setIsMobile(mqMobile.matches);
      setReducedMotion(mqReduced.matches);
    };
    updateMedia();
    mqMobile.addEventListener('change', updateMedia);
    mqReduced.addEventListener('change', updateMedia);
    return () => {
      mqMobile.removeEventListener('change', updateMedia);
      mqReduced.removeEventListener('change', updateMedia);
    };
  }, []);

  // Lock background Lenis scroll while modal sheet is open
  useEffect(() => {
    if (selectedService) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [selectedService]);

  const syncProgressBar = useCallback((p: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, Math.min(1, p))})`;
    }
  }, []);

  // Master Lenis + GSAP 900vh Pinned Stage on Desktop (>= 768px)
  useEffect(() => {
    if (!mounted || isMobile) return;
    const track = trackRef.current;
    if (!track) return;

    const lenis = reducedMotion
      ? null
      : new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        });
    lenisRef.current = lenis;

    const tickerCb = (time: number) => {
      lenis?.raf(time * 1000);
    };
    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tickerCb);
      gsap.ticker.lagSmoothing(0);
    }

    const syncTimelinePanels = (p: number) => {
      progressRef.current = p;
      syncProgressBar(p);

      // Switch chapter cleanly at exact midpoints between HOLD bands
      let currentCh = 1;
      for (let i = 0; i < CHAPTER_MIDPOINTS.length; i++) {
        if (p >= CHAPTER_MIDPOINTS[i]) {
          currentCh = i + 2;
        }
      }

      const fadeSpan = 0.015; // 2 * 0.015 = 0.030 < 0.035 minimum gap -> ZERO overlap

      CHAPTER_TIMINGS.forEach((ch, idx) => {
        const el = chapterPanelRefs.current[idx];
        if (!el) return;

        let opacity = 0;
        let yOffset = 0;

        if (p >= ch.holdStart && p <= ch.holdEnd) {
          opacity = 1;
          yOffset = 0;
        } else if (idx > 0 && p >= ch.holdStart - fadeSpan && p < ch.holdStart) {
          const t = (p - (ch.holdStart - fadeSpan)) / fadeSpan;
          opacity = t;
          yOffset = reducedMotion ? 0 : (1 - t) * 14;
        } else if (idx < CHAPTER_TIMINGS.length - 1 && p > ch.holdEnd && p <= ch.holdEnd + fadeSpan) {
          const t = 1 - (p - ch.holdEnd) / fadeSpan;
          opacity = t;
          yOffset = reducedMotion ? 0 : -(1 - t) * 14;
        }

        const isVisible = opacity > 0.02;
        const isInteractive = ch.id === currentCh && opacity > 0.55;

        el.style.opacity = String(Math.max(0, Math.min(1, opacity)));
        el.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0)`;
        el.style.visibility = isVisible ? 'visible' : 'hidden';

        if (!isInteractive) {
          el.setAttribute('aria-hidden', 'true');
          el.setAttribute('inert', '');
        } else {
          el.removeAttribute('aria-hidden');
          el.removeAttribute('inert');
        }

        const innerInteractive = el.firstElementChild as HTMLElement | null;
        if (innerInteractive) {
          innerInteractive.style.pointerEvents = isInteractive ? 'auto' : 'none';
        }
      });

      if (activeChapterRef.current !== currentCh) {
        activeChapterRef.current = currentCh;
        setActiveChapter(currentCh);
        lastScrollBucketRef.current = { ch: currentCh, idx: -1 };
      }

      if (isProgrammaticJumpRef.current) return;

      // Update active step ONLY when scrolling crosses into a new bucket (preserves manual clicks!)
      const updateBucket = (chNum: number, count: number, setter: (idx: number) => void) => {
        const ch = CHAPTER_TIMINGS[chNum - 1];
        const local = Math.max(0, Math.min(0.999, (p - ch.holdStart) / (ch.holdEnd - ch.holdStart)));
        const bucket = Math.min(count - 1, Math.floor(local * count));
        if (lastScrollBucketRef.current.ch !== chNum || lastScrollBucketRef.current.idx !== bucket) {
          lastScrollBucketRef.current = { ch: chNum, idx: bucket };
          setter(bucket);
        }
      };

      if (currentCh === 2) updateBucket(2, 3, setActiveIsoIdx);
      if (currentCh === 3) updateBucket(3, 9, setActiveServiceIdx);
      if (currentCh === 4) updateBucket(4, 5, setActiveBuildIdx);
      if (currentCh === 5) updateBucket(5, 4, setActiveProjectIdx);
    };

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: reducedMotion ? 0 : 0.25,
      onUpdate: (self) => {
        syncTimelinePanels(self.progress);
      },
    });

    // Ensure restored scroll positions hydrate on the right chapter immediately
    syncTimelinePanels(st.progress);

    return () => {
      st.kill();
      if (lenis) {
        gsap.ticker.remove(tickerCb);
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [mounted, isMobile, reducedMotion, syncProgressBar]);

  // Mobile (<768px) lightweight scroll listener
  useEffect(() => {
    if (!mounted || !isMobile) return;
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressRef.current = p;
      syncProgressBar(p);

      const triggerY = window.innerHeight * 0.36;
      let current = 1;
      for (let i = 1; i <= 7; i++) {
        const el = document.getElementById(`chapter-mobile-${i}`);
        if (el && el.getBoundingClientRect().top <= triggerY) {
          current = i;
        }
      }
      if (activeChapterRef.current !== current) {
        activeChapterRef.current = current;
        setActiveChapter(current);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mounted, isMobile, syncProgressBar]);

  const handleJumpChapter = useCallback(
    (chapterIdx: number) => {
      const clamped = Math.max(0, Math.min(6, chapterIdx));
      if (isMobile) {
        const el = document.getElementById(`chapter-mobile-${clamped + 1}`);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 92;
          window.scrollTo({ top: Math.max(0, y), behavior: reducedMotion ? 'auto' : 'smooth' });
        }
        return;
      }
      const track = trackRef.current;
      if (!track) return;

      const targetProgress = clamped === 0 ? 0 : CHAPTER_TIMINGS[clamped].holdStart + 0.012;
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const maxY = track.offsetHeight - window.innerHeight;
      const targetY = trackTop + maxY * targetProgress;

      isProgrammaticJumpRef.current = true;
      setActiveChapter(clamped + 1);
      activeChapterRef.current = clamped + 1;

      const focusTargetPanel = () => {
        isProgrammaticJumpRef.current = false;
        const panel = chapterPanelRefs.current[clamped];
        panel?.focus?.({ preventScroll: true });
      };

      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(targetY, {
          duration: 0.65,
          onComplete: focusTargetPanel,
        });
        setTimeout(() => {
          isProgrammaticJumpRef.current = false;
        }, 720);
      } else {
        window.scrollTo({ top: targetY, behavior: 'auto' });
        requestAnimationFrame(focusTargetPanel);
      }
    },
    [isMobile, reducedMotion]
  );

  const handleSelectServiceById = useCallback((id: string) => {
    const idx = gsaData.services.items.findIndex((item) => item.id === id);
    if (idx >= 0) {
      setActiveServiceIdx(idx);
      setSelectedService(gsaData.services.items[idx]);
    }
  }, []);

  const handleEnquireFromService = useCallback(
    (serviceTitle: string) => {
      setPreselectedQuoteType(serviceTitle);
      handleJumpChapter(6);
    },
    [handleJumpChapter]
  );

  const impactCounters = useMemo(() => {
    const list = [...gsaData.projectsImpact.counters];
    if (
      typeof gsaData.projectsImpact.projectsCompleted === 'number' &&
      gsaData.projectsImpact.projectsCompleted !== null
    ) {
      list.push({
        id: 'projects',
        value: gsaData.projectsImpact.projectsCompleted,
        suffix: '+',
        label: 'Projects Completed',
        note: 'Verified handover count',
      });
    }
    if (
      typeof gsaData.projectsImpact.clientsServed === 'number' &&
      gsaData.projectsImpact.clientsServed !== null
    ) {
      list.push({
        id: 'clients',
        value: gsaData.projectsImpact.clientsServed,
        suffix: '+',
        label: 'Clients Served',
        note: 'Government & private partners',
      });
    }
    return list;
  }, []);

  const currentTestimonial = gsaData.sustainability.testimonials[testimonialIdx];
  const activeService = gsaData.services.items[activeServiceIdx];
  const activeProject = gsaData.projectsImpact.showcase[activeProjectIdx];

  const projectTabItems = useMemo(
    () =>
      gsaData.projectsImpact.showcase.map((item) => ({
        id: item.id,
        label: PROJECT_SHORT_LABELS[item.id] || item.title.split(' ')[0],
      })),
    []
  );

  const isoTabItems = useMemo(
    () =>
      gsaData.certifiedTrust.rings.map((ring) => ({
        id: ring.code,
        label: `${ring.code.split(':')[0]} · ${ring.pillar}`,
      })),
    []
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#F3F6EE] text-[#2D162C]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#14532D] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <CustomCursor enabled={mounted && !reducedMotion && !isMobile} />
        <StickyNav
          activeChapter={activeChapter}
          onJumpChapter={handleJumpChapter}
          reducedMotion={reducedMotion}
        />
        <ScrollChrome
          activeChapter={activeChapter}
          onJumpChapter={handleJumpChapter}
          progressBarRef={progressBarRef}
        />

        {/* STAGE VIDEO LAYER (Scroll-scrubbed c1-c5 + continuous directional readability scrim) */}
        <StageVideoLayer
          progressRef={progressRef}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
        />

        {/* STAGE R3F LAYER (Desktop WebGL2 layer strictly bounded right-of-center) */}
        <StageR3FLayer
          progressRef={progressRef}
          activeChapter={activeChapter}
          selectedServiceId={selectedService?.id || activeService.id}
          onSelectService={handleSelectServiceById}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
        />

        {/* pointer-events-none on main + sticky lets right-stage clicks hit interactive 3D ring in Ch 03 */}
        <main id="main-content" className="pointer-events-none relative z-20">
          {!isMobile ? (
            /* DESKTOP PINNED 900VH MASTER TIMELINE */
            <div ref={trackRef} className="pointer-events-none relative h-[900vh] w-full">
              <div className="pointer-events-none sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-6 pt-20 lg:px-12">
                {/* CHAPTER 01: HERO */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[0] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none absolute inset-x-0 mx-auto max-w-7xl px-6 outline-none lg:px-12"
                  style={{ opacity: 1 }}
                >
                  <div className="pointer-events-auto max-w-xl">
                    <span className="font-mono-label inline-flex items-center gap-2 text-xs font-semibold tracking-[0.04em] text-[#14532D]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C89B42]" />
                      CHAPTER 01 · {gsaData.hero.eyebrow}
                    </span>

                    <h1 className="mt-3.5 text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#1D0F1E] sm:text-5xl lg:text-[3.65rem]">
                      Engineering Excellence.
                      <span className="block italic font-medium text-[#14532D]">
                        Structuring the Future.
                      </span>
                    </h1>

                    <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[#2D162C]">
                      <strong className="font-semibold text-[#1D0F1E]">Civil construction</strong>,
                      national highways &amp; bridges, pre-engineered steel infrastructure, and{' '}
                      <strong className="font-semibold text-[#1D0F1E]">
                        owned heavy machinery fleets
                      </strong>{' '}
                      across Andhra Pradesh.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3.5">
                      <MagneticButton
                        type="button"
                        reducedMotion={reducedMotion}
                        onClick={() => handleJumpChapter(6)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-[#F3F6EE] shadow-md transition-colors hover:bg-[#15803D]"
                      >
                        <span>{gsaData.hero.ctaLabel}</span>
                        <ArrowUpRight className="h-4 w-4 stroke-[2]" />
                      </MagneticButton>
                      <button
                        type="button"
                        onClick={() => handleJumpChapter(2)}
                        className="press-tactile glass-panel min-h-[44px] rounded-full px-5 text-sm font-semibold text-[#1D0F1E] hover:bg-white/90"
                      >
                        Explore 9 Disciplines
                      </button>
                    </div>

                    {/* Non-button ISO Trust Spec Strip */}
                    <ul className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#1D0F1E]/15 pt-4 text-xs font-medium text-[#1D0F1E]">
                      {gsaData.hero.isoBadges.map((badge, idx) => {
                        const Icon = ISO_ICONS[idx] || ShieldCheck;
                        return (
                          <li key={badge} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-[#14532D] stroke-[1.75]" />
                            <span className="font-mono-label text-xs">{badge}</span>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Direct Dispatch Presence Strip */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#331F32]">
                      <span className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-[#1D0F1E]">
                        <MapPin className="h-3.5 w-3.5 text-[#14532D] stroke-[1.75]" />
                        Vijayawada HQ &amp; Challapalli
                      </span>
                      <span className="font-mono-label text-xs font-medium">
                        Est. 2015 · 12+ Years
                      </span>
                      <a
                        href={`tel:${gsaData.company.contact.phones[0].tel}`}
                        className="font-mono-label inline-flex min-h-[40px] items-center text-xs font-semibold text-[#14532D] hover:underline"
                      >
                        +91 89784 67555
                      </a>
                    </div>
                  </div>
                </div>

                {/* CHAPTER 02: CERTIFIED TRUST — OriginKit Accordion OS Stack */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[1] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 outline-none lg:px-12"
                >
                  <div className="pointer-events-auto max-w-xl">
                    <span className="font-mono-label inline-flex items-center gap-2 text-xs font-semibold tracking-[0.04em] text-[#14532D]">
                      <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                      CHAPTER {gsaData.certifiedTrust.chapterLabel} · TRIPLE-ISO GOVERNANCE
                    </span>
                    <h2 className="mt-2.5 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-[2.75rem]">
                      Triple-Certified{' '}
                      <span className="italic font-medium text-[#14532D]">Discipline</span> Across
                      Every Site
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#2D162C]">
                      {gsaData.certifiedTrust.subtitle}
                    </p>

                    <div className="mt-5 space-y-2.5">
                      {gsaData.certifiedTrust.rings.map((ring, idx) => {
                        const Icon = ISO_ICONS[idx] || ShieldCheck;
                        const isActive = activeIsoIdx === idx;
                        return (
                          <div
                            key={ring.code}
                            data-open={isActive}
                            className={`rounded-2xl border transition-colors duration-200 originkit-ease ${
                              isActive
                                ? 'border-[#C89B42] bg-[#F3F6EE]/92'
                                : 'border-[#14532D]/15 bg-[#F3F6EE]/72 backdrop-blur-md hover:bg-[#F3F6EE]/88'
                            }`}
                          >
                            <button
                              type="button"
                              aria-expanded={isActive}
                              onClick={() => setActiveIsoIdx(idx)}
                              className="flex min-h-[54px] w-full items-center justify-between gap-4 px-5 py-3 text-left"
                            >
                              <div className="flex items-center gap-3">
                                <Icon
                                  className={`h-4 w-4 shrink-0 stroke-[1.75] ${
                                    isActive ? 'text-[#14532D]' : 'text-[#553B52]'
                                  }`}
                                />
                                <div>
                                  <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                                    {ring.code} · {ring.pillar}
                                  </span>
                                  <div className="text-base font-semibold text-[#1D0F1E]">
                                    {ring.headline}
                                  </div>
                                </div>
                              </div>
                              <span className="font-serif-display text-2xl font-semibold tabular-nums text-[#14532D]">
                                {ring.metricValue}
                              </span>
                            </button>

                            <div className="originkit-accordion-grid" data-open={isActive}>
                              <div className="originkit-accordion-inner">
                                <p className="border-t border-[#1D0F1E]/10 px-5 pb-4 pt-3 text-sm leading-relaxed text-[#331F32]">
                                  {ring.description}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* CHAPTER 03: SERVICES — Unified Card Deck Synced to Draggable 3D Ring */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[2] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 outline-none lg:px-12"
                >
                  <div className="pointer-events-auto max-w-xl">
                    <span className="font-mono-label inline-flex items-center gap-2 text-xs font-semibold tracking-[0.04em] text-[#14532D]">
                      <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                      CHAPTER {gsaData.services.chapterLabel} · ENGINEERING CAPABILITIES
                    </span>
                    <h2 className="mt-2.5 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-[2.75rem]">
                      Nine Integrated{' '}
                      <span className="italic font-medium text-[#14532D]">Engineering</span>{' '}
                      Disciplines
                    </h2>
                    <p className="mt-2 text-sm text-[#331F32]">
                      Drag or click any labeled card on the 3D orbit ring, or step through below.
                    </p>

                    <div className="mt-4">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={activeService.id}
                          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                          transition={{ duration: reducedMotion ? 0.01 : 0.22, ease: [0.32, 0.72, 0, 1] }}
                          className="rounded-2xl border border-[#C89B42]/75 bg-[#F3F6EE]/92 p-5 backdrop-blur-md"
                        >
                          <div className="flex items-start justify-between gap-3 border-b border-[#1D0F1E]/10 pb-3">
                            <div className="flex min-w-0 items-center gap-3">
                              {(() => {
                                const ActiveIcon = SERVICE_ICONS[activeServiceIdx] || Wrench;
                                return (
                                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14532D] text-[#F3F6EE]">
                                    <ActiveIcon className="h-4 w-4 stroke-[1.75]" />
                                  </span>
                                );
                              })()}
                              <div className="min-w-0">
                                <span className="font-mono-label block truncate text-xs font-semibold text-[#785412]">
                                  {activeService.code} · {activeService.machinery}
                                </span>
                                <h3 className="text-xl font-semibold text-[#1D0F1E]">
                                  {activeService.title}
                                </h3>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="font-mono-label mr-1 text-xs font-semibold tabular-nums text-[#785412]">
                                0{activeServiceIdx + 1} / 09
                              </span>
                              <button
                                type="button"
                                aria-label="Previous discipline"
                                onClick={() =>
                                  setActiveServiceIdx(
                                    (i) =>
                                      (i - 1 + gsaData.services.items.length) %
                                      gsaData.services.items.length
                                  )
                                }
                                className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#14532D]/20 bg-white text-[#1D0F1E] hover:border-[#14532D]"
                              >
                                <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
                              </button>
                              <button
                                type="button"
                                aria-label="Next discipline"
                                onClick={() =>
                                  setActiveServiceIdx(
                                    (i) => (i + 1) % gsaData.services.items.length
                                  )
                                }
                                className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#14532D]/20 bg-white text-[#1D0F1E] hover:border-[#14532D]"
                              >
                                <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-3 text-sm leading-relaxed text-[#2D162C]">
                            {activeService.shortDesc}
                          </p>

                          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                            {activeService.deliverables.slice(0, 2).map((del) => (
                              <li
                                key={del}
                                className="flex items-center gap-2 text-xs font-medium text-[#1D0F1E]"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C89B42]" />
                                <span>{del}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#1D0F1E]/10 pt-3.5">
                            <button
                              type="button"
                              onClick={() => setSelectedService(activeService)}
                              className="press-tactile inline-flex min-h-[44px] items-center rounded-full bg-[#14532D] px-5 text-xs font-semibold text-[#F3F6EE] hover:bg-[#15803D]"
                            >
                              Open Full Scope
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEnquireFromService(activeService.title)}
                              className="press-tactile inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#14532D]/25 bg-white px-4 text-xs font-semibold text-[#14532D] hover:border-[#14532D]"
                            >
                              <span>Request Quote</span>
                              <ArrowUpRight className="h-3.5 w-3.5 stroke-[2]" />
                            </button>
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    {/* Accessible >= 40px Orbit Index Strip */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {gsaData.services.items.map((svc, idx) => {
                        const active = idx === activeServiceIdx;
                        return (
                          <button
                            key={svc.id}
                            type="button"
                            aria-pressed={active}
                            aria-label={`${svc.code}: ${svc.title}`}
                            onClick={() => setActiveServiceIdx(idx)}
                            className={`press-tactile font-mono-label flex min-h-[40px] min-w-[46px] items-center justify-center rounded-full px-3 text-xs font-semibold transition-colors originkit-ease ${
                              active
                                ? 'bg-[#14532D] text-[#F3F6EE]'
                                : 'border border-[#14532D]/18 bg-[#F3F6EE]/80 text-[#1D0F1E] hover:border-[#C89B42]'
                            }`}
                          >
                            {svc.code}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* CHAPTER 04: HOW WE BUILD — OriginKit MilestoneTrack Stepper */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[3] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 outline-none lg:px-12"
                >
                  <div className="pointer-events-auto max-w-xl">
                    <span className="font-mono-label inline-flex items-center gap-2 text-xs font-semibold tracking-[0.04em] text-[#14532D]">
                      <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                      CHAPTER {gsaData.howWeBuild.chapterLabel} · EXECUTION PROCESS
                    </span>
                    <h2 className="mt-2.5 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-[2.75rem]">
                      <span className="italic font-medium text-[#14532D]">From Blueprint</span>{' '}
                      Datum to Handover
                    </h2>

                    <div className="relative mt-5 pl-7">
                      <MilestoneTrack
                        total={gsaData.howWeBuild.steps.length}
                        activeIndex={activeBuildIdx}
                      />

                      <ol className="space-y-2">
                        {gsaData.howWeBuild.steps.map((step, idx) => {
                          const Icon = BUILD_ICONS[idx] || Compass;
                          const isActive = activeBuildIdx === idx;
                          return (
                            <li key={step.tag} className="relative">
                              <span
                                className={`absolute -left-[22px] top-4 h-3 w-3 rounded-full border-2 border-[#F3F6EE] transition-colors ${
                                  isActive ? 'bg-[#C89B42]' : 'bg-[#14532D]/55'
                                }`}
                              />
                              <button
                                type="button"
                                aria-expanded={isActive}
                                onClick={() => setActiveBuildIdx(idx)}
                                className={`min-h-[44px] w-full rounded-2xl border px-4 py-2.5 text-left transition-colors originkit-ease ${
                                  isActive
                                    ? 'border-[#C89B42] bg-[#F3F6EE]/92'
                                    : 'border-[#14532D]/12 bg-[#F3F6EE]/72 backdrop-blur-sm hover:bg-[#F3F6EE]/88'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono-label inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                                    <Icon className="h-3.5 w-3.5 stroke-[1.75]" />
                                    {step.tag}
                                  </span>
                                  <span className="font-mono-label text-xs font-bold tabular-nums text-[#785412]">
                                    0{idx + 1}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-base font-semibold text-[#1D0F1E]">
                                  {step.title}
                                </div>
                                <div className="originkit-accordion-grid" data-open={isActive}>
                                  <div className="originkit-accordion-inner">
                                    <p className="pt-1.5 text-xs leading-relaxed text-[#331F32]">
                                      {step.detail}
                                    </p>
                                  </div>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  </div>
                </div>

                {/* CHAPTER 05: PROJECTS / IMPACT — RollingCounter + BouncingDotTabs Showcase */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[4] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 outline-none lg:px-12"
                >
                  <div className="pointer-events-auto max-w-xl">
                    <span className="font-mono-label inline-flex items-center gap-2 text-xs font-semibold tracking-[0.04em] text-[#14532D]">
                      <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                      CHAPTER {gsaData.projectsImpact.chapterLabel} · INFRASTRUCTURE TRACK RECORD
                    </span>
                    <h2 className="mt-2.5 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-[2.75rem]">
                      Built for Decades{' '}
                      <span className="italic font-medium text-[#14532D]">
                        Across Andhra Pradesh
                      </span>
                    </h2>

                    {/* OriginKit Stats Strip with RollingCounter */}
                    <div className="mt-4 grid grid-cols-4 divide-x divide-[#14532D]/15 rounded-2xl border border-[#14532D]/16 bg-[#F3F6EE]/90 px-4 py-3 backdrop-blur-md">
                      {impactCounters.map((counter) => (
                        <div key={counter.id} className="px-3 first:pl-0 last:pr-0">
                          <div className="font-serif-display text-3xl font-semibold text-[#14532D] lg:text-4xl">
                            <RollingCounter
                              value={counter.value}
                              suffix={counter.suffix}
                              active={activeChapter === 5}
                              reducedMotion={reducedMotion}
                            />
                          </div>
                          <div className="mt-0.5 text-xs font-bold text-[#1D0F1E]">
                            {counter.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Concentric Showcase Frame + BouncingDotTabs */}
                    <div className="mt-4">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.article
                          key={activeProject.id}
                          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
                          transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: [0.32, 0.72, 0, 1] }}
                          className="overflow-hidden rounded-2xl border border-[#C89B42]/70 bg-[#F3F6EE]/92 p-2 backdrop-blur-md"
                        >
                          <div className="relative h-52 w-full overflow-hidden rounded-lg outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]">
                            <img
                              src={activeProject.image}
                              alt={activeProject.title}
                              className="h-full w-full object-cover"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(16,24,18,0.04) 28%, rgba(16,24,18,0.86) 100%)',
                              }}
                            />
                            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3 text-[#F3F6EE]">
                              <div>
                                <span className="font-mono-label text-xs font-medium text-[#E8C170]">
                                  {activeProject.region}
                                </span>
                                <h3 className="mt-0.5 text-xl font-medium leading-tight text-white">
                                  {activeProject.title}
                                </h3>
                                <p className="mt-1 text-xs text-[#DCE6E0]">{activeProject.scope}</p>
                              </div>
                              <span className="font-mono-label shrink-0 rounded-full border border-white/25 bg-black/45 px-2.5 py-1 text-xs tabular-nums text-[#E8C170]">
                                0{activeProjectIdx + 1} / 04
                              </span>
                            </div>
                          </div>
                        </motion.article>
                      </AnimatePresence>

                      {/* Single-line BouncingDotTabs + Arrow Controls */}
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <BouncingDotTabs
                          items={projectTabItems}
                          activeId={activeProject.id}
                          onChange={(id) => {
                            const nextIdx = gsaData.projectsImpact.showcase.findIndex(
                              (s) => s.id === id
                            );
                            if (nextIdx >= 0) setActiveProjectIdx(nextIdx);
                          }}
                          layoutGroupId="desktop-project-tabs"
                          ariaLabel="Select featured infrastructure category"
                        />

                        <div className="flex shrink-0 gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveProjectIdx(
                                (i) =>
                                  (i - 1 + gsaData.projectsImpact.showcase.length) %
                                  gsaData.projectsImpact.showcase.length
                              )
                            }
                            aria-label="Previous project"
                            className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#14532D]/20 bg-[#F3F6EE]/90 text-[#1D0F1E] hover:border-[#14532D]"
                          >
                            <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveProjectIdx(
                                (i) => (i + 1) % gsaData.projectsImpact.showcase.length
                              )
                            }
                            aria-label="Next project"
                            className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#14532D]/20 bg-[#F3F6EE]/90 text-[#1D0F1E] hover:border-[#14532D]"
                          >
                            <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CHAPTER 06: SUSTAINABILITY & VERIFIED STANDING */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[5] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 outline-none lg:px-12"
                >
                  <div className="pointer-events-auto max-w-xl">
                    <div className="glass-panel-dark space-y-4 rounded-2xl p-6 text-[#F7F9F4]">
                      <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#E8C170]">
                        <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                        CHAPTER {gsaData.sustainability.chapterLabel} · SUSTAINABILITY &amp; TRUST
                      </span>
                      <h2 className="text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#F7F9F4] lg:text-[2.75rem]">
                        Rooted in{' '}
                        <span className="italic font-medium text-[#E8C170]">
                          Engineering Integrity
                        </span>
                      </h2>
                      <p className="text-sm leading-relaxed text-[#E6EEE9]">
                        {gsaData.sustainability.commitment}
                      </p>

                      <ul className="space-y-2 border-t border-white/12 pt-3 text-xs font-medium text-[#E6EEE9]">
                        {gsaData.sustainability.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C89B42]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="rounded-xl border border-white/15 bg-black/35 p-4">
                        <div className="flex items-center justify-between border-b border-white/12 pb-2">
                          <span className="font-mono-label text-xs font-medium text-[#E8C170]">
                            {currentTestimonial.source}
                          </span>
                          <span className="font-mono-label text-xs tabular-nums text-[#DCE6E0]">
                            0{testimonialIdx + 1} / 0{gsaData.sustainability.testimonials.length}
                          </span>
                        </div>
                        <blockquote className="mt-2.5 font-serif-display text-lg leading-relaxed text-[#F7F9F4]">
                          {currentTestimonial.quote}
                        </blockquote>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-xs text-[#DCE6E0]">{currentTestimonial.context}</span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setTestimonialIdx(
                                  (i) =>
                                    (i - 1 + gsaData.sustainability.testimonials.length) %
                                    gsaData.sustainability.testimonials.length
                                )
                              }
                              aria-label="Previous statement"
                              className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20"
                            >
                              <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setTestimonialIdx(
                                  (i) => (i + 1) % gsaData.sustainability.testimonials.length
                                )
                              }
                              aria-label="Next statement"
                              className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20"
                            >
                              <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CHAPTER 07: CONTACT & FOOTER — Scroll-Isolated + Rail Clearance */}
                <div
                  ref={(el) => {
                    chapterPanelRefs.current[6] = el;
                  }}
                  tabIndex={-1}
                  data-lenis-prevent
                  className="dark-scrollbar pointer-events-none invisible absolute inset-x-0 mx-auto max-h-[calc(100dvh-96px)] max-w-7xl overflow-y-auto px-6 py-2 opacity-0 outline-none lg:px-12"
                >
                  <div className="pointer-events-auto">
                    <ContactChapter preselectedType={preselectedQuoteType} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* MOBILE (<768px) LIGHTER FLOW WITH 720p VIDEO STAGE & ZERO 3D OVERLAY CLASH */
            <div className="pointer-events-auto mx-auto max-w-2xl space-y-6 px-4 pb-14 pt-24">
              <section id="chapter-mobile-1" className="glass-panel scroll-mt-24 rounded-2xl p-6">
                <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                  01 · {gsaData.hero.eyebrow}
                </span>
                <h1 className="mt-2.5 text-3xl font-semibold leading-tight text-[#1D0F1E]">
                  Engineering Excellence.{' '}
                  <span className="italic font-medium text-[#14532D]">Structuring the Future.</span>
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#2D162C]">
                  {gsaData.hero.subheadline}
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => handleJumpChapter(6)}
                    className="press-tactile inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#14532D] px-5 text-sm font-semibold text-[#F3F6EE]"
                  >
                    <span>{gsaData.hero.ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4 stroke-[2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJumpChapter(2)}
                    className="press-tactile inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#14532D]/25 bg-white/85 px-5 text-sm font-semibold text-[#1D0F1E]"
                  >
                    Explore 9 Disciplines
                  </button>
                </div>

                <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#1D0F1E]/12 pt-3 text-xs text-[#1D0F1E]">
                  {gsaData.hero.isoBadges.map((b, idx) => {
                    const Icon = ISO_ICONS[idx] || ShieldCheck;
                    return (
                      <li key={b} className="font-mono-label inline-flex items-center gap-1.5 text-xs">
                        <Icon className="h-3.5 w-3.5 text-[#14532D]" />
                        {b}
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-2.5 flex items-center justify-between text-xs text-[#331F32]">
                  <span className="font-medium">Vijayawada HQ &amp; Challapalli</span>
                  <a
                    href={`tel:${gsaData.company.contact.phones[0].tel}`}
                    className="font-mono-label inline-flex min-h-[44px] items-center font-semibold text-[#14532D] hover:underline"
                  >
                    +91 89784 67555
                  </a>
                </div>
              </section>

              <section id="chapter-mobile-2" className="glass-panel scroll-mt-24 rounded-2xl p-6">
                <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                  02 · CERTIFIED TRUST
                </span>
                <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                  Triple-Certified{' '}
                  <span className="italic font-medium text-[#14532D]">Discipline</span> Across Every
                  Site
                </h2>
                <div className="mt-4">
                  <BouncingDotTabs
                    items={isoTabItems}
                    activeId={gsaData.certifiedTrust.rings[activeIsoIdx].code}
                    onChange={(code) => {
                      const idx = gsaData.certifiedTrust.rings.findIndex((r) => r.code === code);
                      if (idx >= 0) setActiveIsoIdx(idx);
                    }}
                    layoutGroupId="mobile-iso-tabs"
                    ariaLabel="ISO standard selector"
                  />
                </div>
                <div className="mt-3 rounded-xl border border-[#14532D]/12 bg-white/88 p-4">
                  <div className="flex items-baseline justify-between border-b border-[#1D0F1E]/10 pb-2">
                    <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                      {gsaData.certifiedTrust.rings[activeIsoIdx].code} —{' '}
                      {gsaData.certifiedTrust.rings[activeIsoIdx].pillar.toUpperCase()}
                    </span>
                    <span className="font-serif-display text-2xl font-semibold tabular-nums text-[#14532D]">
                      {gsaData.certifiedTrust.rings[activeIsoIdx].metricValue}
                    </span>
                  </div>
                  <div className="mt-2 text-base font-semibold text-[#1D0F1E]">
                    {gsaData.certifiedTrust.rings[activeIsoIdx].headline}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#331F32]">
                    {gsaData.certifiedTrust.rings[activeIsoIdx].description}
                  </p>
                </div>
              </section>

              <section id="chapter-mobile-3" className="glass-panel scroll-mt-24 rounded-2xl p-6">
                <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                  03 · 9 SERVICES
                </span>
                <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                  Nine Integrated{' '}
                  <span className="italic font-medium text-[#14532D]">Engineering</span> Disciplines
                </h2>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {gsaData.services.items.map((service) => (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => setSelectedService(service)}
                      className="press-tactile flex min-h-[72px] w-full items-start justify-between gap-3 rounded-xl border border-[#14532D]/14 bg-white/88 p-4 text-left"
                    >
                      <div>
                        <span className="font-mono-label text-xs font-semibold text-[#785412]">
                          {service.code}
                        </span>
                        <div className="mt-0.5 text-sm font-semibold text-[#1D0F1E]">
                          {service.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#331F32]">
                          {service.shortDesc}
                        </p>
                      </div>
                      <span className="inline-flex min-h-[44px] shrink-0 items-center gap-0.5 text-xs font-semibold text-[#14532D]">
                        Scope
                        <ChevronRight className="h-4 w-4 stroke-[2]" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section id="chapter-mobile-4" className="glass-panel scroll-mt-24 rounded-2xl p-6">
                <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                  04 · HOW WE BUILD
                </span>
                <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                  <span className="italic font-medium text-[#14532D]">From Blueprint</span> Datum to
                  Handover
                </h2>
                <ol className="mt-4 space-y-2.5">
                  {gsaData.howWeBuild.steps.map((step) => (
                    <li
                      key={step.tag}
                      className="rounded-xl border border-[#14532D]/12 bg-white/88 p-3.5"
                    >
                      <span className="font-mono-label text-xs font-semibold text-[#785412]">
                        {step.tag}
                      </span>
                      <div className="mt-1 text-sm font-semibold text-[#1D0F1E]">{step.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#331F32]">{step.detail}</p>
                    </li>
                  ))}
                </ol>
              </section>

              <section id="chapter-mobile-5" className="glass-panel scroll-mt-24 rounded-2xl p-6">
                <span className="font-mono-label text-xs font-semibold text-[#14532D]">
                  05 · PROJECTS &amp; IMPACT
                </span>
                <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                  Built for Decades{' '}
                  <span className="italic font-medium text-[#14532D]">Across Andhra Pradesh</span>
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {impactCounters.map((counter) => (
                    <div
                      key={counter.id}
                      className="rounded-xl border border-[#14532D]/12 bg-white/90 p-3.5"
                    >
                      <div className="font-serif-display text-2xl font-semibold tabular-nums text-[#14532D]">
                        {counter.value}
                        {counter.suffix}
                      </div>
                      <div className="text-xs font-semibold text-[#1D0F1E]">{counter.label}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {gsaData.projectsImpact.showcase.map((item) => (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-2xl border border-[#14532D]/12 bg-white/90 p-2"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-40 w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
                      />
                      <div className="p-2.5">
                        <div className="text-sm font-semibold text-[#1D0F1E]">{item.title}</div>
                        <div className="text-xs font-medium text-[#785412]">{item.region}</div>
                        <p className="mt-1 text-xs text-[#331F32]">{item.scope}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section
                id="chapter-mobile-6"
                className="glass-panel-dark scroll-mt-24 rounded-2xl p-6 text-[#F3F6EE]"
              >
                <span className="font-mono-label text-xs font-medium text-[#E8C170]">
                  06 · SUSTAINABILITY
                </span>
                <h2 className="mt-2 text-2xl font-semibold text-[#F7F9F4]">
                  Rooted in{' '}
                  <span className="italic font-medium text-[#E8C170]">Engineering Integrity</span>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#E6EEE9]">
                  {gsaData.sustainability.commitment}
                </p>
                <ul className="mt-3 space-y-1.5 border-t border-white/12 pt-3 text-xs text-[#DCE6E0]">
                  {gsaData.sustainability.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="mt-4 rounded-xl border border-white/15 bg-black/35 p-4">
                  <div className="flex items-center justify-between text-xs text-[#E8C170]">
                    <span className="font-mono-label">{currentTestimonial.source}</span>
                    <span className="font-mono-label tabular-nums text-[#DCE6E0]">
                      0{testimonialIdx + 1} / 0{gsaData.sustainability.testimonials.length}
                    </span>
                  </div>
                  <blockquote className="mt-2 font-serif-display text-base leading-relaxed text-[#F7F9F4]">
                    {currentTestimonial.quote}
                  </blockquote>
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#DCE6E0]">
                    <span>{currentTestimonial.context}</span>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonialIdx(
                            (i) =>
                              (i - 1 + gsaData.sustainability.testimonials.length) %
                              gsaData.sustainability.testimonials.length
                          )
                        }
                        aria-label="Previous statement"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25"
                      >
                        <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTestimonialIdx(
                            (i) => (i + 1) % gsaData.sustainability.testimonials.length
                          )
                        }
                        aria-label="Next statement"
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25"
                      >
                        <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              <section id="chapter-mobile-7" className="scroll-mt-24">
                <ContactChapter preselectedType={preselectedQuoteType} />
              </section>
            </div>
          )}
        </main>

        <ServiceDetailSheet
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onEnquire={handleEnquireFromService}
          reducedMotion={reducedMotion}
        />
      </div>
    </MotionConfig>
  );
};
