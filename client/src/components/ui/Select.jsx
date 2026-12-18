import React from 'react';

const Select = ({
  label,
  options = [],
  error,
  icon: Icon,
  className = '',
  id,
  ...props
}) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold tracking-wide text-[#1A1917] dark:text-[#F5F1EB] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative rounded-md">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#78716C] dark:text-[#8E9196]">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <select
          id={selectId}
          className={`w-full appearance-none rounded-md border bg-white dark:bg-[#0B111A] text-[#1A1917] dark:text-[#F5F1EB] text-sm transition duration-150 focus:outline-none focus:ring-1 focus:ring-[#226867] focus:border-[#226867] ${
            Icon ? 'pl-10' : 'px-4'
          } pr-10 py-2.5 ${
            error ? 'border-[#BA1A1A]' : 'border-[#DFD9D0] dark:border-[#2C3A50] hover:border-[#78716C]/60'
          } ${className}`}
          {...props}
        >
          {options.map((opt, idx) => (
            <option key={idx} value={typeof opt === 'object' ? opt.value : opt}>
              {typeof opt === 'object' ? opt.label : opt}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#78716C] dark:text-[#8E9196]">
          <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
            <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
          </svg>
        </div>
      </div>
      {error && <p className="mt-1 text-xs text-[#BA1A1A] dark:text-rose-400">{error}</p>}
    </div>
  );
};

export default Select;
