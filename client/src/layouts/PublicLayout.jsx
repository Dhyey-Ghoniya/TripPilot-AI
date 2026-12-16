import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';
import Footer from '../components/layout/Footer';

const PublicLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#202B38] dark:bg-[#0B141E] dark:text-slate-100 transition-colors duration-200">
      <Navbar />
      <main className="flex-grow animate-fadeIn">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default PublicLayout;
