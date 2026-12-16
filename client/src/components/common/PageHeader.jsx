import React from 'react';
import { cn } from '../../utils/cn';

const PageHeader = ({ kicker, title, description, actions, className = '' }) => (
  <div
    className={cn(
      'flex flex-col gap-4 border-b border-[#E4E7EB] pb-6 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between',
      className
    )}
  >
    <div className="space-y-1.5">
      {kicker && <p className="section-kicker">{kicker}</p>}
      <h1 className="font-display text-2xl font-bold tracking-tight text-[#101D2C] dark:text-white sm:text-3xl">
        {title}
      </h1>
      {description && <p className="max-w-2xl text-sm text-[#788493] dark:text-slate-400">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);

export default PageHeader;
