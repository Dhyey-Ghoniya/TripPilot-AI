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
    <header className="h-16 bg-white dark:bg-[#151F2E] border-b border-[#DFD9D0] dark:border-[#2C3A50] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30 transition-colors">
      <div className="flex items-center gap-3">
        {onMobileMenuToggle && (
          <button
            type="button"
            onClick={onMobileMenuToggle}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h1 className="font-headline text-lg sm:text-xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] tracking-tight">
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
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md bg-[#F5F1EB] dark:bg-[#0B111A] text-[#1A1917] dark:text-[#F5F1EB] border border-[#DFD9D0] dark:border-[#2C3A50] placeholder-[#78716C] focus:border-[#226867] focus:bg-white dark:focus:bg-[#151F2E] focus:outline-none transition-colors"
          />
          <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-2.5" aria-hidden="true" />
        </form>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-[#57534E] dark:text-[#C4C6CC] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] hover:text-[#0F1E2E] dark:hover:text-[#F5F1EB] transition-colors"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <Dropdown
          trigger={
            <div className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] transition-colors cursor-pointer">
              <Avatar src={user?.profileImage} name={fullName} size="sm" />
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] leading-tight">{fullName}</p>
                <p className="text-[11px] text-[#57534E] dark:text-[#C4C6CC] leading-tight">{user?.role || 'Explorer'}</p>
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
