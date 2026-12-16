import React from 'react';
import { cn } from '../../utils/cn';

const StatCard = ({ label, value, helper, icon: Icon, tone = 'teal', className = '' }) => {
  const tones = {
    teal: 'bg-[#16A6A1]/10 text-[#16A6A1] dark:bg-[#16A6A1]/15 dark:text-[#76D1CE]',
    navy: 'bg-[#101D2C]/8 text-[#101D2C] dark:bg-slate-800 dark:text-slate-200',
    orange: 'bg-[#FF9F68]/15 text-[#C4531D] dark:bg-[#FF9F68]/15 dark:text-[#FF9F68]',
    emerald: 'bg-[#16A6A1]/10 text-[#128B87] dark:bg-[#16A6A1]/15 dark:text-[#76D1CE]',
    slate: 'bg-[#F7F8F5] text-[#202B38] dark:bg-slate-800 dark:text-slate-300',
    amber: 'bg-[#FF9F68]/15 text-[#C4531D] dark:bg-[#FF9F68]/15 dark:text-[#FF9F68]',
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-[#E4E7EB] dark:border-slate-800 bg-white dark:bg-[#101D2C] p-5 shadow-soft transition-all duration-200 hover:border-[#16A6A1]/40',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#788493] dark:text-slate-400">{label}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#101D2C] dark:text-white truncate">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-[#788493] dark:text-slate-400 truncate">{helper}</p>}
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
