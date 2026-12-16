import React from 'react';
import { cn } from '../../utils/cn';

const Card = ({ children, className = '', hover = false, padding = 'p-6', ...props }) => {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#101D2C] border border-[#E4E7EB] dark:border-slate-800 rounded-xl shadow-soft transition-all duration-200',
        hover && 'hover:-translate-y-0.5 hover:shadow-card hover:border-[#16A6A1]/40 dark:hover:border-[#16A6A1]/50',
        padding,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
