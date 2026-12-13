'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Wrench, X } from 'lucide-react';
import gsaData from '@/data/gsa.json';

export type ServiceItem = (typeof gsaData.services.items)[number];

interface ServiceDetailSheetProps {
  service: ServiceItem | null;
  onClose: () => void;
  onEnquire: (serviceTitle: string) => void;
  reducedMotion?: boolean;
}

export const ServiceDetailSheet: React.FC<ServiceDetailSheetProps> = ({
  service,
  onClose,
  onEnquire,
  reducedMotion = false,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!service) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [service, onClose]);

  return (
    <AnimatePresence initial={false}>
      {service && (
        <motion.div
          key="service-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
          className="fixed inset-0 z-[80] flex items-end justify-center bg-[#08160E]/68 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-sheet-title"
          data-lenis-prevent
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            key={service.id}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: reducedMotion ? 0.01 : 0.24, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[#0F6A31]/18 bg-[#F6FAF5] p-6 text-[#0B2315] shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#0F6A31]/12 pb-4">
              <div>
                <span className="font-mono-label text-xs font-medium text-[#0F6A31]">
                  {service.code} · Engineering Discipline
                </span>
                <h3
                  id="service-sheet-title"
                  className="mt-1 text-2xl font-medium text-[#0B2315]"
                >
                  {service.title}
                </h3>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                className="press-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#0F6A31]/18 bg-white text-[#0B2315] hover:border-[#0F6A31]"
                aria-label="Close service details"
              >
                <X className="h-4 w-4 stroke-[2]" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#2B4736]">{service.shortDesc}</p>

            <div className="mt-5">
              <div className="font-mono-label text-xs font-medium text-[#0B2315]">
                Execution scope
              </div>
              <ul className="mt-2.5 space-y-2">
                {service.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#0B2315]">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6A31] stroke-[1.75]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#0F6A31]/16 bg-[#E2EFE7]/75 px-4 py-3">
              <Wrench className="h-4 w-4 shrink-0 text-[#0F6A31] stroke-[1.75]" />
              <div className="text-xs text-[#0B2315]">
                <span className="font-mono-label block text-[11px] text-[#2B4736]">
                  Equipment &amp; support
                </span>
                <span className="font-medium">{service.machinery}</span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end border-t border-[#0F6A31]/12 pt-4">
              <button
                type="button"
                onClick={() => {
                  const title = service.title;
                  onClose();
                  onEnquire(title);
                }}
                className="press-tactile inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F6A31] px-6 text-xs font-medium text-[#F6FAF5] hover:bg-[#0A4D23]"
              >
                <span>Request Quote</span>
                <ArrowUpRight className="h-4 w-4 stroke-[2]" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
