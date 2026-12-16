import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Compass,
  Hotel,
  MapPin,
  Plane,
  Route,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import TripPilotChat from '../../components/chat/TripPilotChat';
import { getG8TripDestinationPhoto } from '../../utils/g8TripDestinationPhotos';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import DestinationPhoto from '../../components/common/DestinationPhoto';
import destinationService from '../../services/destinationService';
import {
  ClipMaskReveal,
  MagneticButton,
  Reveal,
  StaggerItem,
  TextReveal,
  TiltCard,
} from '../../components/common/MotionPrimitives';

gsap.registerPlugin(ScrollTrigger);

const HERO_BACKDROP_URL =
  'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&fm=webp&q=75';

const FEATURED_PHOTOS = [
  {
    name: 'Goa',
    tag: 'Beaches & Forts',
    photo: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Manali',
    tag: 'Himalayan Valleys',
    photo: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Jaipur',
    tag: 'Royal Heritage',
    photo: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80',
  },
];

const FALLBACK_DESTINATIONS = [
  {
    name: 'Goa',
    detail: 'North and South Goa beaches, forts, churches, and spice trails',
    photo: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Manali',
    detail: 'Himalayan mountain passes, valleys, and river villages',
    photo: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Jaipur',
    detail: 'Hilltop forts, royal palaces, and heritage craft markets',
    photo: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Kashmir',
    detail: 'Dal Lake, Gulmarg meadows, and alpine valley routes',
    photo: 'https://images.unsplash.com/photo-1566837945700-30057527ade0?auto=format&fit=crop&w=800&q=80',
  },
];

const START_LINKS = [
  { label: 'Domestic flights', detail: 'Compare Indian routes with providers', icon: Plane, to: '/flights' },
  { label: 'Find Indian stays', detail: 'Verified OpenStreetMap & hotel listings', icon: Hotel, to: '/hotels' },
  { label: 'Explore India', detail: 'Discover cities, hills, and hidden gems', icon: MapPin, to: '/explore' },
];

const WORKFLOW_STAGES = [
  {
    numeral: '01',
    title: 'Conversational Trip Blueprinting',
    subtitle: 'Natural Language to Structured Plan',
    body: 'Describe your destination, dates, origin city, and target budget. TripPilot structures a complete multi-day trip saved directly to your workspace.',
    icon: Route,
    previewTitle: 'Route Constraints Parsed',
    previewMeta: 'Origin, dates, travelers, and budget cap synced',
  },
  {
    numeral: '02',
    title: 'Day-by-Day Timeline & Reordering',
    subtitle: 'Full Schedule Control',
    body: 'Inspect morning-to-evening stops, adjust activity pacing, regenerate single days, or add custom local spots without losing trip context.',
    icon: Calendar,
    previewTitle: 'Day 02 · Historic Core & Waterfront',
    previewMeta: '3 curated stops · ~15 min transit corridors',
  },
  {
    numeral: '03',
    title: 'Interactive Maps & Distance Telemetry',
    subtitle: 'OpenStreetMap & Leaflet Routing',
    body: 'Visualize sequential daily pins, switch transport modes, and inspect distances between activities and nearby accommodation areas.',
    icon: MapPin,
    previewTitle: 'Coordinate Pins Resolved',
    previewMeta: 'Leaflet interactive layer + transit estimates',
  },
  {
    numeral: '04',
    title: 'Multi-Currency Budget & Group Sync',
    subtitle: 'Live Cost Breakdown',
    body: 'Track planned vs. actual spending by category, convert reference currencies, and collaborate with group members via @vani discussion.',
    icon: Wallet,
    previewTitle: 'Live FX Reference Active',
    previewMeta: 'Accommodation, dining, transit & activity split',
  },
];

