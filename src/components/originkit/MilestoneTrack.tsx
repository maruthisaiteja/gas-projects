'use client';

import React from 'react';

interface MilestoneTrackProps {
  total: number;
  activeIndex: number;
}

/**
 * OriginKit Button-Morph / Milestone dashed-to-solid SVG connector track.
 * Uses dashed SVG spine plus GPU-composited scaleY solid fill bar.
 */
export const MilestoneTrack: React.FC<MilestoneTrackProps> = ({ total, activeIndex }) => {
  const ratio = total <= 1 ? 1 : Math.max(0.06, Math.min(1, activeIndex / (total - 1)));

  return (
    <div
      className="pointer-events-none absolute bottom-6 left-[11px] top-6 w-2"
      aria-hidden="true"
    >
      <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 8 400">
        <line
          x1="4"
          y1="0"
          x2="4"
          y2="400"
          stroke="rgba(15, 106, 49, 0.22)"
          strokeWidth="2"
          strokeDasharray="3 6"
          strokeLinecap="round"
        />
      </svg>
      <div
        className="originkit-ease absolute inset-x-0 top-0 mx-auto h-full w-[2.5px] origin-top rounded-full transition-transform duration-300"
        style={{
          transform: `scaleY(${ratio})`,
          background: 'linear-gradient(180deg, #B5893E 0%, #0F6A31 100%)',
        }}
      />
    </div>
  );
};
