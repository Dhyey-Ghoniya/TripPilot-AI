import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, User, LogIn, UserPlus, LogOut, LayoutDashboard, Settings, Shield, Plane } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import Avatar from '../ui/Avatar';
import BrandLogo from '../common/BrandLogo';

const MobileDrawer = ({ isOpen, onClose, links = [], isAuthenticated, user, logout }) => {
  const location = useLocation();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#24231F]/60 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-[#F6F1E8] dark:bg-[#171613] p-6 shadow-modal flex flex-col justify-between border-l border-[#DED3C2] dark:border-[#3A362F]"
          >
            <div className="overflow-y-auto">
              <div className="flex items-center justify-between pb-5 border-b border-[#DED3C2] dark:border-[#3A362F]">
                <div onClick={onClose}>
                  <BrandLogo size="sm" />
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-[#6B6257] hover:text-[#24231F] dark:text-[#C4BCAF] dark:hover:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isAuthenticated && (
                <div className="my-4 p-3 rounded-lg bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] flex items-center gap-3">
                  <Avatar src={user?.profileImage} name={`${user?.firstName} ${user?.lastName}`} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#24231F] dark:text-[#F3EEE3] truncate">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-[11px] text-[#6B6257] dark:text-[#C4BCAF] truncate">{user?.email}</p>
                  </div>
                </div>
              )}

              <nav className="mt-4 flex flex-col space-y-1.5" aria-label="Mobile navigation">
                {links.map((link, idx) => {
                  const isActive = location.pathname === link.path;
                  return (
                    <motion.div
                      key={link.path}
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + idx * 0.04, duration: 0.25 }}
                    >
                      <Link
                        to={link.path}
                        onClick={onClose}
                        className={`px-3.5 py-2.5 rounded-lg font-medium text-sm transition-colors duration-200 flex items-center gap-3 ${
                          isActive
                            ? 'bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#B85C3B]/25 dark:text-[#E8A87C] font-semibold'
                            : 'text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25]'
                        }`}
                      >
                        {link.label}
                      </Link>
                    </motion.div>
                  );
                })}

                {isAuthenticated && (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={onClose}
                      className="px-3.5 py-2.5 rounded-lg font-medium text-sm text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] flex items-center gap-3 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" /> Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      onClick={onClose}
                      className="px-3.5 py-2.5 rounded-lg font-medium text-sm text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] flex items-center gap-3 transition-colors"
                    >
                      <User className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" /> My Profile
                    </Link>
                    <Link
                      to="/settings"
                      onClick={onClose}
                      className="px-3.5 py-2.5 rounded-lg font-medium text-sm text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] flex items-center gap-3 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" /> Settings
                    </Link>
                  </>
                )}

                {user?.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    onClick={onClose}
                    className="px-3.5 py-2.5 rounded-lg font-semibold text-sm text-[#9C4A2E] dark:text-[#FFB68C] hover:bg-[#FFEDE5] dark:hover:bg-[#2E2B25] flex items-center gap-3 transition-colors"
                  >
                    <Shield className="w-4 h-4" /> Admin Console
                  </Link>
                )}
              </nav>
            </div>

            <div className="pt-4 border-t border-[#DED3C2] dark:border-[#3A362F] space-y-2">
              <Link
                to="/plan-trip"
                onClick={onClose}
                className="w-full px-4 py-2.5 rounded-lg bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] font-semibold text-sm flex items-center justify-center gap-2 transition-transform hover:-translate-y-px"
              >
                <Plane className="w-4 h-4" /> Plan a Trip
              </Link>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#BA1A1A]/10 text-[#BA1A1A] dark:text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#BA1A1A]/15 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Log out
                </button>
              ) : (
                <div className="space-y-2">
                  <Link
                    to="/login"
                    onClick={onClose}
                    className="w-full px-4 py-2.5 rounded-lg border border-[#D2C5B0] dark:border-[#443F37] bg-white dark:bg-[#25231E] text-[#24231F] dark:text-[#F3EEE3] font-semibold text-sm flex items-center justify-center gap-2 transition-colors hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25]"
                  >
                    <LogIn className="w-4 h-4" /> Log in
                  </Link>
                  <Link
                    to="/register"
                    onClick={onClose}
                    className="w-full px-4 py-2.5 rounded-lg bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] font-semibold text-sm flex items-center justify-center gap-2 transition-transform hover:-translate-y-px"
                  >
                    <UserPlus className="w-4 h-4" /> Create account
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default MobileDrawer;
