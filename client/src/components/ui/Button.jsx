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
  className = '',
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center rounded-lg font-semibold transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#226867] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F1722] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]';

  const variants = {
    primary:
      'bg-[#0F1E2E] hover:bg-[#226867] text-white shadow-sm dark:bg-[#90D2D0] dark:text-[#003736] dark:hover:bg-[#ABEFED]',
    navy:
      'bg-[#0F1E2E] hover:bg-[#1B2638] text-white shadow-sm dark:bg-[#233142] dark:hover:bg-[#2C3A50]',
    teal:
      'bg-[#226867] hover:bg-[#0F1E2E] text-white shadow-sm dark:bg-[#00504F] dark:text-[#ABEFED] dark:hover:bg-[#226867]',
    secondary:
      'bg-[#F5F1EB] hover:bg-[#EFEAE2] text-[#0F1E2E] border border-[#DFD9D0] dark:bg-[#1B2638] dark:hover:bg-[#233044] dark:text-[#F5F1EB] dark:border-[#2C3A50]',
    accent:
      'bg-[#D97736] hover:bg-[#B95E1E] text-white shadow-sm',
    outline:
      'border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#151F2E] text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] hover:border-[#226867]/50',
    ghost:
      'bg-transparent text-[#57534E] dark:text-[#C4C6CC] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] hover:text-[#0F1E2E] dark:hover:text-[#F5F1EB]',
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
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
    </button>
  );
};

export default Button;
