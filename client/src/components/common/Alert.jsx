import React from 'react';
import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

const Alert = ({ title, children, variant = 'info', className = '' }) => {
  const styles = {
    info: {
      bg: 'bg-[#C96B45]/10 dark:bg-[#C96B45]/15 border-[#C96B45]/25 text-[#202B38] dark:text-stone-200',
      icon: <Info className="w-5 h-5 text-[#C96B45] shrink-0" />,
    },
    success: {
      bg: 'bg-[#C96B45]/10 dark:bg-[#C96B45]/15 border-[#C96B45]/30 text-[#1C1B18] dark:text-[#76D1CE]',
      icon: <CheckCircle className="w-5 h-5 text-[#C96B45] shrink-0" />,
    },
    warning: {
      bg: 'bg-[#FF9F68]/15 dark:bg-[#FF9F68]/15 border-[#FF9F68]/35 text-[#202B38] dark:text-[#FFCAAD]',
      icon: <AlertTriangle className="w-5 h-5 text-[#E26A2C] dark:text-[#FF9F68] shrink-0" />,
    },
    danger: {
      bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200',
      icon: <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />,
    },
  };

  const current = styles[variant] || styles.info;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${current.bg} ${className}`}>
      {current.icon}
      <div>
        {title && <h4 className="font-semibold text-sm mb-1">{title}</h4>}
        <div className="text-xs sm:text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
};

export default Alert;
