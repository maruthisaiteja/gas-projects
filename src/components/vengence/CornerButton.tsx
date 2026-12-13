'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface CornerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  reducedMotion?: boolean;
}

/**
 * Vengeance UI CornerButton adapted to GSA emerald engineering aesthetic:
 * Reveals 4 architectural registration datum ticks around the primary CTA envelope.
 */
export const CornerButton: React.FC<CornerButtonProps> = ({
  children,
  className = '',
  reducedMotion = false,
  ...rest
}) => {
  return (
    <span className="cad-corner-wrap">
      <span className="cad-tick cad-tick-tl" aria-hidden="true" />
      <span className="cad-tick cad-tick-tr" aria-hidden="true" />
      <span className="cad-tick cad-tick-br" aria-hidden="true" />
      <span className="cad-tick cad-tick-bl" aria-hidden="true" />
      <motion.button
        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
        className={`cad-corner-btn press-tactile inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0F6A31] px-6 py-2.5 text-sm font-medium text-[#F6FAF5] transition-colors hover:bg-[#0A4D23] ${className}`}
        {...(rest as Record<string, unknown>)}
      >
        {children}
      </motion.button>
    </span>
  );
};
