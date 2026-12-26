import React from 'react';
import { cn } from '../../utils/cn';

const Card = ({ children, className = '', hover = false, padding = 'p-6', ...props }) => {
  return (
    <div
      className={cn(
        'bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] rounded-xl shadow-soft transition-all duration-300',
        hover && 'hover:-translate-y-0.5 hover:shadow-card hover:border-[#B85C3B]/40 dark:hover:border-[#E8A87C]/35',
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
