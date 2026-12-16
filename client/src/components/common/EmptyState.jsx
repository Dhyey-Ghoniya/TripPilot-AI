import React from 'react';
import { Compass } from 'lucide-react';
import Button from '../ui/Button';

const EmptyState = ({
  icon: Icon = Compass,
  title = 'No items found',
  description = 'There are no items matching your request at this time.',
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 md:p-12 text-center rounded-xl border border-dashed border-[#D9DFE6] dark:border-slate-700 bg-white dark:bg-[#101D2C] ${className}`}
    >
      <div className="w-14 h-14 rounded-xl bg-[#16A6A1]/10 text-[#16A6A1] dark:bg-[#16A6A1]/15 dark:text-[#76D1CE] flex items-center justify-center mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="font-display text-lg font-bold text-[#101D2C] dark:text-white mb-1">{title}</h3>
      <p className="text-xs sm:text-sm text-[#788493] dark:text-slate-400 max-w-sm mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary" size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
