import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';

const Footer = () => (
  <footer className="border-t border-white/15 bg-[#3d2440] text-white">
    <div className="page-shell py-8 sm:py-10">
      <div className="flex flex-col justify-between gap-8 border-b border-white/20 pb-7 sm:flex-row sm:items-start">
        <div className="max-w-md">
          <BrandLogo size="md" textColor="white" />
          <p className="mt-3 text-sm leading-6 text-white/75">Your AI travel copilot. From idea to itinerary.</p>
        </div>
        <div className="sm:min-w-64 sm:text-right">
          <p className="text-xs font-medium text-white/70">A little more travel?</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold sm:justify-end">
            <Link to="/explore" className="transition-colors hover:text-[#ff78b5]">Explore destinations</Link>
            <Link to="/contact" className="inline-flex items-center gap-1.5 transition-colors hover:text-[#ff78b5]">Contact us <ArrowUpRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 pt-5 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} TripPilot AI. All rights reserved.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link to="/plan-trip" className="transition-colors hover:text-white">Start planning</Link>
          <Link to="/privacy" className="transition-colors hover:text-white">Privacy policy</Link>
          <Link to="/terms" className="transition-colors hover:text-white">Terms of service</Link>
        </nav>
        <a href="#top" className="inline-flex items-center gap-1.5 transition-colors hover:text-white sm:justify-end">Back to top <ArrowUpRight className="h-3.5 w-3.5" /></a>
      </div>
    </div>
  </footer>
);

export default Footer;