const Home = () => {
  const [destinations, setDestinations] = useState(null);
  const [hasRankedDestinations, setHasRankedDestinations] = useState(false);

  const heroSectionRef = useRef(null);
  const heroBgRef = useRef(null);
  const heroCardsRef = useRef(null);
  const horizontalSectionRef = useRef(null);
  const horizontalTrackRef = useRef(null);

  useEffect(() => {
    let active = true;
    destinationService
      .getFeaturedDestinations(4)
      .then((response) => {
        if (!active) return;
        const ranked = response?.data?.destinations || [];
        if (ranked.length === 0) {
          setDestinations(FALLBACK_DESTINATIONS);
          return;
        }
        setDestinations(
          ranked.map((destination) => ({
            name: destination.name,
            detail: destination.shortDescription || destination.description,
            photo: destination.coverImage || destination.images?.[0] || '',
          }))
        );
        setHasRankedDestinations(true);
      })
      .catch(() => {
        if (active) setDestinations(FALLBACK_DESTINATIONS);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (heroSectionRef.current && heroBgRef.current) {
        gsap.to(heroBgRef.current, {
          y: 48,
          force3D: true,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      if (heroSectionRef.current && heroCardsRef.current) {
        gsap.to(heroCardsRef.current, {
          y: -18,
          force3D: true,
          ease: 'none',
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        if (!horizontalSectionRef.current || !horizontalTrackRef.current) return;
        gsap.fromTo(
          horizontalTrackRef.current,
          { x: 40 },
          {
            x: -140,
            force3D: true,
            ease: 'none',
            scrollTrigger: {
              trigger: horizontalSectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          }
        );
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <div className="bg-[#F7F8F5] text-[#202B38] dark:bg-[#0B141E] dark:text-slate-100">
      {/* 1. CINEMATIC HERO (#101D2C Navy + #16A6A1 Teal + #FF9F68 highlight) */}
      <section
        ref={heroSectionRef}
        className="relative min-h-[calc(100svh-4rem)] overflow-hidden hero-aurora-bg text-white flex items-center"
      >
        <div ref={heroBgRef} className="pointer-events-none absolute inset-x-0 -top-12 -bottom-12 will-change-transform">
          <img
            src={getProxiedImageUrl(HERO_BACKDROP_URL)}
            alt="Scenic highway toward distant mountain horizon"
            className="h-full w-full object-cover opacity-25"
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#101D2C]/70 via-[#101D2C]/55 to-[#101D2C]/92" />
        </div>

        <div className="page-shell relative z-10 grid gap-10 py-10 sm:py-14 lg:grid-cols-[.92fr_1.08fr] lg:items-center lg:gap-14 lg:py-16">
          <div className="max-w-xl space-y-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#16A6A1]/35 bg-[#16A6A1]/15 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#76D1CE]"
            >
              <span className="h-2 w-2 rounded-sm bg-[#FF9F68]" />
              <span>TripPilot India · Your AI Travel Copilot</span>
            </motion.div>

            <h1 className="font-display max-w-xl text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl lg:text-[3.75rem]">
              <TextReveal
                text="Explore India. Plan Smarter. Travel Better."
                highlightWord="India."
                highlightClass="text-[#16A6A1]"
                delay={60}
              />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-lg text-base leading-7 text-slate-300 sm:text-lg"
            >
              Plan multi-day journeys to any city, hill station, beach, village, or landmark across India. Get geographically grouped itineraries, real attraction photos, stay directories, nearby dining, and INR (₹) budgets.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-slate-200"
            >
              {[
                { icon: Route, label: 'Structured routes' },
                { icon: MapPin, label: 'Interactive maps' },
                { icon: Wallet, label: 'Budget tracking' },
              ].map(({ icon: Icon, label }) => (
                <span key={label} className="inline-flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#FF9F68]" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <MagneticButton>
                <Link
                  to="/plan-trip"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#16A6A1] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#101D2C]/40 transition-colors duration-200 hover:bg-[#128B87]"
                >
                  Open trip planner <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticButton>
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/20"
              >
                Browse destinations <ArrowUpRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </div>

          <div className="relative mx-auto w-full max-w-2xl">
            <div ref={heroCardsRef} className="relative z-10 mb-5 flex items-end justify-center gap-3 px-2 sm:justify-end sm:px-6 will-change-transform">
              {FEATURED_PHOTOS.map((item, index) => (
                <motion.div
                  key={item.name}
                  initial={{ opacity: 0, rotate: index === 0 ? -7 : index === 1 ? 0 : 7 }}
                  animate={{ opacity: 1, rotate: index === 0 ? -5 : index === 1 ? 1.5 : 5 }}
                  transition={{ duration: 0.55, delay: 0.15 + index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -6, rotate: 0, scale: 1.03, zIndex: 30 }}
                  className="w-[31%] max-w-44 cursor-pointer"
                >
                  <Link
                    to={`/plan-trip?destination=${encodeURIComponent(item.name)}`}
                    className="block overflow-hidden rounded-xl border border-white/80 bg-white p-1.5 shadow-card transition-shadow duration-200"
                  >
                    <div className="h-24 sm:h-28 overflow-hidden rounded-lg bg-slate-200">
                      <img
                        src={getProxiedImageUrl(item.photo)}
                        alt={`${item.name}, India`}
                        className="h-full w-full object-cover"
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                    <div className="px-1.5 pt-2 pb-1 text-center">
                      <span className="block font-display text-xs font-bold text-[#101D2C] sm:text-sm">{item.name}</span>
                      <span className="block text-[10px] font-medium text-[#16A6A1]">{item.tag}</span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>

            <div className="relative z-20 rounded-xl border border-[#E4E7EB] bg-white p-4 text-[#202B38] shadow-modal dark:border-slate-700 dark:bg-[#101D2C] dark:text-white sm:p-6">
              <TripPilotChat
                variant="landing"
                title="Start planning"
                className="max-w-none rounded-lg border-0 bg-transparent p-0 shadow-none dark:bg-transparent"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              {START_LINKS.map(({ label, detail, icon: Icon, to }) => (
                <Link
                  key={label}
                  to={to}
                  className="group rounded-xl border border-white/15 bg-[#101D2C]/85 p-3 text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#16A6A1]/60 hover:bg-[#162436] sm:p-4"
                >
                  <Icon className="h-4 w-4 text-[#16A6A1]" aria-hidden="true" />
                  <span className="mt-2 block font-display text-xs font-bold text-white sm:text-sm">{label}</span>
                  <span className="mt-1 hidden text-[11px] leading-4 text-slate-300 sm:block">{detail}</span>
                  <ArrowUpRight className="mt-2 h-3.5 w-3.5 text-[#788493] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FF9F68]" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE 3D TILT DESTINATION CARDS */}
      <section className="page-shell py-16 sm:py-24">
        <Reveal className="flex flex-col justify-between gap-4 border-b border-[#E4E7EB] pb-6 dark:border-slate-800 sm:flex-row sm:items-end">
          <div>
            <p className="section-kicker">Curated India Ideas</p>
            <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-[#101D2C] dark:text-white sm:text-4xl">
              {hasRankedDestinations ? 'Trending Indian destinations' : 'Popular India starting points'}
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#16A6A1] transition-colors hover:text-[#128B87]"
          >
            Explore India destinations <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {destinations === null
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[352px] rounded-xl border border-[#E4E7EB] bg-white overflow-hidden dark:border-slate-800 dark:bg-[#101D2C] animate-pulse"
                >
                  <div className="h-52 bg-[#EDF0F3] dark:bg-slate-800" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 w-3/4 rounded bg-[#EDF0F3] dark:bg-slate-800" />
                    <div className="h-3 w-full rounded bg-[#F7F8F5] dark:bg-slate-800" />
                    <div className="h-9 w-full rounded-lg bg-[#EDF0F3] dark:bg-slate-800 mt-4" />
                  </div>
                </div>
              ))
            : destinations.map((destination, index) => (
                <StaggerItem key={destination.name} index={index}>
                  <TiltCard className="h-full rounded-xl">
                    <article className="group flex h-[352px] flex-col overflow-hidden rounded-xl border border-[#E4E7EB] bg-white shadow-soft transition-shadow duration-300 hover:shadow-card dark:border-slate-800 dark:bg-[#101D2C]">
                      <ClipMaskReveal delay={index * 45}>
                        <div className="relative h-52 overflow-hidden bg-[#EDF0F3] dark:bg-slate-800">
                          <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-110">
                            <DestinationPhoto destination={destination.name} src={destination.photo} />
                          </div>
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101D2C]/85 via-[#101D2C]/20 to-transparent opacity-75 transition-opacity duration-300 group-hover:opacity-90" />

                          <div className="absolute left-3 bottom-3 right-3 flex items-end justify-between text-white">
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#16A6A1] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                                <MapPin className="h-3 w-3" aria-hidden="true" />
                                Featured
                              </span>
                              <h3 className="mt-1.5 font-display text-lg font-bold text-white">{destination.name}</h3>
                            </div>
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                              <ArrowUpRight className="h-4 w-4 text-[#FF9F68]" />
                            </span>
                          </div>
                        </div>
                      </ClipMaskReveal>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <p className="text-xs leading-5 text-[#788493] dark:text-slate-400 line-clamp-2">
                          {destination.detail}
                        </p>

                        <Link
                          to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D2C] px-3.5 py-2.5 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#16A6A1] dark:bg-[#16A6A1] dark:hover:bg-[#128B87]"
                        >
                          Plan this trip <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </article>
                  </TiltCard>
                </StaggerItem>
              ))}
        </div>
      </section>

      {/* 3. GPU-SMOOTH HORIZONTAL WORKFLOW SHOWCASE */}
      <section
        ref={horizontalSectionRef}
        className="overflow-hidden border-y border-white/10 bg-[#101D2C] py-16 text-white sm:py-20"
      >
        <div className="page-shell mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-2 rounded-md border border-[#16A6A1]/35 bg-[#16A6A1]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#76D1CE]">
              End-to-End Platform
            </span>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Four stages, one continuous workspace.
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#788493]">
            Scroll to glide through how TripPilot moves from natural-language planning to live route maps and currency-aware budgets.
          </p>
        </div>

        <div className="px-4 sm:px-6 lg:px-10">
          <div
            ref={horizontalTrackRef}
            className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory lg:overflow-visible lg:pb-0 lg:w-max scrollbar-none will-change-transform"
          >
            {WORKFLOW_STAGES.map(({ numeral, title, subtitle, body, icon: Icon, previewTitle, previewMeta }) => (
              <div
                key={numeral}
                className="w-[85vw] max-w-[380px] shrink-0 snap-start rounded-xl border border-white/10 bg-[#162436] p-6 flex flex-col justify-between gap-6 transition-colors duration-200 hover:border-[#16A6A1]/60"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#FF9F68]">STAGE {numeral}</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#16A6A1]/15 border border-[#16A6A1]/30 text-[#76D1CE]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#16A6A1]">{subtitle}</p>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-white">{title}</h3>
                    <p className="mt-2.5 text-sm leading-6 text-slate-300">{body}</p>
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#101D2C] p-4 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-white">
                    <span>{previewTitle}</span>
                    <span className="h-2 w-2 rounded-sm bg-[#16A6A1]" />
                  </div>
                  <p className="text-xs text-[#788493]">{previewMeta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. EDITORIAL CTA & WORKSPACE SUMMARY */}
      <section className="page-shell py-16 sm:py-24">
        <Reveal>
          <div className="rounded-xl border border-[#E4E7EB] bg-white p-8 shadow-card dark:border-slate-800 dark:bg-[#101D2C] sm:p-12">
            <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
              <div className="space-y-4">
                <span className="section-kicker">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Built for Real Trips
                </span>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#101D2C] dark:text-white sm:text-4xl">
                  From the first idea to the shared itinerary.
                </h2>
                <p className="max-w-lg text-sm leading-7 text-[#788493] dark:text-slate-300 sm:text-base">
                  Every trip connects to real OpenStreetMap routing, weather forecasts, currency exchange rates, and provider flight/stay search links without locking your schedule.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <MagneticButton>
                    <Link
                      to="/plan-trip"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#16A6A1] px-6 py-3 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#128B87]"
                    >
                      Start planning now <ArrowRight className="h-4 w-4" />
                    </Link>
                  </MagneticButton>
                  <Link
                    to="/explore"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E4E7EB] px-5 py-3 text-sm font-semibold text-[#202B38] transition-colors duration-200 hover:bg-[#F7F8F5] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    View destinations
                  </Link>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {[
                  { icon: Route, title: 'Shape the route', text: 'Arrange stops with distance and daily pacing in view.' },
                  { icon: MapPin, title: 'Inspect the map', text: 'Review pins and transit corridors on Leaflet.' },
                  { icon: Wallet, title: 'Track estimated spend', text: 'Convert totals across supported currencies.' },
                  { icon: Calendar, title: 'Collaborate together', text: 'Share read-only links or ask @vani in group chat.' },
                ].map(({ icon: Icon, title, text }, idx) => (
                  <StaggerItem key={title} index={idx}>
                    <div className="h-full rounded-xl border border-[#E4E7EB] bg-[#F7F8F5] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#16A6A1]/50 dark:border-slate-800 dark:bg-slate-900/60">
                      <Icon className="h-4 w-4 text-[#16A6A1]" aria-hidden="true" />
                      <h3 className="mt-3 font-display text-sm font-bold text-[#101D2C] dark:text-white">{title}</h3>
                      <p className="mt-1 text-xs leading-5 text-[#788493] dark:text-slate-400">{text}</p>
                    </div>
                  </StaggerItem>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;
