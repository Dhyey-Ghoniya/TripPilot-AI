import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Plane,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Button from '../../components/ui/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/ui/Badge';
import StatCard from '../../components/ui/StatCard';
import PageHeader from '../../components/common/PageHeader';
import Tabs from '../../components/common/Tabs';
import TripPilotChat from '../../components/chat/TripPilotChat';
import { StaggerItem } from '../../components/common/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import tripService from '../../services/tripService';
import { getProxiedImageUrl } from '../../utils/imageUrl';

const FALLBACK_TRIP_IMAGE =
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80';

const UserDashboard = () => {
  const { user } = useAuth();
  const greetingName = user?.firstName || 'Traveler';

  const [userTrips, setUserTrips] = useState([]);
  const [totalTrips, setTotalTrips] = useState(0);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [tripFilter, setTripFilter] = useState('all');

  useEffect(() => {
    let isMounted = true;

    const loadTrips = async () => {
      try {
        if (typeof tripService?.getMyTrips !== 'function') {
          throw new TypeError('Trip service does not provide getMyTrips.');
        }
        const res = await tripService.getMyTrips({ limit: 20 });
        const trips = res?.data?.trips || res?.trips || [];
        const tripList = Array.isArray(trips) ? trips : [];
        const responseTotal = res?.data?.total ?? res?.total;
        if (isMounted) {
          setUserTrips(tripList);
          setTotalTrips(Number.isFinite(Number(responseTotal)) ? Number(responseTotal) : tripList.length);
        }
      } catch (error) {
        console.error('[UserDashboard] Could not load trips.', error);
        if (isMounted) {
          setUserTrips([]);
          setTotalTrips(0);
        }
      } finally {
        if (isMounted) setIsLoadingTrips(false);
      }
    };

    loadTrips();
    return () => {
      isMounted = false;
    };
  }, []);

  const stats = useMemo(() => {
    const upcoming = userTrips.filter((t) => ['upcoming', 'confirmed'].includes(t.status)).length;
    const planning = userTrips.filter((t) => ['planning', 'draft', 'saved'].includes(t.status || 'planning')).length;
    const completed = userTrips.filter((t) => t.status === 'completed').length;
    const totalBudget = userTrips.reduce((sum, t) => sum + (Number(t.budget?.total) || 0), 0);
    return { upcoming, planning, completed, totalBudget };
  }, [userTrips]);

  const filteredTrips = useMemo(() => {
    if (tripFilter === 'upcoming') {
      return userTrips.filter((t) => ['upcoming', 'confirmed'].includes(t.status));
    }
    if (tripFilter === 'planning') {
      return userTrips.filter((t) => ['planning', 'draft', 'saved'].includes(t.status || 'planning'));
    }
    if (tripFilter === 'completed') {
      return userTrips.filter((t) => t.status === 'completed');
    }
    return userTrips;
  }, [userTrips, tripFilter]);

  const budgetChartData = useMemo(
    () =>
      userTrips.slice(0, 6).map((trip) => ({
        name: (trip.destinations?.[0]?.name || trip.destination?.name || trip.title || 'Trip').slice(0, 14),
        budget: Number(trip.budget?.total) || 0,
      })),
    [userTrips]
  );

  const latestTrip = filteredTrips[0] || userTrips[0] || null;

  const tripTabs = [
    { id: 'all', label: 'All Trips', count: userTrips.length },
    { id: 'upcoming', label: 'Upcoming', count: stats.upcoming },
    { id: 'planning', label: 'Planning', count: stats.planning },
    { id: 'completed', label: 'Completed', count: stats.completed },
  ];

  const formatDate = (value) => {
    if (!value) return 'Recently updated';
    const parsed = new Date(value);
    return isNaN(parsed.getTime())
      ? 'Recently updated'
      : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-8 pb-16">
      <PageHeader
        kicker="Travel Workspace"
        title={`Good day, ${greetingName}`}
        description="Review upcoming journeys, active itinerary plans, budget allocations, and continue planning with your AI Travel Copilot."
        actions={
          <>
            <Link to="/my-trips">
              <Button variant="outline" size="md" icon={Compass}>
                Manage All Trips
              </Button>
            </Link>
            <Link to="/plan-trip">
              <Button variant="teal" size="md" icon={Plus}>
                Plan New Trip
              </Button>
            </Link>
          </>
        }
      />

      {/* SHADCN-INSPIRED KPI STATS ROW */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem index={0}>
          <StatCard
            label="Total Trips"
            value={isLoadingTrips ? '...' : totalTrips}
            helper="Saved in your account"
            icon={Plane}
            tone="teal"
          />
        </StaggerItem>
        <StaggerItem index={1}>
          <StatCard
            label="Upcoming"
            value={isLoadingTrips ? '...' : stats.upcoming}
            helper="Ready for departure"
            icon={Calendar}
            tone="emerald"
          />
        </StaggerItem>
        <StaggerItem index={2}>
          <StatCard
            label="In Planning"
            value={isLoadingTrips ? '...' : stats.planning}
            helper="Drafts and saved blueprints"
            icon={Clock}
            tone="orange"
          />
        </StaggerItem>
        <StaggerItem index={3}>
          <StatCard
            label="Planned Budget"
            value={isLoadingTrips ? '...' : `₹${stats.totalBudget.toLocaleString('en-IN')}`}
            helper={`${stats.completed} completed trip(s)`}
            icon={Wallet}
            tone="navy"
          />
        </StaggerItem>
      </div>

      {/* OVERVIEW: TRIP BLUEPRINTS + BUDGET VISUALIZATION + RECENT ACTIVITY */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Trip Overview
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch status filters or open a workspace directly
                </p>
              </div>
              <Link to="/my-trips" className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400">
                View All Trips
              </Link>
            </div>

            <Tabs tabs={tripTabs} activeTab={tripFilter} onChange={setTripFilter} />

            {isLoadingTrips ? (
              <div className="space-y-3 animate-pulse py-4">
                <div className="h-28 rounded-xl bg-slate-100 dark:bg-slate-800" />
                <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />
              </div>
            ) : filteredTrips.length > 0 ? (
              <div className="space-y-4">
                {latestTrip && (
                  <div className="flex flex-col sm:flex-row gap-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="h-36 w-full shrink-0 overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800 sm:w-44">
                      <img
                        src={getProxiedImageUrl(
                          latestTrip.destinations?.[0]?.coverImage ||
                            latestTrip.destination?.coverImage ||
                            FALLBACK_TRIP_IMAGE
                        )}
                        alt={latestTrip.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="secondary" size="sm">
                            {latestTrip.status || 'planning'}
                          </Badge>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {latestTrip.dates?.durationDays || 5} Days
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white truncate">
                          {latestTrip.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-teal-600" />
                          {latestTrip.destinations?.[0]?.name || latestTrip.destination?.name || 'Destination'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Budget: ₹{(latestTrip.budget?.total || 50000).toLocaleString('en-IN')}
                        </span>
                        <Link to={`/trips/${latestTrip._id}`}>
                          <Button variant="primary" size="sm" icon={ArrowRight}>
                            Open Full Workspace
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {filteredTrips.slice(1, 4).length > 0 && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {filteredTrips.slice(1, 4).map((trip) => (
                      <Link
                        key={trip._id}
                        to={`/trips/${trip._id}`}
                        className="group rounded-xl border border-slate-200/80 bg-white p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400/70 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="neutral" size="xs">
                            {trip.status || 'planning'}
                          </Badge>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-teal-600" />
                        </div>
                        <p className="mt-2.5 text-xs font-bold text-slate-900 dark:text-white truncate">
                          {trip.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                          {trip.destinations?.[0]?.name || trip.destination?.name || 'Destination'}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  No trips in this category yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Use the AI Travel Copilot below or start a new itinerary in the planner.
                </p>
                <Link to="/plan-trip" className="inline-block pt-1">
                  <Button variant="teal" size="sm" icon={Plus}>
                    Plan your first trip
                  </Button>
                </Link>
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT COLUMN: BUDGET VISUALIZATION + RECENT ACTIVITY */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Budget Allocation
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Planned budget across recent trips</p>
              </div>
              <Badge variant="accent" size="xs">INR</Badge>
            </div>

            {budgetChartData.length > 0 ? (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EB" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#788493' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#788493' }} axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Budget']}
                      contentStyle={{ borderRadius: '8px', borderColor: '#E4E7EB', fontSize: '12px' }}
                    />
                    <Bar dataKey="budget" fill="#226867" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-40 rounded-lg border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-xs text-slate-500">
                Create a trip to visualize planned budgets.
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Recent Activity
              </h2>
              <Link to="/profile" className="text-xs font-semibold text-slate-500 hover:text-teal-600">
                Profile
              </Link>
            </div>

            {userTrips.length > 0 ? (
              <div className="space-y-3">
                {userTrips.slice(0, 4).map((trip) => (
                  <div
                    key={trip._id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{trip.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Updated {formatDate(trip.updatedAt || trip.createdAt)}
                      </p>
                    </div>
                    <Link
                      to={`/trips/${trip._id}`}
                      className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400 shrink-0"
                    >
                      Open
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Recent trip edits and generated blueprints will appear here.
              </p>
            )}
          </Card>
        </div>
      </div>

      {/* EMBEDDED UNIFIED TRIPPILOT CHATBOT */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            AI Travel Copilot Workspace
          </h2>
          <Badge variant="secondary" size="sm">Connected to live planner</Badge>
        </div>

        <TripPilotChat
          title="TripPilot AI Copilot Workspace"
          className="max-w-none shadow-soft border-slate-200/80 dark:border-slate-800"
        />
      </section>
    </div>
  );
};

export default UserDashboard;
