import React from 'react';

const Radio = ({ label, description, id, className = '', ...props }) => {
  const radioId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="flex items-start">
      <div className="flex items-center h-5">
        <input
          id={radioId}
          type="radio"
          className={`h-4 w-4 border-stone-300 text-secondary-600 focus:ring-secondary-500 dark:border-stone-700 dark:bg-stone-800 transition cursor-pointer ${className}`}
          {...props}
        />
      </div>
      {(label || description) && (
        <div className="ml-3 text-sm">
          {label && (
            <label htmlFor={radioId} className="font-medium text-stone-800 dark:text-stone-200 cursor-pointer">
              {label}
            </label>
          )}
          {description && <p className="text-xs text-stone-500 dark:text-stone-400">{description}</p>}
        </div>
      )}
    </div>
  );
};

export default Radio;
