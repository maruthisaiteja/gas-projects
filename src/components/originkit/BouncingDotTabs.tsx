'use client';

import React from 'react';
import { motion } from 'framer-motion';

export interface DotTabItem {
  id: string;
  label: string;
}

interface BouncingDotTabsProps {
  items: DotTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  variant?: 'light' | 'dark';
  layoutGroupId?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * OriginKit Bouncing Dot Tabs adapted to GSA architectural palette.
 * Uses OriginKit cubic-bezier(0.32, 0.72, 0, 1) indicator motion and >= 40px hit targets.
 */
export const BouncingDotTabs: React.FC<BouncingDotTabsProps> = ({
  items,
  activeId,
  onChange,
  variant = 'light',
  layoutGroupId = 'bouncing-dot-tabs',
  className = '',
  ariaLabel = 'Section filter',
}) => {
  const isDark = variant === 'dark';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 rounded-full p-1 ${
        isDark
          ? 'border border-white/15 bg-black/35'
          : 'border border-[#14532D]/15 bg-[#F3F6EE]/80 backdrop-blur-md'
      } ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`relative flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors duration-200 originkit-ease ${
              active
                ? isDark
                  ? 'text-[#F3F6EE]'
                  : 'text-[#14532D]'
                : isDark
                  ? 'text-[#D6DFDA] hover:text-white'
                  : 'text-[#553B52] hover:text-[#1D0F1E]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`${layoutGroupId}-pill`}
                transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                className={`absolute inset-0 rounded-full ${
                  isDark
                    ? 'border border-[#C89B42]/50 bg-[#14532D]/85'
                    : 'border border-[#C89B42]/45 bg-white shadow-sm'
                }`}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {active && (
                <motion.span
                  layoutId={`${layoutGroupId}-dot`}
                  transition={{ duration: 0.3, ease: [0.3, 0.7, 0.3, 1] }}
                  className="h-1.5 w-1.5 rounded-full bg-[#C89B42]"
                />
              )}
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
