import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Compass,
  Hotel,
  IndianRupee,
  MapPin,
  MessageSquare,
  Plane,
  Route,
  Search,
  Sparkles,
  Users,
  ChevronDown,
  HelpCircle,
  Handshake,
} from 'lucide-react';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import destinationService from '../../services/destinationService';
import { Reveal, StaggerItem, TextReveal } from '../../components/common/MotionPrimitives';
import DestinationTicker from '../../components/common/DestinationTicker';
import CountUp from '../../components/common/CountUp';

const FALLBACK_DESTINATIONS = [
  {
    name: 'Ziro Valley',
    state: 'Arunachal Pradesh',
    slug: 'ziro-valley',
    category: 'Hidden Valley',
    filterTags: ['mountains', 'villages'],
    season: 'Best: Oct - Apr',
    tagline: 'Emerald pine hills, bamboo-framed Apatani villages, and cool misty mornings far from crowded circuits.',
    coverImage: '/images/stitch/dest_ziro_valley.jpg',
  },
  {
    name: 'Gokarna Coast',
    state: 'Karnataka',
    slug: 'gokarna',
    category: 'Coastal Trail',
    filterTags: ['beaches'],
    season: 'Best: Nov - Mar',
    tagline: 'Quiet crescent coves linked by scenic headland footpaths, temple lanes, and cliffside cafes.',
    coverImage: '/images/stitch/dest_gokarna_coast.jpg',
  },
  {
    name: 'Hampi',
    state: 'Karnataka',
    slug: 'hampi',
    category: 'Heritage',
    filterTags: ['heritage'],
    season: 'Best: Oct - Feb',
    tagline: 'Granite boulder ridges surrounding Vijayanagara stone mandapas and riverside coracle crossings.',
    coverImage: '/images/stitch/dest_hampi_heritage.jpg',
  },
  {
    name: 'Mawlynnong',
    state: 'Meghalaya',
    slug: 'mawlynnong',
    category: 'Forest Village',
    filterTags: ['villages', 'mountains'],
    season: 'Best: Oct - May',
    tagline: 'Centuries-old living root bridges, misty limestone canyons, and clear emerald forest streams.',
    coverImage: '/images/stitch/dest_mawlynnong_meghalaya.jpg',
  },
  {
    name: 'Havelock Island',
    state: 'Andaman & Nicobar',
    slug: 'havelock-island',
    category: 'Island',
    filterTags: ['beaches'],
    season: 'Best: Nov - Apr',
    tagline: 'Coral-fringed lagoons, quiet rainforest trails, and unhurried sunsets along Radhanagar shore.',
    coverImage: '/images/stitch/dest_havelock_andaman.jpg',
  },
  {
    name: 'Munnar & Kolukkumalai',
    state: 'Kerala',
    slug: 'munnar',
    category: 'Highlands',
    filterTags: ['mountains', 'villages'],
    season: 'Best: Sep - Mar',
    tagline: 'Misty Western Ghats tea estates, high-altitude shola forests, and boutique estate bungalows.',
    coverImage: '/images/stitch/dest_munnar_tea.jpg',
  },
];

const QUERY_CHIPS = [
  {
    key: 'goa',
    label: 'Plan a 7-day trip from Ahmedabad to Goa',
    query: 'Plan a 7-day trip from Ahmedabad to Goa for 2 people under ₹40,000',
    preview: {
      title: 'Ahmedabad to Goa Coastal Route',
      meta: '7 Days - Est. ₹38,400 for 2',
      summary:
        'Overnight train to Madgaon, 3 nights in quiet South Goa coves (Agonda & Palolem), and 3 nights in Fontainhas & Anjuna with heritage stays and Konkani dining.',
      tags: ['Route Clustered', 'Hotels & Dining Matched'],
    },
  },
  {
    key: 'himachal',
    label: 'Explore hidden places in Himachal Pradesh',
    query: 'Plan a 5-day trip from Surat to Tirthan Valley, Himachal Pradesh',
    preview: {
      title: 'Hidden Himachal: Tirthan, Jibhi & Jalori Pass',
      meta: '5 Days - Est. ₹28,900',
      summary:
        'Riverside cedar homestays in Tirthan Valley, Serolsar Lake pine hike, and quiet Himalayan village stops away from crowded circuits.',
      tags: ['Offbeat Route', 'Mountain Stays'],
    },
  },
  {
    key: 'uttarakhand',
    label: 'Plan a peaceful weekend in Uttarakhand',
    query: 'Plan a peaceful 3-day trip to Chopta and Binsar in Uttarakhand',
    preview: {
      title: 'Peaceful Uttarakhand: Chopta & Binsar',
      meta: '3 Days - Est. ₹16,200',
      summary:
        'Oak forest trails, Himalayan sunrise ridges, and slow regional Kumaoni meals balanced around realistic hill driving times.',
      tags: ['Short Escape', 'Scenic Trails'],
    },
  },
  {
    key: 'kerala',
    label: 'Create a budget-friendly Kerala trip',
    query: 'Plan a 6-day Kerala trip covering Kochi, Munnar, and Alleppey under ₹25,000',
    preview: {
      title: 'Budget-Friendly Kerala: Kochi, Munnar & Alleppey',
      meta: '6 Days - Est. ₹24,500',
      summary:
        'Heritage walks in Fort Kochi, scenic KSRTC hill route to Munnar tea estates, and a sunrise shikara cruise on Vembanad Lake.',
      tags: ['INR Budget Fit', 'Backwaters & Hills'],
    },
  },
];

