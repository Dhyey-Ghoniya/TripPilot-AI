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
        <label htmlFor={textareaId} className="block text-xs font-semibold tracking-wide text-[#202B38] dark:text-slate-300 mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded-lg border bg-white dark:bg-[#101D2C] text-[#202B38] dark:text-slate-100 text-sm transition duration-200 placeholder-[#788493] dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#16A6A1] focus:border-[#16A6A1] px-4 py-2.5 ${
          error
            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
            : 'border-[#E4E7EB] dark:border-slate-700 hover:border-[#788493]/60 dark:hover:border-slate-600'
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs text-rose-600">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs text-[#788493] dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
};

export default Textarea;
