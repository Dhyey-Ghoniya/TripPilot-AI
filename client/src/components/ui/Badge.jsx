import React from 'react';
import { cn } from '../../utils/cn';

const Badge = ({ children, variant = 'primary', size = 'md', className = '' }) => {
  const baseStyles = 'inline-flex items-center gap-1 border font-semibold rounded-md tracking-wide';

  const variants = {
    primary: 'bg-[#101D2C]/5 text-[#101D2C] border-[#E4E7EB] dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    secondary: 'bg-[#16A6A1]/10 text-[#128B87] border-[#16A6A1]/25 dark:bg-[#16A6A1]/15 dark:text-[#76D1CE] dark:border-[#16A6A1]/30',
    accent: 'bg-[#FF9F68]/15 text-[#9E4018] border-[#FF9F68]/35 dark:bg-[#FF9F68]/15 dark:text-[#FFCAAD] dark:border-[#FF9F68]/30',
    emerald: 'bg-[#16A6A1]/10 text-[#128B87] border-[#16A6A1]/25 dark:bg-[#16A6A1]/15 dark:text-[#76D1CE] dark:border-[#16A6A1]/30',
    success: 'bg-[#16A6A1]/10 text-[#128B87] border-[#16A6A1]/25 dark:bg-[#16A6A1]/15 dark:text-[#76D1CE] dark:border-[#16A6A1]/30',
    warning: 'bg-[#FF9F68]/15 text-[#9E4018] border-[#FF9F68]/35 dark:bg-[#FF9F68]/15 dark:text-[#FFCAAD] dark:border-[#FF9F68]/30',
    danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
    neutral: 'bg-[#F7F8F5] text-[#788493] border-[#E4E7EB] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };

  const sizes = {
    xs: 'px-1.5 py-0.5 text-[10px]',
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1 text-sm',
  };

  return (
    <span className={cn(baseStyles, variants[variant] || variants.primary, sizes[size] || sizes.md, className)}>
      {children}
    </span>
  );
};

export default Badge;
