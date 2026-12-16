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
      label: 'Discover',
      items: [
        { label: 'Explore', path: '/explore', icon: Compass },
        { label: 'Flights', path: '/flights', icon: Plane },
        { label: 'Hotels', path: '/hotels', icon: Building2 },
        { label: 'Wishlist', path: '/wishlist', icon: Heart },
        { label: 'Travel Journal', path: '/journal', icon: BookOpen },
      ],
    },
    {
      label: 'Account',
      items: [
        { label: 'Settings', path: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#101D2C]/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 lg:z-30 w-64 bg-white dark:bg-[#101D2C] border-r border-[#E4E7EB] dark:border-slate-800 flex flex-col justify-between p-5 transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto pr-1">
          <div className="flex items-center justify-between pb-5 border-b border-[#E4E7EB] dark:border-slate-800">
            <BrandLogo size="md" showTagline />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 rounded-lg text-[#788493] hover:text-[#202B38] hover:bg-[#F7F8F5] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-5 space-y-6" aria-label="Sidebar navigation">
            {sections.map((section) => (
              <div key={section.label} className="space-y-1">
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#788493] dark:text-slate-500">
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
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-sm transition-colors duration-200 ${
                        isActive
                          ? 'bg-[#16A6A1]/10 text-[#128B87] font-semibold border border-[#16A6A1]/25 dark:bg-[#16A6A1]/15 dark:text-[#76D1CE] dark:border-[#16A6A1]/30'
                          : 'text-[#202B38] hover:bg-[#F7F8F5] dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#16A6A1]' : 'text-[#788493]'}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E4E7EB] dark:border-slate-800 space-y-1.5">
          {isAdmin && (
            <Link
              to="/admin"
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F7F8F5] dark:bg-slate-800 text-[#101D2C] dark:text-slate-200 text-xs font-semibold hover:bg-[#EDF0F3] dark:hover:bg-slate-700 transition-colors"
            >
              <Shield className="w-4 h-4 text-[#16A6A1]" />
              <span>Admin Console</span>
            </Link>
          )}
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-[#788493] hover:text-[#202B38] hover:bg-[#F7F8F5] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 text-xs font-medium transition-colors"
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
