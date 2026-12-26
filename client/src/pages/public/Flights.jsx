import React, { useState } from 'react';
import { CalendarDays, Plane, Search, ShieldCheck, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import FlightHandoffCard from '../../components/common/FlightHandoffCard';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { AIRPORT_LOCATIONS } from '../../utils/airportLocations';
import flightService from '../../services/flightService';
import { Reveal, TextReveal } from '../../components/common/MotionPrimitives';

const localDate = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const defaultDeparture = () => {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  return localDate(date);
};

export default function Flights() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState(defaultDeparture);
  const [returnDate, setReturnDate] = useState('');
  const [travelersCount, setTravelersCount] = useState(1);
  const [cabinClass, setCabinClass] = useState('economy');
  const [isRoundTrip, setIsRoundTrip] = useState(false);
  const [search, setSearch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!origin.trim() || !destination.trim() || !departureDate) {
      setError('Enter an origin, destination, and departure date.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await flightService.searchFlights({
        origin: origin.trim(),
        destination: destination.trim(),
        departureDate,
        returnDate: isRoundTrip ? returnDate || null : null,
        travelersCount: Number(travelersCount),
        cabinClass,
      });
      const payload = response?.data?.data || response?.data;
      setSearch(payload || null);
      if (!payload?.handoffLinks?.length) setError('Provider search links could not be loaded. Try again.');
    } catch (requestError) {
      setSearch(null);
      setError(
        requestError?.response?.data?.message ||
          'Flight search links could not be loaded. Check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pb-20 pt-8 lg:pt-12">
      <Reveal y={16}>
        <section className="relative overflow-hidden rounded-2xl border border-[#3A362F] bg-[#24231F] px-5 py-10 text-white sm:px-10 shadow-card">
          <div className="pointer-events-none absolute inset-0 bg-editorial-grid-dark opacity-70" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#B85C3B]/35 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-[#747653]/15 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto max-w-3xl space-y-3 text-center">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#E8A87C]/25 bg-[#E8A87C]/10 px-3 py-1 text-xs font-semibold text-[#E8A87C]">
              <Plane className="h-4 w-4" aria-hidden="true" />
              <span>Domestic India Flight Search</span>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              <TextReveal text="Compare flights on provider sites" />
            </h1>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-stone-300 sm:text-base">
              Enter your Indian route and travel details, then continue to a flight provider to check live schedules, fares, and availability.
            </p>
          </div>

          <form
            onSubmit={submit}
            className="relative mx-auto mt-8 max-w-4xl space-y-5 rounded-xl border border-[#DED3C2] dark:border-[#3A362F] bg-[#F6F1E8] dark:bg-[#25231E] p-5 text-[#24231F] dark:text-[#F3EEE3] shadow-card sm:p-7"
          >
            <div className="flex gap-5 border-b border-[#DED3C2] dark:border-[#3A362F] pb-3 text-sm font-semibold">
              {[
                { label: 'One way', value: false },
                { label: 'Round trip', value: true },
              ].map((tab) => {
                const active = isRoundTrip === tab.value;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setIsRoundTrip(tab.value)}
                    className={`relative border-b-2 pb-2 -mb-[13px] transition-colors duration-200 ${
                      active
                        ? 'border-transparent text-[#B85C3B] dark:text-[#E8A87C]'
                        : 'border-transparent text-[#6B6257] dark:text-[#C4BCAF] hover:text-[#24231F] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="flight-tab-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-x-0 -bottom-[2px] h-0.5 rounded-full bg-[#B85C3B] dark:bg-[#E8A87C]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="From"
                placeholder="City or airport code, such as Ahmedabad or AMD"
                list="flight-airport-locations"
                icon={Plane}
                value={origin}
                onChange={(event) => setOrigin(event.target.value)}
              />
              <Input
                label="To"
                placeholder="City or airport code, such as Goa or GOI"
                list="flight-airport-locations"
                icon={Plane}
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              />
              <Input
                label="Departure date"
                type="date"
                min={localDate(new Date())}
                icon={CalendarDays}
                value={departureDate}
                onChange={(event) => setDepartureDate(event.target.value)}
              />
              {isRoundTrip ? (
                <Input
                  label="Return date"
                  type="date"
                  min={departureDate}
                  icon={CalendarDays}
                  value={returnDate}
                  onChange={(event) => setReturnDate(event.target.value)}
                />
              ) : null}
              <label className="block text-xs font-semibold tracking-wide text-[#24231F] dark:text-[#F3EEE3]">
                <span className="mb-1.5 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#8A8173]" aria-hidden="true" /> Travelers
                </span>
                <select
                  value={travelersCount}
                  onChange={(event) => setTravelersCount(event.target.value)}
                  className="w-full rounded-lg border border-[#DED3C2] dark:border-[#443F37] bg-white dark:bg-[#1F1D19] px-3 py-2.5 text-sm text-[#24231F] dark:text-[#F3EEE3] transition-colors duration-200 hover:border-[#B85C3B]/45 focus:border-[#B85C3B] focus:outline-none focus:ring-2 focus:ring-[#B85C3B]/40"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'traveler' : 'travelers'}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold tracking-wide text-[#24231F] dark:text-[#F3EEE3]">
                <span className="mb-1.5 block">Cabin class</span>
                <select
                  value={cabinClass}
                  onChange={(event) => setCabinClass(event.target.value)}
                  className="w-full rounded-lg border border-[#DED3C2] dark:border-[#443F37] bg-white dark:bg-[#1F1D19] px-3 py-2.5 text-sm text-[#24231F] dark:text-[#F3EEE3] transition-colors duration-200 hover:border-[#B85C3B]/45 focus:border-[#B85C3B] focus:outline-none focus:ring-2 focus:ring-[#B85C3B]/40"
                >
                  <option value="economy">Economy</option>
                  <option value="premium_economy">Premium economy</option>
                  <option value="business">Business</option>
                  <option value="first">First</option>
                </select>
              </label>
            </div>

            <datalist id="flight-airport-locations">
              {AIRPORT_LOCATIONS.map(({ city, code }) => (
                <option key={`${city}-${code}`} value={city}>
                  {code}
                </option>
              ))}
              {AIRPORT_LOCATIONS.map(({ code }) => (
                <option key={code} value={code} />
              ))}
            </datalist>

            {error && (
              <p role="alert" className="rounded-lg border border-[#BA1A1A]/30 bg-[#BA1A1A]/10 px-4 py-3 text-sm text-[#BA1A1A] dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-4 border-t border-[#DED3C2] dark:border-[#3A362F] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                <span>TripPilot opens provider searches. Prices and availability are confirmed on the provider site.</span>
              </p>
              <Button type="submit" variant="primary" size="md" icon={Search} isLoading={loading}>
                Find flights
              </Button>
            </div>
          </form>
        </section>
      </Reveal>

      {search && (
        <Reveal y={16}>
          <section className="mx-auto max-w-5xl">
            <FlightHandoffCard searchParams={search.searchParams} handoffLinks={search.handoffLinks} />
          </section>
        </Reveal>
      )}
    </main>
  );
}
