import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, User, LogOut, Settings, LayoutDashboard, Sun, Moon, Plane } from 'lucide-react';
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
    { label: 'About', path: '/about' },
  ];

  const userLinks = [
    { label: 'Home', path: '/' },
    { label: 'Explore India', path: '/explore' },
    { label: 'My Trips', path: '/my-trips' },
    { label: 'Flights', path: '/flights' },
    { label: 'Stays', path: '/hotels' },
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
      className={`sticky top-0 z-40 w-full transition-colors duration-200 border-b border-[#DFD9D0] dark:border-[#2C3A50] ${
        scrolled
          ? 'bg-[#FAF8F5]/95 dark:bg-[#0F1722]/95 backdrop-blur-sm shadow-soft'
          : 'bg-[#FAF8F5] dark:bg-[#0F1722]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
        <BrandLogo size="md" />

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {currentLinks.map((link) => {
            const isActive =
              link.path === '/'
                ? location.pathname === '/'
                : location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative py-2 text-sm font-semibold transition-colors duration-150 border-b-2 ${
                  isActive
                    ? 'text-[#0F1E2E] dark:text-[#F5F1EB] border-[#226867] dark:border-[#90D2D0]'
                    : 'text-[#57534E] dark:text-[#C4C6CC] border-transparent hover:text-[#0F1E2E] dark:hover:text-[#F5F1EB]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg p-2.5 text-[#57534E] dark:text-[#C4C6CC] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] hover:text-[#0F1E2E] dark:hover:text-[#F5F1EB] transition-colors duration-150"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5 border-l border-[#DFD9D0] dark:border-[#2C3A50] pl-3">
              <Dropdown
                trigger={
                  <div className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] transition-colors">
                    <Avatar src={user?.profileImage} name={`${user?.firstName} ${user?.lastName}`} size="sm" />
                    <span className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
                      {user?.firstName}
                    </span>
                  </div>
                }
                items={userMenuItems}
              />
              <Link
                to="/plan-trip"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F1E2E] hover:bg-[#226867] text-white dark:bg-[#90D2D0] dark:text-[#003736] dark:hover:bg-[#ABEFED] px-4 py-2 text-sm font-semibold transition-colors duration-150"
              >
                <Plane className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Plan a Trip</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-[#DFD9D0] dark:border-[#2C3A50] pl-3">
              <Link
                to="/login"
                className="rounded-lg border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#151F2E] px-3.5 py-2 text-sm font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] transition-colors duration-150"
              >
                Log in
              </Link>
              <Link
                to="/plan-trip"
                className="inline-flex items-center justify-center rounded-lg bg-[#0F1E2E] hover:bg-[#226867] px-4 py-2 text-sm font-semibold text-white dark:bg-[#90D2D0] dark:text-[#003736] dark:hover:bg-[#ABEFED] transition-colors duration-150"
              >
                Plan a Trip
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg p-2 text-[#57534E] dark:text-[#C4C6CC] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638]"
          >
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638]"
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
