import React from 'react';

const Input = ({
  label,
  error,
  helperText,
  icon: Icon,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold tracking-wide text-[#24231F] dark:text-[#F3EEE3] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative rounded-lg group">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8A8173] dark:text-[#9A9184] transition-colors duration-200 group-focus-within:text-[#B85C3B] dark:group-focus-within:text-[#E8A87C]">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <input
          id={inputId}
          className={`w-full rounded-lg border bg-white dark:bg-[#1F1D19] text-[#24231F] dark:text-[#F3EEE3] text-sm transition duration-200 placeholder-[#8A8173] dark:placeholder-[#9A9184] focus:outline-none focus:ring-2 focus:ring-[#B85C3B]/40 focus:border-[#B85C3B] ${
            Icon ? 'pl-10 pr-4' : 'px-4'
          } py-2.5 ${
            error
              ? 'border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]/30'
              : 'border-[#DED3C2] dark:border-[#443F37] hover:border-[#B85C3B]/45 dark:hover:border-[#E8A87C]/40'
          } ${className}`}
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1 text-xs text-[#BA1A1A] dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Input;
