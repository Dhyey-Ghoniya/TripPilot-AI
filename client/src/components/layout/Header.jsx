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
    <header className="h-16 bg-white dark:bg-[#101D2C] border-b border-[#E4E7EB] dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 transition-colors">
      <div className="flex items-center gap-3">
        {onMobileMenuToggle && (
          <button
            type="button"
            onClick={onMobileMenuToggle}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#202B38] dark:text-slate-300 hover:bg-[#F7F8F5] dark:hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#101D2C] dark:text-white tracking-tight">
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
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[#F7F8F5] dark:bg-slate-800 text-[#202B38] dark:text-slate-200 border border-[#E4E7EB] dark:border-slate-700 placeholder-[#788493] focus:border-[#16A6A1] focus:bg-white dark:focus:bg-[#101D2C] focus:outline-none transition-colors"
          />
          <Search className="w-4 h-4 text-[#788493] absolute left-3 top-2.5" aria-hidden="true" />
        </form>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-[#788493] dark:text-slate-400 hover:bg-[#F7F8F5] dark:hover:bg-slate-800 hover:text-[#202B38] dark:hover:text-white transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <Dropdown
          trigger={
            <div className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-[#F7F8F5] dark:hover:bg-slate-800 transition-colors cursor-pointer">
              <Avatar src={user?.profileImage} name={fullName} size="sm" />
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[#202B38] dark:text-slate-200 leading-tight">{fullName}</p>
                <p className="text-[11px] text-[#788493] leading-tight">{user?.role || 'Explorer'}</p>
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
