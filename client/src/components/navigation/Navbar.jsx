import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Menu, User, LogOut, Settings, LayoutDashboard, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../ui/Avatar';
import Dropdown from '../common/Dropdown';
import MobileDrawer from './MobileDrawer';
import BrandLogo from '../common/BrandLogo';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 18;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const publicLinks = [
    { label: 'Plan a trip', path: '/plan-trip' },
    { label: 'Explore', path: '/explore' },
    { label: 'Flights', path: '/flights' },
    { label: 'Stays', path: '/hotels' },
  ];
  const userLinks = [
    { label: 'Plan a trip', path: '/plan-trip' },
    { label: 'My trips', path: '/my-trips' },
    { label: 'Explore', path: '/explore' },
    { label: 'Flights', path: '/flights' },
    { label: 'Stays', path: '/hotels' },
  ];
  const currentLinks = isAuthenticated ? userLinks : publicLinks;
  const isHomeTop = location.pathname === '/' && !scrolled;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const userMenuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, onClick: () => navigate('/dashboard') },
    { label: 'My profile', icon: User, onClick: () => navigate('/profile') },
    { label: 'Settings', icon: Settings, onClick: () => navigate('/settings') },
    { label: 'Log out', icon: LogOut, onClick: handleLogout },
  ];

  return (
    <header
      id="top"
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        isHomeTop
          ? 'border-b border-white/10 bg-[#101D2C]/95 text-white'
          : scrolled
            ? 'border-b border-[#E4E7EB] bg-white shadow-sm dark:border-slate-800 dark:bg-[#101D2C]'
            : 'border-b border-[#E4E7EB] bg-white/95 dark:border-slate-800 dark:bg-[#101D2C]/95'
      }`}
    >
      <div className="page-shell">
        <div className="flex h-16 items-center justify-between">
          <BrandLogo size="md" textColor={isHomeTop ? 'white' : 'auto'} />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {currentLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                    isHomeTop
                      ? isActive
                        ? 'text-white font-semibold'
                        : 'text-slate-300 hover:text-white'
                      : isActive
                        ? 'text-[#16A6A1] font-semibold dark:text-[#76D1CE]'
                        : 'text-[#202B38] hover:text-[#16A6A1] dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className={`absolute inset-0 -z-10 rounded-lg ${
                        isHomeTop
                          ? 'bg-white/12 border border-white/15'
                          : 'bg-[#16A6A1]/10 border border-[#16A6A1]/25 dark:bg-[#16A6A1]/15'
                      }`}
                    />
                  )}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`rounded-lg p-2 transition-colors duration-200 ${
                isHomeTop
                  ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                  : 'text-[#788493] hover:bg-[#F7F8F5] hover:text-[#202B38] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <Dropdown
                trigger={
                  <div
                    className={`flex cursor-pointer items-center gap-2.5 border-l pl-3 ${
                      isHomeTop ? 'border-white/20' : 'border-[#E4E7EB] dark:border-slate-700'
                    }`}
                  >
                    <Avatar src={user?.profileImage} name={`${user?.firstName} ${user?.lastName}`} size="sm" />
                    <span className={`text-xs font-semibold ${isHomeTop ? 'text-white' : 'text-[#202B38] dark:text-slate-200'}`}>
                      {user?.firstName}
                    </span>
                  </div>
                }
                items={userMenuItems}
              />
            ) : (
              <div
                className={`flex items-center gap-2 border-l pl-3 ${
                  isHomeTop ? 'border-white/20' : 'border-[#E4E7EB] dark:border-slate-700'
                }`}
              >
                <Link
                  to="/login"
                  className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors duration-200 ${
                    isHomeTop
                      ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                      : 'border-[#E4E7EB] bg-white text-[#202B38] hover:bg-[#F7F8F5] dark:border-slate-700 dark:bg-[#101D2C] dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-[#16A6A1] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#128B87]"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`rounded-lg p-2 ${
                isHomeTop
                  ? 'text-slate-200 hover:bg-white/10'
                  : 'text-[#788493] hover:bg-[#F7F8F5] dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open navigation menu"
              className={`rounded-lg p-2 ${
                isHomeTop
                  ? 'text-white hover:bg-white/10'
                  : 'text-[#202B38] hover:bg-[#F7F8F5] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        links={currentLinks}
        isAuthenticated={isAuthenticated}
        user={user}
        logout={handleLogout}
      />
    </header>
  );
};

export default Navbar;
