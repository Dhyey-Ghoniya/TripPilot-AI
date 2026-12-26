import React from 'react';

const Textarea = ({
  label,
  error,
  helperText,
  rows = 4,
  className = '',
  id,
  ...props
}) => {
  const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={textareaId} className="block text-xs font-semibold tracking-wide text-[#24231F] dark:text-[#F3EEE3] mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded-lg border bg-white dark:bg-[#1F1D19] text-[#24231F] dark:text-[#F3EEE3] text-sm transition duration-200 placeholder-[#8A8173] dark:placeholder-[#9A9184] focus:outline-none focus:ring-2 focus:ring-[#B85C3B]/40 focus:border-[#B85C3B] px-4 py-2.5 ${
          error
            ? 'border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]/30'
            : 'border-[#DED3C2] dark:border-[#443F37] hover:border-[#B85C3B]/45 dark:hover:border-[#E8A87C]/40'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs text-[#BA1A1A] dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Textarea;
