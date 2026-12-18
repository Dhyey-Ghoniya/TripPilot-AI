import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

const Modal = ({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#0F1E2E]/60 backdrop-blur-sm"
              onClick={onClose}
            />
            <div className="flex min-h-full items-center justify-center p-4 text-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className={`relative w-full ${maxWidth} overflow-hidden rounded-lg bg-white dark:bg-[#151F2E] p-6 text-left shadow-modal border border-[#DFD9D0] dark:border-[#2C3A50]`}
              >
                <div className="flex items-center justify-between pb-4 border-b border-[#DFD9D0] dark:border-[#2C3A50]">
                  {title && <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">{title}</h3>}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="text-[#57534E] hover:text-[#0F1E2E] dark:text-[#C4C6CC] dark:hover:text-[#F5F1EB] transition-colors p-1.5 rounded-lg hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638]"
                  >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-4">{children}</div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
