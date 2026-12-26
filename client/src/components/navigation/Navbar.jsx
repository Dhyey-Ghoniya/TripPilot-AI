import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, User, LogOut, Settings, LayoutDashboard, Sun, Moon, Plane } from 'lucide-react';
import { motion } from 'framer-motion';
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
      const next = window.scrollY > 12;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const publicLinks = [
    { label: 'Home', path: '/' },
    { label: 'Explore India', path: '/explore' },
    { label: 'Flights', path: '/flights' },
    { label: 'Stays', path: '/hotels' },
    { label: 'Partners', path: '/partners' },
    { label: 'Community', path: '/community' },
    { label: 'About', path: '/about' },
  ];

  const userLinks = [
    { label: 'Home', path: '/' },
    { label: 'Explore India', path: '/explore' },
    { label: 'My Trips', path: '/my-trips' },
    { label: 'Flights', path: '/flights' },
    { label: 'Stays', path: '/hotels' },
    { label: 'Partners', path: '/partners' },
    { label: 'Community', path: '/community' },
    { label: 'About', path: '/about' },
  ];

  const currentLinks = isAuthenticated ? userLinks : publicLinks;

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
      className={`sticky top-0 z-40 w-full transition-all duration-300 border-b ${
        scrolled
          ? 'bg-[#F6F1E8]/85 dark:bg-[#171613]/85 backdrop-blur-xl shadow-soft border-[#DED3C2]/80 dark:border-[#3A362F]'
          : 'bg-transparent border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        <BrandLogo size="md" />

        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
          {currentLinks.map((link) => {
            const isActive =
              link.path === '/'
                ? location.pathname === '/'
                : location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors duration-200 ${
                  isActive
                    ? 'text-[#24231F] dark:text-[#F3EEE3]'
                    : 'text-[#6B6257] dark:text-[#C4BCAF] hover:text-[#24231F] dark:hover:text-[#F3EEE3] hover:bg-[#24231F]/5 dark:hover:bg-white/5'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-3.5 right-3.5 -bottom-0.5 h-0.5 rounded-full bg-[#B85C3B] dark:bg-[#E8A87C]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="group rounded-lg p-2.5 text-[#6B6257] dark:text-[#C4BCAF] hover:bg-[#24231F]/5 dark:hover:bg-white/5 hover:text-[#24231F] dark:hover:text-[#F3EEE3] transition-colors duration-200"
          >
            {isDark ? (
              <Sun className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
            ) : (
              <Moon className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12" />
            )}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5 border-l border-[#DED3C2] dark:border-[#3A362F] pl-3">
              <Dropdown
                trigger={
                  <div className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-[#24231F]/5 dark:hover:bg-white/5 transition-colors">
                    <Avatar src={user?.profileImage} name={`${user?.firstName} ${user?.lastName}`} size="sm" />
                    <span className="text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      {user?.firstName}
                    </span>
                  </div>
                }
                items={userMenuItems}
              />
              <Link
                to="/plan-trip"
                className="group inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] px-4 py-2 text-sm font-semibold transition-all duration-200 hover:-translate-y-px hover:shadow-card"
              >
                <Plane className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                <span>Plan a Trip</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-[#DED3C2] dark:border-[#3A362F] pl-3">
              <Link
                to="/login"
                className="rounded-lg border border-[#D2C5B0] dark:border-[#443F37] bg-white dark:bg-[#25231E] px-3.5 py-2 text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] transition-colors duration-200"
              >
                Log in
              </Link>
              <Link
                to="/plan-trip"
                className="group inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] px-4 py-2 text-sm font-semibold text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] transition-all duration-200 hover:-translate-y-px hover:shadow-card"
              >
                <Plane className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                <span>Plan a Trip</span>
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg p-2 text-[#6B6257] dark:text-[#C4BCAF] hover:bg-[#24231F]/5 dark:hover:bg-white/5 transition-colors"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#24231F]/5 dark:hover:bg-white/5 transition-colors"
          >
            <Menu className="h-6 w-6" />
          </button>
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
