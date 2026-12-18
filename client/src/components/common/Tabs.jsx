import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const Tabs = ({ tabs = [], activeTab, onChange, className = '' }) => {
  const layoutGroupId = useId();

  return (
    <div className={cn('border-b border-[#DFD9D0] dark:border-[#2C3A50]', className)}>
      <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto scrollbar-none" aria-label="Tabs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative py-3 px-3 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap transition-colors duration-150',
                isActive
                  ? 'text-[#0F1E2E] dark:text-[#F5F1EB]'
                  : 'text-[#57534E] hover:text-[#0F1E2E] dark:text-[#C4C6CC] dark:hover:text-[#F5F1EB]'
              )}
            >
              {tab.icon && (
                <tab.icon
                  className={cn(
                    'w-4 h-4 shrink-0',
                    isActive ? 'text-[#226867] dark:text-[#90D2D0]' : 'text-[#78716C] dark:text-[#8E9196]'
                  )}
                />
              )}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'ml-1 py-0.5 px-2 text-xs font-mono rounded-md font-medium transition-colors',
                    isActive
                      ? 'bg-[#E6F4F3] text-[#226867] dark:bg-[#00504F] dark:text-[#ABEFED]'
                      : 'bg-[#F5F1EB] text-[#57534E] dark:bg-[#1B2638] dark:text-[#C4C6CC]'
                  )}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={`tab-underline-${layoutGroupId}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-t bg-[#226867] dark:bg-[#90D2D0]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Tabs;
