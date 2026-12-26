import React from 'react';
import { useLocation, Outlet } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';
import Footer from '../components/layout/Footer';
import ScrollProgress from '../components/common/ScrollProgress';

const PublicLayout = () => {
  const location = useLocation();
  const hideChrome = ['/login', '/register'].includes(location.pathname);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E8] text-[#24231F] dark:bg-[#171613] dark:text-[#F3EEE3] transition-colors duration-300">
      {!hideChrome && <ScrollProgress />}
      {!hideChrome && <Navbar />}
      <main key={location.pathname} className="flex-grow animate-fadeIn">
        <Outlet />
      </main>
      {!hideChrome && <Footer />}
    </div>
  );
};

export default PublicLayout;
