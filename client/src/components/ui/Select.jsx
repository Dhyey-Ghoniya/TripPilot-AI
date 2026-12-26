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
        <label htmlFor={selectId} className="block text-xs font-semibold tracking-wide text-[#24231F] dark:text-[#F3EEE3] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative rounded-lg group">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8A8173] dark:text-[#9A9184] transition-colors duration-200 group-focus-within:text-[#B85C3B] dark:group-focus-within:text-[#E8A87C]">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <select
          id={selectId}
          className={`w-full appearance-none rounded-lg border bg-white dark:bg-[#1F1D19] text-[#24231F] dark:text-[#F3EEE3] text-sm transition duration-200 focus:outline-none focus:ring-2 focus:ring-[#B85C3B]/40 focus:border-[#B85C3B] ${
            Icon ? 'pl-10' : 'px-4'
          } pr-10 py-2.5 ${
            error ? 'border-[#BA1A1A]' : 'border-[#DED3C2] dark:border-[#443F37] hover:border-[#B85C3B]/45 dark:hover:border-[#E8A87C]/40'
          } ${className}`}
          {...props}
        >
          {options.map((opt, idx) => (
            <option key={idx} value={typeof opt === 'object' ? opt.value : opt}>
              {typeof opt === 'object' ? opt.label : opt}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#8A8173] dark:text-[#9A9184]">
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
