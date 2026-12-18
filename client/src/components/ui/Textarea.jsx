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
        <label htmlFor={textareaId} className="block text-xs font-semibold tracking-wide text-[#1A1917] dark:text-[#F5F1EB] mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded-md border bg-white dark:bg-[#0B111A] text-[#1A1917] dark:text-[#F5F1EB] text-sm transition duration-150 placeholder-[#78716C] dark:placeholder-[#8E9196] focus:outline-none focus:ring-1 focus:ring-[#226867] focus:border-[#226867] px-4 py-2.5 ${
          error
            ? 'border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]'
            : 'border-[#DFD9D0] dark:border-[#2C3A50] hover:border-[#78716C]/60 dark:hover:border-[#8E9196]/60'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs text-[#BA1A1A] dark:text-rose-400">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-[#57534E] dark:text-[#C4C6CC]">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Textarea;
