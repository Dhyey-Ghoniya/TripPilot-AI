import React from 'react';
import { getProxiedImageUrl } from '../../utils/imageUrl';

const Avatar = ({ src, alt = 'User avatar', name = '', size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };

  const getInitials = (str) => {
    if (!str) return 'U';
    return str
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className={`relative inline-block rounded-full overflow-hidden shrink-0 ${sizes[size]} ${className}`}>
      {src ? (
        <img src={getProxiedImageUrl(src)} alt={alt} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-[#f2a7a0] text-stone-900 font-semibold flex items-center justify-center">
          {getInitials(name)}
        </div>
      )}
    </div>
  );
};

export default Avatar;
