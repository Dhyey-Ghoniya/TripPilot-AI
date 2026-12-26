import React, { Suspense, lazy, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutGrid,
  Compass,
  Calendar,
  MapPin,
  Plane,
  Building2,
  Clock,
  Wallet,
  Zap,
  Bot,
  Share2,
  Trash2,
  Sparkles,
  ArrowLeft,
  Layers,
  CheckCircle2,
  Printer,
  Bookmark,
  Plus,
  RefreshCw,
  Send,
  Navigation,
  Sun,
  Utensils,
  Eye,
  MessageCircle,
  Users,
  Backpack,
} from 'lucide-react';
import Card from '../../components/common/Card';
import FlightHandoffCard from '../../components/common/FlightHandoffCard';
import Tabs from '../../components/common/Tabs';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

import InteractiveTimeline from '../../components/workspace/InteractiveTimeline';
import TripIntelligence from '../../components/workspace/TripIntelligence';
import ToursAndTickets from '../../components/workspace/ToursAndTickets';
import AiTripAssistant from '../../components/workspace/AiTripAssistant';
import TripHeader from '../../components/workspace/TripHeader';
import ActivityPhoto from '../../components/common/ActivityPhoto';
import TripDiscussion from '../../components/workspace/TripDiscussion';
import GroupPlanPanel from '../../components/workspace/GroupPlanPanel';
import GroupConsensusPanel from '../../components/workspace/GroupConsensusPanel';
import TripPrepPanel from '../../components/workspace/TripPrepPanel';

const BudgetView = lazy(() => import('../../components/workspace/BudgetView'));
const MapView = lazy(() => import('../../components/workspace/MapView'));

import tripService from '../../services/tripService';
import itineraryService from '../../services/itineraryService';
import flightService from '../../services/flightService';
import hotelService from '../../services/hotelService';
import { useToast } from '../../context/ToastContext';

