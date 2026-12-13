'use client';

import React, { useEffect, useRef, useState } from 'react';

interface RollingCounterProps {
  value: number;
  suffix?: string;
  active: boolean;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * OriginKit Rolling Counter odometer with tabular numerals and fade mask.
 * Initializes cleanly at real value so it never flashes `0` on SSR/initial reveal.
 */
export const RollingCounter: React.FC<RollingCounterProps> = ({
  value,
  suffix = '',
  active,
  reducedMotion = false,
  className = '',
}) => {
  const startVal = value > 100 ? Math.max(2005, value - 10) : Math.max(0, value - 6);
  const [display, setDisplay] = useState<number>(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!active || reducedMotion || hasAnimatedRef.current) {
      setDisplay(value);
      return;
    }

    hasAnimatedRef.current = true;
    const duration = 680;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // OriginKit deceleration ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, reducedMotion, startVal, value]);

  return (
    <span className={`rct-mask inline-flex items-baseline tabular-nums ${className}`}>
      <span>{display}</span>
      {suffix && <span>{suffix}</span>}
    </span>
  );
};
