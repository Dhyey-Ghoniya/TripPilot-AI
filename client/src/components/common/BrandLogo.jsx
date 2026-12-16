import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

/**
 * Custom TripPilot AI Brand Mark (AI Compass + Trajectory Vector).
 * Works standalone (showText={false}) or with wordmark + optional tagline.
 */
export const BrandMark = ({ className = 'h-8 w-8', inverted = false }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={cn('shrink-0', className)}
  >
    <rect
      width="40"
      height="40"
      rx="10"
      fill={inverted ? '#162436' : '#101D2C'}
      stroke={inverted ? 'rgba(255,255,255,0.16)' : 'rgba(16,29,44,0.08)'}
      strokeWidth="1"
    />
    <path
      d="M28.5 22.8A10.5 10.5 0 1 1 17.2 9.8"
      stroke="#16A6A1"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path d="M14.5 25.5L18.4 17.2L26.5 13.5L22.6 21.6L14.5 25.5Z" fill="#FFFFFF" />
    <path d="M18.4 17.2L22.6 21.6L14.5 25.5L18.4 17.2Z" fill="#16A6A1" />
    <circle cx="29" cy="11" r="2.7" fill="#FF9F68" />
  </svg>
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
  const iconSizes = { sm: 'h-7 w-7', md: 'h-8 w-8', lg: 'h-10 w-10' };
  const textClass =
    textColor === 'white'
      ? 'text-white'
      : textColor === 'dark'
        ? 'text-[#101D2C]'
        : 'text-[#101D2C] dark:text-white';
  const taglineClass =
    textColor === 'white'
      ? 'text-slate-300'
      : 'text-[#788493] dark:text-slate-400';

  const content = (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <BrandMark
        inverted={textColor === 'white'}
        className={cn('transition-transform duration-200 group-hover:scale-105', iconSizes[size] || iconSizes.md)}
      />
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={cn('font-display font-bold tracking-[-0.025em]', textSizes[size] || textSizes.md, textClass)}>
            TripPilot <span className="text-[#16A6A1]">AI</span>
          </span>
          {showTagline && (
            <span className={cn('mt-1 text-[10px] font-medium tracking-wide', taglineClass)}>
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
      className="group inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16A6A1]"
    >
      {content}
    </Link>
  ) : (
    content
  );
};

export default BrandLogo;
