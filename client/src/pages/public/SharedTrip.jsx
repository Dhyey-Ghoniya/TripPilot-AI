import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  Calendar,
  Clock,
  Hotel,
  IndianRupee,
  MapPin,
  Plane,
  Train,
  Users,
  Wallet,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import tripService from '../../services/tripService';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

const transportIcon = (mode = '') => {
  const lower = mode.toLowerCase();
  if (lower.includes('flight')) return Plane;
  if (lower.includes('train')) return Train;
  if (lower.includes('bus')) return Bus;
  return MapPin;
};

const SharedTrip = () => {
  const { shareCode } = useParams();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadSharedTrip = async () => {
      setIsLoading(true);
      try {
        const response = await tripService.getSharedTrip(shareCode);
        if (!cancelled) setTrip(response?.data || response);
      } catch (requestError) {
        if (!cancelled) setError(requestError.customMessage || 'This shared trip is unavailable or the link has expired.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    if (shareCode) loadSharedTrip();
    return () => { cancelled = true; };
  }, [shareCode]);

  const trails = useMemo(() => {
    if (!trip) return { days: [], flights: [], hotels: [], transportOptions: [], breakdown: [], activityCount: 0 };
    const days = trip.itineraryId?.days || trip.itinerary?.days || [];
    const flights = trip.flights || [];
    const hotels = trip.hotels || [];
    const transportOptions = trip.transportPlan?.intercityOptions || [];
    const source = trip.budget?.breakdown || {};
    const breakdown = [
      { key: 'flights', label: 'Flights', value: source.flights || 0 },
      { key: 'hotel', label: 'Stays', value: source.hotel || 0 },
      { key: 'activities', label: 'Activities', value: source.activities || 0 },
      { key: 'food', label: 'Food', value: source.food || 0 },
      { key: 'transit', label: 'Local transit', value: source.transit || 0 },
      { key: 'misc', label: 'Misc', value: source.misc || 0 },
    ].filter((item) => item.value > 0);
    const activityCount = days.reduce((sum, day) => sum + (day.activities?.length || 0), 0);
    return { days, flights, hotels, transportOptions, breakdown, activityCount };
  }, [trip]);

  if (isLoading) {
    return <div className="page-shell flex min-h-[50vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (error || !trip) {
    return (
      <div className="page-shell py-16">
        <Card className="mx-auto max-w-lg space-y-4 p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Shared trip unavailable</h1>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">{error || 'The shared trip could not be loaded.'}</p>
          <Link to="/"><Button variant="primary" icon={ArrowLeft}>Back to TripPilot</Button></Link>
        </Card>
      </div>
    );
  }

  const destination = trip.destinations?.[0];
  const days = trails.days;
  const durationDays = trip.dates?.durationDays || days.length || 1;
  const groupSize = trip.travelers?.count || 1;
  const currency = trip.budget?.currency || 'INR';
  const totalBudget = trip.budget?.total || 0;
  const perPerson = groupSize > 0 ? Math.round(totalBudget / groupSize) : totalBudget;
  const dateRange = [formatDate(trip.dates?.startDate), formatDate(trip.dates?.endDate)].filter(Boolean).join(' to ');

  return (
    <div className="page-shell space-y-10 py-10 pb-20">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-[#DED3C2] pb-7 dark:border-[#3A362F] lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <Badge variant="secondary" size="sm">Shared group plan - view only</Badge>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3] sm:text-4xl">
            {trip.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              {destination?.name || 'India'}{destination?.state ? `, ${destination.state}` : ''}
            </span>
            {dateRange && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                {dateRange}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              Group of {groupSize}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/plan-trip"><Button variant="primary" iconRight={ArrowRight}>Plan your own trip</Button></Link>
        </div>
      </div>

      {/* Summary numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Calendar, label: 'Duration', value: `${durationDays} ${durationDays === 1 ? 'day' : 'days'}` },
          { icon: Users, label: 'Group size', value: `${groupSize} ${groupSize === 1 ? 'person' : 'people'}` },
          { icon: Wallet, label: 'Total estimate', value: `${currency === 'INR' ? '' : `${currency} `}${formatMoney(totalBudget)}` },
          { icon: IndianRupee, label: 'Per person', value: formatMoney(perPerson) },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <Icon className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              <p className="mt-3 text-xs text-[#6B6257] dark:text-[#C4BCAF]">{item.label}</p>
              <p className="mt-0.5 text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">{item.value}</p>
            </Card>
          );
        })}
      </div>

      <p className="rounded-xl border border-[#DED3C2] bg-white px-4 py-3 text-sm text-[#6B6257] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#C4BCAF]">
        Prices below are plan estimates, not live quotes or confirmed bookings. Confirm fares and availability with each provider before you pay.
      </p>

      {/* Flights */}
      <section className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            <Plane className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            Flights
          </h2>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">Flight options chosen by the group for this trip.</p>
        </div>
        {trails.flights.length === 0 ? (
          <Card className="p-6 text-sm text-[#6B6257] dark:text-[#C4BCAF]">No flights have been added to this plan yet.</Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {trails.flights.map((flight, index) => (
              <Card key={flight._id || index} className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral" size="sm">{flight.direction === 'return' ? 'Return' : 'Outbound'}</Badge>
                    <span className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      {flight.airline || 'Airline'} {flight.flightNumber || ''}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{formatMoney(flight.price)}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                  <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">{flight.departureAirport || 'Origin'}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">{flight.arrivalAirport || 'Destination'}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  {flight.departureTime && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />Departs {formatDate(flight.departureTime)}</span>}
                  <span>{flight.cabinClass || 'Economy'}</span>
                  <span>Status: {flight.status || 'searched'}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Intercity transport */}
      <section className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            <Train className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            Trains, buses, and road options
          </h2>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">Estimated intercity options for the whole group, round trip.</p>
        </div>
        {trails.transportOptions.length === 0 ? (
          <Card className="p-6 text-sm text-[#6B6257] dark:text-[#C4BCAF]">No intercity transport options are listed for this plan.</Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {trails.transportOptions.map((option, index) => {
              const Icon = transportIcon(option.mode);
              return (
                <Card key={`${option.mode}-${index}`} className="space-y-2 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#B85C3B]/25 dark:text-[#E8A87C]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{option.mode || 'Transport'}</p>
                        <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">{option.provider || 'Provider to confirm'}</p>
                      </div>
                    </div>
                    {option.recommended && <Badge variant="emerald" size="sm">Recommended</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                    {option.estimatedDurationText && <span>{option.estimatedDurationText}</span>}
                    {option.estimatedCostPerPersonInr != null && <span>{formatMoney(option.estimatedCostPerPersonInr)} per person</span>}
                    {option.estimatedGroupRoundTripInr != null && <span>{formatMoney(option.estimatedGroupRoundTripInr)} for the group</span>}
                  </div>
                  {option.notes && <p className="text-xs leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{option.notes}</p>}
                  {option.bookingUrl && (
                    <a
                      href={option.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B85C3B] hover:underline dark:text-[#E8A87C]"
                    >
                      Check provider <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Stays */}
      <section className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
            <Hotel className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            Stays
          </h2>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">Hotels and homestays selected for this trip.</p>
        </div>
        {trails.hotels.length === 0 ? (
          <Card className="p-6 text-sm text-[#6B6257] dark:text-[#C4BCAF]">No stays have been added to this plan yet.</Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {trails.hotels.map((hotel, index) => (
              <Card key={hotel._id || index} className="flex flex-col gap-4 p-5 sm:flex-row">
                {hotel.imageUrl ? (
                  <img
                    src={hotel.imageUrl}
                    alt={hotel.name || 'Stay'}
                    loading="lazy"
                    className="h-36 w-full shrink-0 rounded-lg object-cover sm:h-28 sm:w-36"
                  />
                ) : null}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">{hotel.name || 'Stay option'}</h3>
                    {hotel.status && <Badge variant={hotel.status === 'booked' ? 'emerald' : 'neutral'} size="xs">{hotel.status}</Badge>}
                  </div>
                  <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">{[hotel.neighborhood, hotel.address].filter(Boolean).join(', ') || 'Location to confirm'}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                    <span>{hotel.roomType || 'Room'}</span>
                    {hotel.pricePerNight > 0 && <span>{formatMoney(hotel.pricePerNight)} per night</span>}
                    {hotel.totalCost > 0 && <span className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">{formatMoney(hotel.totalCost)} total</span>}
                    {hotel.rating ? <span>Rated {hotel.rating}/5</span> : null}
                  </div>
                  {(hotel.amenities || []).length > 0 && (
                    <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">{(hotel.amenities || []).slice(0, 5).join(', ')}</p>
                  )}
                  {hotel.bookingUrl && (
                    <a
                      href={hotel.bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#B85C3B] hover:underline dark:text-[#E8A87C]"
                    >
                      Check availability <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Day-by-day activities */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Day-by-day activities</h2>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            {trails.activityCount} {trails.activityCount === 1 ? 'activity' : 'activities'} across {durationDays} {durationDays === 1 ? 'day' : 'days'}.
          </p>
        </div>
        {days.length === 0 ? (
          <Card className="p-6 text-sm text-[#6B6257] dark:text-[#C4BCAF]">No itinerary days are available for this shared trip yet.</Card>
        ) : (
          days.map((day) => (
            <Card key={day.dayNumber || day._id} className="space-y-4 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B85C3B] dark:text-[#E8A87C]">
                  Day {day.dayNumber}{day.date ? ` - ${formatDate(day.date)}` : ''}
                </p>
                <h3 className="text-lg font-semibold text-[#24231F] dark:text-[#F3EEE3]">{day.title || day.theme || 'Planned day'}</h3>
              </div>
              <div className="space-y-3">
                {(day.activities || []).length === 0 ? (
                  <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No activities listed for this day.</p>
                ) : (
                  day.activities.map((activity, index) => (
                    <div key={activity._id || index} className="border-l-2 border-[#B85C3B] pl-4 dark:border-[#E8A87C]">
                      <p className="text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C]">
                        {activity.time || activity.timeSlot || 'Activity'}
                      </p>
                      <p className="font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                        {activity.activity || activity.title || 'Planned activity'}
                      </p>
                      <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                        {activity.location || activity.description || 'Location details unavailable'}
                      </p>
                      {activity.estimatedCost > 0 && (
                        <p className="mt-0.5 font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                          About {formatMoney(activity.estimatedCost)} per person (estimate)
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </Card>
          ))
        )}
      </section>

      {/* Budget */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Budget estimate</h2>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">Group estimate of {formatMoney(totalBudget)}, or {formatMoney(perPerson)} per person.</p>
        </div>
        <Card className="space-y-3 p-6">
          {trails.breakdown.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No category breakdown is available. Total estimate: {formatMoney(totalBudget)}.</p>
          ) : (
            trails.breakdown.map((item) => {
              const share = totalBudget > 0 ? Math.round((item.value / totalBudget) * 100) : 0;
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-[#24231F] dark:text-[#F3EEE3]">{item.label}</span>
                    <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">{formatMoney(item.value)} ({share}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EFE8DA] dark:bg-[#2E2B25]">
                    <div className="h-full rounded-full bg-[#B85C3B] dark:bg-[#E8A87C]" style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </Card>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-[#DED3C2] bg-white p-7 text-center dark:border-[#3A362F] dark:bg-[#25231E] sm:p-9">
        <h2 className="font-display text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">Planning a trip with your group?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#6B6257] dark:text-[#C4BCAF]">
          Build one shared plan for India with flights, stays, activities, and a group budget. Send one link and everyone sees the same plan.
        </p>
        <div className="mt-5 flex justify-center">
          <Link to="/plan-trip"><Button variant="primary" iconRight={ArrowRight}>Plan my group trip</Button></Link>
        </div>
      </section>
    </div>
  );
};

export default SharedTrip;
