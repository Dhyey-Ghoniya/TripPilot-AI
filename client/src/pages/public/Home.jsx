import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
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
} from 'lucide-react';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import destinationService from '../../services/destinationService';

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

const Home = () => {
  const navigate = useNavigate();
  const heroImgRef = useRef(null);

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

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const onScroll = () => {
      if (!heroImgRef.current) return;
      const y = window.scrollY || 0;
      if (y < 700) {
        heroImgRef.current.style.transform = `translateY(${Math.round(y * 0.05)}px) scale(1.03)`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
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
    <div className="bg-[#FAF8F5] dark:bg-[#0F1722] text-[#1A1917] dark:text-[#F5F1EB]">
      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 lg:pt-12 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Editorial Headline + Conversational AI Planner */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <div className="inline-flex items-center gap-2 self-start rounded-md bg-[#E6F4F3] dark:bg-[#00504F]/60 text-[#003736] dark:text-[#ABEFED] px-3 py-1.5 border border-[#226867]/20">
                <Compass className="w-4 h-4 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-wide">AI Travel Copilot for India</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[56px] lg:leading-[64px] font-semibold tracking-[-0.02em] text-[#0F1E2E] dark:text-[#F5F1EB] text-balance">
                India is waiting. Let&apos;s plan your journey.
              </h1>

              <p className="text-base sm:text-lg text-[#57534E] dark:text-[#C4C6CC] max-w-prose leading-relaxed">
                Discover extraordinary places, find real stays, explore local experiences, and build geographically smart day-by-day trips across India.
              </p>
            </div>

            {/* Conversational AI Trip-Planning Box */}
            <div className="rounded-xl bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-4 sm:p-6 shadow-soft flex flex-col gap-4">
              <form onSubmit={handleHeroSubmit} className="flex flex-col gap-4">
                <label htmlFor="hero-trip-prompt" className="sr-only">
                  Describe your India travel plans
                </label>
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-[#226867] dark:text-[#90D2D0] shrink-0 mt-1" aria-hidden="true" />
                  <textarea
                    id="hero-trip-prompt"
                    rows={2}
                    value={promptValue}
                    onChange={(e) => setPromptValue(e.target.value)}
                    placeholder="Where in India would you like to go? e.g. Plan a 7-day trip from Ahmedabad to Goa for 2 under ₹40,000..."
                    className="w-full resize-none border-0 bg-transparent p-0 text-base text-[#1A1917] dark:text-[#F5F1EB] placeholder-[#78716C] dark:placeholder-[#8E9196] focus:outline-none focus:ring-0"
                  />
                </div>

                <div className="pt-3 border-t border-[#DFD9D0] dark:border-[#2C3A50] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F5F1EB] dark:bg-[#1B2638] px-2.5 py-1 text-xs font-medium text-[#57534E] dark:text-[#C4C6CC]">
                      <Plane className="w-3.5 h-3.5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
                      <span>Any Indian origin</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F5F1EB] dark:bg-[#1B2638] px-2.5 py-1 text-xs font-medium text-[#57534E] dark:text-[#C4C6CC]">
                      <Calendar className="w-3.5 h-3.5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
                      <span>Flexible dates</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F5F1EB] dark:bg-[#1B2638] px-2.5 py-1 text-xs font-medium text-[#57534E] dark:text-[#C4C6CC]">
                      <IndianRupee className="w-3.5 h-3.5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
                      <span>INR budget-aware</span>
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F1E2E] hover:bg-[#226867] text-white dark:bg-[#90D2D0] dark:text-[#003736] dark:hover:bg-[#ABEFED] px-5 py-2.5 text-sm font-semibold transition-colors duration-150"
                  >
                    <Route className="w-4 h-4" aria-hidden="true" />
                    <span>Plan with AI</span>
                  </button>
                </div>
              </form>

              {/* Example Query Chips */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-[#78716C] dark:text-[#8E9196] uppercase tracking-wider">
                  Try asking
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {QUERY_CHIPS.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => handleSelectChip(chip)}
                      className="inline-flex items-center rounded-lg border border-[#DFD9D0] dark:border-[#2C3A50] bg-[#F5F1EB] dark:bg-[#1B2638] px-3 py-1.5 text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB] hover:border-[#226867] hover:bg-[#E6F4F3] dark:hover:bg-[#00504F] hover:text-[#003736] dark:hover:text-[#ABEFED] transition-colors text-left"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Typing & Live Preview */}
              {previewState && (
                <div className="pt-3 border-t border-[#DFD9D0] dark:border-[#2C3A50]">
                  {previewState === 'typing' ? (
                    <div className="flex items-center gap-2.5 py-1 text-xs text-[#57534E] dark:text-[#C4C6CC]">
                      <div className="w-7 h-7 rounded-lg bg-[#226867] text-white flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                      <span>Structuring Indian route, stays, and local dining...</span>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-[#F5F1EB] dark:bg-[#0B111A] border border-[#DFD9D0] dark:border-[#2C3A50] p-4 flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-headline text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
                          {previewState.title}
                        </h3>
                        <span className="font-mono text-xs font-medium text-[#1B4332] dark:text-[#90D2D0] bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] rounded-md px-2.5 py-1">
                          {previewState.meta}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#C4C6CC] leading-relaxed">
                        {previewState.summary}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {previewState.tags.map((t) => (
                            <span
                              key={t}
                              className="text-[11px] font-medium text-[#57534E] dark:text-[#C4C6CC] bg-white dark:bg-[#151F2E] rounded-md px-2.5 py-1 border border-[#DFD9D0] dark:border-[#2C3A50]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                        <Link
                          to={`/plan-trip?prompt=${encodeURIComponent(previewState.query)}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#226867] dark:text-[#90D2D0] hover:text-[#0F1E2E] dark:hover:text-white"
                        >
                          <span>Generate full itinerary</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Layered Hero Visual + Floating Destination Cards */}
          <div className="lg:col-span-5">
            <div className="relative">
              <div className="rounded-xl overflow-hidden border border-[#DFD9D0] dark:border-[#2C3A50] bg-[#EFEAE2] dark:bg-[#1B2638] shadow-card aspect-[4/5] relative">
                <img
                  ref={heroImgRef}
                  src="/images/stitch/hero_udaipur_palace.jpg"
                  alt="Golden hour over Lake Pichola and sandstone palaces in Udaipur, Rajasthan"
                  className="w-full h-full object-cover transition-transform duration-500 will-change-transform"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 pt-14 bg-gradient-to-t from-[#0F1E2E]/95 via-[#0F1E2E]/65 to-transparent text-white">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#90D2D0]">Featured Route</p>
                      <p className="font-headline text-lg font-semibold text-white">Udaipur &amp; Mewar Lakes</p>
                    </div>
                    <Link
                      to="/plan-trip?destination=Udaipur"
                      className="font-mono text-xs font-semibold bg-white text-[#0F1E2E] rounded-lg px-3 py-1.5 hover:bg-[#E6F4F3] transition-colors shrink-0"
                    >
                      4 Days - ₹24,500
                    </Link>
                  </div>
                </div>
              </div>

              {/* Floating Card 1 */}
              <Link
                to="/plan-trip?destination=Spiti+Valley"
                className="hidden sm:flex items-center gap-3 rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-2.5 shadow-card absolute -left-5 top-8 max-w-xs hover:-translate-y-0.5 transition-transform"
              >
                <img
                  src="/images/stitch/float_spiti_valley.jpg"
                  alt="Key Monastery in Spiti Valley, Himachal Pradesh"
                  className="w-12 h-12 rounded-md object-cover shrink-0"
                />
                <div className="flex flex-col pr-2">
                  <span className="font-headline text-sm font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Spiti Valley</span>
                  <span className="text-xs text-[#57534E] dark:text-[#C4C6CC]">Himachal - High-altitude route</span>
                </div>
              </Link>

              {/* Floating Card 2 */}
              <Link
                to="/plan-trip?destination=Alleppey"
                className="hidden sm:flex items-center gap-3 rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-2.5 shadow-card absolute -right-4 bottom-24 max-w-xs hover:-translate-y-0.5 transition-transform"
              >
                <img
                  src="/images/stitch/float_kerala_backwaters.jpg"
                  alt="Traditional wooden boat on Kerala backwaters at sunrise"
                  className="w-12 h-12 rounded-md object-cover shrink-0"
                />
                <div className="flex flex-col pr-2">
                  <span className="font-headline text-sm font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Alleppey Backwaters</span>
                  <span className="text-xs text-[#57534E] dark:text-[#C4C6CC]">Kerala - Slow houseboat stay</span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE INDIA SECTION */}
      <section className="bg-[#F5F1EB] dark:bg-[#151F2E] border-y border-[#DFD9D0] dark:border-[#2C3A50] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-6 flex flex-col gap-2">
              <span className="text-xs font-semibold text-[#226867] dark:text-[#90D2D0] uppercase tracking-wider">
                All of India, Open to Explore
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] text-balance">
                Trending destinations &amp; popular picks across India.
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] dark:text-[#C4C6CC] max-w-prose">
                TripPilot AI is never limited to a fixed list of cities. Search any town, island, waterfall, or hamlet anywhere in India.
              </p>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-1.5">
              <label htmlFor="india-search-input" className="text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">
                Unrestricted India Discovery
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const q = discoverySearch.trim();
                  navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
                }}
                className="relative flex items-center"
              >
                <Search className="w-4 h-4 text-[#226867] dark:text-[#90D2D0] absolute left-4 pointer-events-none" aria-hidden="true" />
                <input
                  id="india-search-input"
                  type="search"
                  value={discoverySearch}
                  onChange={(e) => setDiscoverySearch(e.target.value)}
                  placeholder="Search any place in India (e.g. Ziro Valley, Tirthan, Gokarna)..."
                  className="w-full rounded-lg border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#0B111A] pl-11 pr-28 py-3 text-sm text-[#1A1917] dark:text-[#F5F1EB] placeholder-[#78716C] shadow-soft focus:border-[#226867] focus:ring-1 focus:ring-[#226867] focus:outline-none"
                />
                <button
                  type="submit"
                  className="absolute right-2 rounded-lg bg-[#0F1E2E] hover:bg-[#226867] text-white dark:bg-[#90D2D0] dark:text-[#003736] px-4 py-1.5 text-xs font-semibold transition-colors"
                >
                  Explore
                </button>
              </form>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter destinations by terrain">
            {FILTER_CHIPS.map((chip) => {
              const active = activeFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveFilter(chip.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${active
                    ? 'bg-[#0F1E2E] text-white dark:bg-[#90D2D0] dark:text-[#003736]'
                    : 'bg-white dark:bg-[#0B111A] text-[#1A1917] dark:text-[#F5F1EB] border border-[#DFD9D0] dark:border-[#2C3A50] hover:border-[#226867]'
                    }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Custom Dynamic Search Banner */}
          {showCustomBanner && (
            <div className="rounded-lg bg-white dark:bg-[#0B111A] border border-[#226867] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#E6F4F3] dark:bg-[#00504F] text-[#226867] dark:text-[#90D2D0] flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-headline text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
                    Explore &quot;{discoverySearch.trim()}&quot; with TripPilot AI
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#C4C6CC]">
                    TripPilot will dynamically resolve coordinates, nearby attractions, stays, and transit in India.
                  </p>
                </div>
              </div>
              <Link
                to={`/plan-trip?destination=${encodeURIComponent(discoverySearch.trim())}`}
                className="rounded-lg bg-[#226867] hover:bg-[#0F1E2E] text-white px-5 py-2 text-xs font-semibold transition-colors"
              >
                Plan trip with AI
              </Link>
            </div>
          )}

          {/* Destination Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredDestinations.map((dest) => (
              <article
                key={dest.name}
                className="group rounded-lg bg-white dark:bg-[#0B111A] border border-[#DFD9D0] dark:border-[#2C3A50] overflow-hidden shadow-soft transition-all duration-150 hover:shadow-card hover:-translate-y-0.5 flex flex-col h-full"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EFEAE2] dark:bg-[#1B2638] relative">
                  <img
                    src={dest.coverImage.startsWith('/') ? dest.coverImage : getProxiedImageUrl(dest.coverImage)}
                    alt={dest.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <span className="absolute top-3 left-3 rounded-md bg-white/95 dark:bg-[#151F2E]/95 text-[#1B4332] dark:text-[#90D2D0] px-2.5 py-1 text-[11px] font-semibold border border-[#DFD9D0] dark:border-[#2C3A50]">
                    {dest.category}
                  </span>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] group-hover:text-[#226867] dark:group-hover:text-[#90D2D0] transition-colors">
                        {dest.name}
                      </h3>
                      <span className="font-mono text-xs text-[#57534E] dark:text-[#C4C6CC] shrink-0">
                        {dest.state}
                      </span>
                    </div>
                    <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] line-clamp-2 leading-relaxed">
                      {dest.tagline}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DFD9D0] dark:border-[#2C3A50] flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#78716C] dark:text-[#8E9196]">{dest.season}</span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={dest.slug ? `/destinations/${dest.slug}` : `/explore?q=${encodeURIComponent(dest.name)}`}
                        className="rounded-lg bg-[#F5F1EB] dark:bg-[#1B2638] px-3 py-1.5 text-xs font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] hover:bg-[#EFEAE2] transition-colors"
                      >
                        Explore
                      </Link>
                      <Link
                        to={`/plan-trip?destination=${encodeURIComponent(dest.name)}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0F1E2E] hover:bg-[#226867] text-white dark:bg-[#90D2D0] dark:text-[#003736] px-3 py-1.5 text-xs font-semibold transition-colors"
                      >
                        <span>Plan this trip</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* HOW TRIPPILOT AI WORKS + QUICK TRAVEL TOOLS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 space-y-12">
        <div className="flex flex-col gap-2 max-w-2xl">
          <span className="text-xs font-semibold text-[#226867] dark:text-[#90D2D0] uppercase tracking-wider">
            Intelligent Travel Architecture
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] text-balance">
            From a single sentence to a complete Indian travel guide.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-6 flex flex-col gap-3 shadow-soft">
            <div className="w-10 h-10 rounded-lg bg-[#E6F4F3] dark:bg-[#00504F] text-[#226867] dark:text-[#90D2D0] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
              Conversational Planning
            </h3>
            <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] leading-relaxed">
              Describe your Indian origin city, INR budget, pace, and interests naturally, without filling endless forms.
            </p>
          </div>

          <div className="rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-6 flex flex-col gap-3 shadow-soft">
            <div className="w-10 h-10 rounded-lg bg-[#FFEDE5] dark:bg-[#753400]/60 text-[#B95E1E] dark:text-[#FFB68C] flex items-center justify-center">
              <Hotel className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
              Verified Stays &amp; Local Dining
            </h3>
            <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] leading-relaxed">
              Real property photos from OpenStreetMap, Wikimedia, and Google Places matched directly to your daily zones.
            </p>
          </div>

          <div className="rounded-lg bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-6 flex flex-col gap-3 shadow-soft">
            <div className="w-10 h-10 rounded-lg bg-[#E9F1FF] dark:bg-[#233142] text-[#0F1E2E] dark:text-[#B9C8DD] flex items-center justify-center">
              <Route className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-headline text-lg font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
              Interactive Day-Wise Timeline
            </h3>
            <p className="text-sm text-[#57534E] dark:text-[#C4C6CC] leading-relaxed">
              Morning, afternoon, and evening stops grouped geographically with transit estimates and an interactive route map.
            </p>
          </div>
        </div>

        {/* Direct Travel Desk Links */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <Link
            to="/flights"
            className="rounded-lg bg-[#F5F1EB] dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-5 flex items-center justify-between hover:border-[#226867] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Plane className="w-5 h-5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Domestic Flights</p>
                <p className="text-xs text-[#57534E] dark:text-[#C4C6CC]">Compare Indian air corridors</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#78716C]" aria-hidden="true" />
          </Link>

          <Link
            to="/hotels"
            className="rounded-lg bg-[#F5F1EB] dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-5 flex items-center justify-between hover:border-[#226867] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Hotel className="w-5 h-5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">India Stays</p>
                <p className="text-xs text-[#57534E] dark:text-[#C4C6CC]">Browse hotels &amp; homestays</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#78716C]" aria-hidden="true" />
          </Link>

          <Link
            to="/explore/attractions"
            className="rounded-lg bg-[#F5F1EB] dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-5 flex items-center justify-between hover:border-[#226867] transition-colors"
          >
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">Attractions Explorer</p>
                <p className="text-xs text-[#57534E] dark:text-[#C4C6CC]">Discover places across India</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#78716C]" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
