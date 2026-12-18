import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2, IndianRupee, CalendarClock, ArrowRight } from 'lucide-react';

const CAPABILITIES = [
  {
    icon: Globe2,
    title: 'Unrestricted Location Engine',
    body: 'No static destination database. Search any village, waterfall, island, or coastal hamlet in India and get live geographic research.',
  },
  {
    icon: IndianRupee,
    title: 'Transparent Rupee Budgeting',
    body: 'Realistic estimates across trains, flights, homestays, local dining, and entry permits, clearly separated from verified provider links.',
  },
  {
    icon: CalendarClock,
    title: 'Context-Aware Editing',
    body: 'Ask TripPilot to add Dudhsagar Falls to Day 4 or lower your stay budget, and your existing itinerary adapts in place.',
  },
];

const About = () => {
  return (
    <div className="bg-[#FAF8F5] dark:bg-[#0F1722]">
      {/* Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <span className="font-semibold text-xs text-[#226867] dark:text-[#90D2D0] uppercase tracking-wider">
              About TripPilot AI
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] leading-tight text-balance">
              Built exclusively for the depth and diversity of India.
            </h1>
            <p className="text-base sm:text-lg text-[#57534E] dark:text-[#C4C6CC] max-w-prose leading-relaxed">
              Most travel platforms reduce India to a dozen postcard cities. TripPilot AI is an intelligent travel copilot that dynamically researches any town, village, island, or mountain pass across all 28 states and 8 union territories.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/plan-trip"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F1E2E] hover:bg-[#226867] text-white dark:bg-[#90D2D0] dark:text-[#003736] dark:hover:bg-[#ABEFED] px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                <span>Start Planning</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                Explore India
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-[#DFD9D0] dark:border-[#2C3A50] shadow-soft aspect-[4/3]">
              <img
                src="/images/stitch/dest_hampi_heritage.jpg"
                alt="Heritage stone architecture in Hampi, India"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Capabilities */}
      <section className="bg-[#F5F1EB] dark:bg-[#151F2E] border-y border-[#DFD9D0] dark:border-[#2C3A50] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          <div className="max-w-2xl flex flex-col gap-2">
            <span className="font-semibold text-xs text-[#226867] dark:text-[#90D2D0] uppercase tracking-wider">
              Why India-Focused
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
              Designed around real Indian transit, seasons, and budgets.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-lg bg-white dark:bg-[#0B111A] border border-[#DFD9D0] dark:border-[#2C3A50] p-6 flex flex-col gap-3 shadow-soft"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#E6F4F3] dark:bg-[#00504F]/50 text-[#226867] dark:text-[#90D2D0] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
                    {cap.title}
                  </h3>
                  <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] leading-relaxed">
                    {cap.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="rounded-xl bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-soft">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
              Have a question or partnership inquiry?
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#C4C6CC]">
              Reach our team directly or send feedback through our contact desk.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/contact"
              className="rounded-lg border border-[#DFD9D0] dark:border-[#2C3A50] bg-[#FAF8F5] dark:bg-[#0B111A] text-[#0F1E2E] dark:text-[#F5F1EB] px-5 py-2.5 text-sm font-semibold hover:bg-[#F5F1EB] dark:hover:bg-[#1B2638] transition-colors"
            >
              Contact Desk
            </Link>
            <Link
              to="/plan-trip"
              className="rounded-lg bg-[#226867] hover:bg-[#0F1E2E] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              Start Planning
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
