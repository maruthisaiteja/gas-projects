'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowDown,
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
  Ruler,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react';
import gsaData from '@/data/gsa.json';
import { Stage25DParallax } from './Stage25DParallax';
import { StageR3FLayer } from './StageR3FLayer';
import { StickyNav } from './ScrollChrome';
import { ServiceDetailSheet, type ServiceItem } from './ServiceDetailSheet';
import { ContactChapter } from './ContactChapter';
import { BouncingDotTabs } from './originkit/BouncingDotTabs';
import { RollingCounter } from './originkit/RollingCounter';
import { MilestoneTrack } from './originkit/MilestoneTrack';
import { CornerButton } from './vengence/CornerButton';
import { HighlightList } from './vengence/HighlightList';
import { ClipPathShowcase } from './skiper/ClipPathShowcase';

gsap.registerPlugin(ScrollTrigger);

/**
 * 6 DemoLab Story Beats mapped cleanly to Stage25DParallax holds & physical transitions:
 * Beat 0 (0.00 - 0.110): Cinema Cover (Z-sandwiched GSA PROJECTS + Sapling) -> Pier wipe [0.125..0.180]
 * Beat 1 (0.185 - 0.295): Certified Trust (Survey + Total Station) -> Truss wipe [0.305..0.365]
 * Beat 2 (0.370 - 0.490): Engineering Disciplines (PEB + Excavator + 3D Ring) -> Pier2 wipe [0.500..0.555]
 * Beat 3 (0.560 - 0.665): Execution Process (Viaduct + Canal) -> Sunset glide [0.675..0.725]
 * Beat 4 (0.730 - 0.825): Track Record & Integrity (Golden Hour Viaduct & Campus) -> Twilight shutter [0.835..0.880]
 * Beat 5 (0.885 - 1.000): Nocturnal Project Desk & Grounded Finale
 */
const BEAT_TIMINGS = [
  { id: 0, holdStart: 0.0, holdEnd: 0.11 },
  { id: 1, holdStart: 0.185, holdEnd: 0.295 },
  { id: 2, holdStart: 0.37, holdEnd: 0.49 },
  { id: 3, holdStart: 0.56, holdEnd: 0.665 },
  { id: 4, holdStart: 0.73, holdEnd: 0.825 },
  { id: 5, holdStart: 0.885, holdEnd: 1.0 },
];

const BEAT_MIDPOINTS = [0.15, 0.335, 0.525, 0.7, 0.855];

const PROJECT_SHORT_LABELS: Record<string, string> = {
  'highways-canals': 'Highways',
  'excavator-fleet': 'Fleet',
  'peb-industrial': 'PEB Steel',
  'commercial-rcc': 'Commercial',
};

const SERVICE_TAB_LABELS = [
  'Earthwork',
  'Civil',
  'Structural',
  'Highways',
  'Sites',
  'Turnkey',
  'PEB',
  'Design',
  'Fleet',
];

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

