import React from 'react';
import { cn } from '../../utils/cn';

const Card = ({ children, className = '', hover = false, padding = 'p-6', ...props }) => {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] rounded-lg shadow-soft transition-all duration-150',
        hover && 'hover:-translate-y-0.5 hover:shadow-card hover:border-[#226867]/45 dark:hover:border-[#90D2D0]/45',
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
