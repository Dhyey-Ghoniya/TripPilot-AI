import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, User, LogIn, UserPlus, LogOut, LayoutDashboard, Settings, Shield } from 'lucide-react';
import Avatar from '../ui/Avatar';
import BrandLogo from '../common/BrandLogo';

const MobileDrawer = ({ isOpen, onClose, links = [], isAuthenticated, user, logout }) => {
  const location = useLocation();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden overflow-hidden">
      <div
        className="fixed inset-0 bg-[#0F1E2E]/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-[#FAF8F5] dark:bg-[#0F1722] p-6 shadow-modal flex flex-col justify-between border-l border-[#DFD9D0] dark:border-[#2C3A50] transition-transform">
        <div className="overflow-y-auto">
          <div className="flex items-center justify-between pb-5 border-b border-[#DFD9D0] dark:border-[#2C3A50]">
            <div onClick={onClose}>
              <BrandLogo size="sm" />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="p-1.5 rounded-lg text-[#57534E] hover:text-[#0F1E2E] dark:text-[#C4C6CC] dark:hover:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {isAuthenticated && (
            <div className="my-4 p-3 rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] flex items-center gap-3">
              <Avatar src={user?.profileImage} name={`${user?.firstName} ${user?.lastName}`} size="md" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0F1E2E] dark:text-[#F5F1EB] truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#C4C6CC] truncate">{user?.email}</p>
              </div>
            </div>
          )}

          <nav className="mt-4 flex flex-col space-y-1.5" aria-label="Mobile navigation">
            {links.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={onClose}
                  className={`px-3.5 py-2.5 rounded-lg font-medium text-sm transition-colors duration-150 flex items-center gap-3 ${
                    isActive
                      ? 'bg-[#E6F4F3] text-[#226867] dark:bg-[#00504F] dark:text-[#ABEFED] font-semibold'
                      : 'text-[#1A1917] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            {isAuthenticated && (
              <>
                <Link
                  to="/dashboard"
                  onClick={onClose}
                  className="px-3.5 py-2.5 rounded-lg font-medium text-sm text-[#1A1917] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] flex items-center gap-3"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#226867]" /> Dashboard
                </Link>
                <Link
                  to="/profile"
                  onClick={onClose}
                  className="px-3.5 py-2.5 rounded-lg font-medium text-sm text-[#1A1917] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] flex items-center gap-3"
                >
                  <User className="w-4 h-4 text-[#226867]" /> My Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={onClose}
                  className="px-3.5 py-2.5 rounded-lg font-medium text-sm text-[#1A1917] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] flex items-center gap-3"
                >
                  <Settings className="w-4 h-4 text-[#226867]" /> Settings
                </Link>
              </>
            )}

            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={onClose}
                className="px-3.5 py-2.5 rounded-lg font-semibold text-sm text-[#B95E1E] dark:text-[#FFB68C] hover:bg-[#FFEDE5] dark:hover:bg-[#1B2638] flex items-center gap-3"
              >
                <Shield className="w-4 h-4" /> Admin Console
              </Link>
            )}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#DFD9D0] dark:border-[#2C3A50] space-y-2">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                logout();
                onClose();
              }}
              className="w-full px-4 py-2.5 rounded-lg bg-[#BA1A1A]/10 text-[#BA1A1A] dark:text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#BA1A1A]/15"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          ) : (
            <div className="space-y-2">
              <Link
                to="/login"
                onClick={onClose}
                className="w-full px-4 py-2.5 rounded-lg border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#151F2E] text-[#0F1E2E] dark:text-[#F5F1EB] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" /> Log in
              </Link>
              <Link
                to="/register"
                onClick={onClose}
                className="w-full px-4 py-2.5 rounded-lg bg-[#0F1E2E] text-white dark:bg-[#90D2D0] dark:text-[#003736] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" /> Create account
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MobileDrawer;
