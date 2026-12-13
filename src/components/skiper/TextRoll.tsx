'use client';

import React from 'react';
import { motion } from 'framer-motion';

interface TextRollProps {
  children: string;
  reducedMotion?: boolean;
}

const STAGGER = 0.022;

/**
 * Skiper UI TextRoll (skiper58) with preserved non-breaking spaces
 * and reduced-motion static fallback.
 */
export const TextRoll: React.FC<TextRollProps> = ({ children, reducedMotion = false }) => {
  if (reducedMotion) {
    return <span>{children}</span>;
  }

  const chars = children.split('');

  return (
    <motion.span
      initial="initial"
      whileHover="hovered"
      className="relative inline-block overflow-hidden leading-[1.15]"
    >
      <span className="inline-block" aria-hidden="true">
        {chars.map((char, i) => (
          <motion.span
            key={`top-${i}`}
            variants={{
              initial: { y: 0 },
              hovered: { y: '-110%' },
            }}
            transition={{
              duration: 0.24,
              ease: [0.32, 0.72, 0, 1],
              delay: STAGGER * i,
            }}
            className="inline-block"
          >
            {char === ' ' ? '\u00A0' : char}
          </motion.span>
        ))}
      </span>
      <span className="sr-only">{children}</span>
      <span className="pointer-events-none absolute inset-0 inline-block" aria-hidden="true">
        {chars.map((char, i) => (
          <motion.span
            key={`bot-${i}`}
            variants={{
              initial: { y: '110%' },
              hovered: { y: 0 },
            }}
            transition={{
              duration: 0.24,
              ease: [0.32, 0.72, 0, 1],
              delay: STAGGER * i,
            }}
            className="inline-block"
          >
            {char === ' ' ? '\u00A0' : char}
          </motion.span>
        ))}
      </span>
    </motion.span>
  );
};
