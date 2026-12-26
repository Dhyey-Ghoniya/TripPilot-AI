import React from 'react';
import { cn } from '../../utils/cn';

const StatCard = ({ label, value, helper, icon: Icon, tone = 'teal', className = '' }) => {
  const tones = {
    teal: 'bg-[#C96B45]/10 text-[#C96B45] dark:bg-[#C96B45]/15 dark:text-[#76D1CE]',
    navy: 'bg-[#1C1B18]/8 text-[#1C1B18] dark:bg-stone-800 dark:text-stone-200',
    orange: 'bg-[#FF9F68]/15 text-[#C4531D] dark:bg-[#FF9F68]/15 dark:text-[#FF9F68]',
    emerald: 'bg-[#C96B45]/10 text-[#128B87] dark:bg-[#C96B45]/15 dark:text-[#76D1CE]',
    slate: 'bg-[#F7F8F5] text-[#202B38] dark:bg-stone-800 dark:text-stone-300',
    amber: 'bg-[#FF9F68]/15 text-[#C4531D] dark:bg-[#FF9F68]/15 dark:text-[#FF9F68]',
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-[#E5DFD5] dark:border-stone-800 bg-white dark:bg-[#1C1B18] p-5 shadow-soft transition-all duration-200 hover:border-[#C96B45]/40',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#9A9184] dark:text-stone-400">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1C1B18] dark:text-white truncate">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-[#9A9184] dark:text-stone-400 truncate">{helper}</p>}
        </div>
        {Icon && (
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', tones[tone] || tones.teal)}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
