import React from 'react';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const Toast = ({ message, type = 'info', onClose }) => {
  const icons = {
    success: <CheckCircle className="w-5 h-5 text-olive-500 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-sky-500 shrink-0" />,
  };

  const borderColors = {
    success: 'border-olive-500',
    error: 'border-rose-500',
    warning: 'border-amber-500',
    info: 'border-sky-500',
  };

  return (
    <div className={`flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-stone-800 shadow-modal border-l-4 ${borderColors[type]} border-y border-r border-stone-100 dark:border-stone-700 animate-slideUp`}>
      {icons[type]}
      <p className="text-sm font-medium text-stone-800 dark:text-stone-200 flex-1">{message}</p>
      {onClose && (
        <button onClick={onClose} className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default Toast;
