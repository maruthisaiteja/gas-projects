'use client';

import React from 'react';

interface ScrollProgressOutlineProps {
  activeChapter: number;
  labels: string[];
  onJumpChapter: (chapterIdx: number) => void;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * OriginKit Scroll Progress Outline adapted as an architectural chapter rail.
 * Keeps >= 40px click targets, GPU-composited progress bars, and right-edge safe clearance.
 */
export const ScrollProgressOutline: React.FC<ScrollProgressOutlineProps> = ({
  activeChapter,
  labels,
  onJumpChapter,
  progressBarRef,
}) => {
  const isNight = activeChapter >= 6;
  const fillScale = Math.max(0.05, (activeChapter - 1) / Math.max(1, labels.length - 1));

  return (
    <>
      {/* Top Scroll Progress Gold Hairline updated directly via transform */}
      <div
        className="pointer-events-none fixed left-0 right-0 top-0 z-[60] h-[3px] bg-transparent"
        aria-hidden="true"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-[#C89B42] transition-transform duration-75"
          style={{ transform: 'scaleX(0.02)' }}
        />
      </div>

      {/* Right Stepped Outline Rail (Desktop xl+ with dedicated layout clearance) */}
      <aside
        className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-1 xl:right-6 xl:flex"
        aria-label="Chapter progress navigation"
      >
        <div
          className={`font-mono-label mb-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
            isNight
              ? 'border border-white/15 bg-[#0B0F16]/88 text-[#E0B457]'
              : 'border border-[#14532D]/15 bg-[#F3F6EE]/88 text-[#2D162C]'
          }`}
        >
          0{activeChapter} / 0{labels.length}
        </div>

        <div className="relative flex flex-col items-end pr-0.5">
          {/* Dashed track spine + GPU scaleY fill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-5 right-[14px] top-5 w-[2px]"
          >
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 2 100">
              <line
                x1="1"
                y1="0"
                x2="1"
                y2="100"
                stroke={isNight ? 'rgba(255,255,255,0.22)' : 'rgba(45,22,44,0.22)'}
                strokeWidth="1.5"
                strokeDasharray="2 4"
              />
            </svg>
            <div
              className="originkit-ease absolute inset-0 origin-top rounded-full bg-[#C89B42] transition-transform duration-300"
              style={{ transform: `scaleY(${fillScale})` }}
            />
          </div>

          {labels.map((label, idx) => {
            const chNum = idx + 1;
            const active = activeChapter === chNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onJumpChapter(idx)}
                aria-label={`Go to Chapter 0${chNum}: ${label}`}
                aria-current={active ? 'step' : undefined}
                className="group relative flex min-h-[40px] items-center justify-end gap-2.5 pl-3 pr-2"
              >
                <span
                  className={`font-mono-label pointer-events-none rounded-full px-2.5 py-1 text-xs font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 ${
                    isNight
                      ? 'border border-white/15 bg-[#0B0F16]/95 text-[#F3F6EE]'
                      : 'border border-[#14532D]/15 bg-[#F3F6EE]/95 text-[#1D0F1E]'
                  }`}
                >
                  {label}
                </span>
                <span
                  className={`originkit-ease relative z-10 block h-2.5 rounded-full transition-[width,background-color] duration-200 ${
                    active
                      ? 'w-5 bg-[#C89B42]'
                      : isNight
                        ? 'w-2.5 bg-white/45 group-hover:bg-[#E0B457]'
                        : 'w-2.5 bg-[#2D162C]/35 group-hover:bg-[#14532D]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </aside>
    </>
  );
};
