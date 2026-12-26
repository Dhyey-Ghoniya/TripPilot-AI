import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';

const Footer = () => (
  <footer className="relative overflow-hidden border-t border-[#3A362F] bg-[#24231F] text-[#F3EEE3]">
    <div className="pointer-events-none absolute inset-0 bg-editorial-grid-dark opacity-70" aria-hidden="true" />
    <div
      className="pointer-events-none absolute -top-40 right-0 h-80 w-80 rounded-full bg-[#B85C3B]/25 blur-3xl"
      aria-hidden="true"
    />

    <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-12">
        <div className="md:col-span-5 space-y-4">
          <BrandLogo size="md" textColor="white" showTagline />
          <p className="max-w-sm text-sm leading-6 text-stone-300">
            Turn trip goals across India into structured day-by-day itineraries, interactive route maps, and realistic INR budgets.
          </p>
          <div className="flex flex-col gap-1.5 text-xs text-stone-400">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-[#E8A87C]" aria-hidden="true" />
              Built for all 28 states and 8 union territories
            </span>
            <span className="inline-flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[#E8A87C]" aria-hidden="true" />
              <Link to="/contact" className="link-underline hover:text-[#E8A87C] transition-colors">
                Open the contact desk
              </Link>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E8A87C]">Platform</p>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li><Link to="/plan-trip" className="link-underline hover:text-white transition-colors">AI Trip Planner</Link></li>
              <li><Link to="/explore" className="link-underline hover:text-white transition-colors">Explore India</Link></li>
              <li><Link to="/flights" className="link-underline hover:text-white transition-colors">Flights</Link></li>
              <li><Link to="/hotels" className="link-underline hover:text-white transition-colors">Stays</Link></li>
              <li><Link to="/community" className="link-underline hover:text-white transition-colors">Community stories</Link></li>
              <li><Link to="/partners" className="link-underline hover:text-white transition-colors">Partner directory</Link></li>
              <li><Link to="/pricing" className="link-underline hover:text-white transition-colors">Plans</Link></li>
              <li><Link to="/partner" className="link-underline hover:text-white transition-colors">List your business</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E8A87C]">Company</p>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li><Link to="/about" className="link-underline hover:text-white transition-colors">About</Link></li>
              <li>
                <Link to="/contact" className="link-underline inline-flex items-center gap-1 hover:text-white transition-colors">
                  Contact <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E8A87C]">Legal</p>
            <ul className="space-y-2.5 text-sm text-stone-300">
              <li><Link to="/privacy" className="link-underline hover:text-white transition-colors">Privacy policy</Link></li>
              <li><Link to="/terms" className="link-underline hover:text-white transition-colors">Terms of service</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-6 text-xs text-stone-400 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} TripPilot AI. Your AI Travel Copilot for India.</p>
        <a
          href="#top"
          className="group inline-flex items-center gap-1.5 self-start text-stone-300 transition-colors hover:text-[#E8A87C] sm:self-auto"
        >
          Back to top
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      </div>
    </div>
  </footer>
);

export default Footer;
