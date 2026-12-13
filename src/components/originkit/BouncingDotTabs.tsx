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
 * OriginKit Bouncing Dot Tabs adapted to GSA logo emerald & porcelain palette.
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
          : 'border border-[#0F6A31]/16 bg-[#F6FAF5]/90 backdrop-blur-md'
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
            className={`originkit-ease relative flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors duration-200 ${
              active
                ? isDark
                  ? 'text-[#F6FAF5]'
                  : 'text-[#0F6A31] font-semibold'
                : isDark
                  ? 'text-[#CFE3D6] hover:text-white'
                  : 'text-[#2B4736] hover:text-[#0B2315]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`${layoutGroupId}-pill`}
                transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                className={`absolute inset-0 rounded-full ${
                  isDark
                    ? 'border border-[#A7E6BD]/40 bg-[#0F6A31]/85'
                    : 'border border-[#0F6A31]/22 bg-[#E2EFE7]'
                }`}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {active && (
                <motion.span
                  layoutId={`${layoutGroupId}-dot`}
                  transition={{ duration: 0.3, ease: [0.3, 0.7, 0.3, 1] }}
                  className={`h-1.5 w-1.5 rounded-full ${
                    isDark ? 'bg-[#A7E6BD]' : 'bg-[#0F6A31]'
                  }`}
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
