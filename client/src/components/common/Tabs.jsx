import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const Tabs = ({ tabs = [], activeTab, onChange, className = '' }) => {
  const layoutGroupId = useId();

  return (
    <div className={cn('border-b border-[#E4E7EB] dark:border-slate-800', className)}>
      <nav className="flex space-x-2 sm:space-x-4 overflow-x-auto scrollbar-none" aria-label="Tabs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative py-3 px-2.5 inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap transition-colors duration-200',
                isActive
                  ? 'text-[#16A6A1] dark:text-[#76D1CE]'
                  : 'text-[#788493] hover:text-[#202B38] dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              {tab.icon && <tab.icon className="w-4 h-4 shrink-0" />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'ml-1 py-0.5 px-2 text-xs rounded-md font-semibold transition-colors',
                    isActive
                      ? 'bg-[#16A6A1]/10 text-[#128B87] dark:bg-[#16A6A1]/20 dark:text-[#76D1CE]'
                      : 'bg-[#F7F8F5] text-[#788493] dark:bg-slate-800 dark:text-slate-400'
                  )}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <motion.span
                  layoutId={`tab-underline-${layoutGroupId}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-t bg-[#16A6A1]"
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
