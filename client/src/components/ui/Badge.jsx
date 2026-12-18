import React from 'react';
import { cn } from '../../utils/cn';

const Badge = ({ children, variant = 'primary', size = 'md', className = '' }) => {
  const baseStyles = 'inline-flex items-center gap-1 border font-semibold rounded-md tracking-wide';

  const variants = {
    primary: 'bg-[#0F1E2E]/5 text-[#0F1E2E] border-[#DFD9D0] dark:bg-[#233142] dark:text-[#E9F1FF] dark:border-[#2C3A50]',
    secondary: 'bg-[#E6F4F3] text-[#226867] border-[#226867]/20 dark:bg-[#00504F]/50 dark:text-[#ABEFED] dark:border-[#90D2D0]/25',
    accent: 'bg-[#FFEDE5] text-[#B95E1E] border-[#D97736]/30 dark:bg-[#753400]/50 dark:text-[#FFB68C] dark:border-[#FFB68C]/25',
    emerald: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/25 dark:bg-[#1B4332]/40 dark:text-[#90D2D0] dark:border-[#1B4332]/60',
    success: 'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/25 dark:bg-[#1B4332]/40 dark:text-[#90D2D0] dark:border-[#1B4332]/60',
    warning: 'bg-[#FFEDE5] text-[#B95E1E] border-[#D97736]/30 dark:bg-[#753400]/50 dark:text-[#FFB68C] dark:border-[#FFB68C]/25',
    danger: 'bg-[#BA1A1A]/10 text-[#BA1A1A] border-[#BA1A1A]/25 dark:bg-[#BA1A1A]/20 dark:text-rose-300 dark:border-[#BA1A1A]/40',
    neutral: 'bg-[#F5F1EB] text-[#57534E] border-[#DFD9D0] dark:bg-[#1B2638] dark:text-[#C4C6CC] dark:border-[#2C3A50]',
  };

  const sizes = {
    xs: 'px-1.5 py-0.5 text-[10px]',
    sm: 'px-2.5 py-0.5 text-[11px]',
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
