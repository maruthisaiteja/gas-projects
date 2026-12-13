'use client';

import React, { useCallback, useRef, useState } from 'react';

interface HighlightListProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Vengeance UI HighlightGrid adapted for vertical architectural capability lists:
 * Glides a single soft mist highlight behind whichever row the pointer hovers.
 */
export const HighlightList: React.FC<HighlightListProps> = ({ children, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rect, setRect] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 0,
    visible: false,
  });

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-highlight-item]');
    if (!target || !container.contains(target)) return;

    const cBox = container.getBoundingClientRect();
    const tBox = target.getBoundingClientRect();
    setRect({
      top: tBox.top - cBox.top,
      height: tBox.height,
      visible: true,
    });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setRect((prev) => ({ ...prev, visible: false }));
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative ${className}`}
    >
      <div
        aria-hidden="true"
        className="originkit-ease pointer-events-none absolute inset-x-0 rounded-2xl bg-[#E2EFE7]/75 transition-[transform,height,opacity] duration-250"
        style={{
          transform: `translate3d(0, ${rect.top}px, 0)`,
          height: `${rect.height}px`,
          opacity: rect.visible ? 1 : 0,
        }}
      />
      {children}
    </div>
  );
};
