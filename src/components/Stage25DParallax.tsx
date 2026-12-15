'use client';

import React, { useEffect, useRef } from 'react';

interface Stage25DParallaxProps {
  progressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  isMobile: boolean;
  onBeat0Ready: () => void;
}

const PRELOAD_LATER_ASSETS = [
  '/layers/s2-scene.webp',
  '/layers/fg-survey.webp',
  '/layers/wipe-pier.webp',
  '/layers/s3-scene.webp',
  '/layers/fg-excavator.webp',
  '/layers/wipe-truss.webp',
  '/layers/s4-scene.webp',
  '/layers/s5-scene.webp',
  '/layers/s6-scene.webp',
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function invLerp(a: number, b: number, v: number): number {
  if (b === a) return 0;
  return clamp01((v - a) / (b - a));
}

/**
 * DemoLab Nano Banana 2.5D Parallax Stage:
 * - Fixed position: inset 0 with shared 16:9 cover overscan (no sticky HiDPI issues)
 * - Z-sandwiched monumental cover title ("GSA PROJECTS") behind foreground sapling cutout
 * - Physical 1-way clip-path transitions locked inside opaque concrete pier & steel truss barriers
 */
export const Stage25DParallax: React.FC<Stage25DParallaxProps> = ({
  progressRef,
  reducedMotion,
  isMobile,
  onBeat0Ready,
}) => {
  // Beat group containers
  const beatRefs = useRef<Array<HTMLDivElement | null>>([]);
  // Per-plane transform refs
  const s1SceneRef = useRef<HTMLImageElement | null>(null);
  const s1TitleRef = useRef<HTMLDivElement | null>(null);
  const s1MidRef = useRef<HTMLImageElement | null>(null);
  const s1NearRef = useRef<HTMLImageElement | null>(null);

  const s2SceneRef = useRef<HTMLImageElement | null>(null);
  const s2MidRef = useRef<HTMLImageElement | null>(null);

  const s3SceneRef = useRef<HTMLImageElement | null>(null);
  const s3MidRef = useRef<HTMLImageElement | null>(null);

  const s4SceneRef = useRef<HTMLImageElement | null>(null);
  const s4NearRef = useRef<HTMLImageElement | null>(null);

  const s5SceneRef = useRef<HTMLImageElement | null>(null);
  const s5NearRef = useRef<HTMLImageElement | null>(null);

  const s6SceneRef = useRef<HTMLImageElement | null>(null);
  const s6MidRef = useRef<HTMLImageElement | null>(null);

  const wipePierRef = useRef<HTMLImageElement | null>(null);
  const wipeTrussRef = useRef<HTMLImageElement | null>(null);
  const wipePier2Ref = useRef<HTMLImageElement | null>(null);
  const scrimRef = useRef<HTMLDivElement | null>(null);

  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerCurr = useRef({ x: 0, y: 0 });
  const beat0LoadedCount = useRef(0);
  const notifiedReady = useRef(false);

  const markBeat0Loaded = () => {
    beat0LoadedCount.current += 1;
    if (beat0LoadedCount.current >= 2 && !notifiedReady.current) {
      notifiedReady.current = true;
      onBeat0Ready();
      // Asynchronously warm-decode remaining WebP planes after Beat 0 boots
      if (typeof window !== 'undefined') {
        PRELOAD_LATER_ASSETS.forEach((src) => {
          const img = new Image();
          img.src = src;
          img.decode?.().catch(() => {});
        });
      }
    }
  };

  useEffect(() => {
    // Immediate safety readiness check if cached complete before listener mount
    const checkInitialReady = () => {
      const imgs = [s1SceneRef.current, s1MidRef.current].filter(Boolean) as HTMLImageElement[];
      if (imgs.length >= 2 && imgs.every((im) => im.complete && im.naturalWidth > 0)) {
        if (!notifiedReady.current) {
          notifiedReady.current = true;
          onBeat0Ready();
        }
      }
    };
    checkInitialReady();
    const timer = setTimeout(() => {
      if (!notifiedReady.current) {
        notifiedReady.current = true;
        onBeat0Ready();
      }
    }, 1400);
    return () => clearTimeout(timer);
  }, [onBeat0Ready]);

  useEffect(() => {
    if (reducedMotion || isMobile) return;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) return;

    const onMove = (e: PointerEvent) => {
      pointerTarget.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion, isMobile]);

  useEffect(() => {
    if (isMobile) return;
    let rafId = 0;

    const renderStage = () => {
      rafId = requestAnimationFrame(renderStage);

      const p = clamp01(progressRef.current);
      if (reducedMotion) {
        pointerCurr.current.x = 0;
        pointerCurr.current.y = 0;
      } else {
        pointerCurr.current.x += (pointerTarget.current.x - pointerCurr.current.x) * 0.08;
        pointerCurr.current.y += (pointerTarget.current.y - pointerCurr.current.y) * 0.08;
      }
      const px = pointerCurr.current.x;
      const py = pointerCurr.current.y;

      // Active transition bands (matching Beat hold intervals in GsaExperience)
      // T0->1 pier sweep: [0.125 .. 0.180]
      // T1->2 truss sweep: [0.305 .. 0.365]
      // T2->3 pier2 sweep: [0.500 .. 0.555]
      // T3->4 sunset glide: [0.675 .. 0.725]
      // T4->5 twilight curtain: [0.835 .. 0.880]
      const t01 = invLerp(0.125, 0.18, p);
      const t12 = invLerp(0.305, 0.365, p);
      const t23 = invLerp(0.5, 0.555, p);
      const t34 = invLerp(0.675, 0.725, p);
      const t45 = invLerp(0.835, 0.88, p);

      const setVis = (idx: number, visible: boolean) => {
        const el = beatRefs.current[idx];
        if (!el) return;
        el.style.visibility = visible ? 'visible' : 'hidden';
        if (!visible) {
          el.style.clipPath = 'none';
        }
      };

      // Culling rules: never keep offscreen/occluded beats visible
      const showB0 = p <= 0.182;
      const showB1 = p >= 0.125 && p <= 0.367;
      const showB2 = p >= 0.305 && p <= 0.557;
      const showB3 = p >= 0.5 && p <= 0.727;
      const showB4 = p >= 0.675 && p <= 0.882;
      const showB5 = p >= 0.835;

      setVis(0, showB0);
      setVis(1, showB1);
      setVis(2, showB2);
      setVis(3, showB3);
      setVis(4, showB4);
      setVis(5, showB5);

      // BEAT 0: Cinema Cover (z-scene -> z-title -> z-mid sapling -> z-near leaves)
      if (showB0) {
        const local0 = invLerp(0, 0.16, p);
        if (s1SceneRef.current) {
          const sx = reducedMotion ? 0 : -local0 * 1.4 - px * 0.45;
          const sy = reducedMotion ? 0 : -py * 0.35;
          const sc = reducedMotion ? 1.01 : 1.02 + local0 * 0.04;
          s1SceneRef.current.style.transform = `translate3d(${sx}%, ${sy}%, 0) scale(${sc})`;
        }
        if (s1TitleRef.current) {
          const fadeOut = 1 - invLerp(0.03, 0.105, p);
          const tx = reducedMotion ? 0 : px * 1.1;
          const ty = reducedMotion ? 0 : -local0 * 55 - py * 0.9;
          s1TitleRef.current.style.opacity = String(clamp01(fadeOut));
          s1TitleRef.current.style.transform = `translate3d(${tx}%, ${ty}px, 0)`;
        }
        if (s1MidRef.current) {
          // Outward right/bottom clamped so cut edges stay cleanly off-canvas
          const mx = reducedMotion ? 0 : 2.5 + local0 * 4.5 + px * 1.65;
          const my = reducedMotion ? 0 : 1.5 + local0 * 3 + py * 1.1;
          s1MidRef.current.style.transform = `translate3d(${mx}%, ${my}%, 0) scale(1.03)`;
        }
        if (s1NearRef.current) {
          const nx = reducedMotion ? 0 : local0 * 12 + px * 2.8;
          const ny = reducedMotion ? 0 : -local0 * 4 + py * 2.0;
          s1NearRef.current.style.transform = `translate3d(${nx}%, ${ny}%, 0) scale(1.06)`;
          s1NearRef.current.style.opacity = String(clamp01(1 - invLerp(0.06, 0.15, p)));
        }
      }

      // TRANSITION 0 -> 1: Solid Concrete Viaduct Column lateral wipe
      if (wipePierRef.current) {
        const active = p >= 0.125 && p <= 0.18;
        wipePierRef.current.style.visibility = active ? 'visible' : 'hidden';
        if (active) {
          const pierX = 68 - t01 * 136; // +68% -> -68% right-to-left
          wipePierRef.current.style.transform = `translate3d(${pierX}%, 0, 0) scale(1.04)`;
        }
      }
      if (showB1 && beatRefs.current[1]) {
        if (p < 0.125) {
          beatRefs.current[1].style.clipPath = 'inset(0 0 0 100%)';
        } else if (t01 > 0 && t01 < 1) {
          // Seam locked cleanly behind the 32.8% solid concrete spine center (50 + pierX)
          const pierX = 68 - t01 * 136;
          const revealLeft = clamp01((50 + pierX) / 100) * 100;
          beatRefs.current[1].style.clipPath = `inset(0 0 0 ${revealLeft.toFixed(2)}%)`;
        } else {
          beatRefs.current[1].style.clipPath = 'none';
        }
      }

      // BEAT 1: Certified Trust (Survey plaza + emerald total-station cutout)
      if (showB1) {
        const local1 = invLerp(0.145, 0.33, p);
        if (s2SceneRef.current) {
          const sx = reducedMotion ? 0 : 1.2 - local1 * 2.4 - px * 0.45;
          const sy = reducedMotion ? 0 : -py * 0.3;
          s2SceneRef.current.style.transform = `translate3d(${sx}%, ${sy}%, 0) scale(1.04)`;
        }
        if (s2MidRef.current) {
          const mx = reducedMotion ? 0 : 2.5 - local1 * 3 + px * 1.45;
          const my = reducedMotion ? 0 : 3 + (1 - local1) * 3 + py * 0.85;
          s2MidRef.current.style.transform = `translate3d(${mx}%, ${my}%, 0) scale(1.02)`;
        }
      }

      // TRANSITION 1 -> 2: Horizontal Forest-Green PEB Truss vertical wipe
      if (wipeTrussRef.current) {
        const active = p >= 0.305 && p <= 0.365;
        wipeTrussRef.current.style.visibility = active ? 'visible' : 'hidden';
        if (active) {
          const trussY = -70 + t12 * 140; // -70% -> +70% downward
          wipeTrussRef.current.style.transform = `translate3d(0, ${trussY}%, 0) scale(1.03)`;
        }
      }
      if (showB2 && beatRefs.current[2]) {
        if (p < 0.305) {
          beatRefs.current[2].style.clipPath = 'inset(0 0 100% 0)';
        } else if (t12 > 0 && t12 < 1) {
          const trussY = -70 + t12 * 140;
          const clipBottom = clamp01(1 - (50 + trussY) / 100) * 100;
          beatRefs.current[2].style.clipPath = `inset(0 0 ${clipBottom.toFixed(2)}% 0)`;
        } else {
          beatRefs.current[2].style.clipPath = 'none';
        }
      }

      // BEAT 2: Nine Engineering Disciplines (PEB framing + Excavator boom cutout)
      if (showB2) {
        const local2 = invLerp(0.34, 0.52, p);
        if (s3SceneRef.current) {
          const sx = reducedMotion ? 0 : -local2 * 2.2 - px * 0.4;
          s3SceneRef.current.style.transform = `translate3d(${sx}%, ${-py * 0.25}%, 0) scale(1.04)`;
        }
        if (s3MidRef.current) {
          // Slight outward anchor so boom frames right edge without blocking copy or 3D cards
          const mx = reducedMotion ? 8 : 9 - local2 * 2 + px * 1.4;
          const my = reducedMotion ? 4 : 5 - local2 * 2 + py * 0.8;
          s3MidRef.current.style.transform = `translate3d(${mx}%, ${my}%, 0) scale(0.96)`;
        }
      }

      // TRANSITION 2 -> 3: Second Bridge Pier Sweep (Left -> Right)
      if (wipePier2Ref.current) {
        const active = p >= 0.5 && p <= 0.555;
        wipePier2Ref.current.style.visibility = active ? 'visible' : 'hidden';
        if (active) {
          const pierX = -68 + t23 * 136; // -68% -> +68%
          wipePier2Ref.current.style.transform = `translate3d(${pierX}%, 0, 0) scale(1.04)`;
        }
      }
      if (showB3 && beatRefs.current[3]) {
        if (p < 0.5) {
          beatRefs.current[3].style.clipPath = 'inset(0 100% 0 0)';
        } else if (t23 > 0 && t23 < 1) {
          const pierX = -68 + t23 * 136;
          const clipRight = clamp01(1 - (50 + pierX) / 100) * 100;
          beatRefs.current[3].style.clipPath = `inset(0 ${clipRight.toFixed(2)}% 0 0)`;
        } else {
          beatRefs.current[3].style.clipPath = 'none';
        }
      }

      // BEAT 3: Execution Process (Viaduct piers + Canal)
      if (showB3) {
        const local3 = invLerp(0.535, 0.7, p);
        if (s4SceneRef.current) {
          const sx = reducedMotion ? 0 : 1.5 - local3 * 3 - px * 0.45;
          s4SceneRef.current.style.transform = `translate3d(${sx}%, ${-py * 0.3}%, 0) scale(1.04)`;
        }
        if (s4NearRef.current) {
          const nx = reducedMotion ? 4 : 4 + local3 * 6 + px * 2.2;
          s4NearRef.current.style.transform = `translate3d(${nx}%, ${-2 + py * 1.5}%, 0) scale(1.06)`;
        }
      }

      // BEAT 4: Track Record & Integrity (Smooth Golden-Hour Glide)
      if (showB4 && beatRefs.current[4]) {
        const glideOp = p < 0.725 ? t34 : 1;
        beatRefs.current[4].style.opacity = String(clamp01(glideOp));
        const local4 = invLerp(0.68, 0.85, p);
        if (s5SceneRef.current) {
          const sx = reducedMotion ? 0 : (1 - t34) * 3 - local4 * 2 - px * 0.45;
          s5SceneRef.current.style.transform = `translate3d(${sx}%, ${-py * 0.25}%, 0) scale(1.05)`;
        }
        if (s5NearRef.current) {
          const nx = reducedMotion ? 4 : 5 - local4 * 4 + px * 2.3;
          s5NearRef.current.style.transform = `translate3d(${nx}%, ${2 + py * 1.4}%, 0) scale(1.07)`;
        }
      }

      // BEAT 5: Nocturnal Project Desk Finale (Twilight Shutter + Reflected Sapling Tribute)
      if (showB5 && beatRefs.current[5]) {
        if (p < 0.88) {
          const clipTop = clamp01(1 - t45) * 100;
          beatRefs.current[5].style.clipPath = `inset(${clipTop.toFixed(2)}% 0 0 0)`;
        } else {
          beatRefs.current[5].style.clipPath = 'none';
        }
        const local5 = invLerp(0.84, 1.0, p);
        if (s6SceneRef.current) {
          const sx = reducedMotion ? 0 : -local5 * 1.5 - px * 0.35;
          s6SceneRef.current.style.transform = `translate3d(${sx}%, ${-py * 0.25}%, 0) scale(1.04)`;
        }
        if (s6MidRef.current) {
          const mx = reducedMotion ? 8 : 8 + px * 1.1;
          const my = reducedMotion ? 8 : 8 + py * 0.7;
          s6MidRef.current.style.transform = `translate3d(${mx}%, ${my}%, 0) scale(0.94)`;
        }
      }

      // Continuous left-half calm readability tint aligned with porcelain & canopy night
      if (scrimRef.current) {
        if (p < 0.82) {
          const warm = invLerp(0.52, 0.78, p);
          const alphaL = 0.56 + warm * 0.14;
          scrimRef.current.style.background = `linear-gradient(90deg, rgba(246,250,245,${alphaL.toFixed(3)}) 0%, rgba(246,250,245,0.28) 46%, transparent 68%)`;
        } else {
          const nightT = invLerp(0.82, 0.88, p);
          const a = 0.25 + nightT * 0.45;
          scrimRef.current.style.background = `linear-gradient(180deg, rgba(8,22,14,${(a * 0.55).toFixed(3)}) 0%, rgba(8,22,14,${a.toFixed(3)}) 100%)`;
        }
      }
    };

    rafId = requestAnimationFrame(renderStage);
    return () => cancelAnimationFrame(rafId);
  }, [progressRef, reducedMotion, isMobile]);

  if (isMobile) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F6FAF5]"
      aria-hidden="true"
    >
      {/* Shared 16:9 Cover Overscan Container */}
      <div className="stage-169-overscan">
        {/* BEAT 0: Opening Cover */}
        <div
          ref={(el) => {
            beatRefs.current[0] = el;
          }}
          className="absolute inset-0 z-10"
        >
          <img
            ref={s1SceneRef}
            src="/layers/s1-scene.webp"
            alt=""
            onLoad={markBeat0Loaded}
            onError={markBeat0Loaded}
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* Monumental Z-Sandwiched Display Title tucked behind foreground sapling cutout */}
          <div
            ref={s1TitleRef}
            className="pointer-events-none absolute inset-x-0 top-[21%] z-[12] flex justify-center px-6"
          >
            <div
              className="font-serif-display select-none text-center font-medium uppercase tracking-[-0.03em] text-[#0B2315]/88"
              style={{ fontSize: 'clamp(3.25rem, min(9.8vw, 15.5dvh), 9.5rem)', lineHeight: 0.92 }}
            >
              GSA PROJECTS
            </div>
          </div>

          <img
            ref={s1MidRef}
            src="/layers/fg-sapling.webp"
            alt=""
            onLoad={markBeat0Loaded}
            onError={markBeat0Loaded}
            className="absolute inset-0 z-[15] h-full w-full object-cover"
          />
          <img
            ref={s1NearRef}
            src="/layers/fg-foliage-frame.webp"
            alt=""
            className="absolute inset-0 z-[18] h-full w-full object-cover"
          />
        </div>

        {/* BEAT 1: Certified Trust */}
        <div
          ref={(el) => {
            beatRefs.current[1] = el;
          }}
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-20"
        >
          <img
            ref={s2SceneRef}
            src="/layers/s2-scene.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <img
            ref={s2MidRef}
            src="/layers/fg-survey.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        {/* BEAT 2: Nine Engineering Disciplines */}
        <div
          ref={(el) => {
            beatRefs.current[2] = el;
          }}
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-30"
        >
          <img
            ref={s3SceneRef}
            src="/layers/s3-scene.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <img
            ref={s3MidRef}
            src="/layers/fg-excavator.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        {/* BEAT 3: Execution Process */}
        <div
          ref={(el) => {
            beatRefs.current[3] = el;
          }}
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-40"
        >
          <img
            ref={s4SceneRef}
            src="/layers/s4-scene.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <img
            ref={s4NearRef}
            src="/layers/fg-foliage-frame.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        {/* BEAT 4: Track Record & Integrity */}
        <div
          ref={(el) => {
            beatRefs.current[4] = el;
          }}
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-[45]"
        >
          <img
            ref={s5SceneRef}
            src="/layers/s5-scene.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <img
            ref={s5NearRef}
            src="/layers/fg-foliage-frame.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        {/* BEAT 5: Nocturnal Finale */}
        <div
          ref={(el) => {
            beatRefs.current[5] = el;
          }}
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-50"
        >
          <img
            ref={s6SceneRef}
            src="/layers/s6-scene.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <img
            ref={s6MidRef}
            src="/layers/fg-sapling.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-35 brightness-50 contrast-125"
          />
        </div>

        {/* PHYSICAL WIPE LAYERS */}
        <img
          ref={wipePierRef}
          src="/layers/wipe-pier.webp"
          alt=""
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-[55] h-full w-full object-cover"
        />
        <img
          ref={wipeTrussRef}
          src="/layers/wipe-truss.webp"
          alt=""
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-[56] h-full w-full object-cover"
        />
        <img
          ref={wipePier2Ref}
          src="/layers/wipe-pier.webp"
          alt=""
          style={{ visibility: 'hidden' }}
          className="absolute inset-0 z-[57] h-full w-full object-cover"
        />
      </div>

      {/* Soft continuous readability shield protecting left copy pockets */}
      <div ref={scrimRef} className="absolute inset-0 z-[58]" />
    </div>
  );
};
