import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Search,
  MapPin,
  Calendar,
  Star,
  Clock,
  ArrowRight,
  Map as MapIcon,
  Heart,
  Zap,
  Compass,
  Layers,
  Info,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/common/Modal';
import exploreService from '../../services/exploreService';
import useWishlist from '../../hooks/useWishlist';
import { getProxiedImageUrl } from '../../utils/imageUrl';
import { StaggerItem, TextReveal } from '../../components/common/MotionPrimitives';

const CATEGORY_CHIPS = [
  { id: 'All', label: 'All India' },
  { id: 'Beaches', label: 'Beaches' },
  { id: 'Mountains', label: 'Mountains' },
  { id: 'Hill stations', label: 'Hill stations' },
  { id: 'Adventure', label: 'Adventure' },
  { id: 'Nature', label: 'Nature' },
  { id: 'Historical', label: 'Historical places' },
  { id: 'Religious', label: 'Religious places' },
  { id: 'Wildlife', label: 'Wildlife' },
  { id: 'Food', label: 'Food and culture' },
  { id: 'Hidden', label: 'Hidden gems' },
];

const Explore = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const { isSaved, toggleWishlist } = useWishlist();

  const [exploreData, setExploreData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showMapPanel, setShowMapPanel] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [intlWarning, setIntlWarning] = useState('');

  useEffect(() => {
    const fetchExplore = async () => {
      setIsLoading(true);
      try {
        const res = await exploreService.getExploreData();
        setExploreData(res?.data || res);
      } catch (err) {
        console.error('[Explore] Error loading discovery layer:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchExplore();
  }, []);

  const handleRunAiDiscovery = async (customPrompt = null) => {
    const query = (customPrompt || searchQuery).trim();
    if (!query) return;

    setIntlWarning('');
    setIsAiLoading(true);
    setShowAiModal(true);
    try {
      const res = await exploreService.aiDiscovery(query);
      const data = res?.data || res;
      if (data?.indiaOnlyBlocked || data?.isInternational) {
        setIntlWarning(data?.message || 'TripPilot AI currently supports travel planning within India only.');
        setShowAiModal(false);
      } else {
        setAiResult(data);
      }
    } catch (err) {
      const msg = err?.response?.data?.message || 'Could not process discovery request.';
      if (/india/i.test(msg)) {
        setIntlWarning(msg);
        setShowAiModal(false);
      } else {
        setAiResult({ success: false, message: msg });
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      handleRunAiDiscovery(initialQuery);
    }
  }, [initialQuery]);

  const formatCurrency = (amount) => `₹${(amount || 0).toLocaleString('en-IN')}`;

  const {
    recommendedForYou = [],
    aiDiscoveries = [],
    travelCollections = [],
    popularExperiences = [],
    weekendIdeas = [],
  } = exploreData || {};

  const filteredDestinations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recommendedForYou.filter((d) => {
      const cats = (d.categories || []).join(' ').toLowerCase();
      const text = `${d.name || ''} ${d.state || ''} ${d.shortDescription || ''} ${cats}`.toLowerCase();
      const catOk = selectedCategory === 'All' || text.includes(selectedCategory.toLowerCase());
      const qOk = !q || text.includes(q);
      return catOk && qOk;
    });
  }, [recommendedForYou, selectedCategory, searchQuery]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-[#B85C3B] border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium text-[#6B6257] dark:text-[#C4BCAF]">Loading India Discovery Desk...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-12 pb-20">
      {/* Header & Search */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DED3C2] dark:border-[#3A362F] bg-[#EFE8DA] dark:bg-[#25231E] p-5 sm:p-8 flex flex-col gap-6">
        <div className="pointer-events-none absolute inset-0 bg-editorial-grid opacity-60" aria-hidden="true" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2.5 max-w-2xl">
            <span className="section-kicker self-start">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Unrestricted India Discovery
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#24231F] dark:text-[#F3EEE3] text-balance">
              <TextReveal text="Search any place in India." highlightWord="India." highlightClass="text-gradient-teal" />
            </h1>
            <p className="text-sm sm:text-base text-[#6B6257] dark:text-[#C4BCAF]">
              Cities, villages, beaches, waterfalls, islands, or mountain passes: TripPilot AI researches any Indian location dynamically.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowMapPanel((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] px-4 py-2.5 text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:border-[#B85C3B] transition-colors"
          >
            <MapIcon className="w-4 h-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            <span>{showMapPanel ? 'Hide Map View' : 'Open Map View'}</span>
          </button>
        </div>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunAiDiscovery();
          }}
          className="relative flex items-center group"
        >
          <Search className="w-5 h-5 text-[#B85C3B] dark:text-[#E8A87C] absolute left-4 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any city, village, beach, waterfall, mountain or place in India..."
            className="w-full rounded-lg border border-[#DED3C2] dark:border-[#3A362F] bg-white dark:bg-[#25231E] pl-12 pr-36 py-3.5 text-sm sm:text-base text-[#24231F] dark:text-[#F3EEE3] placeholder-[#8A8173] shadow-soft focus:border-[#B85C3B] focus:ring-1 focus:ring-[#B85C3B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isAiLoading || !searchQuery.trim()}
            className="absolute right-2 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] disabled:opacity-50 text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] px-4 py-2 text-xs sm:text-sm font-semibold transition-colors"
          >
            {isAiLoading ? 'Researching...' : 'Research Place'}
          </button>
        </form>

        {/* India-only alert banner when triggered */}
        {intlWarning && (
          <div role="alert" className="rounded-lg bg-[#FFEDE5] dark:bg-[#753400]/50 border border-[#D47A45]/40 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#9C4A2E] dark:text-[#FFB68C] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-[#532200] dark:text-[#FFEDE5]">India-only destination engine</span>
              <p className="text-xs text-[#532200] dark:text-[#FFB68C]">{intlWarning}</p>
            </div>
          </div>
        )}

        {/* Dynamic Custom Place Quick Action */}
        {searchQuery.trim().length >= 2 && (
          <div className="rounded-lg bg-white dark:bg-[#25231E] border border-[#B85C3B] p-5 flex flex-wrap items-center justify-between gap-4 shadow-soft">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-[#F6E7DD] dark:bg-[#6E3320] text-[#B85C3B] dark:text-[#E8A87C] flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                    {searchQuery.trim()} (India)
                  </h2>
                  <Badge variant="secondary" size="xs">Live Dynamic Resolution</Badge>
                </div>
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  Ready to plan attractions, nearby stays, restaurants, weather, and INR budget for this Indian destination.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => handleRunAiDiscovery()}>
                Research with AI
              </Button>
              <Link
                to={`/plan-trip?destination=${encodeURIComponent(searchQuery.trim())}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] px-4 py-2 text-xs font-semibold transition-colors"
              >
                <span>Plan a Trip</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Destination categories">
          {CATEGORY_CHIPS.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`relative rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${active
                  ? 'text-white dark:text-[#2A1A12]'
                  : 'bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] text-[#24231F] dark:text-[#F3EEE3] hover:border-[#B85C3B] hover:-translate-y-px'
                  }`}
              >
                {active && (
                  <motion.span
                    layoutId="explore-chip-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#24231F] dark:bg-[#E8A87C]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Map Discovery Panel */}
      {showMapPanel && (
        <section className="rounded-xl bg-[#EFE8DA] dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">
              India Geographic Discovery Pins
            </h2>
            <Badge variant="secondary" size="sm">{recommendedForYou.length} Destinations Loaded</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {recommendedForYou.slice(0, 8).map((d) => (
              <button
                type="button"
                key={d._id || d.name}
                onClick={() => navigate(`/destinations/${d.slug || d._id}`)}
                className="p-3.5 rounded-lg bg-white dark:bg-[#1F1D19] border border-[#DED3C2] dark:border-[#3A362F] hover:border-[#B85C3B] text-left transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C] shrink-0" aria-hidden="true" />
                  <span className="font-mono text-[10px] font-semibold text-[#1B4332] dark:text-[#E8A87C]">
                    {d.matchScore || 90}% match
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3] truncate">{d.name}</p>
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF] truncate">{d.state || d.country}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recommended / Filtered Destinations Grid */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED3C2] dark:border-[#3A362F] pb-4">
          <div>
            <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
              Recommended Indian Destinations
            </h2>
            <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
              Matched from TripPilot discovery data and real location photography
            </p>
          </div>
          <Badge variant="secondary" size="sm">{filteredDestinations.length} Shown</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDestinations.map((dest, idx) => {
            const id = dest._id;
            return (
              <StaggerItem key={id || dest.name} index={idx} className="h-full">
              <article
                key={id || dest.name}
                className="group rounded-lg bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] overflow-hidden shadow-soft hover:shadow-card transition-all duration-150 hover:-translate-y-0.5 flex flex-col h-full"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25] relative">
                  <img
                    src={getProxiedImageUrl(dest.coverImage || dest.images?.[0])}
                    alt={dest.name}
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallbackApplied) {
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = '/images/stitch/dest_hampi_heritage.jpg';
                      }
                    }}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  {dest.matchScore && (
                    <span className="absolute top-3 left-3 rounded-md bg-white/95 dark:bg-[#25231E]/95 text-[#1B4332] dark:text-[#E8A87C] px-2.5 py-1 text-[11px] font-semibold border border-[#DED3C2] dark:border-[#3A362F]">
                      {dest.matchScore}% Match
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(id, dest.name)}
                    aria-label={isSaved(id) ? 'Remove from wishlist' : 'Save to wishlist'}
                    className="absolute top-3 right-3 p-2 rounded-lg bg-white/95 dark:bg-[#25231E]/95 border border-[#DED3C2] dark:border-[#3A362F] text-[#6B6257] hover:text-[#BA1A1A] transition-colors"
                  >
                    <Heart className={`w-4 h-4 ${isSaved(id) ? 'fill-[#BA1A1A] text-[#BA1A1A]' : ''}`} />
                  </button>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3] group-hover:text-[#B85C3B] dark:group-hover:text-[#E8A87C] transition-colors">
                        {dest.name}
                      </h3>
                      <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF] shrink-0">
                        {dest.state || dest.country}
                      </span>
                    </div>
                    <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF] line-clamp-2">
                      {dest.shortDescription}
                    </p>
                    {dest.recommendationReason && (
                      <div className="mt-2 p-2.5 rounded-md bg-[#F6E7DD] dark:bg-[#6E3320]/40 text-[#2A1A12] dark:text-[#F2D3BC] text-xs font-medium flex items-center gap-2">
                        <Zap className="w-3.5 h-3.5 text-[#B85C3B] dark:text-[#E8A87C] shrink-0" aria-hidden="true" />
                        <span className="truncate">{dest.recommendationReason}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#DED3C2] dark:border-[#3A362F] flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                      ~{formatCurrency(dest.estimatedBudget?.maxPerDay || 4000)}/day
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/destinations/${dest.slug || id}`}
                        className="rounded-lg bg-[#EFE8DA] dark:bg-[#2E2B25] px-3 py-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3] hover:bg-[#E8DDCC]"
                      >
                        Explore
                      </Link>
                      <Link
                        to={`/plan-trip?destination=${encodeURIComponent(dest.name)}`}
                        className="rounded-lg bg-[#24231F] hover:bg-[#B85C3B] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] px-3 py-1.5 text-xs font-semibold transition-colors"
                      >
                        Plan a Trip
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
              </StaggerItem>
            );
          })}
        </div>
      </section>

      {/* AI Discoveries */}
      {aiDiscoveries.length > 0 && (
        <section className="space-y-6">
          <div className="border-b border-[#DED3C2] dark:border-[#3A362F] pb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">AI Discoveries</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {aiDiscoveries.map((disc) => (
              <Card key={disc.id} className="p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <Badge variant="accent" size="xs">{disc.badge}</Badge>
                  <h3 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">{disc.title}</h3>
                  <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF] leading-relaxed">{disc.description}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full justify-between"
                  onClick={() => {
                    setSearchQuery(disc.prompt);
                    handleRunAiDiscovery(disc.prompt);
                  }}
                >
                  <span>Run Discovery</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Travel Collections */}
      {travelCollections.length > 0 && (
        <section className="space-y-6">
          <div className="border-b border-[#DED3C2] dark:border-[#3A362F] pb-4 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Travel Collections</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {travelCollections.map((coll) => (
              <button
                type="button"
                key={coll.id}
                onClick={() => handleRunAiDiscovery(`Show ${coll.title} destinations in India`)}
                className="relative rounded-xl overflow-hidden h-64 group text-left border border-[#DED3C2] dark:border-[#3A362F] shadow-soft"
              >
                <img
                  src={getProxiedImageUrl(coll.coverImage)}
                  alt={coll.title}
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fallbackApplied) {
                      e.currentTarget.dataset.fallbackApplied = '1';
                      e.currentTarget.src = '/images/stitch/dest_ziro_valley.jpg';
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#24231F]/95 via-[#24231F]/40 to-transparent" />
                <div className="absolute top-4 left-4">
                  <span className="px-2.5 py-1 rounded-md bg-white/90 text-[#24231F] text-[11px] font-semibold">
                    {coll.tag}
                  </span>
                </div>
                <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                  <span className="font-mono text-xs text-[#E8A87C] block">{coll.destinationCount} Destinations</span>
                  <h3 className="font-headline text-xl font-semibold">{coll.title}</h3>
                  <p className="text-xs text-stone-200 line-clamp-1">{coll.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular Experiences & Weekend Ideas */}
      {popularExperiences.length > 0 && (
        <section className="space-y-6">
          <div className="border-b border-[#DED3C2] dark:border-[#3A362F] pb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-[#D47A45]" aria-hidden="true" />
            <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Popular Experiences</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularExperiences.map((exp) => (
              <Card key={exp.id} padding="p-0" className="overflow-hidden flex flex-col justify-between">
                <div className="relative h-40 overflow-hidden bg-[#E8DDCC] dark:bg-[#2E2B25]">
                  <img
                    src={getProxiedImageUrl(exp.coverImage)}
                    alt={exp.title}
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallbackApplied) {
                        e.currentTarget.dataset.fallbackApplied = '1';
                        e.currentTarget.src = '/images/stitch/attr_fontainhas_panjim.jpg';
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#24231F]/90 text-white text-[11px] font-semibold flex items-center gap-1">
                    <Star className="w-3 h-3 text-[#D47A45] fill-current" aria-hidden="true" />
                    <span>{exp.rating}</span>
                  </div>
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold uppercase text-[#8A8173] dark:text-[#9A9184]">
                      {exp.category} - {exp.location}
                    </span>
                    <h4 className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3] line-clamp-2">{exp.title}</h4>
                  </div>
                  <div className="pt-2 border-t border-[#DED3C2] dark:border-[#3A362F] flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-[#6B6257] dark:text-[#C4BCAF]">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {Math.round(exp.durationMinutes / 60)}h
                    </span>
                    <span className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      {formatCurrency(exp.estimatedCost)}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {weekendIdeas.length > 0 && (
        <section className="space-y-6">
          <div className="border-b border-[#DED3C2] dark:border-[#3A362F] pb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#1B4332] dark:text-[#E8A87C]" aria-hidden="true" />
            <h2 className="font-headline text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Weekend Ideas</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {weekendIdeas.map((idea) => (
              <Card key={idea._id} className="p-5 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="emerald" size="xs">{idea.quickTag}</Badge>
                    <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">{idea.idealDays} Days</span>
                  </div>
                  <h3 className="font-headline text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">{idea.name}</h3>
                  <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF] line-clamp-2">{idea.shortDescription}</p>
                </div>
                <div className="pt-3 border-t border-[#DED3C2] dark:border-[#3A362F] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#8A8173] block font-semibold uppercase">Total Trip Est.</span>
                    <span className="font-mono text-base font-semibold text-[#1B4332] dark:text-[#E8A87C]">
                      {formatCurrency(idea.estimatedTotalBudget)}
                    </span>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate(`/plan-trip?destination=${encodeURIComponent(idea.name)}&duration=3`)}
                  >
                    Plan Weekend
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* AI Discovery Modal */}
      <Modal
        isOpen={showAiModal}
        onClose={() => setShowAiModal(false)}
        title="AI Discovery Synthesis"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5 py-2">
          {isAiLoading ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-3">
              <div className="w-9 h-9 border-3 border-[#B85C3B] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-[#6B6257] font-semibold">Researching Indian destination matches...</span>
            </div>
          ) : aiResult ? (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#EFE8DA] dark:bg-[#1F1D19] border border-[#DED3C2] dark:border-[#3A362F] space-y-1">
                <span className="text-[11px] font-semibold text-[#B85C3B] dark:text-[#E8A87C] uppercase tracking-wider">
                  Discovery Response
                </span>
                <p className="font-semibold text-[#24231F] dark:text-[#F3EEE3] text-sm">{aiResult.message}</p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#8A8173] uppercase tracking-wider">
                  Matches Found ({aiResult.results?.length || 0})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(aiResult.results || []).map((item, idx) => {
                    const dest = item.destination || item;
                    return (
                      <Card key={idx} padding="p-4" className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                            {dest.name || item.title}
                          </span>
                          {item.estimatedTotal4DayCost && (
                            <Badge variant="emerald" size="xs">{formatCurrency(item.estimatedTotal4DayCost)}</Badge>
                          )}
                        </div>
                        {item.highlights && (
                          <ul className="text-xs text-[#6B6257] dark:text-[#C4BCAF] space-y-1 list-disc pl-4">
                            {item.highlights.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        )}
                        {dest.shortDescription && (
                          <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF] line-clamp-2">{dest.shortDescription}</p>
                        )}
                        <div className="pt-2 flex justify-end">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              setShowAiModal(false);
                              navigate(`/plan-trip?destination=${encodeURIComponent(dest.name || searchQuery.trim() || 'India')}`);
                            }}
                          >
                            Plan This Trip
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <span className="text-xs text-[#6B6257]">No results found.</span>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Explore;