function formatPhaseLabel(tag: string): string {
  const raw = tag.split('·')[1]?.trim() || 'Execution checkpoint';
  const words = raw.toLowerCase().split(' ');
  return words.map((w, i) => (i === 0 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(' ');
}

export const GsaExperience: React.FC = () => {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [screenshotMode, setScreenshotMode] = useState(false);
  const [beat0Ready, setBeat0Ready] = useState(false);

  const [activeBeat, setActiveBeat] = useState(0);
  const [chromeVisible, setChromeVisible] = useState(false);

  const [activeIsoIdx, setActiveIsoIdx] = useState(0);
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [activeBuildIdx, setActiveBuildIdx] = useState(0);
  const [activeProjectIdx, setActiveProjectIdx] = useState(0);

  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [preselectedQuoteType, setPreselectedQuoteType] = useState<string | undefined>(undefined);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [mobileShowAllServices, setMobileShowAllServices] = useState(false);

  const progressRef = useRef(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const beatPanelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const activeBeatRef = useRef(0);
  const lastScrollBucketRef = useRef<{ beat: number; idx: number }>({ beat: 0, idx: -1 });
  const isProgrammaticJumpRef = useRef(false);
  const initialQueryPRef = useRef<number | null>(null);
  const idleSnapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    const pParam = params.get('p');
    const ssParam = params.get('screenshot');
    const rmParam = params.get('reducedMotion');

    if (pParam !== null) {
      const parsed = Number(pParam);
      if (Number.isFinite(parsed)) {
        initialQueryPRef.current = Math.max(0, Math.min(1, parsed));
      }
    }
    if (ssParam === '1') {
      setScreenshotMode(true);
    }

    const mqMobile = window.matchMedia('(max-width: 767px)');
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMedia = () => {
      setIsMobile(mqMobile.matches);
      setReducedMotion(mqReduced.matches || rmParam === '1');
    };
    updateMedia();
    mqMobile.addEventListener('change', updateMedia);
    mqReduced.addEventListener('change', updateMedia);
    return () => {
      mqMobile.removeEventListener('change', updateMedia);
      mqReduced.removeEventListener('change', updateMedia);
    };
  }, []);

  // DemoLab Playwright QA readiness handshake (`#screenshot-ready`)
  useEffect(() => {
    if (!mounted) return;
    if (!beat0Ready && !isMobile) return;

    let cancelled = false;
    const markReady = async () => {
      try {
        await document.fonts.ready;
      } catch {
        // Ignore font readiness rejection
      }
      if (cancelled) return;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) {
              document.body.id = 'screenshot-ready';
            }
          });
        });
      });
    };
    markReady();
    return () => {
      cancelled = true;
    };
  }, [mounted, beat0Ready, isMobile]);

  useEffect(() => {
    if (selectedService) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [selectedService]);

  // Synchronized Desktop 780vh Fixed Stage Scroll Engine
  useEffect(() => {
    if (!mounted || isMobile) return;
    const track = trackRef.current;
    if (!track) return;

    const disableSmooth = reducedMotion || screenshotMode;
    const lenis = disableSmooth
      ? null
      : new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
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

    const syncTimeline = (p: number) => {
      progressRef.current = p;

      if (scrollCueRef.current) {
        const cueOp = Math.max(0, Math.min(1, 1 - p / 0.03));
        scrollCueRef.current.style.opacity = String(cueOp);
        scrollCueRef.current.style.visibility = cueOp > 0.02 ? 'visible' : 'hidden';
      }

      let currentBeat = 0;
      for (let i = 0; i < BEAT_MIDPOINTS.length; i++) {
        if (p >= BEAT_MIDPOINTS[i]) {
          currentBeat = i + 1;
        }
      }

      const showChromeNow = p >= 0.03;
      setChromeVisible((prev) => (prev === showChromeNow ? prev : showChromeNow));

      const fadeSpan = 0.018;

      BEAT_TIMINGS.forEach((beat, idx) => {
        const el = beatPanelRefs.current[idx];
        if (!el) return;

        let opacity = 0;
        let yOffset = 0;

        if (p >= beat.holdStart && p <= beat.holdEnd) {
          opacity = 1;
          yOffset = 0;
        } else if (idx > 0 && p >= beat.holdStart - fadeSpan && p < beat.holdStart) {
          const t = (p - (beat.holdStart - fadeSpan)) / fadeSpan;
          opacity = t;
          yOffset = disableSmooth ? 0 : (1 - t) * 14;
        } else if (idx < BEAT_TIMINGS.length - 1 && p > beat.holdEnd && p <= beat.holdEnd + fadeSpan) {
          const t = 1 - (p - beat.holdEnd) / fadeSpan;
          opacity = t;
          yOffset = disableSmooth ? 0 : -(1 - t) * 14;
        }

        const isVisible = opacity > 0.02;
        const isInteractive = beat.id === currentBeat && opacity > 0.55;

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

        const inner = el.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.pointerEvents = isInteractive ? 'auto' : 'none';
        }
      });

      if (activeBeatRef.current !== currentBeat) {
        activeBeatRef.current = currentBeat;
        setActiveBeat(currentBeat);
        lastScrollBucketRef.current = { beat: currentBeat, idx: -1 };
      }

      if (isProgrammaticJumpRef.current) return;

      const updateBucket = (beatNum: number, count: number, setter: (idx: number) => void) => {
        const beat = BEAT_TIMINGS[beatNum];
        const local = Math.max(
          0,
          Math.min(0.999, (p - beat.holdStart) / (beat.holdEnd - beat.holdStart))
        );
        const bucket = Math.min(count - 1, Math.floor(local * count));
        if (
          lastScrollBucketRef.current.beat !== beatNum ||
          lastScrollBucketRef.current.idx !== bucket
        ) {
          lastScrollBucketRef.current = { beat: beatNum, idx: bucket };
          setter(bucket);
        }
      };

      if (currentBeat === 1) updateBucket(1, 3, setActiveIsoIdx);
      if (currentBeat === 2) updateBucket(2, 9, setActiveServiceIdx);
      if (currentBeat === 3) updateBucket(3, 5, setActiveBuildIdx);
      if (currentBeat === 4) updateBucket(4, 4, setActiveProjectIdx);
    };

    const scheduleIdleSettle = (p: number) => {
      if (disableSmooth || isProgrammaticJumpRef.current) return;
      if (idleSnapTimerRef.current) {
        clearTimeout(idleSnapTimerRef.current);
      }
      const inHold = BEAT_TIMINGS.some((b) => p >= b.holdStart && p <= b.holdEnd);
      if (inHold || p < 0.01) return;

      idleSnapTimerRef.current = setTimeout(() => {
        if (isProgrammaticJumpRef.current || !lenisRef.current) return;
        const currP = progressRef.current;
        const alreadyInHold = BEAT_TIMINGS.some((b) => currP >= b.holdStart && currP <= b.holdEnd);
        if (alreadyInHold) return;

        let nearestIdx = 0;
        let minDist = Number.POSITIVE_INFINITY;
        BEAT_TIMINGS.forEach((b, idx) => {
          const mid = (b.holdStart + b.holdEnd) / 2;
          const dist = Math.abs(currP - mid);
          if (dist < minDist) {
            minDist = dist;
            nearestIdx = idx;
          }
        });
        const targetProgress =
          nearestIdx === 0 ? 0 : BEAT_TIMINGS[nearestIdx].holdStart + 0.015;
        const trackTop = track.getBoundingClientRect().top + window.scrollY;
        const maxY = Math.max(1, track.offsetHeight - window.innerHeight);
        lenisRef.current.scrollTo(trackTop + maxY * targetProgress, { duration: 0.45 });
      }, 420);
    };

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: disableSmooth ? 0 : 0.18,
      onUpdate: (self) => {
        syncTimeline(self.progress);
        scheduleIdleSettle(self.progress);
      },
    });

    if (initialQueryPRef.current !== null) {
      const targetP = initialQueryPRef.current;
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const maxY = Math.max(1, track.offsetHeight - window.innerHeight);
      window.scrollTo({ top: trackTop + maxY * targetP, behavior: 'auto' });
      syncTimeline(targetP);
    } else {
      syncTimeline(st.progress);
    }

    return () => {
      if (idleSnapTimerRef.current) clearTimeout(idleSnapTimerRef.current);
      st.kill();
      if (lenis) {
        gsap.ticker.remove(tickerCb);
        lenis.destroy();
        lenisRef.current = null;
      }
    };
  }, [mounted, isMobile, reducedMotion, screenshotMode]);

  // Mobile (<768px) Scroll Listener
  useEffect(() => {
    if (!mounted || !isMobile) return;
    if (initialQueryPRef.current !== null) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: maxScroll * initialQueryPRef.current, behavior: 'auto' });
    }
    const onScroll = () => {
      const triggerY = window.innerHeight * 0.36;
      let current = 0;
      for (let i = 0; i <= 5; i++) {
        const el = document.getElementById(`beat-mobile-${i}`);
        if (el && el.getBoundingClientRect().top <= triggerY) {
          current = i;
        }
      }
      if (activeBeatRef.current !== current) {
        activeBeatRef.current = current;
        setActiveBeat(current);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mounted, isMobile]);

  const handleJumpBeat = useCallback(
    (beatIdx: number) => {
      const clamped = Math.max(0, Math.min(5, beatIdx));
      if (isMobile) {
        const el = document.getElementById(`beat-mobile-${clamped}`);
        if (el) {
          const y = el.getBoundingClientRect().top + window.scrollY - 88;
          window.scrollTo({
            top: Math.max(0, y),
            behavior: reducedMotion ? 'auto' : 'smooth',
          });
        }
        return;
      }
      const track = trackRef.current;
      if (!track) return;

      const targetProgress = clamped === 0 ? 0 : BEAT_TIMINGS[clamped].holdStart + 0.015;
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const maxY = track.offsetHeight - window.innerHeight;
      const targetY = trackTop + maxY * targetProgress;

      isProgrammaticJumpRef.current = true;
      setActiveBeat(clamped);
      activeBeatRef.current = clamped;

      const focusTargetPanel = () => {
        isProgrammaticJumpRef.current = false;
        const panel = beatPanelRefs.current[clamped];
        panel?.focus?.({ preventScroll: true });
      };

      if (lenisRef.current && !reducedMotion && !screenshotMode) {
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
    [isMobile, reducedMotion, screenshotMode]
  );

  const handleSelectServiceById = useCallback((id: string) => {
    const idx = gsaData.services.items.findIndex((item) => item.id === id);
    if (idx >= 0) {
      setActiveServiceIdx(idx);
      setSelectedService(gsaData.services.items[idx]);
    }
  }, []);

  useEffect(() => {
    if (!mounted || isMobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedService) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'PageDown' || (e.key === 'ArrowDown' && e.altKey)) {
        e.preventDefault();
        handleJumpBeat(Math.min(5, activeBeatRef.current + 1));
      } else if (e.key === 'PageUp' || (e.key === 'ArrowUp' && e.altKey)) {
        e.preventDefault();
        handleJumpBeat(Math.max(0, activeBeatRef.current - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mounted, isMobile, selectedService, handleJumpBeat]);

  const handleEnquireFromService = useCallback(
    (serviceTitle: string) => {
      setPreselectedQuoteType(serviceTitle);
      handleJumpBeat(5);
    },
    [handleJumpBeat]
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
      <div className="relative min-h-screen bg-[#F6FAF5] text-[#0B2315]">
        {/* Top Dock Chrome + Right Chapter Rail (Hidden at p = 0 on desktop cover) */}
        <StickyNav
          activeBeat={activeBeat}
          visible={chromeVisible}
          progressRef={progressRef}
          onJumpBeat={handleJumpBeat}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
        />

        {/* DemoLab Multi-Plane 2.5D Fixed Parallax Stage */}
        <Stage25DParallax
          progressRef={progressRef}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
          onBeat0Ready={() => setBeat0Ready(true)}
        />

        {/* Interactive R3F 3D Discipline Ring strictly active on Desktop Beat 2 */}
        <StageR3FLayer
          progressRef={progressRef}
          activeBeat={activeBeat}
          selectedServiceId={selectedService?.id || activeService.id}
          onSelectService={handleSelectServiceById}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
        />

        <main id="main-content" className="pointer-events-none relative z-20">
          {!isMobile ? (
            /* DESKTOP FIXED STAGE + 780VH SCROLL SPACER */
            <div ref={trackRef} className="pointer-events-none relative h-[780vh] w-full">
              <div className="pointer-events-none fixed inset-0 overflow-hidden">
                {/* BEAT 0: CINEMA COVER — Lower-Left Calm Water Pocket + Z-Sandwiched Monumental Title */}
                <div
                  ref={(el) => {
                    beatPanelRefs.current[0] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none absolute inset-0 flex items-end pb-[8dvh] outline-none lg:pb-[10dvh]"
                  style={{ opacity: 1 }}
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12">
                    <div className="glass-panel max-w-lg rounded-2xl p-6 sm:p-7">
                      <h1
                        className="font-serif-display font-medium tracking-[-0.025em] text-[#0B2315]"
                        style={{
                          fontSize: 'clamp(2.25rem, min(4vw, 6dvh), 3.75rem)',
                          lineHeight: 1.03,
                        }}
                      >
                        Engineering Excellence.{' '}
                        <span className="font-semibold italic text-[#0F6A31]">
                          Structuring the Future.
                        </span>
                      </h1>

                      <p className="type-body mt-3.5 max-w-[42ch] text-[#244030]">
                        Civil construction, national highways, pre-engineered steel, and owned
                        heavy machinery across Andhra Pradesh.
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <CornerButton
                          type="button"
                          reducedMotion={reducedMotion}
                          onClick={() => handleJumpBeat(5)}
                        >
                          <span>{gsaData.hero.ctaLabel}</span>
                          <ArrowUpRight className="h-4 w-4 stroke-[2]" />
                        </CornerButton>

                        <button
                          type="button"
                          onClick={() => handleJumpBeat(2)}
                          className="press-tactile type-meta inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F6A31]/22 bg-white/85 px-4 font-medium text-[#0B2315] hover:border-[#0F6A31]"
                        >
                          <span>9 Disciplines</span>
                          <ChevronRight className="h-3.5 w-3.5 stroke-[1.75] text-[#0F6A31]" />
                        </button>
                      </div>

                      <div className="type-meta font-tabular mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#0F6A31]/12 pt-3 text-[#244030]">
                        <span className="font-semibold text-[#0F6A31]">Est. 2015</span>
                        <span aria-hidden="true" className="text-[#B5893E]">
                          ·
                        </span>
                        <span>ISO 9001 · 14001 · 45001</span>
                        <span aria-hidden="true" className="text-[#B5893E]">
                          ·
                        </span>
                        <span>Vijayawada &amp; Challapalli</span>
                      </div>
                    </div>
                  </div>

                  {/* Quiet Cover Scroll Cue (Fades immediately once scroll starts) */}
                  <div
                    ref={scrollCueRef}
                    className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2"
                  >
                    <button
                      type="button"
                      onClick={() => handleJumpBeat(1)}
                      className="press-tactile type-meta inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[#0F6A31]/16 bg-[#F6FAF5]/92 px-4 py-1.5 font-medium text-[#0B2315] shadow-[0_8px_20px_-6px_rgba(11,35,21,0.14)] backdrop-blur-md hover:border-[#0F6A31]"
                    >
                      <span>Scroll to explore</span>
                      <ArrowDown className="h-3.5 w-3.5 stroke-[1.75] text-[#B5893E]" />
                    </button>
                  </div>
                </div>

                {/* BEAT 1: CERTIFIED TRUST — Calm Morning Clearing + Vengeance HighlightList */}
                <div
                  ref={(el) => {
                    beatPanelRefs.current[1] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-0 flex items-center pt-16 opacity-0 outline-none"
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12">
                    <div className="max-w-xl">
                      <h2 className="type-h2 font-medium text-[#0B2315]">
                        Triple-Certified{' '}
                        <span className="font-semibold italic text-[#0F6A31]">Discipline</span> Across
                        Every Site
                      </h2>
                      <p className="type-body mt-2.5 text-[#244030]">
                        {gsaData.certifiedTrust.subtitle}
                      </p>

                      <HighlightList className="mt-5 space-y-2.5">
                        {gsaData.certifiedTrust.rings.map((ring, idx) => {
                          const Icon = ISO_ICONS[idx] || ShieldCheck;
                          const isActive = activeIsoIdx === idx;
                          return (
                            <div
                              key={ring.code}
                              data-highlight-item
                              data-open={isActive}
                              className={`originkit-ease relative z-10 rounded-2xl transition-colors duration-200 ${
                                isActive
                                  ? 'glass-panel border border-[#0F6A31]/30'
                                  : 'border border-[#0F6A31]/14 bg-[#F6FAF5]/88 backdrop-blur-md'
                              }`}
                            >
                              <button
                                type="button"
                                aria-expanded={isActive}
                                onClick={() => setActiveIsoIdx(idx)}
                                className="flex min-h-[54px] w-full items-center justify-between gap-4 px-5 py-3 text-left"
                              >
                                <div className="flex items-center gap-3.5">
                                  <span
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                                      isActive
                                        ? 'border-[#0F6A31] bg-[#0F6A31] text-[#F6FAF5]'
                                        : 'border-[#0F6A31]/16 bg-white/80 text-[#0F6A31]'
                                    }`}
                                  >
                                    <Icon className="h-4 w-4 stroke-[1.5]" />
                                  </span>
                                  <div>
                                    <span className="type-meta font-tabular flex items-center gap-1.5 font-medium text-[#0F6A31]">
                                      <span className="text-[#B5893E]">0{idx + 1}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {ring.code} · {ring.pillar}
                                      </span>
                                    </span>
                                    <div className="type-body font-medium text-[#0B2315]">
                                      {ring.headline}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-serif-display font-tabular text-2xl font-medium text-[#0F6A31]">
                                  {ring.metricValue}
                                </span>
                              </button>

                              <div className="originkit-accordion-grid" data-open={isActive}>
                                <div className="originkit-accordion-inner">
                                  <p className="type-body border-t border-[#0F6A31]/10 px-5 pb-4 pt-3 text-[#244030]">
                                    {ring.description}
                                  </p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </HighlightList>
                    </div>
                  </div>
                </div>

                {/* BEAT 2: NINE ENGINEERING DISCIPLINES */}
                <div
                  ref={(el) => {
                    beatPanelRefs.current[2] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-0 flex items-center pt-16 opacity-0 outline-none"
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12">
                    <div className="max-w-xl">
                      <h2 className="type-h2 font-medium text-[#0B2315]">
                        Nine Integrated{' '}
                        <span className="font-semibold italic text-[#0F6A31]">Engineering</span>{' '}
                        Disciplines
                      </h2>
                      <p className="type-body mt-2.5 text-[#244030]">
                        Drag or select cards on the orbital ring, or switch a discipline below.
                      </p>

                      <div className="mt-4">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={activeService.id}
                            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                            transition={{
                              duration: reducedMotion ? 0.01 : 0.22,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="glass-panel rounded-2xl border border-[#0F6A31]/18 p-5"
                          >
                            <div className="flex items-start justify-between gap-3 border-b border-[#0F6A31]/10 pb-3">
                              <div className="flex min-w-0 items-center gap-3">
                                {(() => {
                                  const ActiveIcon = SERVICE_ICONS[activeServiceIdx] || Wrench;
                                  return (
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F6A31] text-[#F6FAF5]">
                                      <ActiveIcon className="h-4 w-4 stroke-[1.5]" />
                                    </span>
                                  );
                                })()}
                                <div className="min-w-0">
                                  <span className="type-meta font-tabular flex items-center gap-1.5 truncate font-medium text-[#0F6A31]">
                                    <span className="font-semibold text-[#B5893E]">
                                      {activeService.code}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{activeService.machinery}</span>
                                  </span>
                                  <h3 className="text-xl font-medium text-[#0B2315]">
                                    {activeService.title}
                                  </h3>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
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
                                  className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#0F6A31]/20 bg-white text-[#0B2315] hover:border-[#0F6A31]"
                                >
                                  <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Next discipline"
                                  onClick={() =>
                                    setActiveServiceIdx(
                                      (i) => (i + 1) % gsaData.services.items.length
                                    )
                                  }
                                  className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#0F6A31]/20 bg-white text-[#0B2315] hover:border-[#0F6A31]"
                                >
                                  <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                                </button>
                              </div>
                            </div>

                            <p className="type-body mt-3 text-[#244030]">
                              {activeService.shortDesc}
                            </p>

                            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                              {activeService.deliverables.slice(0, 2).map((del) => (
                                <li
                                  key={del}
                                  className="type-meta flex items-center gap-2 font-medium text-[#0B2315]"
                                >
                                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B5893E]" />
                                  <span>{del}</span>
                                </li>
                              ))}
                            </ul>

                            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#0F6A31]/10 pt-3.5">
                              <button
                                type="button"
                                onClick={() => setSelectedService(activeService)}
                                className="press-tactile type-meta inline-flex min-h-[44px] items-center rounded-full bg-[#0F6A31] px-5 font-medium text-[#F6FAF5] hover:bg-[#0A4D23]"
                              >
                                Open Full Scope
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEnquireFromService(activeService.title)}
                                className="press-tactile type-meta inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F6A31]/25 bg-white px-4 font-medium text-[#0F6A31] hover:border-[#0F6A31]"
                              >
                                <span>Request Quote</span>
                                <ArrowUpRight className="h-3.5 w-3.5 stroke-[2]" />
                              </button>
                            </div>
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      {/* 21st.dev Spring-Animated Segmented Discipline Matrix (2 balanced rows, zero squeeze) */}
                      <div
                        role="tablist"
                        aria-label="Engineering disciplines"
                        className="mt-3 grid grid-cols-5 gap-1 rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5]/95 p-1.5 backdrop-blur-md"
                      >
                        {gsaData.services.items.map((svc, idx) => {
                          const active = idx === activeServiceIdx;
                          return (
                            <button
                              key={svc.id}
                              role="tab"
                              type="button"
                              aria-selected={active}
                              aria-label={svc.title}
                              onClick={() => setActiveServiceIdx(idx)}
                              className={`originkit-ease type-meta relative flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 font-medium transition-colors ${
                                active
                                  ? 'text-[#F6FAF5]'
                                  : 'text-[#244030] hover:bg-[#E5F1E8]/70 hover:text-[#0B2315]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="beat2-discipline-pill"
                                  transition={{
                                    duration: reducedMotion ? 0.01 : 0.24,
                                    ease: [0.32, 0.72, 0, 1],
                                  }}
                                  className="absolute inset-0 rounded-xl bg-[#0F6A31]"
                                />
                              )}
                              <span
                                className={`font-tabular relative z-10 text-[11px] font-semibold ${
                                  active ? 'text-[#E7C88B]' : 'text-[#B5893E]'
                                }`}
                              >
                                0{idx + 1}
                              </span>
                              <span className="relative z-10">{SERVICE_TAB_LABELS[idx]}</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setSelectedService(activeService)}
                          className="originkit-ease type-meta flex min-h-[38px] items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#0F6A31]/18 bg-white/80 px-2 font-medium text-[#0F6A31] hover:border-[#0F6A31]"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="h-3.5 w-3.5 stroke-[2]" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BEAT 3: EXECUTION PROCESS — OriginKit MilestoneTrack */}
                <div
                  ref={(el) => {
                    beatPanelRefs.current[3] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-0 flex items-center pt-16 opacity-0 outline-none"
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12">
                    <div className="max-w-xl">
                      <div className="flex items-end justify-between gap-4">
                        <h2 className="type-h2 font-medium text-[#0B2315]">
                          From Blueprint Datum{' '}
                          <span className="font-semibold italic text-[#0F6A31]">to Handover</span>
                        </h2>
                        <span className="type-meta font-tabular shrink-0 pb-1 font-semibold text-[#B5893E]">
                          0{activeBuildIdx + 1} / 0{gsaData.howWeBuild.steps.length}
                        </span>
                      </div>
                      <p className="type-body mt-2.5 text-[#244030]">
                        {gsaData.howWeBuild.subtitle}
                      </p>

                      <div className="relative mt-5 pl-7">
                        <MilestoneTrack
                          total={gsaData.howWeBuild.steps.length}
                          activeIndex={activeBuildIdx}
                        />

                        <HighlightList>
                          <ol className="space-y-2">
                            {gsaData.howWeBuild.steps.map((step, idx) => {
                              const Icon = BUILD_ICONS[idx] || Compass;
                              const isActive = activeBuildIdx === idx;
                              const phaseLabel = formatPhaseLabel(step.tag);
                              return (
                                <li key={step.tag} className="relative">
                                  <span
                                    className={`absolute -left-[22px] top-4 z-10 h-3 w-3 rounded-full border-2 border-[#F6FAF5] transition-colors ${
                                      isActive ? 'bg-[#B5893E]' : 'bg-[#0F6A31]/35'
                                    }`}
                                  />
                                  <button
                                    data-highlight-item
                                    type="button"
                                    aria-expanded={isActive}
                                    onClick={() => setActiveBuildIdx(idx)}
                                    className={`originkit-ease relative z-10 min-h-[44px] w-full rounded-2xl px-4 py-2.5 text-left transition-colors ${
                                      isActive
                                        ? 'glass-panel border border-[#0F6A31]/30'
                                        : 'border border-[#0F6A31]/12 bg-[#F6FAF5]/88 backdrop-blur-sm'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <Icon className="h-3.5 w-3.5 shrink-0 text-[#0F6A31] stroke-[1.5]" />
                                        <span className="type-meta font-medium text-[#0F6A31]">
                                          {phaseLabel}
                                        </span>
                                      </div>
                                      <span className="type-meta font-tabular font-semibold text-[#B5893E]">
                                        0{idx + 1}
                                      </span>
                                    </div>
                                    <div className="type-body mt-0.5 font-medium text-[#0B2315]">
                                      {step.title}
                                    </div>
                                    <div className="originkit-accordion-grid" data-open={isActive}>
                                      <div className="originkit-accordion-inner">
                                        <p className="type-meta pt-1.5 text-[#244030]">
                                          {step.detail}
                                        </p>
                                      </div>
                                    </div>
                                  </button>
                                </li>
                              );
                            })}
                          </ol>
                        </HighlightList>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BEAT 4: TRACK RECORD & INTEGRITY — RollingCounter + Skiper ClipPathShowcase + BouncingDotTabs */}
                <div
                  ref={(el) => {
                    beatPanelRefs.current[4] = el;
                  }}
                  tabIndex={-1}
                  className="pointer-events-none invisible absolute inset-0 flex items-center pt-16 opacity-0 outline-none"
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12">
                    <div className="max-w-xl">
                      <h2 className="type-h2 font-medium text-[#0B2315]">
                        Built for Decades{' '}
                        <span className="font-semibold italic text-[#0F6A31]">
                          Across Andhra Pradesh
                        </span>
                      </h2>

                      <div className="glass-panel mt-4 grid grid-cols-4 divide-x divide-[#0F6A31]/12 rounded-2xl border border-[#0F6A31]/16 px-4 py-3">
                        {impactCounters.map((counter) => (
                          <div key={counter.id} className="px-3 first:pl-0 last:pr-0">
                            <div className="font-serif-display text-3xl font-medium text-[#0F6A31] lg:text-4xl">
                              <RollingCounter
                                value={counter.value}
                                suffix={counter.suffix}
                                active={activeBeat === 4}
                                reducedMotion={reducedMotion}
                              />
                            </div>
                            <div className="type-meta mt-0.5 font-medium text-[#0B2315]">
                              {counter.label === 'Since 2015' ? 'Est. Year' : counter.label}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3.5">
                        <ClipPathShowcase
                          project={activeProject}
                          reducedMotion={reducedMotion}
                        />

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
                              className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#0F6A31]/20 bg-[#F6FAF5]/95 text-[#0B2315] hover:border-[#0F6A31]"
                            >
                              <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveProjectIdx(
                                  (i) => (i + 1) % gsaData.projectsImpact.showcase.length
                                )
                              }
                              aria-label="Next project"
                              className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#0F6A31]/20 bg-[#F6FAF5]/95 text-[#0B2315] hover:border-[#0F6A31]"
                            >
                              <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Concise Verified Standing Strip */}
                      <div className="glass-panel mt-3.5 flex items-center justify-between gap-3 rounded-2xl border border-[#0F6A31]/16 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={currentTestimonial.source}
                              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                              transition={{ duration: reducedMotion ? 0.01 : 0.18 }}
                            >
                              <div className="type-meta flex items-center gap-1.5 font-semibold text-[#0F6A31]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#B5893E]" />
                                <span>{currentTestimonial.source}</span>
                              </div>
                              <p className="type-meta mt-0.5 text-[#244030]">
                                {currentTestimonial.quote}
                              </p>
                            </motion.div>
                          </AnimatePresence>
                        </div>
                        <div className="flex shrink-0 gap-1.5">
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
                            className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#0F6A31]/18 bg-white text-[#0B2315] hover:border-[#0F6A31]"
                          >
                            <ArrowLeft className="h-4 w-4 stroke-[1.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setTestimonialIdx(
                                (i) => (i + 1) % gsaData.sustainability.testimonials.length
                              )
                            }
                            aria-label="Next statement"
                            className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-[#0F6A31]/18 bg-white text-[#0B2315] hover:border-[#0F6A31]"
                          >
                            <ArrowRight className="h-4 w-4 stroke-[1.5]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* BEAT 5: NOCTURNAL PROJECT DESK & GROUNDED FINALE */}
                <div
                  ref={(el) => {
                    beatPanelRefs.current[5] = el;
                  }}
                  tabIndex={-1}
                  data-lenis-prevent
                  className="dark-scrollbar pointer-events-none invisible absolute inset-0 flex items-center overflow-y-auto pt-20 pb-6 opacity-0 outline-none"
                >
                  <div className="pointer-events-auto mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12">
                    <ContactChapter preselectedType={preselectedQuoteType} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* MOBILE (<768px) RESPONSIVE 2.5D ARCHITECTURE WITH COMPACT INTERACTIVE BEATS */
            <div className="pointer-events-auto mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-24">
              {/* Mobile Beat 0: Framed Campus + Sapling Plate */}
              <section
                id="beat-mobile-0"
                className="overflow-hidden rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5] scroll-mt-24"
              >
                <div className="relative h-56 w-full overflow-hidden">
                  <img
                    src="/layers/s1-scene.webp"
                    alt="GSA Projects sustainable engineering campus"
                    className="h-full w-full object-cover"
                  />
                  <img
                    src="/layers/fg-sapling.webp"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <h1 className="text-3xl font-medium leading-tight text-[#0B2315]">
                    Engineering Excellence.{' '}
                    <span className="font-semibold italic text-[#0F6A31]">
                      Structuring the Future.
                    </span>
                  </h1>
                  <p className="type-body mt-3 text-[#244030]">{gsaData.hero.subheadline}</p>

                  <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => handleJumpBeat(5)}
                      className="press-tactile type-meta inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0F6A31] px-5 font-medium text-[#F6FAF5]"
                    >
                      <span>{gsaData.hero.ctaLabel}</span>
                      <ArrowUpRight className="h-4 w-4 stroke-[2]" />
                    </button>
                  </div>

                  <div className="type-meta font-tabular mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#0F6A31]/12 pt-3 text-[#244030]">
                    <span className="font-semibold text-[#0F6A31]">Est. 2015</span>
                    <span aria-hidden="true" className="text-[#B5893E]">
                      ·
                    </span>
                    <span>ISO 9001 · 14001 · 45001</span>
                  </div>
                </div>
              </section>

              {/* Mobile Beat 1: Certified Trust */}
              <section
                id="beat-mobile-1"
                className="overflow-hidden rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5] scroll-mt-24"
              >
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src="/layers/s2-scene.webp"
                    alt="Civil engineering foundation testing strip"
                    className="h-full w-full object-cover"
                  />
                  <img
                    src="/layers/fg-survey.webp"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <h2 className="type-h2 font-medium text-[#0B2315]">
                    Triple-Certified{' '}
                    <span className="font-semibold italic text-[#0F6A31]">Discipline</span>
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
                  <div className="mt-3 rounded-xl border border-[#0F6A31]/14 bg-white p-4">
                    <div className="flex items-baseline justify-between border-b border-[#0F6A31]/10 pb-2">
                      <span className="type-meta font-semibold text-[#0F6A31]">
                        {gsaData.certifiedTrust.rings[activeIsoIdx].code}
                      </span>
                      <span className="font-serif-display font-tabular text-2xl font-medium text-[#0F6A31]">
                        {gsaData.certifiedTrust.rings[activeIsoIdx].metricValue}
                      </span>
                    </div>
                    <div className="type-body mt-2 font-medium text-[#0B2315]">
                      {gsaData.certifiedTrust.rings[activeIsoIdx].headline}
                    </div>
                    <p className="type-meta mt-1 text-[#244030]">
                      {gsaData.certifiedTrust.rings[activeIsoIdx].description}
                    </p>
                  </div>
                </div>
              </section>

              {/* Mobile Beat 2: Compact 9-Discipline Interactive Switcher + Expandable List */}
              <section
                id="beat-mobile-2"
                className="overflow-hidden rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5] scroll-mt-24"
              >
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src="/layers/s3-scene.webp"
                    alt="Pre-engineered industrial steel framing"
                    className="h-full w-full object-cover"
                  />
                  <img
                    src="/layers/fg-excavator.webp"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <h2 className="type-h2 font-medium text-[#0B2315]">
                    Nine Integrated{' '}
                    <span className="font-semibold italic text-[#0F6A31]">Engineering</span>{' '}
                    Disciplines
                  </h2>

                  {/* Horizontal swipeable compact pills */}
                  <div
                    role="tablist"
                    aria-label="Mobile disciplines"
                    className="mt-4 flex gap-1.5 overflow-x-auto pb-1"
                  >
                    {gsaData.services.items.map((svc, idx) => {
                      const active = idx === activeServiceIdx;
                      return (
                        <button
                          key={svc.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setActiveServiceIdx(idx)}
                          className={`type-meta flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-medium transition-colors ${
                            active
                              ? 'border-[#0F6A31] bg-[#0F6A31] text-[#F6FAF5]'
                              : 'border-[#0F6A31]/18 bg-white text-[#244030]'
                          }`}
                        >
                          <span
                            className={`font-tabular text-[11px] font-semibold ${
                              active ? 'text-[#E7C88B]' : 'text-[#B5893E]'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <span>{SERVICE_TAB_LABELS[idx]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Service Card */}
                  <div className="mt-3 rounded-xl border border-[#0F6A31]/16 bg-white p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="type-meta font-tabular font-medium text-[#0F6A31]">
                          {activeService.code} · {activeService.machinery}
                        </span>
                        <h3 className="mt-0.5 text-lg font-medium text-[#0B2315]">
                          {activeService.title}
                        </h3>
                      </div>
                    </div>
                    <p className="type-meta mt-2 text-[#244030]">{activeService.shortDesc}</p>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedService(activeService)}
                        className="press-tactile type-meta inline-flex min-h-[42px] items-center rounded-full bg-[#0F6A31] px-4 font-medium text-[#F6FAF5]"
                      >
                        Open Full Scope
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileShowAllServices((v) => !v)}
                        className="press-tactile type-meta inline-flex min-h-[42px] items-center rounded-full border border-[#0F6A31]/22 bg-[#F6FAF5] px-4 font-medium text-[#0B2315]"
                      >
                        {mobileShowAllServices ? 'Hide all scopes' : 'Browse all 9'}
                      </button>
                    </div>
                  </div>

                  {mobileShowAllServices && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {gsaData.services.items.map((service) => (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => setSelectedService(service)}
                          className="press-tactile flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border border-[#0F6A31]/14 bg-white px-3.5 py-2.5 text-left"
                        >
                          <div className="min-w-0">
                            <div className="type-body truncate font-medium text-[#0B2315]">
                              {service.title}
                            </div>
                            <div className="type-meta truncate text-[#244030]">
                              {service.machinery}
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 stroke-[1.75] text-[#0F6A31]" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Mobile Beat 3: Execution Process */}
              <section
                id="beat-mobile-3"
                className="overflow-hidden rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5] scroll-mt-24"
              >
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src="/layers/s4-scene.webp"
                    alt="Highway viaduct piers and irrigation canal"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <h2 className="type-h2 font-medium text-[#0B2315]">
                    From Blueprint Datum{' '}
                    <span className="font-semibold italic text-[#0F6A31]">to Handover</span>
                  </h2>
                  <ol className="mt-4 space-y-2.5">
                    {gsaData.howWeBuild.steps.map((step, idx) => (
                      <li
                        key={step.tag}
                        className="rounded-xl border border-[#0F6A31]/12 bg-white p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="type-body font-medium text-[#0B2315]">{step.title}</span>
                          <span className="type-meta font-tabular font-semibold text-[#B5893E]">
                            0{idx + 1}
                          </span>
                        </div>
                        <p className="type-meta mt-1 text-[#244030]">{step.detail}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>

              {/* Mobile Beat 4: Track Record */}
              <section
                id="beat-mobile-4"
                className="overflow-hidden rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5] scroll-mt-24"
              >
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src="/layers/s5-scene.webp"
                    alt="Golden hour highway flyover and industrial campus"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <h2 className="type-h2 font-medium text-[#0B2315]">
                    Built for Decades{' '}
                    <span className="font-semibold italic text-[#0F6A31]">
                      Across Andhra Pradesh
                    </span>
                  </h2>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {impactCounters.map((counter) => (
                      <div
                        key={counter.id}
                        className="rounded-xl border border-[#0F6A31]/12 bg-white p-3.5"
                      >
                        <div className="font-serif-display font-tabular text-2xl font-medium text-[#0F6A31]">
                          {counter.value}
                          {counter.suffix}
                        </div>
                        <div className="type-meta font-medium text-[#0B2315]">
                          {counter.label === 'Since 2015' ? 'Est. Year' : counter.label}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {gsaData.projectsImpact.showcase.map((item) => (
                      <div
                        key={item.id}
                        className="overflow-hidden rounded-2xl border border-[#0F6A31]/12 bg-white p-2"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-40 w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]"
                        />
                        <div className="p-2.5">
                          <div className="type-body font-medium text-[#0B2315]">{item.title}</div>
                          <div className="type-meta font-medium text-[#0F6A31]">{item.region}</div>
                          <p className="type-meta mt-1 text-[#244030]">{item.scope}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Mobile Beat 5: Nocturnal Project Desk with Rich Dark Canopy Background */}
              <section
                id="beat-mobile-5"
                className="scroll-mt-24 rounded-3xl bg-[#08160E] p-4 sm:p-6"
              >
                <div className="mb-4 overflow-hidden rounded-2xl border border-white/14">
                  <img
                    src="/layers/s6-scene.webp"
                    alt="Illuminated GSA Projects pavilion at night"
                    className="h-44 w-full object-cover"
                  />
                </div>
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
