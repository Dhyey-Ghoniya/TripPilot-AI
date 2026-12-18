import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/**
 * Custom TripPilot AI Brand Mark matching the Stitch Editorial Travel Copilot identity.
 */
export const BrandMark = ({ className = 'h-9 w-9', inverted = false }) => (
  <div
    aria-hidden="true"
    className={cn(
      'flex items-center justify-center rounded-xl shrink-0 shadow-sm border transition-transform duration-150',
      inverted
        ? 'bg-white/10 text-white border-white/15'
        : 'bg-[#0F1E2E] text-white border-[#0F1E2E]/10 dark:bg-[#1B2638] dark:border-[#2C3A50]',
      className
    )}
  >
    <svg width="22" height="22" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M5 19.5C9.5 19.5 13 16 14 9.5C15 16 18.5 19.5 23 19.5"
        stroke="#90D2D0"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M14 4L21.5 21L14 17.2L6.5 21L14 4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="11.5" r="2.1" fill="#D97736" />
    </svg>
  </div>
);

const BrandLogo = ({
  size = 'md',
  showText = true,
  showTagline = false,
  to = '/',
  className = '',
  textColor = 'auto',
}) => {
  const textSizes = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' };
  const iconSizes = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-11 w-11' };
  const textClass =
    textColor === 'white'
      ? 'text-white'
      : textColor === 'dark'
        ? 'text-[#0F1E2E]'
        : 'text-[#0F1E2E] dark:text-[#F5F1EB]';
  const taglineClass =
    textColor === 'white'
      ? 'text-slate-300'
      : 'text-[#57534E] dark:text-[#C4C6CC]';

  const content = (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <BrandMark inverted={textColor === 'white'} className={cn('group-hover:scale-[1.03]', iconSizes[size] || iconSizes.md)} />
      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={cn('font-headline font-semibold tracking-tight', textSizes[size] || textSizes.md, textClass)}>
              TripPilot
            </span>
            <span
              className={cn(
                'rounded-md px-2 py-0.5 font-mono text-[11px] font-medium tracking-wider',
                textColor === 'white'
                  ? 'bg-white/15 text-[#90D2D0]'
                  : 'bg-[#E6F4F3] text-[#226867] dark:bg-[#00504F] dark:text-[#ABEFED]'
              )}
            >
              AI
            </span>
          </div>
          {showTagline && (
            <span className={cn('mt-1 text-[11px] font-medium tracking-wide', taglineClass)}>
              Your AI Travel Copilot
            </span>
          )}
        </div>
      )}
    </div>
  );

  return to ? (
    <Link
      to={to}
      aria-label="TripPilot AI home"
      className="group inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#226867]"
    >
      {content}
    </Link>
  ) : (
    content
  );
};

export default BrandLogo;