const FILTER_CHIPS = [
  { id: 'all', label: 'All India' },
  { id: 'mountains', label: 'Mountains & Valleys' },
  { id: 'beaches', label: 'Beaches & Islands' },
  { id: 'heritage', label: 'Heritage & Towns' },
  { id: 'villages', label: 'Hidden Villages & Forests' },
];

const STEPS = [
  {
    icon: MessageSquare,
    step: '01',
    title: 'Conversational Planning',
    body: 'Describe your Indian origin city, INR budget, pace, and interests naturally, without filling endless forms.',
  },
  {
    icon: Hotel,
    step: '02',
    title: 'Verified Stays & Local Dining',
    body: 'Real property photos from OpenStreetMap, Wikimedia, and Google Places matched directly to your daily zones.',
  },
  {
    icon: Route,
    step: '03',
    title: 'Interactive Day-Wise Timeline',
    body: 'Morning, afternoon, and evening stops grouped geographically with transit estimates and an interactive route map.',
  },
];

const TOOLS = [
  { to: '/flights', icon: Plane, title: 'Domestic Flights', caption: 'Compare Indian air corridors' },
  { to: '/hotels', icon: Hotel, title: 'India Stays', caption: 'Browse hotels & homestays' },
  { to: '/explore/attractions', icon: MapPin, title: 'Attractions Explorer', caption: 'Discover places across India' },
];

const COLLECTIONS = [
  {
    id: 'weekend',
    tag: 'Weekend escapes',
    title: 'Two to three days, close to home',
    body: 'Quiet hill towns and heritage stops that fit a long weekend, with hill driving times and rest breaks in the plan.',
    image: '/images/stitch/float_spiti_valley.jpg',
    alt: 'Key Monastery on a hillside in Spiti Valley, Himachal Pradesh',
    prompt: 'Plan a 3-day weekend trip to Chopta and Binsar in Uttarakhand',
  },
  {
    id: 'hidden',
    tag: 'Hidden gems',
    title: 'Places beyond the usual circuit',
    body: 'Far valleys, forest villages and small towns with real place photos and slow, local days.',
    image: '/images/stitch/dest_ziro_valley.jpg',
    alt: 'Pine hills and fields in Ziro Valley, Arunachal Pradesh',
    prompt: 'Plan a 7-day trip to Ziro Valley and Mawlynnong',
  },
  {
    id: 'coast',
    tag: 'Beaches and islands',
    title: 'Coastlines with room to breathe',
    body: 'Quiet coves, coral water and clifftop walks, matched with stays near the shore.',
    image: '/images/stitch/dest_havelock_andaman.jpg',
    alt: 'Clear water and beach at Havelock Island, Andaman',
    prompt: 'Plan a 5-day beach trip to Gokarna and Havelock Island',
  },
  {
    id: 'culture',
    tag: 'Heritage and food trails',
    title: 'Stone stories and local kitchens',
    body: 'Temple towns, old quarters and regional food, grouped by area so you walk more and travel less.',
    image: '/images/stitch/dest_hampi_heritage.jpg',
    alt: 'Ancient stone temples and boulders at Hampi, Karnataka',
    prompt: 'Plan a 4-day heritage and food trip to Hampi',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Is TripPilot only for India?',
    a: 'Yes. Every trip, stay, transport option and activity is for destinations inside India. The planner will not create trips outside India.',
  },
  {
    q: 'How do group trips work?',
    a: 'Set the group size, create the plan, then open the Group tab and share the invite link. Each member joins with a free account and sees the same flights, stays, activities and budget.',
  },
  {
    q: 'Are the prices live?',
    a: 'No. Flight, stay and transport prices are plan estimates for budgeting. Check current fares and availability with the provider before you pay.',
  },
  {
    q: 'Can TripPilot book flights or hotels for me?',
    a: 'No. TripPilot gives you estimates and provider links. You complete the booking on the provider site, then save the booking reference in the Trip Prep tab.',
  },
  {
    q: 'Can I change the plan after it is made?',
    a: 'Yes. Ask the AI Copilot in the same trip chat to change the destination, dates, group size, budget or activities. It updates the same trip.',
  },
  {
    q: 'Can someone view the plan without an account?',
    a: 'Yes. The trip owner can turn on the read-only link in the Group tab. Anyone with that link can view the full plan, but cannot edit it.',
  },
];

