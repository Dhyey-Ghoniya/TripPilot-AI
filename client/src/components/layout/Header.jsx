import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Settings, LogOut, Menu, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Avatar from '../ui/Avatar';
import Dropdown from '../common/Dropdown';

const Header = ({ title = 'Dashboard', onMobileMenuToggle }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/plan-trip?destination=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  const userMenuItems = [
    { label: 'My Profile', icon: User, onClick: () => navigate('/profile') },
    { label: 'Settings', icon: Settings, onClick: () => navigate('/settings') },
    { label: 'Log Out', icon: LogOut, onClick: handleLogout },
  ];

  const fullName = user ? `${user.firstName} ${user.lastName}` : 'Traveler';

  return (
    <header className="h-16 bg-white dark:bg-[#25231E] border-b border-[#DED3C2] dark:border-[#3A362F] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 transition-colors">
      <div className="flex items-center gap-3">
        {onMobileMenuToggle && (
          <button
            type="button"
            onClick={onMobileMenuToggle}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h1 className="font-headline text-lg sm:text-xl font-semibold text-[#24231F] dark:text-[#F3EEE3] tracking-tight">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="hidden md:flex relative w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Quick plan a destination..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md bg-[#EFE8DA] dark:bg-[#1F1D19] text-[#24231F] dark:text-[#F3EEE3] border border-[#DED3C2] dark:border-[#3A362F] placeholder-[#8A8173] focus:border-[#B85C3B] focus:bg-white dark:focus:bg-[#25231E] focus:outline-none transition-colors"
          />
          <Search className="w-4 h-4 text-[#8A8173] absolute left-3 top-2.5" aria-hidden="true" />
        </form>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-[#6B6257] dark:text-[#C4BCAF] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] hover:text-[#24231F] dark:hover:text-[#EFE8DA] transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <Dropdown
          trigger={
            <div className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] transition-colors cursor-pointer">
              <Avatar src={user?.profileImage} name={fullName} size="sm" />
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3] leading-tight">{fullName}</p>
                <p className="text-[11px] text-[#6B6257] dark:text-[#C4BCAF] leading-tight">{user?.role || 'Explorer'}</p>
              </div>
            </div>
          }
          items={userMenuItems}
        />
      </div>
    </header>
  );
};

export default Header;
