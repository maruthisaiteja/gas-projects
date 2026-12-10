'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Wrench, X } from 'lucide-react';
import gsaData from '@/data/gsa.json';

export type ServiceItem = (typeof gsaData.services.items)[number];

interface ServiceDetailSheetProps {
  service: ServiceItem | null;
  onClose: () => void;
  onEnquire: (serviceTitle: string) => void;
}

export const ServiceDetailSheet: React.FC<ServiceDetailSheetProps> = ({
  service,
  onClose,
  onEnquire,
}) => {
  return (
    <AnimatePresence initial={false}>
      {service && (
        <motion.div
          key="service-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[80] flex items-end justify-center bg-[#180E17]/45 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-sheet-title"
          onClick={onClose}
        >
          <motion.div
            key={service.id}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-lg rounded-2xl bg-[#F3F6EE]/95 p-6 text-[#2D162C] sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#2D162C]/15 pb-4">
              <div>
                <span className="font-mono-label inline-flex items-center gap-1.5 text-xs text-[#14532D]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C89B42]" />
                  {service.code} · ENGINEERING DISCIPLINE
                </span>
                <h3 id="service-sheet-title" className="mt-1.5 text-2xl font-medium text-[#2D162C]">
                  {service.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="press-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2D162C]/20 bg-white/60 text-[#2D162C] hover:bg-white"
                aria-label="Close service details"
              >
                <X className="h-4 w-4 stroke-[1.75]" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#553B52]">{service.shortDesc}</p>

            <div className="mt-5">
              <div className="font-mono-label text-[11px] text-[#2D162C]">EXECUTION SCOPE</div>
              <ul className="mt-2.5 space-y-2">
                {service.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#2D162C]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#14532D] stroke-[2]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#C89B42]/40 bg-white/65 px-4 py-3">
              <Wrench className="h-4 w-4 shrink-0 text-[#14532D] stroke-[1.75]" />
              <div className="text-xs text-[#2D162C]">
                <span className="font-mono-label block text-[10px] text-[#553B52]">
                  EQUIPMENT &amp; SUPPORT
                </span>
                <span className="font-medium">{service.machinery}</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#2D162C]/15 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="press-tactile min-h-[42px] rounded-full border border-[#2D162C]/20 px-4 text-xs font-medium text-[#2D162C]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const title = service.title;
                  onClose();
                  onEnquire(title);
                }}
                className="press-tactile inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#14532D] px-5 text-xs font-semibold text-[#F3F6EE] hover:bg-[#15803D]"
              >
                <span>Request Quote</span>
                <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.75]" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
