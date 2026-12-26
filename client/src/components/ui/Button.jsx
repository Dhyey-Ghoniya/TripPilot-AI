import React from 'react';
import Spinner from './Spinner';
import { cn } from '../../utils/cn';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  icon: Icon,
  iconRight: IconRight,
  className = '',
  ...props
}) => {
  const baseStyles =
    'group/btn inline-flex items-center justify-center rounded-lg font-semibold tracking-[-0.01em] transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B85C3B] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#171613] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] hover:-translate-y-px';

  const variants = {
    primary:
      'bg-[#24231F] hover:bg-[#B85C3B] text-white shadow-sm hover:shadow-card dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4]',
    navy:
      'bg-[#24231F] hover:bg-[#3A3833] text-white shadow-sm dark:bg-[#3A362F] dark:hover:bg-[#4A443B]',
    teal:
      'bg-[#B85C3B] hover:bg-[#8E4227] text-white shadow-sm hover:shadow-card dark:bg-[#B85C3B] dark:hover:bg-[#139089] dark:text-white',
    secondary:
      'bg-[#EFE8DA] hover:bg-[#E2D5C1] text-[#24231F] border border-[#DED3C2] dark:bg-[#2E2B25] dark:hover:bg-[#3A362F] dark:text-[#F3EEE3] dark:border-[#443F37]',
    accent:
      'bg-[#D47A45] hover:bg-[#B85C3B] text-white shadow-sm hover:shadow-card',
    outline:
      'border border-[#D2C5B0] dark:border-[#443F37] bg-white dark:bg-[#25231E] text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#F6F1E8] dark:hover:bg-[#2E2B25] hover:border-[#B85C3B]/60 dark:hover:border-[#E8A87C]/50',
    ghost:
      'bg-transparent text-[#6B6257] dark:text-[#C4BCAF] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] hover:text-[#24231F] dark:hover:text-[#F3EEE3]',
    danger:
      'bg-[#BA1A1A] hover:bg-[#93000A] text-white shadow-sm',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs gap-1.5',
    md: 'px-5 py-2.5 text-sm gap-2',
    lg: 'px-6 py-3 text-base gap-2.5',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant] || variants.primary, sizes[size] || sizes.md, className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Spinner size="sm" className="mr-1" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/btn:scale-110" />
      ) : null}
      {children}
      {!isLoading && IconRight ? (
        <IconRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
      ) : null}
    </button>
  );
};

export default Button;
