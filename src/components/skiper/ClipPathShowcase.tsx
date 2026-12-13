'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface ShowcasePlate {
  id: string;
  title: string;
  region: string;
  scope: string;
  image: string;
}

interface ClipPathShowcaseProps {
  project: ShowcasePlate;
  index: number;
  total: number;
  reducedMotion?: boolean;
}

/**
 * Skiper UI ClipPath Carousel (skiper54) + AnimMasterLib Crosshair Transition
 * tailored into an architectural shutter reveal frame.
 */
export const ClipPathShowcase: React.FC<ClipPathShowcaseProps> = ({
  project,
  index,
  total,
  reducedMotion = false,
}) => {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.article
        key={project.id}
        initial={
          reducedMotion
            ? { opacity: 0 }
            : { opacity: 0, clipPath: 'inset(12% 0 12% 0 round 12px)' }
        }
        animate={{ opacity: 1, clipPath: 'inset(0% 0 0% 0 round 12px)' }}
        exit={
          reducedMotion
            ? { opacity: 0 }
            : { opacity: 0, clipPath: 'inset(8% 0 8% 0 round 12px)' }
        }
        transition={{ duration: reducedMotion ? 0.01 : 0.34, ease: [0.32, 0.72, 0, 1] }}
        className="overflow-hidden rounded-2xl border border-[#0F6A31]/16 bg-[#F6FAF5]/95 p-2"
      >
        <div className="relative h-52 w-full overflow-hidden rounded-lg outline-1 -outline-offset-1 outline-[oklch(0_0_0/0.1)]">
          <motion.img
            src={project.image}
            alt={project.title}
            initial={reducedMotion ? undefined : { scale: 1.07 }}
            animate={{ scale: 1 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.55, ease: [0.32, 0.72, 0, 1] }}
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,22,14,0.04) 28%, rgba(8,22,14,0.88) 100%)',
            }}
          />

          {/* Subtle crosshair registration hairline on reveal */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-3.5 h-3 w-3 border-r border-t border-white/40"
          />

          <motion.div
            initial={reducedMotion ? undefined : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-3 text-[#F6FAF5]"
          >
            <div>
              <span className="font-mono-label text-xs font-medium text-[#A7E6BD]">
                {project.region}
              </span>
              <h3 className="mt-0.5 text-xl font-medium leading-tight text-white">
                {project.title}
              </h3>
              <p className="mt-1 text-xs text-[#DCECE1]">{project.scope}</p>
            </div>
            <span className="font-mono-label shrink-0 rounded-full border border-white/25 bg-black/50 px-2.5 py-1 text-xs tabular-nums text-[#A7E6BD]">
              0{index + 1} / 0{total}
            </span>
          </motion.div>
        </div>
      </motion.article>
    </AnimatePresence>
  );
};
