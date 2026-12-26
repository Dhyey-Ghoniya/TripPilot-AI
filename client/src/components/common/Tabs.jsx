import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const Tabs = ({ tabs = [], activeTab, onChange, className = '' }) => {
  const layoutGroupId = useId();

  return (
    <div className={cn('border-b border-[#DED3C2] dark:border-[#3A362F]', className)}>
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
                  ? 'text-[#24231F] dark:text-[#F3EEE3]'
                  : 'text-[#6B6257] hover:text-[#24231F] dark:text-[#C4BCAF] dark:hover:text-[#EFE8DA]'
              )}
            >
              {tab.icon && (
                <tab.icon
                  className={cn(
                    'w-4 h-4 shrink-0',
                    isActive ? 'text-[#B85C3B] dark:text-[#E8A87C]' : 'text-[#8A8173] dark:text-[#9A9184]'
                  )}
                />
              )}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'ml-1 py-0.5 px-2 text-xs font-mono rounded-md font-medium transition-colors',
                    isActive
                      ? 'bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F2D3BC]'
                      : 'bg-[#EFE8DA] text-[#6B6257] dark:bg-[#2E2B25] dark:text-[#C4BCAF]'
                  )}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={`tab-underline-${layoutGroupId}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-t bg-[#B85C3B] dark:bg-[#E8A87C]"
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