const TripWorkspace = () => {
  const { id } = useParams();
  const { addToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [itinerary, setItinerary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('bento'); // 'bento', 'timeline', 'map', 'budget', 'flights', 'stay', 'ai_assistant'
  const [selectedDay, setSelectedDay] = useState(1);
  const [selectedTransportMode, setSelectedTransportMode] = useState('Taxi');
  const [mapTelemetry, setMapTelemetry] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

  // Quick AI command inside Bento
  const [quickAiCommand, setQuickAiCommand] = useState('');
  const [isAiExecuting, setIsAiExecuting] = useState(false);
  const [aiFeedback, setAiFeedback] = useState(null);
  const [flightSearch, setFlightSearch] = useState(null);
  const [hotelResults, setHotelResults] = useState([]);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerError, setOfferError] = useState('');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadTripData = async () => {
    setIsLoading(true);
    try {
      const tripRes = await tripService.getTripById(id);
      if (tripRes && (tripRes.data || tripRes.title)) {
        const fetchedTrip = tripRes.data || tripRes;
        setTrip(fetchedTrip);

        // Fetch attached itinerary
        try {
          const itinRes = await itineraryService.getItineraryByTripId(fetchedTrip._id);
          if (itinRes && (itinRes.data || itinRes.days)) {
            setItinerary(itinRes.data || itinRes);
          }
        } catch (itinErr) {
          console.warn('[TripWorkspace]: Itinerary fallback');
        }
      }
    } catch (err) {
      console.error('[TripWorkspace Error]:', err);
      addToast('Could not load trip workspace data.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadTripData();
  }, [id]);

  useEffect(() => {
    if (!trip || !['flights', 'stay'].includes(activeTab)) return;
    let cancelled = false;
    const loadOffers = async () => {
      setOfferLoading(true);
      setOfferError('');
      try {
        if (activeTab === 'flights') {
          const response = await flightService.searchFlights({
            originAirport: trip.origin?.code || trip.origin?.city || trip.origin?.name || '',
            destinationAirport: trip.destinations?.[0]?.code || destName,
            departureDate: trip.dates?.startDate,
            returnDate: trip.dates?.endDate,
            travelersCount: trip.travelers?.count || 1,
            cabinClass: trip.preferences?.cabinClass || 'economy',
          });
          if (!cancelled) setFlightSearch(response?.data?.data || response?.data || null);
        } else {
          const response = await hotelService.searchHotels({
            destination: destName,
            checkIn: trip.dates?.startDate,
            checkOut: trip.dates?.endDate,
            guests: { adults: trip.travelers?.count || 1, children: 0 },
            tripId: trip._id,
          });
          if (!cancelled) setHotelResults(response?.data?.results || []);
        }
      } catch (error) {
        if (!cancelled) setOfferError(activeTab === 'flights' ? 'Flight search links are unavailable right now. Check the route and try again.' : 'Hotel offers are unavailable right now. Review the trip data and try again.');
      } finally {
        if (!cancelled) setOfferLoading(false);
      }
    };
    loadOffers();
    return () => { cancelled = true; };
  }, [activeTab, trip?._id]);

  // Handlers for activity editing & AI commands
  const handleAddActivity = async (dayNumber, activityData) => {
    if (!itinerary) return;
    try {
      const res = await itineraryService.addActivity(itinerary._id, { dayNumber, ...activityData });
      if (res?.data) setItinerary(res.data);
      addToast(`Activity added to Day ${dayNumber}.`, 'success');
    } catch (err) {
      addToast('Failed to add activity.', 'error');
    }
  };

  const handleDeleteActivity = async (dayNumber, activityId) => {
    if (!itinerary) return;
    try {
      const res = await itineraryService.deleteActivity(itinerary._id, dayNumber, activityId);
      if (res?.data) setItinerary(res.data);
      addToast('Activity removed.', 'info');
    } catch (err) {
      addToast('Failed to delete activity.', 'error');
    }
  };

  const handleReorderActivities = async (dayNumber, orderedActivityIds) => {
    if (!itinerary) return;
    try {
      const res = await itineraryService.reorderActivities(itinerary._id, dayNumber, orderedActivityIds);
      if (res?.data) setItinerary(res.data);
    } catch (err) {
      console.error('[Reorder Error]:', err);
    }
  };

  const handleRegenerateDay = async (dayNumber) => {
    if (!itinerary) return;
    try {
      const res = await itineraryService.regenerateDay(itinerary._id, dayNumber);
      if (res?.data) setItinerary(res.data);
      addToast(`Day ${dayNumber} regenerated successfully.`, 'success');
    } catch (err) {
      addToast('Failed to regenerate day.', 'error');
    }
  };

  const handleExecuteAiCommand = async (commandPrompt) => {
    if (!trip) return;
    setIsAiExecuting(true);
    try {
      const res = await tripService.executeAiCommand(trip._id, commandPrompt);
      if (res?.data?.itinerary) {
        setItinerary(res.data.itinerary);
      }
      if (res?.data?.trip) {
        setTrip(res.data.trip);
      }
      setAiFeedback(res?.message || 'Itinerary adjusted by AI Copilot.');
      addToast(res?.message || 'Trip updated by AI Copilot.', 'success');
      setQuickAiCommand('');
      return res?.data;
    } catch (err) {
      addToast('AI command failed.', 'error');
    } finally {
      setIsAiExecuting(false);
    }
  };

  const handleSaveTrip = async () => {
    if (!trip) return;
    try {
      await tripService.updateTrip(trip._id, { status: 'saved' });
      setTrip((current) => ({ ...current, status: 'saved' }));
      addToast('Trip blueprint saved to your account.', 'success');
    } catch (error) {
      addToast('Trip could not be saved. Please try again.', 'error');
    }
  };

  const handleExportTrip = () => {
    window.print();
  };

  const workspaceTabs = [
    { id: 'bento', label: 'Bento Dashboard', icon: LayoutGrid },
    { id: 'timeline', label: 'Detailed Itinerary', icon: Clock },
    { id: 'map', label: 'Route Map', icon: MapPin },
    { id: 'budget', label: 'Budget Manager', icon: Wallet },
    { id: 'flights', label: 'Travel & Routes', icon: Plane },
    { id: 'stay', label: 'Stays', icon: Building2 },
    { id: 'prep', label: 'Trip Prep', icon: Backpack },
    ...(!trip?.isReadOnly ? [{ id: 'ai_assistant', label: 'AI Copilot', icon: Bot }] : []),
    { id: 'group', label: 'Group', icon: Users },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6 pb-20 animate-pulse">
        <div className="h-48 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-stone-200 dark:bg-stone-800" />
          <div className="h-8 w-80 rounded bg-stone-200 dark:bg-stone-800" />
          <div className="grid grid-cols-4 gap-4 pt-4">
            <div className="h-10 rounded bg-stone-100 dark:bg-stone-800" />
            <div className="h-10 rounded bg-stone-100 dark:bg-stone-800" />
            <div className="h-10 rounded bg-stone-100 dark:bg-stone-800" />
            <div className="h-10 rounded bg-stone-100 dark:bg-stone-800" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800" />
          <div className="lg:col-span-5 h-96 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800" />
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-stone-800 dark:text-stone-200">Trip Not Found</h2>
        <Link to="/my-trips">
          <Button variant="primary" size="md" icon={ArrowLeft}>
            Back to My Trips
          </Button>
        </Link>
      </div>
    );
  }

  const destName = trip.destinations?.[0]?.name || trip.destination?.name || 'Destination';
  const duration = trip.dates?.durationDays || itinerary?.days?.length || 5;
  const currentDayObj = itinerary?.days?.find((d) => d.dayNumber === selectedDay) || itinerary?.days?.[0];
  const currentActivities = currentDayObj?.activities || [];

  return (
    <div className="space-y-6 pb-24">
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. TOP BENTO HEADER: ROUTE, METRICS & CONTROLS               */}
      {/* ───────────────────────────────────────────────────────────── */}
      <TripHeader
        trip={trip}
        itinerary={itinerary}
        onBookFlights={() => setActiveTab('flights')}
        onShareTrip={async () => {
          try {
            const response = await tripService.setSharing(trip._id, true);
            const updatedTrip = response?.data || response;
            setTrip(updatedTrip);
            await navigator.clipboard.writeText(`${window.location.origin}/share/trip/${updatedTrip.shareSettings.shareCode}`);
            addToast('Read-only public trip link copied.', 'success');
          } catch (error) {
            addToast(error.customMessage || 'Could not enable trip sharing.', 'error');
          }
        }}
        onExportTrip={handleExportTrip}
        onSaveTrip={!trip.isReadOnly ? handleSaveTrip : null}
        onInviteGroup={() => setActiveTab('group')}
        isReadOnly={trip.isReadOnly}
      />

      {trip.isReadOnly && <div className="rounded-lg border border-stone-300 bg-stone-100 px-4 py-3 text-sm text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300">You have view-only access to this trip. Ask the owner for editor access to make changes.</div>}

      {/* Navigation Tabs Bar */}
      <Tabs tabs={workspaceTabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* ───────────────────────────────────────────────────────────── */}
      {/* FLAGSHIP TAB: BENTO GRID DASHBOARD                             */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeTab === 'bento' && (
        <div className="space-y-6">
          {/* Main Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ── BENTO TILE 1: DAY-BY-DAY ITINERARY STREAM (7 cols) ── */}
            <div className="lg:col-span-7 space-y-4">
              <Card className="p-6 border border-stone-200 dark:border-stone-800 space-y-5 bg-white dark:bg-stone-900">
                {/* Day Switcher Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-stone-800">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-secondary-600 dark:text-secondary-400 uppercase tracking-wider">
                      Daily Pacing & Activities
                    </span>
                    <h2 className="text-xl font-black text-stone-900 dark:text-white">
                      Day {selectedDay}: {currentDayObj?.title || 'City Highlights'}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={RefreshCw}
                      className="text-xs"
                      onClick={() => handleRegenerateDay(selectedDay)}
                    >
                      Regenerate Day
                    </Button>
                  </div>
                </div>

                {/* Horizontal Day Selector Pills (styled as modern rounded-lg) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                  {(itinerary?.days || []).map((day) => {
                    const isSelected = day.dayNumber === selectedDay;
                    return (
                      <button
                        key={day.dayNumber}
                        type="button"
                        onClick={() => setSelectedDay(day.dayNumber)}
                        className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors border ${
                          isSelected
                            ? 'text-white border-secondary-500'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border-stone-200/80 dark:border-stone-700 hover:bg-stone-200 dark:hover:bg-stone-700'
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="bento-day-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            className="absolute inset-0 rounded-[7px] bg-[#24231F] dark:bg-[#B85C3B] -z-10"
                          />
                        )}
                        Day {day.dayNumber}
                      </button>
                    );
                  })}
                </div>

                {/* Activity Timeline List */}
                <div className="space-y-3.5 pt-1">
                  {currentActivities.length === 0 ? (
                    <div className="p-8 text-center text-stone-400 text-xs">
                      No activities planned for Day {selectedDay} yet.
                    </div>
                  ) : (
                    <AnimatePresence mode="popLayout">
                    {currentActivities.map((act, idx) => {
                      const transportModeText = act.distanceToNextKm
                        ? `${act.distanceToNextKm} km · ~${act.transportDurationMinutes || 15} min via ${act.transportModeToNext || 'Cab'}`
                        : `Transit: ~${act.transportDurationMinutes || 15} min via ${act.transportModeToNext || 'Local Transit'}`;
                      return (
                        <motion.div
                          key={act._id || `${selectedDay}-${idx}`}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.2), ease: [0.22, 1, 0.36, 1] }}
                          className="p-4 rounded-lg border border-[#DED3C2] dark:border-[#3A362F] bg-[#F6F1E8] dark:bg-[#1F1D19] hover:border-[#B85C3B]/60 transition-colors space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <ActivityPhoto
                                activity={act}
                                destination={destName}
                                tripId={id}
                                activityKey={`${selectedDay}-${act._id || idx}`}
                                className="h-16 w-16 rounded-lg border border-stone-200 object-cover dark:border-stone-700"
                              />
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10px] font-bold text-secondary-600 dark:text-secondary-400 uppercase tracking-wider">
                                    {act.time || 'Activity'}
                                  </span>
                                  {act.durationMinutes && (
                                    <span className="text-[10px] text-stone-500">{act.durationMinutes} mins</span>
                                  )}
                                  {act.category && (
                                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-stone-200/70 dark:bg-stone-700/60 text-stone-700 dark:text-stone-300 font-semibold">
                                      {act.category}
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-bold text-sm text-stone-900 dark:text-white">
                                  {act.activity || act.title}
                                </h4>
                                <p className="text-xs text-stone-500 dark:text-stone-400 line-clamp-2">
                                  {act.description || act.location}
                                </p>
                                {act.openingHours && (
                                  <p className="text-[11px] text-stone-400">Hours: {act.openingHours}</p>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-2 shrink-0">
                              <span className="text-xs font-black text-stone-900 dark:text-white">
                                {act.estimatedCost > 0 ? `~₹${Number(act.estimatedCost).toLocaleString('en-IN')}` : 'Free / Local'}
                              </span>
                              {act.mapUrl && (
                                <a href={act.mapUrl} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#C96B45] hover:underline">
                                  Open Map
                                </a>
                              )}
                              <button
                                onClick={() => handleDeleteActivity(selectedDay, act._id || idx)}
                                className="text-stone-400 hover:text-rose-500 p-1 transition"
                                title="Remove activity"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-stone-200/60 dark:border-stone-700/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
                            <span className="flex items-center gap-1">
                              <Navigation className="w-3 h-3 text-secondary-500" />
                              {transportModeText}
                            </span>
                            <span className="font-medium text-stone-400">
                              {act.location || destName}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                    </AnimatePresence>
                  )}
                </div>

                {/* Nearby Restaurants for Selected Day */}
                {Array.isArray(currentDayObj?.recommendedRestaurants) && currentDayObj.recommendedRestaurants.length > 0 && (
                  <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C96B45]">
                        <Utensils className="w-3.5 h-3.5" /> Nearby Dining for Day {selectedDay}
                      </span>
                      <span className="text-[11px] text-stone-400">Near Day {selectedDay} route</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {currentDayObj.recommendedRestaurants.slice(0, 3).map((rest, rIdx) => (
                        <div key={rest.restaurantId || rest.name || rIdx} className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800/60 overflow-hidden flex flex-col justify-between">
                          {rest.imageUrl ? (
                            <img src={rest.imageUrl.startsWith('/api/') ? rest.imageUrl : `/api/images/proxy?url=${encodeURIComponent(rest.imageUrl)}`} alt={rest.name} className="h-24 w-full object-cover" loading="lazy" />
                          ) : (
                            <div className="h-16 flex items-center justify-center bg-stone-100 dark:bg-stone-800 text-stone-400 text-[10px]">
                              <Utensils className="w-4 h-4 mr-1" /> Map dining directory
                            </div>
                          )}
                          <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                            <div>
                              <p className="font-bold text-xs text-stone-900 dark:text-white line-clamp-1">{rest.name}</p>
                              <p className="text-[11px] text-stone-500 line-clamp-1">{rest.cuisine}{rest.vegetarianFriendly ? ' · Veg friendly' : ''}</p>
                              {rest.distanceKm !== null && rest.distanceKm !== undefined && (
                                <p className="text-[10px] text-stone-400">{rest.distanceKm} km from cluster</p>
                              )}
                            </div>
                            {rest.mapUrl && (
                              <a href={rest.mapUrl} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#C96B45] hover:underline pt-1 inline-block">
                                Open Map
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {/* ── BENTO TILE 2: INTERACTIVE LEAFLET ROUTE MAP (5 cols) ── */}
            <div className="lg:col-span-5 space-y-4">
              <Card className="p-5 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                    <MapPin className="w-4 h-4" />
                    <h3 className="text-xs font-bold uppercase tracking-wider">Interactive Route Map</h3>
                  </div>
                  <Badge variant="secondary" size="sm">Day {selectedDay} Sequence</Badge>
                </div>
                <p className="text-xs text-stone-500">
                  Sequential attraction pins with real coordinates and route connectivity.
                </p>
                <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700">
                  <Suspense fallback={<div className="h-64 bg-stone-100 dark:bg-stone-800 animate-pulse" />}>
                    <MapView trip={trip} itinerary={itinerary} selectedDay={selectedDay} activeMode={selectedTransportMode} onModeChange={setSelectedTransportMode} onTelemetryChange={setMapTelemetry} />
                  </Suspense>
                </div>
              </Card>

              {/* Trip Intelligence Quick Telemetry */}
              <TripIntelligence trip={trip} itinerary={itinerary} telemetry={mapTelemetry} />
            </div>
          </div>

          {/* Bottom Bento Row: 3 Modular Auxiliary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* ── BENTO TILE 3: LIVE BUDGET OVERVIEW (4 cols) ── */}
            <Card className="p-6 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-olive-600 dark:text-olive-400">
                  <Wallet className="w-4 h-4" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">Budget Allocation</h3>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-stone-900 dark:text-white">
                    ₹{(trip.budget?.total || 50000).toLocaleString()}
                  </span>
                  <span className="text-xs text-olive-600 font-bold">Planned Total</span>
                </div>
                <p className="text-xs text-stone-500">
                  Calculated against daily attraction fees, accommodations, and transit corridors.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs font-bold"
                onClick={() => setActiveTab('budget')}
              >
                Open Full Budget Manager
              </Button>
            </Card>

            {/* ── BENTO TILE 4: DESTINATION OVERVIEW (4 cols) ── */}
            <Card className="p-6 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                  <Compass className="w-4 h-4" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">Destination Dossier</h3>
                </div>
                <h4 className="text-lg font-black text-stone-900 dark:text-white">
                  {destName}{trip.destinations?.[0]?.state ? `, ${trip.destinations[0].state}` : ''}
                </h4>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {trip.origin?.name ? `From ${trip.origin.name} · ` : ''}India · {duration} Days
                  {trip.transportPlan?.roadDistanceKm ? ` · ~${trip.transportPlan.roadDistanceKm} km route` : ''}
                </p>
              </div>
              {trip.hotels?.[0] ? (
                <div className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-900 dark:text-white truncate">{trip.hotels[0].name}</span>
                    <button onClick={() => setActiveTab('stay')} className="text-[#C96B45] font-semibold hover:underline shrink-0 ml-2">Stays</button>
                  </div>
                  <p className="text-[11px] text-stone-400 truncate">{trip.hotels[0].address}</p>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-300 flex items-center justify-between">
                  <span>Coordinates Resolved (India)</span>
                  <span className="font-bold text-secondary-600">Active Blueprint</span>
                </div>
              )}
            </Card>

            {!trip.isReadOnly && <>
            {/* ── BENTO TILE 5: QUICK AI COPILOT COMMANDS (4 cols) ── */}
            <Card className="p-6 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-secondary-600 dark:text-secondary-400">
                  <Sparkles className="w-4 h-4" />
                  <h3 className="text-xs font-bold uppercase tracking-wider">AI Copilot Quick Commands</h3>
                </div>
                <p className="text-xs text-stone-500">
                  Instruct the AI to adjust Day {selectedDay} or tune the trip:
                </p>

                {/* Quick suggestions */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    `Make Day ${selectedDay} cheaper`,
                    'Add outdoor scenic stop',
                    'Find recommended lunch',
                  ].map((cmd) => (
                    <button
                      key={cmd}
                      onClick={() => handleExecuteAiCommand(cmd)}
                      disabled={isAiExecuting}
                      className="text-[10px] px-2.5 py-1 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-medium hover:bg-secondary-50 dark:hover:bg-stone-700 transition border border-stone-200 dark:border-stone-700"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input box */}
              <div className="flex gap-1.5 pt-2">
                <input
                  type="text"
                  value={quickAiCommand}
                  onChange={(e) => setQuickAiCommand(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && quickAiCommand.trim() && handleExecuteAiCommand(quickAiCommand)}
                  placeholder="e.g., Add a coffee break..."
                  className="flex-1 px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-secondary-500"
                />
                <button
                  onClick={() => quickAiCommand.trim() && handleExecuteAiCommand(quickAiCommand)}
                  disabled={isAiExecuting || !quickAiCommand.trim()}
                  className="px-3 py-2 rounded-lg bg-secondary-600 hover:bg-secondary-500 text-white text-xs font-bold disabled:opacity-50 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              {aiFeedback && (
                <span className="text-[11px] text-secondary-600 font-medium block">
                  {aiFeedback}
                </span>
              )}
            </Card>
            </>}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* OTHER EXISTING WORKING TABS (PRESERVED FUNCTIONALITY)        */}
      {/* ───────────────────────────────────────────────────────────── */}
      {/* TAB 2: DETAILED TIMELINE */}
      {activeTab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <InteractiveTimeline
              itinerary={itinerary}
              tripId={id}
              destination={destName}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              onAddActivity={handleAddActivity}
              onDeleteActivity={handleDeleteActivity}
              onReorderActivities={handleReorderActivities}
              onRegenerateDay={handleRegenerateDay}
            />
          </div>
          <div className="lg:col-span-5 space-y-6">
            <TripIntelligence trip={trip} itinerary={itinerary} telemetry={mapTelemetry} />
            <Suspense fallback={<div className="h-64 rounded-xl bg-stone-100 dark:bg-stone-800 animate-pulse" />}>
              <MapView trip={trip} itinerary={itinerary} selectedDay={selectedDay} activeMode={selectedTransportMode} onModeChange={setSelectedTransportMode} onTelemetryChange={setMapTelemetry} />
            </Suspense>
            <ToursAndTickets destination={destName} />
          </div>
        </div>
      )}

      {/* TAB 3: ROUTE MAP */}
      {activeTab === 'map' && (
        <Card className="p-6 border border-stone-200 dark:border-stone-800">
          <Suspense fallback={<div className="h-80 rounded-xl bg-stone-100 dark:bg-stone-800 animate-pulse" />}>
            <MapView trip={trip} itinerary={itinerary} selectedDay={selectedDay} activeMode={selectedTransportMode} onModeChange={setSelectedTransportMode} onTelemetryChange={setMapTelemetry} />
          </Suspense>
        </Card>
      )}

      {/* TAB 4: BUDGET */}
      {activeTab === 'budget' && (
        <Suspense fallback={<div className="h-80 rounded-xl bg-stone-100 dark:bg-stone-800 animate-pulse" />}>
          <BudgetView trip={trip} itinerary={itinerary} />
        </Suspense>
      )}

      {/* TAB 5: MULTI-MODAL INDIA TRAVEL & TRANSPORT */}
      {activeTab === 'flights' && (
        <div className="space-y-6">
          {trip.transportPlan && (
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 dark:border-stone-800 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-stone-900 dark:text-white">
                    India Route Options: {trip.transportPlan.origin} to {trip.transportPlan.destination}
                  </h3>
                  <p className="text-xs text-stone-500">
                    {trip.transportPlan.roadDistanceKm ? `Road distance ~${trip.transportPlan.roadDistanceKm} km · ` : ''}
                    Recommended mode: {trip.transportPlan.recommendedMode} (all fares are estimates; confirm live tickets with providers)
                  </p>
                </div>
                {trip.transportPlan.mapsRouteUrl && (
                  <a href={trip.transportPlan.mapsRouteUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200">
                    Google Maps Route
                  </a>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {(trip.transportPlan.intercityOptions || []).map((opt, idx) => (
                  <div key={`${opt.mode}-${idx}`} className={`rounded-xl border p-4 space-y-2 ${opt.recommended ? 'border-[#C96B45] bg-[#C96B45]/5' : 'border-stone-200 dark:border-stone-800'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-stone-900 dark:text-white">{opt.mode}</span>
                      {opt.recommended && <Badge variant="secondary" size="xs">Recommended</Badge>}
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300">{opt.provider}</p>
                    <p className="text-xs text-stone-500">{opt.departure} -&gt; {opt.arrival} · {opt.estimatedDurationText}</p>
                    <p className="text-xs font-semibold text-[#1C1B18] dark:text-white">
                      Estimated fare range: ~₹{Number(opt.estimatedGroupRoundTripInr || 0).toLocaleString('en-IN')} round trip for group (~₹{Number(opt.estimatedCostPerPersonInr || 0).toLocaleString('en-IN')}/person)
                    </p>
                    <p className="text-[11px] text-stone-400">{opt.notes}</p>
                    <div className="pt-1 flex flex-wrap gap-2">
                      {opt.bookingUrl && (
                        <a href={opt.bookingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#C96B45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#128B87]">
                          Check Live Availability
                        </a>
                      )}
                      {opt.secondaryBookingUrl && (
                        <a href={opt.secondaryBookingUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:text-stone-200">
                          IRCTC Portal
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {Array.isArray(trip.transportPlan.localTransportOptions) && trip.transportPlan.localTransportOptions.length > 0 && (
                <div className="rounded-lg bg-stone-50 dark:bg-stone-800/60 p-4 space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-200">Local Getting Around in {destName}</span>
                  <ul className="text-xs text-stone-600 dark:text-stone-300 space-y-1">
                    {trip.transportPlan.localTransportOptions.map((item) => (
                      <li key={item}>- {item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}

          <Card className="p-8 space-y-4">
            <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400">
              <Plane className="w-6 h-6" />
              <h3 className="text-xl font-bold">Domestic Flight Search Links</h3>
            </div>
            <p className="text-xs text-stone-500">
              Compare live domestic fares from {trip.origin?.name || 'your origin'} to {destName} on partner search sites.
            </p>
            {offerLoading && <Spinner size="md" />}
            {offerError && <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{offerError}</div>}
            {!offerLoading && !offerError && flightSearch && <FlightHandoffCard searchParams={flightSearch.searchParams} handoffLinks={flightSearch.handoffLinks} />}
          </Card>
        </div>
      )}

      {/* TAB 6: STAY (REAL INDIAN HOTEL DIRECTORY WITH PHOTOS) */}
      {activeTab === 'stay' && (
        <Card className="p-8 space-y-5">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Building2 className="w-6 h-6" />
            <h3 className="text-xl font-bold">Accommodation Directory in {destName}</h3>
          </div>
          <p className="text-xs text-stone-500">
            Real property listings sourced from OpenStreetMap (and Google Places when configured) with verified photos where available. Check provider links for live tariffs in INR (₹).
          </p>
          {trip.hotels?.[0] && (
            <div className="rounded-lg border border-olive-200 bg-olive-50 p-4 text-sm text-olive-900 dark:border-olive-800 dark:bg-olive-950/30 dark:text-olive-200">
              Shortlisted Stay: <strong>{trip.hotels[0].name}</strong> · {trip.hotels[0].address}
            </div>
          )}
          {offerLoading && <Spinner size="md" />}
          {offerError && <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{offerError}</div>}
          {!offerLoading && !offerError && hotelResults.length === 0 && (trip.hotels || []).length === 0 && (
            <p className="text-sm text-stone-500">No directory listings found within 25 km. Check nearby towns on the booking providers.</p>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            {(hotelResults.length > 0 ? hotelResults : trip.hotels || []).slice(0, 8).map((hotel, index) => {
              const imgSrc = hotel.coverImage || hotel.imageUrl;
              return (
                <div key={hotel.hotelId || hotel.name || index} className="overflow-hidden rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 flex flex-col justify-between">
                  <div className="h-44 bg-stone-100 dark:bg-stone-800 relative">
                    {imgSrc ? (
                      <img
                        src={imgSrc.startsWith('/api/') ? imgSrc : `/api/images/proxy?url=${encodeURIComponent(imgSrc)}`}
                        alt={`${hotel.name}, ${hotel.address || destName}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-stone-400 text-xs">
                        <Building2 className="h-7 w-7 mb-1" />
                        No verified property photo available
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-md bg-stone-950/80 px-2.5 py-1 text-[10px] font-semibold text-white">
                      {hotel.providerName || 'Directory Listing'}
                    </span>
                  </div>
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-stone-900 dark:text-white">{hotel.name}</h4>
                        <span className="text-xs font-bold text-[#C96B45] shrink-0">
                          {hotel.pricePerNight?.amount
                            ? `~₹${Number(hotel.pricePerNight.amount).toLocaleString('en-IN')}/nt`
                            : hotel.pricePerNight > 0
                              ? `~₹${Number(hotel.pricePerNight).toLocaleString('en-IN')}/nt`
                              : 'Verify live tariff'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500">{hotel.address || destName}</p>
                      <p className="text-[11px] text-stone-400 capitalize">
                        {(hotel.accommodationType || hotel.roomType || 'Stay').replace(/_/g, ' ')}
                        {hotel.distanceFromCenterKm ? ` · ${hotel.distanceFromCenterKm} km from center` : ''}
                        {hotel.rating ? ` · Rating ${hotel.rating}` : ''}
                      </p>
                      {Array.isArray(hotel.amenities) && hotel.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {hotel.amenities.slice(0, 4).map((am) => (
                            <span key={am} className="rounded bg-stone-100 dark:bg-stone-800 px-2 py-0.5 text-[10px] text-stone-600 dark:text-stone-300">{am}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                      {!trip.isReadOnly && (
                        (trip.hotels || []).some((saved) => saved.name && saved.name === hotel.name) ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#747653]/40 bg-[#747653]/10 px-2.5 py-1.5 text-xs font-semibold text-[#8A4A2F] dark:text-[#A9AB84]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Shortlisted for the group
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              try {
                                await hotelService.attachHotelToTrip(trip._id, hotel);
                                await loadTripData();
                                addToast('Hotel shortlisted on this trip for the whole group.', 'success');
                              } catch {
                                addToast('Could not attach hotel.', 'error');
                              }
                            }}
                          >
                            Shortlist Stay
                          </Button>
                        )
                      )}
                      {(hotel.bookingOptions?.length ? hotel.bookingOptions.slice(0, 2) : [{ provider: 'Booking Link', url: hotel.bookingUrl }]).map((opt) => (
                        opt?.url && (
                          <a
                            key={opt.provider}
                            href={opt.url}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-stone-700 px-2.5 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800"
                          >
                            {opt.provider}
                          </a>
                        )
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* TAB 7: AI ASSISTANT */}
      {activeTab === 'ai_assistant' && (
        <div className="max-w-2xl mx-auto">
          <AiTripAssistant tripId={trip._id} destination={destName} onExecuteCommand={handleExecuteAiCommand} />
        </div>
      )}

      {activeTab === 'prep' && (
        <TripPrepPanel
          trip={trip}
          itinerary={itinerary}
          onTripUpdated={(updatedTrip) => setTrip((current) => ({ ...current, ...updatedTrip }))}
        />
      )}

      {activeTab === 'group' && (
        <div className="space-y-6">
          <GroupPlanPanel
            trip={trip}
            itinerary={itinerary}
            onTripUpdated={(updatedTrip) => setTrip((current) => ({ ...current, ...updatedTrip }))}
          />
          <GroupConsensusPanel
            trip={trip}
            itinerary={itinerary}
            onTripUpdated={(updatedTrip) => setTrip((current) => ({ ...current, ...updatedTrip }))}
          />
          <TripDiscussion trip={trip} onTripChanged={loadTripData} />
        </div>
      )}
    </div>
  );
};

export default TripWorkspace;
