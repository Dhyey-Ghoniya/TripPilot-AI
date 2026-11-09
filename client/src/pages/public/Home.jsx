import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Hotel, MapPin, Plane, Route, Wallet } from 'lucide-react';
import TripPilotChat from '../../components/chat/TripPilotChat';
import { getG8TripDestinationPhoto } from '../../utils/g8TripDestinationPhotos';
import DestinationPhoto from '../../components/common/DestinationPhoto';
import destinationService from '../../services/destinationService';

const FEATURED_PHOTOS = ['Japan', 'Rome', 'Phuket'];
const commonsFile = (filename) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=900`;
const DESTINATIONS = [
  { name: 'Japan', detail: 'City neighbourhoods and rail journeys', photo: getG8TripDestinationPhoto('Japan') },
  { name: 'Ladakh', detail: 'High roads and mountain villages', photo: commonsFile('Ladakh landscape near Leh.jpg') },
  { name: 'Amalfi Coast', detail: 'Coastal towns and ferry routes', photo: commonsFile('Amalfi Coast, Italy.jpg') },
  { name: 'Bali', detail: 'Temples, rice terraces and beaches', photo: commonsFile('Tegallalang Rice Terraces Bali.jpg') },
];
const START_LINKS = [
  { label: 'Search flights', detail: 'Open provider searches for your route', icon: Plane, to: '/flights' },
  { label: 'Find a stay', detail: 'Search by dates and guests', icon: Hotel, to: '/hotels' },
  { label: 'Explore places', detail: 'Browse destinations and ideas', icon: MapPin, to: '/explore' },
];

const Home = () => {
  const [destinations, setDestinations] = useState(DESTINATIONS);
  const [hasRankedDestinations, setHasRankedDestinations] = useState(false);

  useEffect(() => {
    let active = true;
    destinationService.getFeaturedDestinations(4)
      .then((response) => {
        const ranked = response?.data?.destinations || [];
        if (!active || ranked.length === 0) return;
        setDestinations(ranked.map((destination) => ({
          name: destination.name,
          detail: destination.shortDescription || destination.description,
          photo: destination.coverImage || destination.images?.[0] || '',
        })));
        setHasRankedDestinations(true);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-[#fff8f2] text-[#382139] dark:bg-slate-950 dark:text-white">
      <section className="overflow-hidden border-b border-[#f0dfd8] dark:border-slate-800">
        <div className="page-shell grid gap-12 py-12 sm:py-16 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-16 lg:py-20">
          <div className="max-w-xl">
            <p className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-[#d93e83]"><span className="h-2 w-2 rounded-full bg-[#ed4c98]" /> Trip planning, in one place</p>
            <h1 className="max-w-lg font-sans text-5xl font-extrabold leading-[1.03] tracking-[-.055em] text-[#382139] dark:text-white sm:text-6xl lg:text-[4.4rem]">Turn a trip idea into a <span className="text-[#ed4c98]">day-by-day plan.</span></h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-[#705e6e] dark:text-slate-300 sm:text-lg">Share your destination, dates, travel style, and budget. TripPilot builds an itinerary you can review and edit.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold text-[#594252] dark:text-slate-200">
              {[{ icon: Route, label: 'Routes' }, { icon: MapPin, label: 'Daily plans' }, { icon: Wallet, label: 'Budgets' }].map(({ icon: Icon, label }) => <span key={label} className="inline-flex items-center gap-2"><Icon className="h-4 w-4 text-[#d93e83]" />{label}</span>)}
            </div>
            <Link to="/explore" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#c53376] transition-colors hover:text-[#8f2456]">Browse destinations <ArrowRight className="h-4 w-4" /></Link>
          </div>

          <div className="relative mx-auto w-full max-w-2xl">
            <div className="relative z-10 mb-6 flex items-end justify-center gap-3 px-8 sm:justify-end sm:px-14">
              {FEATURED_PHOTOS.map((destination, index) => <figure key={destination} className={`travel-photo-card relative w-[31%] max-w-44 overflow-hidden rounded-xl border-4 border-white bg-white shadow-[0_16px_40px_rgba(56,33,57,.16)] ${index === 0 ? '-rotate-6' : index === 1 ? 'rotate-2' : 'rotate-6'}`}><img src={getG8TripDestinationPhoto(destination)} alt={`${destination} travel`} className="h-24 w-full object-cover sm:h-32" loading="lazy" /><figcaption className="px-2 py-2 text-center text-xs font-bold text-[#594252] sm:text-sm">{destination}</figcaption></figure>)}
            </div>
            <div className="relative z-20 rounded-2xl border border-[#f0dfd8] bg-white p-4 shadow-[0_22px_70px_rgba(56,33,57,.12)] dark:border-slate-700 dark:bg-slate-900 sm:p-6">
              <TripPilotChat variant="landing" title="Start planning" className="max-w-none rounded-xl border-0 bg-transparent p-0 shadow-none dark:bg-transparent" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {START_LINKS.map(({ label, detail, icon: Icon, to }) => <Link key={label} to={to} className="group rounded-xl border border-[#f0dfd8] bg-white p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[#ed4c98]/60 hover:shadow-md dark:border-slate-700 dark:bg-slate-900 sm:p-4"><Icon className="h-4 w-4 text-[#d93e83]" /><span className="mt-2 block text-xs font-bold text-[#382139] dark:text-white sm:text-sm">{label}</span><span className="mt-1 hidden text-[11px] leading-4 text-[#806e7d] dark:text-slate-400 sm:block">{detail}</span><ArrowUpRight className="mt-2 h-3.5 w-3.5 text-[#a995a6] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>)}
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell py-14 sm:py-20">
        <div className="flex flex-col justify-between gap-5 border-b border-[#ead8e2] pb-6 dark:border-slate-800 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#d93e83]">A starting point</p><h2 className="mt-3 max-w-2xl text-3xl font-extrabold tracking-[-.04em] text-[#382139] dark:text-white sm:text-4xl">{hasRankedDestinations ? 'Trending destinations' : 'Popular picks'}</h2></div>
          <Link to="/explore" className="inline-flex items-center gap-2 text-sm font-bold text-[#c53376] hover:text-[#8f2456]">Explore all destinations <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map((destination) => <article key={destination.name} className="group overflow-hidden rounded-xl border border-[#ead8e2] bg-white shadow-[0_8px_24px_rgba(56,33,57,.06)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(56,33,57,.12)] dark:border-slate-700 dark:bg-slate-900"><div className="relative h-44 overflow-hidden bg-[#f7e8ee]"><DestinationPhoto destination={destination.name} src={destination.photo} /><div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/95 text-[#c53376] shadow-sm"><MapPin className="h-4 w-4" /></div></div><div className="p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-sans text-lg font-bold text-[#382139] dark:text-white">{destination.name}</h3><p className="mt-1 text-xs leading-5 text-[#806e7d] dark:text-slate-400">{destination.detail}</p></div><ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#a995a6] transition-colors group-hover:text-[#d93e83]" /></div><Link to={`/plan-trip?destination=${encodeURIComponent(destination.name)}`} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#3d2440] px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#5b315e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ed4c98]">Plan this trip <ArrowRight className="h-3.5 w-3.5" /></Link></div></article>)}
        </div>
      </section>

      <section className="border-y border-[#f0dfd8] bg-[#fff0f5] dark:border-slate-800 dark:bg-slate-900/70">
        <div className="page-shell grid gap-8 py-14 sm:py-16 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#d93e83]">Keep the trip together</p><h2 className="mt-3 max-w-md text-3xl font-extrabold tracking-[-.04em] text-[#382139] dark:text-white sm:text-4xl">From the first idea to the saved itinerary.</h2><p className="mt-4 max-w-md text-sm leading-6 text-[#705e6e] dark:text-slate-300">Refine the route as you go, then keep maps, day plans, stays, and estimated costs in the same trip workspace.</p><Link to="/plan-trip" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#3d2440] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#5b315e]">Open the trip planner <ArrowRight className="h-4 w-4" /></Link></div>
          <div className="grid gap-3 sm:grid-cols-3">{[{ icon: Route, title: 'Shape the route', text: 'Arrange stops with distance and daily pacing in view.' }, { icon: MapPin, title: 'Review each day', text: 'Keep places and travel details beside the itinerary.' }, { icon: Wallet, title: 'Track estimated spend', text: 'See budget estimates as the plan changes.' }].map(({ icon: Icon, title, text }) => <div key={title} className="min-h-44 rounded-xl border border-[#ead8e2] bg-white p-5 dark:border-slate-700 dark:bg-slate-900"><Icon className="h-5 w-5 text-[#d93e83]" /><h3 className="mt-7 text-base font-bold text-[#382139] dark:text-white">{title}</h3><p className="mt-2 text-xs leading-5 text-[#806e7d] dark:text-slate-400">{text}</p></div>)}</div>
        </div>
      </section>
    </div>
  );
};

export default Home;
