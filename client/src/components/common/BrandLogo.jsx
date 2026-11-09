import React from 'react';
import { Link } from 'react-router-dom';

const BrandLogo = ({ size = 'md', showText = true, to = '/', className = '', textColor = 'auto' }) => {
  const textSizes = { sm: 'text-xl', md: 'text-3xl', lg: 'text-4xl' };
  const textClass = textColor === 'white' ? 'text-white' : textColor === 'dark' ? 'text-[#382139]' : 'text-[#382139] dark:text-white';
  const content = (
    <div className={`inline-flex items-center select-none ${className}`}>
      {showText && <span className={`${textSizes[size] || 'text-3xl'} font-brand font-extrabold lowercase tracking-[-0.02em] ${textClass}`}>trippilot ai<span className="text-[#ed4c98]">.</span></span>}
    </div>
  );
  return to ? <Link to={to} aria-label="TripPilot AI home" className="group inline-flex items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ed4c98]">{content}</Link> : content;
};

export default BrandLogo;
