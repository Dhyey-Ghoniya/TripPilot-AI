import React from 'react';
import { Link } from 'react-router-dom';
import { Globe2, IndianRupee, CalendarClock, ArrowRight, Compass } from 'lucide-react';
import { Reveal, StaggerItem, TextReveal } from '../../components/common/MotionPrimitives';
import CountUp from '../../components/common/CountUp';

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
    <div className="bg-[#F6F1E8] dark:bg-[#171613]">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-editorial-grid opacity-70" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col gap-5">
              <Reveal y={10}>
                <span className="section-kicker">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  About TripPilot AI
                </span>
              </Reveal>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#24231F] dark:text-[#F3EEE3] leading-[1.08] text-balance">
                <TextReveal text="Built exclusively for the depth and diversity of India." highlightWord="India." highlightClass="text-gradient-teal" />
              </h1>
              <Reveal delay={140} y={14}>
                <p className="text-base sm:text-lg text-[#6B6257] dark:text-[#C4BCAF] max-w-prose leading-relaxed">
                  Most travel platforms reduce India to a dozen postcard cities. TripPilot AI is an intelligent travel copilot that dynamically researches any town, village, island, or mountain pass across all 28 states and 8 union territories.
                </p>
              </Reveal>
              <Reveal delay={220} y={12}>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to="/plan-trip"
                    className="group inline-flex items-center gap-2 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-px hover:shadow-card"
                  >
                    <span>Start Planning</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#EFE8DA] dark:hover:bg-[#2E2B25] hover:border-[#B85C3B]/45 px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-px"
                  >
                    Explore India
                  </Link>
                </div>
              </Reveal>
            </div>

            <Reveal className="lg:col-span-5" delay={160} y={20} duration={0.6}>
              <div className="relative">
                <div aria-hidden="true" className="absolute -inset-2 rounded-[26px] border border-[#B85C3B]/15 dark:border-[#E8A87C]/10 rotate-2" />
                <div className="shine-sweep rounded-2xl overflow-hidden border border-[#DED3C2] dark:border-[#3A362F] shadow-card aspect-[4/3]">
                  <img
                    src="/images/stitch/dest_hampi_heritage.jpg"
                    alt="Heritage stone architecture in Hampi, India"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute -bottom-4 left-5 right-5 rounded-xl bg-white/95 dark:bg-[#25231E]/95 backdrop-blur border border-[#DED3C2] dark:border-[#3A362F] px-4 py-3 shadow-card flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Every Indian state and union territory</span>
                  <span className="font-mono text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C]">
                    <CountUp to={28} /> + <CountUp to={8} />
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Mission & Capabilities */}
      <section className="bg-[#EFE8DA] dark:bg-[#1F1D19] border-y border-[#DED3C2] dark:border-[#3A362F] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
          <Reveal className="max-w-2xl flex flex-col gap-2.5" y={14}>
            <span className="section-kicker self-start">Why India-focused</span>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
              Designed around real Indian transit, seasons, and budgets.
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CAPABILITIES.map((cap, index) => {
              const Icon = cap.icon;
              return (
                <StaggerItem key={cap.title} index={index} className="h-full">
                  <div className="group rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-6 flex flex-col gap-3 shadow-soft transition-all duration-300 hover:shadow-card hover:-translate-y-1 hover:border-[#B85C3B]/35 dark:hover:border-[#E8A87C]/30">
                    <div className="w-11 h-11 rounded-xl bg-[#F6E7DD] dark:bg-[#B85C3B]/25 text-[#B85C3B] dark:text-[#E8A87C] flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      {cap.title}
                    </h3>
                    <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
                      {cap.body}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <Reveal y={16}>
          <div className="relative overflow-hidden rounded-2xl bg-[#24231F] text-white p-6 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-card">
            <div className="pointer-events-none absolute inset-0 bg-editorial-grid-dark opacity-60" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#B85C3B]/30 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col gap-1.5">
              <h2 className="font-headline text-xl sm:text-2xl font-semibold text-white">
                Have a question or partnership inquiry?
              </h2>
              <p className="text-sm text-stone-300">
                Reach our team directly or send feedback through our contact desk.
              </p>
            </div>
            <div className="relative flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="rounded-lg border border-white/20 bg-white/10 text-white px-5 py-2.5 text-sm font-semibold hover:bg-white/20 transition-all duration-200 hover:-translate-y-px"
              >
                Contact Desk
              </Link>
              <Link
                to="/plan-trip"
                className="rounded-lg bg-[#E8A87C] hover:bg-[#F2C4A4] text-[#2A1A12] px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-px"
              >
                Start Planning
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};

export default About;
