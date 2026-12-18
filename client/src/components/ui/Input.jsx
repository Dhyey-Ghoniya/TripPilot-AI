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
        <label htmlFor={inputId} className="block text-xs font-semibold tracking-wide text-[#1A1917] dark:text-[#F5F1EB] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative rounded-md">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#78716C] dark:text-[#8E9196]">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <input
          id={inputId}
          className={`w-full rounded-md border bg-white dark:bg-[#0B111A] text-[#1A1917] dark:text-[#F5F1EB] text-sm transition duration-150 placeholder-[#78716C] dark:placeholder-[#8E9196] focus:outline-none focus:ring-1 focus:ring-[#226867] focus:border-[#226867] ${
            Icon ? 'pl-10 pr-4' : 'px-4'
          } py-2.5 ${
            error
              ? 'border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]'
              : 'border-[#DFD9D0] dark:border-[#2C3A50] hover:border-[#78716C]/60 dark:hover:border-[#8E9196]/60'
          } ${className}`}
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1 text-xs text-[#BA1A1A] dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-[#57534E] dark:text-[#C4C6CC]">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Input;