const Home = () => {
  const navigate = useNavigate();

  const [openFaq, setOpenFaq] = useState(0);
  const [promptValue, setPromptValue] = useState('');
  const [previewState, setPreviewState] = useState(null); // null | 'typing' | previewObj
  const [destinations, setDestinations] = useState(FALLBACK_DESTINATIONS);
  const [activeFilter, setActiveFilter] = useState('all');
  const [discoverySearch, setDiscoverySearch] = useState('');

  useEffect(() => {
    let active = true;
    destinationService
      .getFeaturedDestinations(6)
      .then((res) => {
        if (!active) return;
        const list = res?.data?.destinations || [];
        if (list.length > 0) {
          setDestinations(
            list.map((d) => {
              const cats = (d.categories || []).map((c) => c.toLowerCase());
              const tags = [];
              if (cats.some((c) => /mountain|hill|adventure|snow/.test(c))) tags.push('mountains');
              if (cats.some((c) => /beach|island|coast/.test(c))) tags.push('beaches');
              if (cats.some((c) => /herit|hist|cult|relig/.test(c))) tags.push('heritage');
              if (cats.some((c) => /nature|wild|village|forest|offbeat/.test(c))) tags.push('villages');
              if (tags.length === 0) tags.push('heritage');
              return {
                name: d.name,
                state: d.state || 'India',
                slug: d.slug || d._id,
                category: (d.categories && d.categories[0]) || 'India',
                filterTags: tags,
                season: d.bestTimeToVisit?.season || 'Year-round route',
                tagline: d.shortDescription || d.tagline || d.description,
                coverImage: d.coverImage || d.images?.[0] || '/images/stitch/dest_hampi_heritage.jpg',
              };
            })
          );
        }
      })
      .catch(() => {
        // Keep editorial fallback showcase cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectChip = (chip) => {
    setPromptValue(chip.query);
    setPreviewState('typing');
    window.setTimeout(() => {
      setPreviewState({ ...chip.preview, query: chip.query });
    }, 350);
  };

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    const cleaned = promptValue.trim() || QUERY_CHIPS[0].query;
    navigate(`/plan-trip?prompt=${encodeURIComponent(cleaned)}`);
  };

  const filteredDestinations = useMemo(() => {
    const q = discoverySearch.trim().toLowerCase();
    return destinations.filter((d) => {
      const catOk = activeFilter === 'all' || (d.filterTags || []).includes(activeFilter);
      const qOk =
        !q ||
        d.name.toLowerCase().includes(q) ||
        (d.state || '').toLowerCase().includes(q) ||
        (d.tagline || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [destinations, activeFilter, discoverySearch]);

  const showCustomBanner = discoverySearch.trim().length >= 2 && filteredDestinations.length === 0;

  return (
    <div className="bg-[#F6F1E8] dark:bg-[#171613] text-[#24231F] dark:text-[#F3EEE3]">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-editorial-grid opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#B85C3B]/15 blur-3xl dark:bg-[#B85C3B]/25 animate-drift"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute top-24 right-0 h-80 w-80 rounded-full bg-[#747653]/15 blur-3xl dark:bg-[#747653]/15 animate-drift-slow"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-[#D47A45]/10 blur-3xl animate-drift-slow"
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Editorial Headline + Conversational AI Planner */}
            <div className="lg:col-span-7 flex flex-col gap-7">
              <div className="flex flex-col gap-4">
                <Reveal y={10} duration={0.4}>
                  <div className="inline-flex items-center gap-2 self-start rounded-md bg-white/80 dark:bg-[#25231E]/80 backdrop-blur px-3 py-1.5 border border-[#B85C3B]/20 dark:border-[#E8A87C]/20 shadow-soft">
                    <Compass className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                    <span className="text-xs font-semibold tracking-wide text-[#24231F] dark:text-[#D7F5F0]">
                      India travel copilot
                    </span>
                  </div>
                </Reveal>

                <h1 className="font-display text-[34px] leading-[1.08] sm:text-5xl lg:text-[58px] lg:leading-[1.04] font-semibold tracking-[-0.02em] text-[#24231F] dark:text-[#F3EEE3] text-balance">
                  <TextReveal
                    text="India is waiting. Let's find your way."
                    highlightWord="your way."
                    highlightClass="text-gradient-teal"
                  />
                </h1>

                <Reveal delay={120} y={14}>
                  <p className="text-base sm:text-lg text-[#6B6257] dark:text-[#C4BCAF] max-w-prose leading-relaxed">
                    Discover remarkable places, plan thoughtful journeys and make every trip easier with your AI travel companion. Describe your group, dates, and budget. TripPilot builds one shared India plan with flights, stays, activities, and costs in INR.
                  </p>
                </Reveal>
              </div>

              {/* Conversational AI Trip-Planning Box */}
              <Reveal delay={180} y={18}>
                <div className="animated-border group relative rounded-2xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-4 sm:p-6 shadow-card transition-shadow duration-300 focus-within:shadow-glow">
                  <form onSubmit={handleHeroSubmit} className="flex flex-col gap-4">
                    <label htmlFor="hero-trip-prompt" className="sr-only">
                      Describe your India travel plans
                    </label>
                    <div className="flex items-start gap-3">
                      <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F6E7DD] dark:bg-[#B85C3B]/25 text-[#B85C3B] dark:text-[#E8A87C]">
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <textarea
                        id="hero-trip-prompt"
                        rows={2}
                        value={promptValue}
                        onChange={(e) => setPromptValue(e.target.value)}
                        placeholder="Where in India would you like to go? e.g. Plan a 7-day trip from Ahmedabad to Goa for 2 under ₹40,000..."
                        className="w-full resize-none border-0 bg-transparent p-0 pt-1.5 text-base text-[#24231F] dark:text-[#F3EEE3] placeholder-[#8A8173] dark:placeholder-[#9A9184] focus:outline-none focus:ring-0"
                      />
                    </div>

                    <div className="pt-3 border-t border-[#DED3C2] dark:border-[#3A362F] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EFE8DA] dark:bg-[#2E2B25] px-2.5 py-1 text-xs font-medium text-[#6B6257] dark:text-[#C4BCAF]">
                          <Plane className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                          <span>Any Indian origin</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EFE8DA] dark:bg-[#2E2B25] px-2.5 py-1 text-xs font-medium text-[#6B6257] dark:text-[#C4BCAF]">
                          <Calendar className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                          <span>Flexible dates</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EFE8DA] dark:bg-[#2E2B25] px-2.5 py-1 text-xs font-medium text-[#6B6257] dark:text-[#C4BCAF]">
                          <IndianRupee className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                          <span>INR budget-aware</span>
                        </span>
                      </div>

                      <button
                        type="submit"
                        className="group/cta inline-flex items-center justify-center gap-2 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-px hover:shadow-card active:scale-[0.98]"
                      >
                        <Route className="w-4 h-4" aria-hidden="true" />
                        <span>Plan with AI</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" aria-hidden="true" />
                      </button>
                    </div>
                  </form>

                  {/* Example Query Chips */}
                  <div className="flex flex-col gap-2 pt-4">
                    <span className="text-[11px] font-semibold text-[#8A8173] dark:text-[#9A9184] uppercase tracking-[0.12em]">
                      Try asking
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {QUERY_CHIPS.map((chip) => (
                        <button
                          key={chip.key}
                          type="button"
                          onClick={() => handleSelectChip(chip)}
                          className="inline-flex items-center rounded-lg border border-[#DED3C2] dark:border-[#443F37] bg-[#F6F1E8] dark:bg-[#2E2B25] px-3 py-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:border-[#B85C3B]/60 hover:bg-[#F6E7DD] dark:hover:bg-[#B85C3B]/25 hover:text-[#24231F] dark:hover:text-[#F2D3BC] transition-all duration-200 hover:-translate-y-px text-left"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Interactive Typing & Live Preview */}
                  <AnimatePresence mode="wait">
                    {previewState && (
                      <motion.div
                        key={previewState === 'typing' ? 'typing' : previewState.title}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="mt-4 pt-3 border-t border-[#DED3C2] dark:border-[#3A362F]"
                      >
                        {previewState === 'typing' ? (
                          <div className="flex items-center gap-2.5 py-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                            <div className="w-7 h-7 rounded-lg bg-[#B85C3B] text-white flex items-center justify-center">
                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            </div>
                            <span>Structuring Indian route, stays, and local dining...</span>
                            <span className="ml-1 flex items-center gap-1" aria-hidden="true">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#B85C3B] animate-pulse-soft" />
                              <span className="h-1.5 w-1.5 rounded-full bg-[#B85C3B] animate-pulse-soft animation-delay-200" />
                              <span className="h-1.5 w-1.5 rounded-full bg-[#B85C3B] animate-pulse-soft animation-delay-300" />
                            </span>
                          </div>
                        ) : (
                          <div className="rounded-lg bg-[#F6F1E8] dark:bg-[#1F1D19] border border-[#DED3C2] dark:border-[#3A362F] p-4 flex flex-col gap-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                                {previewState.title}
                              </h3>
                              <span className="font-mono text-xs font-medium text-[#8A4A2F] dark:text-[#E8A87C] bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] rounded-md px-2.5 py-1">
                                {previewState.meta}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
                              {previewState.summary}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap gap-1.5">
                                {previewState.tags.map((t) => (
                                  <span
                                    key={t}
                                    className="text-[11px] font-medium text-[#6B6257] dark:text-[#C4BCAF] bg-white dark:bg-[#25231E] rounded-md px-2.5 py-1 border border-[#DED3C2] dark:border-[#3A362F]"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                              <Link
                                to={`/plan-trip?prompt=${encodeURIComponent(previewState.query)}`}
                                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C] hover:text-[#24231F] dark:hover:text-white"
                              >
                                <span>Generate full itinerary</span>
                                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>

              <Reveal delay={260} y={12}>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#6B6257] dark:text-[#C4BCAF]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#747653] animate-pulse-soft" aria-hidden="true" />
                    All <CountUp to={28} className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]" /> states and <CountUp to={8} className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]" /> union territories
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D47A45]" aria-hidden="true" />
                    Real place photos and provider links
                  </span>
                </div>
              </Reveal>
            </div>

            {/* Right Column: Layered Hero Visual + Floating Destination Cards */}
            <div className="lg:col-span-5">
              <Reveal delay={150} y={20} duration={0.6}>
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-2 rounded-[28px] border border-[#B85C3B]/15 dark:border-[#E8A87C]/10 -rotate-2"
                  />
                  <div className="shine-sweep rounded-2xl overflow-hidden border border-[#DED3C2] dark:border-[#3A362F] bg-[#E8DDCC] dark:bg-[#2E2B25] shadow-card aspect-[4/5] relative group">
                    <img
                      src="/images/stitch/hero_udaipur_palace.jpg"
                      alt="Golden hour over Lake Pichola and sandstone palaces in Udaipur, Rajasthan"
                      className="w-full h-full object-cover animate-kenburns transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-5 pt-16 bg-gradient-to-t from-[#24231F]/95 via-[#24231F]/60 to-transparent text-white">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-wider text-[#E8A87C]">Featured Route</p>
                          <p className="font-headline text-lg font-semibold text-white">Udaipur &amp; Mewar Lakes</p>
                        </div>
                        <Link
                          to="/plan-trip?destination=Udaipur"
                          className="font-mono text-xs font-semibold bg-white text-[#24231F] rounded-lg px-3 py-1.5 hover:bg-[#F6E7DD] transition-all duration-200 hover:-translate-y-px shrink-0"
                        >
                          4 Days - ₹24,500
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Floating Card 1 */}
                  <Link
                    to="/plan-trip?destination=Spiti+Valley"
                    className="hidden sm:flex items-center gap-3 rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-2.5 pr-4 shadow-card absolute -left-6 top-10 max-w-xs hover:-translate-y-1 hover:shadow-glow transition-all duration-300 animate-fadeUp"
                    style={{ animationDelay: '250ms' }}
                  >
                    <img
                      src="/images/stitch/float_spiti_valley.jpg"
                      alt="Key Monastery in Spiti Valley, Himachal Pradesh"
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex flex-col">
                      <span className="font-headline text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">Spiti Valley</span>
                      <span className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Himachal - High-altitude route</span>
                    </div>
                  </Link>

                  {/* Floating Card 2 */}
                  <Link
                    to="/plan-trip?destination=Alleppey"
                    className="hidden sm:flex items-center gap-3 rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-2.5 pr-4 shadow-card absolute -right-5 bottom-28 max-w-xs hover:-translate-y-1 hover:shadow-glow transition-all duration-300 animate-fadeUp"
                    style={{ animationDelay: '420ms' }}
                  >
                    <img
                      src="/images/stitch/float_kerala_backwaters.jpg"
                      alt="Traditional wooden boat on Kerala backwaters at sunrise"
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex flex-col">
                      <span className="font-headline text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">Alleppey Backwaters</span>
                      <span className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Kerala - Slow houseboat stay</span>
                    </div>
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* MOVING DESTINATION STRIP */}
      <DestinationTicker />

      {/* EXPLORE INDIA SECTION */}
      <section className="bg-[#EFE8DA] dark:bg-[#1F1D19] border-b border-[#DED3C2] dark:border-[#3A362F] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-9">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <Reveal className="lg:col-span-6 flex flex-col gap-2.5" y={14}>
              <span className="section-kicker self-start">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                All of India, open to explore
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
                Trending destinations and popular picks across India.
              </h2>
              <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] max-w-prose">
                TripPilot AI is never limited to a fixed list of cities. Search any town, island, waterfall, or hamlet anywhere in India.
              </p>
            </Reveal>

            <Reveal className="lg:col-span-6 flex flex-col gap-1.5" delay={100} y={14}>
              <label htmlFor="india-search-input" className="text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                Unrestricted India Discovery
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = discoverySearch.trim();
                  navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
                }}
                className="relative flex items-center group"
              >
                <Search className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C] absolute left-4 pointer-events-none" aria-hidden="true" />
                <input
                  id="india-search-input"
                  type="search"
                  value={discoverySearch}
                  onChange={(e) => setDiscoverySearch(e.target.value)}
                  placeholder="Search any place in India (e.g. Ziro Valley, Tirthan, Gokarna)..."
                  className="w-full rounded-xl border border-[#DED3C2] dark:border-[#443F37] bg-white dark:bg-[#25231E] pl-11 pr-28 py-3.5 text-sm text-[#24231F] dark:text-[#F3EEE3] placeholder-[#8A8173] shadow-soft transition-all duration-200 focus:border-[#B85C3B] focus:ring-2 focus:ring-[#B85C3B]/25 focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-2 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] px-4 py-1.5 text-xs font-semibold transition-colors duration-200"
                >
                  Explore
                </button>
              </form>
            </Reveal>
          </div>

          {/* Category Filter Chips */}
          <Reveal y={10} delay={120}>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter destinations by terrain">
              {FILTER_CHIPS.map((chip) => {
                const active = activeFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(chip.id)}
                    className={`relative rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 ${active
                      ? 'bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] shadow-soft'
                      : 'bg-white dark:bg-[#25231E] text-[#24231F] dark:text-[#F3EEE3] border border-[#DED3C2] dark:border-[#443F37] hover:border-[#B85C3B]/60 hover:-translate-y-px'
                      }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Custom Dynamic Search Banner */}
          {showCustomBanner && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-xl bg-white dark:bg-[#25231E] border border-[#B85C3B]/50 p-5 flex flex-wrap items-center justify-between gap-4 shadow-soft"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#F6E7DD] dark:bg-[#B85C3B]/25 text-[#B85C3B] dark:text-[#E8A87C] flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                    Explore &quot;{discoverySearch.trim()}&quot; with TripPilot AI
                  </h3>
                  <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                    TripPilot will dynamically resolve coordinates, nearby attractions, stays, and transit in India.
                  </p>
                </div>
              </div>
              <Link
                to={`/plan-trip?destination=${encodeURIComponent(discoverySearch.trim())}`}
                className="rounded-lg bg-[#B85C3B] hover:bg-[#24231F] text-white px-5 py-2 text-xs font-semibold transition-colors duration-200"
              >
                Plan trip with AI
              </Link>
            </motion.div>
          )}

          {/* Destination Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredDestinations.map((dest, index) => (
              <StaggerItem key={dest.name} index={index} className="h-full">
                <article className="group rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] overflow-hidden shadow-soft transition-all duration-300 hover:shadow-card hover:-translate-y-1 hover:border-[#B85C3B]/35 dark:hover:border-[#E8A87C]/30 flex flex-col h-full">
                  <div className="aspect-[4/3] overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25] relative">
                    <img
                      src={dest.coverImage.startsWith('/') ? dest.coverImage : getProxiedImageUrl(dest.coverImage)}
                      alt={dest.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#24231F]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" aria-hidden="true" />
                    <span className="absolute top-3 left-3 rounded-md bg-white/95 dark:bg-[#25231E]/95 backdrop-blur text-[#8A4A2F] dark:text-[#E8A87C] px-2.5 py-1 text-[11px] font-semibold border border-[#DED3C2] dark:border-[#443F37]">
                      {dest.category}
                    </span>
                    <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-md bg-white/95 dark:bg-[#25231E]/95 border border-[#DED3C2] dark:border-[#443F37] text-[#B85C3B] dark:text-[#E8A87C] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3] group-hover:text-[#B85C3B] dark:group-hover:text-[#E8A87C] transition-colors duration-200">
                          {dest.name}
                        </h3>
                        <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF] shrink-0">
                          {dest.state}
                        </span>
                      </div>
                      <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] line-clamp-2 leading-relaxed">
                        {dest.tagline}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#DED3C2] dark:border-[#3A362F] flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-[#8A8173] dark:text-[#9A9184]">{dest.season}</span>
                      <div className="flex items-center gap-2">
                        <Link
                          to={dest.slug ? `/destinations/${dest.slug}` : `/explore?q=${encodeURIComponent(dest.name)}`}
                          className="rounded-lg bg-[#EFE8DA] dark:bg-[#2E2B25] px-3 py-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#F6E7DD] dark:hover:bg-[#B85C3B]/25 transition-colors duration-200"
                        >
                          Explore
                        </Link>
                        <Link
                          to={`/plan-trip?destination=${encodeURIComponent(dest.name)}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] px-3 py-1.5 text-xs font-semibold transition-colors duration-200"
                        >
                          <span>Plan this trip</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </div>
        </div>
      </section>

      {/* HOW TRIPPILOT AI WORKS + QUICK TRAVEL TOOLS */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        <Reveal className="flex flex-col gap-2.5 max-w-2xl" y={14}>
          <span className="section-kicker self-start">
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            How TripPilot works
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
            From a single sentence to a complete Indian travel guide.
          </h2>
        </Reveal>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:block absolute top-[52px] left-[16%] right-[16%] h-[2px] origin-left rounded-full bg-gradient-to-r from-[#B85C3B]/10 via-[#B85C3B]/45 to-[#B85C3B]/10"
            aria-hidden="true"
          />
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <StaggerItem key={step.title} index={index} className="h-full">
                <div className="group relative h-full rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-6 flex flex-col gap-3 shadow-soft transition-all duration-300 hover:shadow-card hover:-translate-y-1 hover:border-[#B85C3B]/35 dark:hover:border-[#E8A87C]/30">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#F6E7DD] dark:bg-[#B85C3B]/25 text-[#B85C3B] dark:text-[#E8A87C] flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-2xl font-semibold text-[#24231F]/10 dark:text-white/10 transition-colors duration-300 group-hover:text-[#B85C3B]/30 dark:group-hover:text-[#E8A87C]/30">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
                    {step.body}
                  </p>
                </div>
              </StaggerItem>
            );
          })}
        </div>

        {/* Direct Travel Desk Links */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {TOOLS.map((tool, index) => {
            const Icon = tool.icon;
            return (
              <StaggerItem key={tool.to} index={index}>
                <Link
                  to={tool.to}
                  className="group rounded-xl bg-[#EFE8DA] dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-5 flex items-center justify-between gap-4 transition-all duration-300 hover:bg-white dark:hover:bg-[#2E2B25] hover:border-[#B85C3B]/45 dark:hover:border-[#E8A87C]/35 hover:shadow-soft hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white dark:bg-[#2E2B25] border border-[#DED3C2] dark:border-[#443F37] text-[#B85C3B] dark:text-[#E8A87C] transition-transform duration-300 group-hover:scale-105">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{tool.title}</p>
                      <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">{tool.caption}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#8A8173] transition-all duration-300 group-hover:text-[#B85C3B] dark:group-hover:text-[#E8A87C] group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </StaggerItem>
            );
          })}
        </div>
      </section>

      {/* CURATED COLLECTIONS */}
      <section className="border-t border-[#DED3C2] bg-[#F6F1E8] dark:border-[#3A362F] dark:bg-[#171613]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-9">
          <div className="flex flex-col gap-2.5 max-w-2xl">
            <Reveal y={14}>
              <span className="section-kicker self-start">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Curated collections
              </span>
            </Reveal>
            <Reveal y={14} delay={80}>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
                Pick a trip style, then make it yours.
              </h2>
            </Reveal>
            <Reveal y={14} delay={140}>
              <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">
                Each collection opens the planner with a starting request. Change the days, group size or budget and the plan follows.
              </p>
            </Reveal>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {COLLECTIONS.map((item, index) => {
              const isWide = index === 0 || index === 3;
              return (
                <StaggerItem key={item.id} index={index} className={isWide ? 'lg:col-span-7' : 'lg:col-span-5'}>
                  <Link
                    to={`/plan-trip?prompt=${encodeURIComponent(item.prompt)}`}
                    className="group relative flex h-full min-h-[300px] flex-col justify-end overflow-hidden rounded-2xl border border-[#DED3C2] bg-[#E8DDCC] dark:border-[#3A362F] dark:bg-[#1F1D19]"
                  >
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1C1B18]/95 via-[#1C1B18]/55 to-[#1C1B18]/10" aria-hidden="true" />
                    <div className="relative flex flex-col gap-2 p-6 pt-20 text-[#FFFCF6]">
                      <span className="self-start rounded-md border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FBE4D3] backdrop-blur">
                        {item.tag}
                      </span>
                      <h3 className="font-display text-2xl font-semibold leading-tight">{item.title}</h3>
                      <p className="max-w-md text-sm leading-relaxed text-[#F3EEE3]/85">{item.body}</p>
                      <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#FBE4D3]">
                        Start this plan
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </div>
        </div>
      </section>

      {/* GROUP PLANNING SECTION */}
      <section className="border-t border-[#DED3C2] bg-[#EFE8DA] dark:border-[#3A362F] dark:bg-[#1F1D19]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <Reveal className="lg:col-span-5 flex flex-col gap-4" y={14}>
              <span className="section-kicker self-start">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Plan together
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
                One trip plan. Everyone in the group sees the same thing.
              </h2>
              <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed max-w-prose">
                Set the group size, invite friends or family with one link, and plan flights, stays, and activities together. Every member sees the same live plan, budget, and group chat. For trips inside India only.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/plan-trip"
                  className="group inline-flex items-center gap-2 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4] px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-px hover:shadow-card"
                >
                  <span>Plan a group trip</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#D2C5B0] dark:border-[#443F37] bg-white dark:bg-[#25231E] px-5 py-2.5 text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#F6F1E8] dark:hover:bg-[#2E2B25] transition-colors duration-200"
                >
                  <span>Explore India</span>
                </Link>
              </div>
            </Reveal>

            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Set group size',
                  body: 'Enter how many people travel. TripPilot sizes flights, rooms, and costs for the whole group.',
                },
                {
                  step: '02',
                  title: 'Send one invite link',
                  body: 'Each member joins the same trip after a quick sign in. No separate plans to compare.',
                },
                {
                  step: '03',
                  title: 'Shape the plan together',
                  body: 'Everyone edits flights, shortlists stays, adds activities, and posts in the group chat.',
                },
              ].map((item, index) => (
                <StaggerItem key={item.step} index={index} className="h-full">
                  <div className="h-full rounded-xl border border-[#DED3C2] bg-white dark:border-[#3A362F] dark:bg-[#25231E] p-5 flex flex-col gap-2.5 shadow-soft">
                    <span className="font-mono text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C]">{item.step}</span>
                    <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">{item.title}</h3>
                    <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">{item.body}</p>
                  </div>
                </StaggerItem>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + PARTNER */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-4 flex flex-col gap-3" y={14}>
            <span className="section-kicker self-start">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Common questions
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
              What TripPilot does, and what it does not do.
            </h2>
            <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed max-w-prose">
              Clear answers on coverage, prices, group sharing and changes to your plan.
            </p>
            <Link
              to="/contact"
              className="group inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#B85C3B] hover:text-[#24231F] dark:text-[#E8A87C] dark:hover:text-[#F3EEE3]"
            >
              Ask a different question
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="lg:col-span-8 divide-y divide-[#DED3C2] rounded-2xl border border-[#DED3C2] bg-white dark:divide-[#3A362F] dark:border-[#3A362F] dark:bg-[#25231E]">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index;
              const panelId = `faq-panel-${index}`;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
                  >
                    <span className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3] sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#B85C3B] transition-transform duration-200 dark:text-[#E8A87C] ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div id={panelId} className="animate-fadeIn px-5 pb-5 sm:px-6">
                      <p className="max-w-3xl text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Partner invitation */}
        <Reveal y={16}>
          <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[#DED3C2] bg-[#EFE8DA] p-7 dark:border-[#3A362F] dark:bg-[#25231E] lg:grid-cols-12 lg:items-center lg:p-10">
            <div className="space-y-3 lg:col-span-7">
              <span className="section-kicker self-start">
                <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
                For travel businesses
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
                Run a stay, activity or travel service in India?
              </h2>
              <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed max-w-prose">
                Partner tools for listings, availability and bookings are in development. Write to the contact desk to join the early list and tell us about your business.
              </p>
            </div>
            <div className="flex flex-col gap-3 lg:col-span-5">
              {[
                'Hotels, homestays, hostels and villas',
                'Local guides and activity providers',
                'Transport operators and travel agencies',
              ].map((line) => (
                <p key={line} className="flex items-center gap-2.5 text-sm text-[#24231F] dark:text-[#F3EEE3]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B85C3B] dark:bg-[#E8A87C]" aria-hidden="true" />
                  {line}
                </p>
              ))}
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/partners"
                  className="group inline-flex items-center justify-center gap-2 rounded-lg bg-[#24231F] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-px hover:bg-[#B85C3B] hover:shadow-card dark:bg-[#E8A87C] dark:text-[#2A1A12] dark:hover:bg-[#F2C4A4]"
                >
                  <span>Browse partner directory</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/partner"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DED3C2] bg-white px-5 py-2.5 text-sm font-semibold text-[#24231F] transition-colors duration-200 hover:bg-[#F6F1E8] dark:border-[#443F37] dark:bg-[#25231E] dark:text-[#F3EEE3] dark:hover:bg-[#2E2B25]"
                >
                  <span>List your business</span>
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};

export default Home;
