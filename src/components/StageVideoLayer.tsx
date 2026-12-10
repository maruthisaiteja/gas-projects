'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface ClipSegment {
  id: string;
  scrubSrc: string;
  mobileSrc: string;
  posterFirst: string;
  posterLast: string;
  start: number;
  end: number;
}

export const CLIP_SEGMENTS: ClipSegment[] = [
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
    end: 0.575,
  },
  {
    id: 'c4',
    scrubSrc: '/clips/c4-scrub.mp4',
    mobileSrc: '/clips/c4-720.mp4',
    posterFirst: '/posters/c4-first.jpg',
    posterLast: '/posters/c4-last.jpg',
    start: 0.555,
    end: 0.69,
  },
  {
    id: 'c5',
    scrubSrc: '/clips/c5-scrub.mp4',
    mobileSrc: '/clips/c5-720.mp4',
    posterFirst: '/posters/c5-first.jpg',
    posterLast: '/posters/c5-last.jpg',
    start: 0.69,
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

export const StageVideoLayer: React.FC<StageVideoLayerProps> = ({
  progressRef,
  reducedMotion,
  isMobile,
}) => {
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const containerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tintRef = useRef<HTMLDivElement | null>(null);
  const smoothedProgress = useRef(0);
  const [loadedClips, setLoadedClips] = useState<boolean[]>([true, false, false, false, false]);

  // Fast progressive preload of c2-c5 immediately after initial render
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
        }, (order + 1) * 100)
      );
    });
    return () => timers.forEach(clearTimeout);
  }, []);

  // Continuous RAF + requestVideoFrameCallback scrubbing loop
  useEffect(() => {
    let rafId = 0;
    const lastRequestedTimes = new Array(CLIP_SEGMENTS.length).fill(-1);

    const tick = () => {
      rafId = requestAnimationFrame(tick);

      const target = Math.max(0, Math.min(1, progressRef.current));
      if (reducedMotion) {
        smoothedProgress.current = target;
      } else {
        smoothedProgress.current += (target - smoothedProgress.current) * 0.16;
      }
      const p = smoothedProgress.current;

      const activeIdx = getSegmentIndex(p);

      // Subtle directional left-side readability scrim so right-half animations stay 100% vivid
      if (tintRef.current) {
        if (p < 0.43) {
          tintRef.current.style.background =
            'linear-gradient(90deg, rgba(243,246,238,0.34) 0%, rgba(243,246,238,0.12) 42%, transparent 64%)';
        } else if (p < 0.69) {
          const warmAlpha = Math.min(0.18, 0.08 + (p - 0.43) * 0.4);
          tintRef.current.style.background = `linear-gradient(90deg, rgba(243,246,238,0.38) 0%, rgba(200,155,66,${warmAlpha}) 48%, transparent 72%)`;
        } else {
          const nightAlpha = Math.min(0.62, 0.34 + (p - 0.69) * 0.9);
          tintRef.current.style.background = `linear-gradient(90deg, rgba(10,14,22,${nightAlpha}) 0%, rgba(12,18,24,${nightAlpha * 0.55}) 48%, transparent 76%)`;
        }
      }

      CLIP_SEGMENTS.forEach((seg, idx) => {
        const host = containerRefs.current[idx];
        const video = videoRefs.current[idx];
        if (!host) return;

        // Smooth crossfade near segment boundaries
        let opacity = idx === activeIdx ? 1 : 0;
        const fadeMargin = 0.018;
        if (idx < CLIP_SEGMENTS.length - 1 && p > seg.end - fadeMargin && p <= seg.end + fadeMargin) {
          opacity = Math.max(0, Math.min(1, (seg.end + fadeMargin - p) / (fadeMargin * 2)));
        } else if (idx > 0 && p >= seg.start - fadeMargin && p < seg.start + fadeMargin) {
          opacity = Math.max(0, Math.min(1, (p - (seg.start - fadeMargin)) / (fadeMargin * 2)));
        }
        host.style.opacity = String(opacity);

        // Scrub active or fading clip cleanly
        if (video && opacity > 0.01 && video.readyState >= 2 && Number.isFinite(video.duration)) {
          const localP = Math.max(0, Math.min(1, (p - seg.start) / (seg.end - seg.start)));
          const desiredTime = localP * Math.max(0.1, video.duration - 0.05);

          if (Math.abs(desiredTime - lastRequestedTimes[idx]) > 0.018 && !video.seeking) {
            lastRequestedTimes[idx] = desiredTime;
            const applySeek = () => {
              if (!video.seeking) {
                video.currentTime = desiredTime;
              }
            };
            if ('requestVideoFrameCallback' in video) {
              applySeek();
              (video as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => number }).requestVideoFrameCallback(() => {});
            } else {
              applySeek();
            }
          }
        }
      });
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [progressRef, reducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F3F6EE]" aria-hidden="true">
      {CLIP_SEGMENTS.map((seg, idx) => (
        <div
          key={seg.id}
          ref={(el) => {
            containerRefs.current[idx] = el;
          }}
          className="absolute inset-0 transition-opacity duration-200"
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

      {/* Subtle dawn -> golden hour -> night atmospheric tint */}
      <div ref={tintRef} className="absolute inset-0 transition-colors duration-300" />
    </div>
  );
};
