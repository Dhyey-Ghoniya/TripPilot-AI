import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';

const Footer = () => (
  <footer className="border-t border-white/10 bg-[#101D2C] text-slate-300">
    <div className="page-shell py-10 sm:py-12">
      <div className="grid gap-8 border-b border-white/10 pb-8 md:grid-cols-12">
        <div className="md:col-span-5 space-y-3">
          <BrandLogo size="md" textColor="white" showTagline />
          <p className="max-w-sm text-sm leading-6 text-[#788493]">
            Turn trip goals into structured day-by-day itineraries, interactive route maps, and multi-currency budget estimates.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Platform</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/plan-trip" className="hover:text-[#16A6A1] transition-colors">AI Trip Planner</Link></li>
              <li><Link to="/explore" className="hover:text-[#16A6A1] transition-colors">Explore</Link></li>
              <li><Link to="/flights" className="hover:text-[#16A6A1] transition-colors">Flights</Link></li>
              <li><Link to="/hotels" className="hover:text-[#16A6A1] transition-colors">Stays</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Company</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-[#16A6A1] transition-colors">About</Link></li>
              <li><Link to="/contact" className="inline-flex items-center gap-1 hover:text-[#16A6A1] transition-colors">Contact <ArrowUpRight className="h-3.5 w-3.5" /></Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Legal</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/privacy" className="hover:text-[#16A6A1] transition-colors">Privacy policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#16A6A1] transition-colors">Terms of service</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-6 text-xs text-[#788493] sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} TripPilot AI. Your AI Travel Copilot.</p>
        <a href="#top" className="inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-[#16A6A1]">
          Back to top <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  </footer>
);

export default Footer;
