'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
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

const AnimatedCounter: React.FC<{ value: number; active: boolean }> = ({ value, active }) => {
  const [display, setDisplay] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!active || hasAnimated.current) return;
    hasAnimated.current = true;
    const startVal = value >= 2000 ? value - 15 : 0;
    const duration = 650;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, value]);

  return <>{display}</>;
};

export const GsaExperience: React.FC = () => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const progressRef = useRef(0);
  const chapterPanelRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [progressState, setProgressState] = useState(0);
  const [activeChapter, setActiveChapter] = useState(1);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [activeServiceIdx, setActiveServiceIdx] = useState(0);
  const [activeBuildIdx, setActiveBuildIdx] = useState(0);
  const [activeProjectIdx, setActiveProjectIdx] = useState(0);
  const [preselectedQuoteType, setPreselectedQuoteType] = useState('');
  const [activeIsoIdx, setActiveIsoIdx] = useState(0);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  const [isMobile, setIsMobile] = useState(false);
  const [osReducedMotion, setOsReducedMotion] = useState(false);
  const [mounted, setMounted] = useState(false);

  const reducedMotion = osReducedMotion;

  useEffect(() => {
    setMounted(true);
    const updateMedia = () => {
      setIsMobile(window.innerWidth < 768);
      setOsReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    };
    updateMedia();
    window.addEventListener('resize', updateMedia);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', updateMedia);
    return () => {
      window.removeEventListener('resize', updateMedia);
      mq.removeEventListener('change', updateMedia);
    };
  }, []);

  // Desktop pinned 900vh master GSAP timeline + Lenis sync
  useEffect(() => {
    if (!mounted || isMobile) return;
    const track = trackRef.current;
    if (!track) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tickerCb = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.4,
      onUpdate: (self) => {
        const p = self.progress;
        progressRef.current = p;
        setProgressState(p);

        let currentCh = 1;
        CHAPTER_TIMINGS.forEach((ch, idx) => {
          if (p >= ch.holdStart - 0.032) {
            currentCh = ch.id;
          }
          const el = chapterPanelRefs.current[idx];
          if (!el) return;

          let opacity = 0;
          let yOffset = 0;
          const fadeSpan = 0.028;

          if (p >= ch.holdStart && p <= ch.holdEnd) {
            opacity = 1;
            yOffset = 0;
          } else if (idx > 0 && p >= ch.holdStart - fadeSpan && p < ch.holdStart) {
            const t = (p - (ch.holdStart - fadeSpan)) / fadeSpan;
            opacity = t;
            yOffset = (1 - t) * 18;
          } else if (idx < CHAPTER_TIMINGS.length - 1 && p > ch.holdEnd && p <= ch.holdEnd + fadeSpan) {
            const t = 1 - (p - ch.holdEnd) / fadeSpan;
            opacity = t;
            yOffset = -(1 - t) * 18;
          }

          el.style.opacity = String(Math.max(0, Math.min(1, opacity)));
          el.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0)`;
          el.style.pointerEvents = opacity > 0.6 ? 'auto' : 'none';
          el.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
        });

        setActiveChapter(currentCh);

        // Sync active ISO ring, Services glass card, Build-Line step & Golden-Hour Project card cleanly on scroll
        if (currentCh === 2) {
          const ch2 = CHAPTER_TIMINGS[1];
          const local = Math.max(0, Math.min(0.99, (p - ch2.holdStart) / (ch2.holdEnd - ch2.holdStart)));
          setActiveIsoIdx(Math.min(2, Math.floor(local * 3)));
        }
        if (currentCh === 3) {
          const ch3 = CHAPTER_TIMINGS[2];
          const local = Math.max(0, Math.min(0.99, (p - ch3.holdStart) / (ch3.holdEnd - ch3.holdStart)));
          setActiveServiceIdx(Math.min(8, Math.floor(local * 9)));
        }
        if (currentCh === 4) {
          const ch4 = CHAPTER_TIMINGS[3];
          const local = Math.max(0, Math.min(0.99, (p - ch4.holdStart) / (ch4.holdEnd - ch4.holdStart)));
          setActiveBuildIdx(Math.min(4, Math.floor(local * 5)));
        }
        if (currentCh === 5) {
          const ch5 = CHAPTER_TIMINGS[4];
          const local = Math.max(0, Math.min(0.99, (p - ch5.holdStart) / (ch5.holdEnd - ch5.holdStart)));
          setActiveProjectIdx(Math.min(3, Math.floor(local * 4)));
        }
      },
    });

    if (chapterPanelRefs.current[0]) {
      chapterPanelRefs.current[0].style.opacity = '1';
      chapterPanelRefs.current[0].style.pointerEvents = 'auto';
      chapterPanelRefs.current[0].style.visibility = 'visible';
    }

    return () => {
      st.kill();
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [mounted, isMobile]);

  // Mobile (<768px) scroll listener using exact section top bounds
  useEffect(() => {
    if (!mounted || !isMobile) return;
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressRef.current = p;
      setProgressState(p);

      const triggerY = window.innerHeight * 0.36;
      let current = 1;
      for (let i = 1; i <= 7; i++) {
        const el = document.getElementById(`chapter-mobile-${i}`);
        if (el && el.getBoundingClientRect().top <= triggerY) {
          current = i;
        }
      }
      setActiveChapter(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mounted, isMobile]);

  const handleJumpChapter = useCallback(
    (chapterIdx: number) => {
      const clamped = Math.max(0, Math.min(6, chapterIdx));
      setActiveChapter(clamped + 1);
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
      const targetProgress = clamped === 0 ? 0 : CHAPTER_TIMINGS[clamped].holdStart + 0.015;
      const maxY = track.offsetHeight - window.innerHeight;
      const targetY = track.offsetTop + maxY * targetProgress;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 0.75 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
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
    const base = [...gsaData.projectsImpact.counters];
    if (gsaData.projectsImpact.projectsCompleted !== null) {
      base.push({
        id: 'projectsCompleted',
        value: gsaData.projectsImpact.projectsCompleted,
        suffix: '+',
        label: 'Projects Completed',
        note: 'Verified deliveries',
      });
    }
    if (gsaData.projectsImpact.clientsServed !== null) {
      base.push({
        id: 'clientsServed',
        value: gsaData.projectsImpact.clientsServed,
        suffix: '+',
        label: 'Clients Served',
        note: 'Verified partners',
      });
    }
    return base;
  }, []);

  const activeService = gsaData.services.items[activeServiceIdx] || gsaData.services.items[0];
  const prevService =
    gsaData.services.items[(activeServiceIdx - 1 + gsaData.services.items.length) % gsaData.services.items.length];
  const nextService =
    gsaData.services.items[(activeServiceIdx + 1) % gsaData.services.items.length];
  const activeProject = gsaData.projectsImpact.showcase[activeProjectIdx];
  const currentTestimonial = gsaData.sustainability.testimonials[testimonialIdx];

  return (
    <div className="relative min-h-screen text-[#2D162C]">
      <CustomCursor enabled={mounted && !isMobile && !reducedMotion} />
      <StickyNav activeChapter={activeChapter} onJumpChapter={handleJumpChapter} />
      <ScrollChrome
        progress={progressState}
        activeChapter={activeChapter}
        onJumpChapter={handleJumpChapter}
      />

      {/* Fixed Hybrid Stage: Scroll-Scrubbed Clips + Transparent R3F Canvas */}
      <StageVideoLayer
        progressRef={progressRef}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
      />
      <StageR3FLayer
        progressRef={progressRef}
        activeChapter={activeChapter}
        selectedServiceId={selectedService?.id || activeService.id}
        onSelectService={handleSelectServiceById}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
      />

      <main id="main-content" className="relative z-20">
        {!isMobile ? (
          /* DESKTOP PINNED 900VH MASTER TIMELINE — OPEN EDITORIAL LEFT + FULL STAGE RIGHT */
          <div ref={trackRef} className="relative h-[900vh] w-full">
            <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-6 pt-16 lg:px-12">
              {/* CHAPTER 01: HERO — Exact Calm 2-Line Proportions Matching Screenshot 2 */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[0] = el;
                }}
                className="absolute inset-x-0 mx-auto max-w-7xl px-6 lg:px-12"
                style={{ opacity: 1 }}
              >
                <div className="max-w-2xl">
                  <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#14532D]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C89B42]" />
                    CHAPTER 01 · {gsaData.hero.eyebrow}
                  </span>

                  <h1 className="mt-3.5 text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#1D0F1E] sm:text-5xl lg:text-[3.75rem]">
                    Engineering Excellence.
                    <span className="block italic font-medium text-[#14532D]">
                      Structuring the Future.
                    </span>
                  </h1>

                  <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-[#331F32] lg:text-[1.05rem]">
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
                      onClick={() => handleJumpChapter(6)}
                      className="press-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-[#F3F6EE] shadow-md hover:bg-[#15803D]"
                    >
                      <span>{gsaData.hero.ctaLabel}</span>
                      <ArrowUpRight className="h-4 w-4 stroke-[1.75]" />
                    </MagneticButton>
                    <button
                      type="button"
                      onClick={() => handleJumpChapter(2)}
                      className="press-tactile glass-panel min-h-[44px] rounded-full px-5 text-sm font-semibold text-[#1D0F1E] hover:bg-white/80"
                    >
                      Explore 9 Disciplines
                    </button>
                  </div>

                  {/* Single-Row Translucent ISO Badge Pills */}
                  <div className="mt-6 flex flex-wrap items-center gap-2">
                    {gsaData.hero.isoBadges.map((badge, idx) => {
                      const Icon = ISO_ICONS[idx] || ShieldCheck;
                      return (
                        <span
                          key={badge}
                          className="glass-panel font-mono-label inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-medium text-[#1D0F1E]"
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                          {badge}
                        </span>
                      );
                    })}
                  </div>

                  {/* Clean Branch Presence Line with Generous Bottom Clearance */}
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#1D0F1E]/14 pt-3.5 text-xs text-[#331F32]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D0F1E]">
                      <MapPin className="h-3.5 w-3.5 text-[#14532D]" />
                      Vijayawada HQ &amp; Challapalli
                    </span>
                    <span className="font-mono-label text-[11px] font-medium">
                      Est. 2015 · 12+ Years
                    </span>
                    <a
                      href={`tel:${gsaData.company.contact.phones[0].tel}`}
                      className="font-mono-label text-[11px] font-semibold text-[#14532D] hover:underline"
                    >
                      +91 89784 67555
                    </a>
                  </div>
                </div>
              </div>

              {/* CHAPTER 02: CERTIFIED TRUST — Interactive Accordion Rows Synced with Orbiting ISO Rings */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[1] = el;
                }}
                className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 lg:px-12"
              >
                <div className="max-w-2xl">
                  <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#14532D]">
                    <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                    CHAPTER {gsaData.certifiedTrust.chapterLabel} · TRIPLE-ISO GOVERNANCE
                  </span>
                  <h2 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-5xl">
                    Triple-Certified{' '}
                    <span className="italic font-medium text-[#14532D]">Discipline</span> Across
                    Every Site
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#331F32]">
                    {gsaData.certifiedTrust.subtitle}
                  </p>

                  {/* Interactive Translucent Accordion List — Zero Bulky Box Wall */}
                  <div className="mt-6 space-y-2.5">
                    {gsaData.certifiedTrust.rings.map((ring, idx) => {
                      const Icon = ISO_ICONS[idx] || ShieldCheck;
                      const isActive = activeIsoIdx === idx;
                      return (
                        <div
                          key={ring.code}
                          className={`rounded-2xl transition-colors duration-200 ${
                            isActive
                              ? 'glass-panel border-[#C89B42]/75'
                              : 'border border-[#1D0F1E]/12 bg-white/30 backdrop-blur-sm hover:bg-white/55'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveIsoIdx(idx)}
                            className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left"
                          >
                            <div className="flex items-center gap-3">
                              <Icon
                                className={`h-4 w-4 shrink-0 ${
                                  isActive ? 'text-[#14532D]' : 'text-[#331F32]'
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

                          <AnimatePresence initial={false}>
                            {isActive && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                                className="overflow-hidden"
                              >
                                <p className="border-t border-[#1D0F1E]/10 px-5 pb-4 pt-3 text-sm leading-relaxed text-[#331F32]">
                                  {ring.description}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CHAPTER 03: SERVICES — Interactive Orbital Glass Deck Synced to 3D Ring */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[2] = el;
                }}
                className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 lg:px-12"
              >
                <div className="max-w-2xl">
                  <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#14532D]">
                    <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                    CHAPTER {gsaData.services.chapterLabel} · 9 INTERACTIVE GLASS DISCIPLINES
                  </span>
                  <h2 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-5xl">
                    Nine Integrated{' '}
                    <span className="italic font-medium text-[#14532D]">Engineering</span>{' '}
                    Disciplines
                  </h2>
                  <p className="mt-2 text-sm text-[#331F32]">
                    Scroll, drag the 3D orbit ring on the right, or step through each discipline.
                  </p>

                  {/* Scroll-Synced Orbital Deck (Prev Peek -> Active Glass Feature -> Next Peek) */}
                  <div className="mt-5 space-y-2">
                    {/* Previous Peek Strip */}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveServiceIdx(
                          (i) => (i - 1 + gsaData.services.items.length) % gsaData.services.items.length
                        )
                      }
                      className="press-tactile flex w-full items-center justify-between rounded-xl border border-white/40 bg-white/25 px-4 py-2 text-left opacity-70 backdrop-blur-sm transition-opacity hover:opacity-100"
                    >
                      <span className="font-mono-label text-[10px] font-semibold text-[#14532D]">
                        {prevService.code} · {prevService.title}
                      </span>
                      <span className="font-mono-label text-[10px] text-[#331F32]">↑ Prev</span>
                    </button>

                    {/* Active Animated Discipline Glass Card */}
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={activeService.id}
                        initial={{ opacity: 0, y: 12, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12, scale: 0.985 }}
                        transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                        className="glass-panel rounded-2xl border-[#C89B42]/65 p-5"
                      >
                        <div className="flex items-center justify-between border-b border-[#1D0F1E]/10 pb-3">
                          <div className="flex items-center gap-2.5">
                            {(() => {
                              const ActiveIcon = SERVICE_ICONS[activeServiceIdx] || Wrench;
                              return (
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14532D] text-[#F3F6EE]">
                                  <ActiveIcon className="h-4 w-4 stroke-[1.75]" />
                                </span>
                              );
                            })()}
                            <div>
                              <span className="font-mono-label block text-[10px] font-semibold text-[#14532D]">
                                {activeService.code} · {activeService.machinery}
                              </span>
                              <h3 className="text-xl font-semibold text-[#1D0F1E]">
                                {activeService.title}
                              </h3>
                            </div>
                          </div>
                          <span className="font-mono-label text-xs font-semibold tabular-nums text-[#9E7322]">
                            0{activeServiceIdx + 1} / 09
                          </span>
                        </div>

                        <p className="mt-3 text-sm leading-relaxed text-[#331F32]">
                          {activeService.shortDesc}
                        </p>

                        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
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

                        <div className="mt-4 flex items-center justify-between border-t border-[#1D0F1E]/10 pt-3">
                          <button
                            type="button"
                            onClick={() => setSelectedService(activeService)}
                            className="press-tactile rounded-full bg-[#14532D] px-4 py-1.5 text-xs font-semibold text-[#F3F6EE] hover:bg-[#15803D]"
                          >
                            Open Full Scope
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEnquireFromService(activeService.title)}
                            className="press-tactile inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] underline decoration-[#C89B42] underline-offset-4"
                          >
                            <span>Request Quote</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    {/* Next Peek Strip */}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveServiceIdx((i) => (i + 1) % gsaData.services.items.length)
                      }
                      className="press-tactile flex w-full items-center justify-between rounded-xl border border-white/40 bg-white/25 px-4 py-2 text-left opacity-70 backdrop-blur-sm transition-opacity hover:opacity-100"
                    >
                      <span className="font-mono-label text-[10px] font-semibold text-[#14532D]">
                        {nextService.code} · {nextService.title}
                      </span>
                      <span className="font-mono-label text-[10px] text-[#331F32]">↓ Next</span>
                    </button>
                  </div>

                  {/* Minimal 01-09 Golden Orbit Stepper Pills */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {gsaData.services.items.map((svc, idx) => {
                      const active = idx === activeServiceIdx;
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => setActiveServiceIdx(idx)}
                          className={`press-tactile font-mono-label rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#14532D] text-[#F3F6EE]'
                              : 'border border-[#1D0F1E]/15 bg-white/45 text-[#1D0F1E] hover:border-[#C89B42]'
                          }`}
                        >
                          {svc.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CHAPTER 04: HOW WE BUILD — Vertical Golden Build-Line Interactive Stepper */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[3] = el;
                }}
                className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 lg:px-12"
              >
                <div className="max-w-2xl">
                  <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#14532D]">
                    <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                    CHAPTER {gsaData.howWeBuild.chapterLabel} · BUILD-LINE PROCESS
                  </span>
                  <h2 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-5xl">
                    <span className="italic font-medium text-[#14532D]">From Blueprint</span>{' '}
                    Datum to Handover
                  </h2>

                  <ol className="relative mt-6 space-y-2 border-l-2 border-[#C89B42]/70 pl-5">
                    {gsaData.howWeBuild.steps.map((step, idx) => {
                      const Icon = BUILD_ICONS[idx] || Compass;
                      const isActive = activeBuildIdx === idx;
                      return (
                        <li key={step.tag} className="relative">
                          <span
                            className={`absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-[#F3F6EE] transition-colors ${
                              isActive ? 'bg-[#C89B42]' : 'bg-[#14532D]/50'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setActiveBuildIdx(idx)}
                            onMouseEnter={() => setActiveBuildIdx(idx)}
                            className={`w-full rounded-2xl px-4 py-3 text-left transition-colors ${
                              isActive
                                ? 'glass-panel border-[#C89B42]/70'
                                : 'border border-transparent hover:bg-white/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-label inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#14532D]">
                                <Icon className="h-3.5 w-3.5" />
                                {step.tag}
                              </span>
                              <span className="font-serif-display text-sm font-semibold text-[#9E7322]">
                                0{idx + 1}
                              </span>
                            </div>
                            <div className="mt-1 text-base font-semibold text-[#1D0F1E]">
                              {step.title}
                            </div>
                            <AnimatePresence initial={false}>
                              {isActive && (
                                <motion.p
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden pt-1 text-xs leading-relaxed text-[#331F32]"
                                >
                                  {step.detail}
                                </motion.p>
                              )}
                            </AnimatePresence>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>

              {/* CHAPTER 05: PROJECTS / IMPACT — Open Metrics + Scroll-Synced Showcase Deck */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[4] = el;
                }}
                className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 lg:px-12"
              >
                <div className="max-w-2xl">
                  <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#14532D]">
                    <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                    CHAPTER {gsaData.projectsImpact.chapterLabel} · GOLDEN HOUR IMPACT
                  </span>
                  <h2 className="mt-3 text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#1D0F1E] lg:text-5xl">
                    Built for Decades{' '}
                    <span className="italic font-medium text-[#14532D]">
                      Across Andhra Pradesh
                    </span>
                  </h2>

                  {/* Translucent Frosted Verified Metric Strip */}
                  <div className="glass-panel mt-5 grid grid-cols-4 divide-x divide-[#1D0F1E]/15 rounded-2xl px-4 py-3.5">
                    {impactCounters.map((counter) => (
                      <div key={counter.id} className="px-3 first:pl-0 last:pr-0">
                        <div className="font-serif-display text-3xl font-semibold tabular-nums text-[#14532D] lg:text-4xl">
                          <AnimatedCounter value={counter.value} active={activeChapter === 5} />
                          {counter.suffix}
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-[#1D0F1E]">
                          {counter.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Fluid Golden-Hour Showcase Plate Deck (Scroll & Click Synced) */}
                  <div className="mt-5">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.article
                        key={activeProject.id}
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.26, ease: [0.2, 0, 0, 1] }}
                        className="glass-panel overflow-hidden rounded-2xl border-[#C89B42]/55 p-2.5"
                      >
                        <div className="relative h-48 w-full overflow-hidden rounded-xl">
                          <img
                            src={activeProject.image}
                            alt={activeProject.title}
                            className="h-full w-full object-cover"
                          />
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                'linear-gradient(180deg, rgba(16,24,18,0.05) 35%, rgba(16,24,18,0.82) 100%)',
                            }}
                          />
                          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3 text-[#F3F6EE]">
                            <div>
                              <span className="font-mono-label text-[10px] font-medium text-[#E8C170]">
                                {activeProject.region}
                              </span>
                              <h3 className="mt-0.5 text-xl font-medium leading-tight text-white">
                                {activeProject.title}
                              </h3>
                              <p className="mt-1 text-xs text-[#DCE6E0]">{activeProject.scope}</p>
                            </div>
                            <span className="font-mono-label shrink-0 rounded-full border border-white/25 bg-black/35 px-2.5 py-1 text-[10px] tabular-nums text-[#E8C170]">
                              0{activeProjectIdx + 1} / 04
                            </span>
                          </div>
                        </div>
                      </motion.article>
                    </AnimatePresence>

                    {/* Clean Horizontal Selector Pills */}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {gsaData.projectsImpact.showcase.map((item, idx) => {
                          const isCurrent = idx === activeProjectIdx;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setActiveProjectIdx(idx)}
                              className={`press-tactile rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                                isCurrent
                                  ? 'bg-[#14532D] text-[#F3F6EE]'
                                  : 'border border-[#1D0F1E]/15 bg-white/45 text-[#1D0F1E] hover:border-[#C89B42]'
                              }`}
                            >
                              {item.title.split(',')[0].split('&')[0].trim()}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex gap-1.5">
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
                          className="press-tactile flex h-9 w-9 items-center justify-center rounded-full border border-[#1D0F1E]/20 bg-white/55 text-[#1D0F1E] hover:bg-white"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveProjectIdx(
                              (i) => (i + 1) % gsaData.projectsImpact.showcase.length
                            )
                          }
                          aria-label="Next project"
                          className="press-tactile flex h-9 w-9 items-center justify-center rounded-full border border-[#1D0F1E]/20 bg-white/55 text-[#1D0F1E] hover:bg-white"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CHAPTER 06: WHY GSA / SUSTAINABILITY — Open Editorial Over Night Lake + Testimonial Bar */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[5] = el;
                }}
                className="pointer-events-none invisible absolute inset-x-0 mx-auto max-w-7xl px-6 opacity-0 lg:px-12"
              >
                <div className="max-w-2xl space-y-5 text-[#F7F9F4]">
                  <span className="font-mono-label inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[#E8C170]">
                    <span className="h-2 w-2 rounded-full bg-[#C89B42]" />
                    CHAPTER {gsaData.sustainability.chapterLabel} · SUSTAINABILITY &amp; TRUST
                  </span>
                  <h2 className="text-4xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#F7F9F4] lg:text-5xl">
                    Rooted in{' '}
                    <span className="italic font-medium text-[#E8C170]">
                      Engineering Integrity
                    </span>
                  </h2>
                  <p className="text-base leading-relaxed text-[#E6EEE9]">
                    {gsaData.sustainability.commitment}
                  </p>

                  <ul className="space-y-2 border-l-2 border-[#C89B42]/75 pl-4 text-xs font-medium text-[#E6EEE9]">
                    {gsaData.sustainability.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  {/* Translucent Night Testimonial Carousel */}
                  <div className="glass-panel-dark rounded-2xl p-5">
                    <div className="flex items-center justify-between border-b border-white/15 pb-2.5">
                      <span className="font-mono-label text-[11px] font-medium text-[#E8C170]">
                        {currentTestimonial.source}
                      </span>
                      <span className="font-mono-label text-[11px] tabular-nums text-[#DCE6E0]">
                        0{testimonialIdx + 1} / 0{gsaData.sustainability.testimonials.length}
                      </span>
                    </div>
                    <blockquote className="mt-3 font-serif-display text-xl leading-relaxed text-[#F7F9F4]">
                      &laquo;{currentTestimonial.quote}&raquo;
                    </blockquote>
                    <div className="mt-4 flex items-center justify-between">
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
                          className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTestimonialIdx(
                              (i) => (i + 1) % gsaData.sustainability.testimonials.length
                            )
                          }
                          aria-label="Next statement"
                          className="press-tactile flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* CHAPTER 07: CONTACT NIGHT SCENE */}
              <div
                ref={(el) => {
                  chapterPanelRefs.current[6] = el;
                }}
                className="pointer-events-none invisible absolute inset-x-0 mx-auto max-h-[calc(100vh-92px)] max-w-7xl overflow-y-auto px-6 py-2 opacity-0 lg:px-12"
              >
                <ContactChapter preselectedType={preselectedQuoteType} />
              </div>
            </div>
          </div>
        ) : (
          /* MOBILE (<768px) LIGHTER FLOW WITH 720p VIDEO STAGE */
          <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-24">
            <section id="chapter-mobile-1" className="scroll-mt-24 glass-panel rounded-3xl p-6">
              <span className="font-mono-label text-[11px] text-[#14532D]">
                01 · {gsaData.hero.eyebrow}
              </span>
              <h1 className="mt-3 text-4xl font-semibold leading-tight text-[#1D0F1E]">
                Engineering Excellence.{' '}
                <span className="italic font-medium text-[#14532D]">Structuring the Future.</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#553B52]">
                {gsaData.hero.subheadline}
              </p>
              <button
                type="button"
                onClick={() => handleJumpChapter(6)}
                className="press-tactile mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#14532D] px-5 text-sm font-semibold text-[#F3F6EE]"
              >
                <span>{gsaData.hero.ctaLabel}</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
              <div className="mt-4 flex flex-wrap gap-2">
                {gsaData.hero.isoBadges.map((b) => (
                  <span
                    key={b}
                    className="font-mono-label rounded-full border border-[#2D162C]/15 bg-white/60 px-3 py-1 text-[10px] text-[#2D162C]"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </section>

            <section id="chapter-mobile-2" className="scroll-mt-24 glass-panel rounded-3xl p-6">
              <span className="font-mono-label text-[11px] text-[#14532D]">
                02 · CERTIFIED TRUST
              </span>
              <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                Triple-Certified{' '}
                <span className="italic font-medium text-[#14532D]">Discipline</span> Across Every
                Site
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {gsaData.certifiedTrust.rings.map((ring, idx) => (
                  <button
                    key={ring.code}
                    type="button"
                    onClick={() => setActiveIsoIdx(idx)}
                    className={`press-tactile rounded-full border px-3 py-1.5 font-mono-label text-xs ${
                      activeIsoIdx === idx
                        ? 'border-[#14532D] bg-[#14532D] text-[#F3F6EE]'
                        : 'border-[#2D162C]/15 bg-white/60 text-[#2D162C]'
                    }`}
                  >
                    {ring.code} · {ring.pillar}
                  </button>
                ))}
              </div>
              <div className="mt-3 rounded-2xl border border-white/60 bg-white/65 p-4">
                <div className="flex items-baseline justify-between border-b border-[#2D162C]/10 pb-2">
                  <span className="font-mono-label text-xs text-[#14532D]">
                    {gsaData.certifiedTrust.rings[activeIsoIdx].code} —{' '}
                    {gsaData.certifiedTrust.rings[activeIsoIdx].pillar.toUpperCase()}
                  </span>
                  <span className="font-serif-display text-2xl font-medium tabular-nums text-[#14532D]">
                    {gsaData.certifiedTrust.rings[activeIsoIdx].metricValue}
                  </span>
                </div>
                <div className="mt-2 text-base font-medium text-[#2D162C]">
                  {gsaData.certifiedTrust.rings[activeIsoIdx].headline}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#553B52]">
                  {gsaData.certifiedTrust.rings[activeIsoIdx].description}
                </p>
              </div>
            </section>

            <section id="chapter-mobile-3" className="scroll-mt-24 glass-panel rounded-3xl p-6">
              <span className="font-mono-label text-[11px] text-[#14532D]">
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
                    className="press-tactile rounded-xl border border-white/60 bg-white/65 p-3.5 text-left"
                  >
                    <span className="font-mono-label text-[10px] text-[#14532D]">{service.code}</span>
                    <div className="mt-0.5 text-sm font-semibold text-[#2D162C]">{service.title}</div>
                    <p className="mt-1 text-xs text-[#553B52]">{service.shortDesc}</p>
                  </button>
                ))}
              </div>
            </section>

            <section id="chapter-mobile-4" className="scroll-mt-24 glass-panel rounded-3xl p-6">
              <span className="font-mono-label text-[11px] text-[#14532D]">
                04 · HOW WE BUILD
              </span>
              <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                <span className="italic font-medium text-[#14532D]">From Blueprint</span> Datum to
                Handover
              </h2>
              <ol className="mt-4 space-y-2.5">
                {gsaData.howWeBuild.steps.map((step) => (
                  <li key={step.tag} className="rounded-xl border border-white/60 bg-white/65 p-3.5">
                    <span className="font-mono-label text-[10px] text-[#14532D]">{step.tag}</span>
                    <div className="mt-1 text-sm font-semibold text-[#2D162C]">{step.title}</div>
                    <p className="mt-1 text-xs text-[#553B52]">{step.detail}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section id="chapter-mobile-5" className="scroll-mt-24 glass-panel rounded-3xl p-6">
              <span className="font-mono-label text-[11px] text-[#14532D]">
                05 · PROJECTS &amp; IMPACT
              </span>
              <h2 className="mt-2 text-2xl font-semibold text-[#1D0F1E]">
                Built for Decades{' '}
                <span className="italic font-medium text-[#14532D]">Across Andhra Pradesh</span>
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {impactCounters.map((counter) => (
                  <div key={counter.id} className="rounded-xl bg-white/75 p-3.5">
                    <div className="font-serif-display text-2xl font-medium tabular-nums text-[#14532D]">
                      {counter.value}
                      {counter.suffix}
                    </div>
                    <div className="text-xs font-semibold text-[#2D162C]">{counter.label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {gsaData.projectsImpact.showcase.map((item) => (
                  <div key={item.id} className="overflow-hidden rounded-xl bg-white/75 p-2">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="h-36 w-full rounded-lg object-cover"
                    />
                    <div className="p-2">
                      <div className="text-sm font-semibold text-[#2D162C]">{item.title}</div>
                      <div className="text-xs text-[#553B52]">{item.region}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="chapter-mobile-6" className="scroll-mt-24 glass-panel-dark rounded-3xl p-6 text-[#F3F6EE]">
              <span className="font-mono-label text-[11px] text-[#E0B457]">
                06 · SUSTAINABILITY
              </span>
              <h2 className="mt-2 text-2xl font-semibold text-[#F7F9F4]">
                Rooted in{' '}
                <span className="italic font-medium text-[#E8C170]">Engineering Integrity</span>
              </h2>
              <p className="mt-2 text-sm text-[#D6DFDA]">{gsaData.sustainability.commitment}</p>
              <div className="mt-4 rounded-2xl border border-white/15 bg-black/25 p-4">
                <blockquote className="font-serif-display text-base leading-relaxed">
                  &laquo;{currentTestimonial.quote}&raquo;
                </blockquote>
                <div className="mt-3 flex items-center justify-between text-xs text-[#E0B457]">
                  <span>{currentTestimonial.source}</span>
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
                      aria-label="Previous"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTestimonialIdx(
                          (i) => (i + 1) % gsaData.sustainability.testimonials.length
                        )
                      }
                      aria-label="Next"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section id="chapter-mobile-7" className="scroll-mt-24 rounded-3xl bg-[#0D1319]/85 p-5 backdrop-blur-md">
              <ContactChapter preselectedType={preselectedQuoteType} />
            </section>
          </div>
        )}
      </main>

      <ServiceDetailSheet
        service={selectedService}
        onClose={() => setSelectedService(null)}
        onEnquire={handleEnquireFromService}
      />
    </div>
  );
};
