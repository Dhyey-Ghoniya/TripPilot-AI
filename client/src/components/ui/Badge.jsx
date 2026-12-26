import React from 'react';
import { cn } from '../../utils/cn';

const Badge = ({ children, variant = 'primary', size = 'md', className = '' }) => {
  const baseStyles = 'inline-flex items-center gap-1 border font-semibold rounded-md tracking-wide';

  const variants = {
    primary: 'bg-[#24231F]/5 text-[#24231F] border-[#DED3C2] dark:bg-[#3A362F] dark:text-[#E7F5F3] dark:border-[#443F37]',
    secondary: 'bg-[#F6E7DD] text-[#B85C3B] border-[#B85C3B]/20 dark:bg-[#B85C3B]/25 dark:text-[#E8A87C] dark:border-[#E8A87C]/25',
    accent: 'bg-[#FFEDE5] text-[#9C4A2E] border-[#D47A45]/30 dark:bg-[#753400]/50 dark:text-[#FFB68C] dark:border-[#FFB68C]/25',
    emerald: 'bg-[#747653]/10 text-[#8A4A2F] border-[#747653]/30 dark:bg-[#747653]/15 dark:text-[#A9AB84] dark:border-[#747653]/35',
    success: 'bg-[#747653]/10 text-[#8A4A2F] border-[#747653]/30 dark:bg-[#747653]/15 dark:text-[#A9AB84] dark:border-[#747653]/35',
    warning: 'bg-[#FFEDE5] text-[#9C4A2E] border-[#D47A45]/30 dark:bg-[#753400]/50 dark:text-[#FFB68C] dark:border-[#FFB68C]/25',
    danger: 'bg-[#BA1A1A]/10 text-[#BA1A1A] border-[#BA1A1A]/25 dark:bg-[#BA1A1A]/20 dark:text-rose-300 dark:border-[#BA1A1A]/40',
    neutral: 'bg-[#EFE8DA] text-[#6B6257] border-[#DED3C2] dark:bg-[#2E2B25] dark:text-[#C4BCAF] dark:border-[#443F37]',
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
