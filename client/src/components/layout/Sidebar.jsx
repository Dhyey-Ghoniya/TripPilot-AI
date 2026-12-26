import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Plane,
  LayoutDashboard,
  Compass,
  Sparkles,
  Building2,
  Heart,
  BookOpen,
  Settings,
  LogOut,
  X,
  Shield,
  User,
  Handshake,
  Users,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../common/BrandLogo';

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { isAdmin } = useAuth();

  const sections = [
    {
      label: 'Workspace',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { label: 'AI Planner', path: '/plan-trip', icon: Sparkles },
        { label: 'My Trips', path: '/my-trips', icon: Plane },
      ],
    },
    {
      label: 'Discover India',
      items: [
        { label: 'Explore India', path: '/explore', icon: Compass },
        { label: 'Flights', path: '/flights', icon: Plane },
        { label: 'Stays', path: '/hotels', icon: Building2 },
        { label: 'Wishlist', path: '/wishlist', icon: Heart },
        { label: 'Travel Journal', path: '/journal', icon: BookOpen },
        { label: 'Community', path: '/community', icon: Users },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'Profile', path: '/profile', icon: User },
        { label: 'Partner Hub', path: '/partner', icon: Handshake },
        { label: 'Plans', path: '/pricing', icon: CreditCard },
        { label: 'Settings', path: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#24231F]/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 lg:z-30 w-64 bg-white dark:bg-[#25231E] border-r border-[#DED3C2] dark:border-[#3A362F] flex flex-col justify-between p-5 transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto pr-1">
          <div className="flex items-center justify-between pb-5 border-b border-[#DED3C2] dark:border-[#3A362F]">
            <BrandLogo size="md" showTagline />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 rounded-lg text-[#6B6257] hover:text-[#24231F] hover:bg-[#EFE8DA] dark:text-[#C4BCAF] dark:hover:text-[#EFE8DA] dark:hover:bg-[#2E2B25]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-5 space-y-6" aria-label="Sidebar navigation">
            {sections.map((section) => (
              <div key={section.label} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8A8173] dark:text-[#9A9184]">
                  {section.label}
                </p>
                {section.items.map((item) => {
                  const isActive =
                    location.pathname === item.path ||
                    (item.path === '/my-trips' && location.pathname.startsWith('/trips/'));
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#F6E7DD] text-[#B85C3B] font-semibold border border-[#B85C3B]/25 dark:bg-[#6E3320] dark:text-[#F2D3BC] dark:border-[#E8A87C]/25'
                          : 'text-[#24231F] hover:bg-[#EFE8DA] dark:text-[#F3EEE3] dark:hover:bg-[#2E2B25]'
                      }`}
                    >
                      <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#B85C3B] dark:text-[#E8A87C]' : 'text-[#8A8173] dark:text-[#9A9184]'}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#DED3C2] dark:border-[#3A362F] space-y-1.5">
          {isAdmin && (
            <Link
              to="/admin"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#EFE8DA] dark:bg-[#2E2B25] text-[#24231F] dark:text-[#F3EEE3] text-xs font-semibold hover:bg-[#E8DDCC] dark:hover:bg-[#3A362F] transition-colors"
            >
              <Shield className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" />
              <span>Admin Console</span>
            </Link>
          )}
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#6B6257] hover:text-[#24231F] hover:bg-[#EFE8DA] dark:text-[#C4BCAF] dark:hover:text-[#EFE8DA] dark:hover:bg-[#2E2B25] text-xs font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
