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
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'Profile', path: '/profile', icon: User },
        { label: 'Settings', path: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#0F1E2E]/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 lg:z-30 w-64 bg-white dark:bg-[#151F2E] border-r border-[#DFD9D0] dark:border-[#2C3A50] flex flex-col justify-between p-5 transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto pr-1">
          <div className="flex items-center justify-between pb-5 border-b border-[#DFD9D0] dark:border-[#2C3A50]">
            <BrandLogo size="md" showTagline />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 rounded-lg text-[#57534E] hover:text-[#0F1E2E] hover:bg-[#F5F1EB] dark:text-[#C4C6CC] dark:hover:text-[#F5F1EB] dark:hover:bg-[#1B2638]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-5 space-y-6" aria-label="Sidebar navigation">
            {sections.map((section) => (
              <div key={section.label} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#78716C] dark:text-[#8E9196]">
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
                          ? 'bg-[#E6F4F3] text-[#226867] font-semibold border border-[#226867]/25 dark:bg-[#00504F] dark:text-[#ABEFED] dark:border-[#90D2D0]/25'
                          : 'text-[#1A1917] hover:bg-[#F5F1EB] dark:text-[#F5F1EB] dark:hover:bg-[#1B2638]'
                      }`}
                    >
                      <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#226867] dark:text-[#90D2D0]' : 'text-[#78716C] dark:text-[#8E9196]'}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#DFD9D0] dark:border-[#2C3A50] space-y-1.5">
          {isAdmin && (
            <Link
              to="/admin"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F5F1EB] dark:bg-[#1B2638] text-[#0F1E2E] dark:text-[#F5F1EB] text-xs font-semibold hover:bg-[#EFEAE2] dark:hover:bg-[#233044] transition-colors"
            >
              <Shield className="w-4 h-4 text-[#226867] dark:text-[#90D2D0]" />
              <span>Admin Console</span>
            </Link>
          )}
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#57534E] hover:text-[#0F1E2E] hover:bg-[#F5F1EB] dark:text-[#C4C6CC] dark:hover:text-[#F5F1EB] dark:hover:bg-[#1B2638] text-xs font-medium transition-colors"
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
