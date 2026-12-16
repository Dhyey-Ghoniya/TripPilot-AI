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
    'inline-flex items-center justify-center rounded-lg font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B141E] disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99]';

  const variants = {
    primary:
      'bg-[#16A6A1] hover:bg-[#128B87] text-white shadow-sm focus-visible:ring-[#16A6A1]',
    navy:
      'bg-[#101D2C] hover:bg-[#162436] text-white shadow-sm focus-visible:ring-[#16A6A1] dark:bg-[#16A6A1] dark:hover:bg-[#128B87]',
    teal:
      'bg-[#16A6A1] hover:bg-[#128B87] text-white shadow-sm focus-visible:ring-[#16A6A1]',
    secondary:
      'bg-[#EDF0F3] hover:bg-[#D9DFE6] text-[#202B38] dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 focus-visible:ring-[#788493]',
    accent:
      'bg-[#FF9F68] hover:bg-[#F58445] text-[#101D2C] shadow-sm focus-visible:ring-[#FF9F68]',
    outline:
      'border border-[#E4E7EB] dark:border-slate-700 bg-white dark:bg-[#101D2C] text-[#202B38] dark:text-slate-200 hover:bg-[#F7F8F5] dark:hover:bg-slate-800 focus-visible:ring-[#16A6A1]',
    ghost:
      'bg-transparent text-[#788493] dark:text-slate-300 hover:bg-[#EDF0F3] dark:hover:bg-slate-800 hover:text-[#202B38] dark:hover:text-white focus-visible:ring-[#788493]',
    danger:
      'bg-rose-600 hover:bg-rose-700 text-white shadow-sm focus-visible:ring-rose-500',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2.5 text-sm gap-2',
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
