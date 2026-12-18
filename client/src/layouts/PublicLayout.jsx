import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, Sparkles, Luggage, User } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';
import Footer from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';

const PublicLayout = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const hideChrome = ['/login', '/register'].includes(location.pathname);

  const mobileItems = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Explore', path: '/explore', icon: Compass },
    { label: 'Plan', path: '/plan-trip', icon: Sparkles },
    { label: 'My Trips', path: isAuthenticated ? '/my-trips' : '/flights', icon: Luggage },
    { label: isAuthenticated ? 'Profile' : 'Login', path: isAuthenticated ? '/profile' : '/login', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1A1917] dark:bg-[#0F1722] dark:text-[#F5F1EB] transition-colors duration-200">
      {!hideChrome && <Navbar />}
      <main className={`flex-grow animate-fadeIn ${!hideChrome ? 'pb-16 md:pb-0' : ''}`}>
        <Outlet />
      </main>
      {!hideChrome && <Footer />}

      {!hideChrome && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#151F2E]/95 backdrop-blur-sm border-t border-[#DFD9D0] dark:border-[#2C3A50] px-2 py-1.5 grid grid-cols-5"
        >
          {mobileItems.map((item) => {
            const active =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-0.5 py-1 rounded-md transition-colors ${
                  active
                    ? 'text-[#0F1E2E] dark:text-[#90D2D0] font-semibold'
                    : 'text-[#57534E] dark:text-[#C4C6CC]'
                }`}
              >
                <Icon className={`w-5 h-5 ${item.path === '/plan-trip' && !active ? 'text-[#226867] dark:text-[#90D2D0]' : ''}`} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-tight">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
};

export default PublicLayout;
