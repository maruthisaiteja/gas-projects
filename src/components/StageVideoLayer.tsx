'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ClipSegment {
  id: string;
  scrubSrc: string;
  mobileSrc: string;
  posterFirst: string;
  posterLast: string;
  start: number;
  end: number;
}

const CLIP_SEGMENTS: ClipSegment[] = [
  {
    id: 'c1',
    scrubSrc: '/clips/c1-scrub.mp4',
    mobileSrc: '/clips/c1-720.mp4',
    posterFirst: '/posters/c1-first.jpg',
    posterLast: '/posters/c1-last.jpg',
    start: 0.0,
    end: 0.285,
  },
  {
    id: 'c2',
    scrubSrc: '/clips/c2-scrub.mp4',
    mobileSrc: '/clips/c2-720.mp4',
    posterFirst: '/posters/c2-first.jpg',
    posterLast: '/posters/c2-last.jpg',
    start: 0.285,
    end: 0.43,
  },
  {
    id: 'c3',
    scrubSrc: '/clips/c3-scrub.mp4',
    mobileSrc: '/clips/c3-720.mp4',
    posterFirst: '/posters/c3-first.jpg',
    posterLast: '/posters/c3-last.jpg',
    start: 0.43,
    end: 0.56,
  },
  {
    id: 'c4',
    scrubSrc: '/clips/c4-scrub.mp4',
    mobileSrc: '/clips/c4-720.mp4',
    posterFirst: '/posters/c4-first.jpg',
    posterLast: '/posters/c4-last.jpg',
    start: 0.56,
    end: 0.7025,
  },
  {
    id: 'c5',
    scrubSrc: '/clips/c5-scrub.mp4',
    mobileSrc: '/clips/c5-720.mp4',
    posterFirst: '/posters/c5-first.jpg',
    posterLast: '/posters/c5-last.jpg',
    start: 0.7025,
    end: 1.0,
  },
];

interface StageVideoLayerProps {
  progressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
  isMobile: boolean;
}

function getSegmentIndex(progress: number): number {
  for (let i = 0; i < CLIP_SEGMENTS.length; i++) {
    if (progress <= CLIP_SEGMENTS[i].end || i === CLIP_SEGMENTS.length - 1) {
      return i;
    }
  }
  return 0;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

export const StageVideoLayer: React.FC<StageVideoLayerProps> = ({
  progressRef,
  reducedMotion,
  isMobile,
}) => {
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const containerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tintRef = useRef<HTMLDivElement | null>(null);
  const smoothedProgress = useRef(0);
  const lastRenderedProgress = useRef(-1);
  const [loadedClips, setLoadedClips] = useState<boolean[]>([true, false, false, false, false]);

  // Progressive preload of c2-c5 immediately after initial Hero paint
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    [1, 2, 3, 4].forEach((clipIdx, order) => {
      timers.push(
        setTimeout(() => {
          setLoadedClips((prev) => {
            if (prev[clipIdx]) return prev;
            const next = [...prev];
            next[clipIdx] = true;
            return next;
          });
        }, (order + 1) * 110)
      );
    });
    return () => timers.forEach(clearTimeout);
  }, []);

  // Synchronized RAF scrubbing loop — snaps immediately on large jumps to prevent cross-chapter desync
  useEffect(() => {
    let rafId = 0;
    const lastRequestedTimes = new Array(CLIP_SEGMENTS.length).fill(-1);

    const tick = () => {
      rafId = requestAnimationFrame(tick);

      const target = Math.max(0, Math.min(1, progressRef.current));
      const diff = Math.abs(target - smoothedProgress.current);

      if (reducedMotion || diff > 0.12) {
        smoothedProgress.current = target;
      } else {
        smoothedProgress.current += (target - smoothedProgress.current) * 0.24;
      }

      const p = smoothedProgress.current;
      if (Math.abs(p - lastRenderedProgress.current) < 0.00025 && diff < 0.00025) {
        return;
      }
      lastRenderedProgress.current = p;

      const activeIdx = getSegmentIndex(p);

      // Continuous directional left-side readability scrim (smooth dawn -> golden hour -> night)
      if (tintRef.current) {
        if (p < 0.68) {
          const warmT = Math.max(0, (p - 0.42) / 0.26);
          const leftAlpha = lerpNum(0.58, 0.64, warmT);
          const midR = Math.round(lerpNum(243, 240, warmT));
          const midG = Math.round(lerpNum(246, 232, warmT));
          const midB = Math.round(lerpNum(238, 212, warmT));
          const midAlpha = lerpNum(0.28, 0.34, warmT);
          tintRef.current.style.background = `linear-gradient(90deg, rgba(243,246,238,${leftAlpha.toFixed(3)}) 0%, rgba(${midR},${midG},${midB},${midAlpha.toFixed(3)}) 46%, transparent 68%)`;
        } else {
          const nightT = Math.max(0, Math.min(1, (p - 0.68) / 0.045));
          const darkAlpha = lerpNum(0.52, 0.82, nightT);
          const midAlpha = lerpNum(0.28, 0.52, nightT);
          tintRef.current.style.background = `linear-gradient(90deg, rgba(10,14,22,${darkAlpha.toFixed(3)}) 0%, rgba(11,16,24,${midAlpha.toFixed(3)}) 52%, rgba(10,14,22,0.18) 82%)`;
        }
      }

      CLIP_SEGMENTS.forEach((seg, idx) => {
        const host = containerRefs.current[idx];
        const video = videoRefs.current[idx];
        if (!host) return;

        let opacity = idx === activeIdx ? 1 : 0;
        const fadeMargin = 0.015;
        if (idx < CLIP_SEGMENTS.length - 1 && p > seg.end - fadeMargin && p <= seg.end + fadeMargin) {
          opacity = Math.max(0, Math.min(1, (seg.end + fadeMargin - p) / (fadeMargin * 2)));
        } else if (idx > 0 && p >= seg.start - fadeMargin && p < seg.start + fadeMargin) {
          opacity = Math.max(0, Math.min(1, (p - (seg.start - fadeMargin)) / (fadeMargin * 2)));
        }
        host.style.opacity = String(opacity);

        if (video && opacity > 0.01 && video.readyState >= 2 && Number.isFinite(video.duration)) {
          const localP = Math.max(0, Math.min(1, (p - seg.start) / (seg.end - seg.start)));
          const desiredTime = localP * Math.max(0.1, video.duration - 0.05);

          if (Math.abs(desiredTime - lastRequestedTimes[idx]) > 0.018 && !video.seeking) {
            lastRequestedTimes[idx] = desiredTime;
            video.currentTime = desiredTime;
          }
        }
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [progressRef, reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F3F6EE]"
      aria-hidden="true"
    >
      {CLIP_SEGMENTS.map((seg, idx) => (
        <div
          key={seg.id}
          ref={(el) => {
            containerRefs.current[idx] = el;
          }}
          className="absolute inset-0 transition-opacity duration-150"
          style={{ opacity: idx === 0 ? 1 : 0 }}
        >
          {loadedClips[idx] ? (
            <video
              ref={(el) => {
                videoRefs.current[idx] = el;
              }}
              src={isMobile ? seg.mobileSrc : seg.scrubSrc}
              poster={seg.posterFirst}
              muted
              playsInline
              preload="auto"
              className="h-full w-full object-cover"
            />
          ) : (
            <img
              src={seg.posterFirst}
              alt=""
              className="h-full w-full object-cover"
            />
          )}
        </div>
      ))}

      {/* Continuous readability scrim protecting left editorial typography */}
      <div ref={tintRef} className="absolute inset-0" />
    </div>
  );
};
