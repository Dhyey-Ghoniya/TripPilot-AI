import React, { useState } from 'react';
import { CalendarDays, Plane, Search, ShieldCheck, Users } from 'lucide-react';
import FlightHandoffCard from '../../components/common/FlightHandoffCard';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { AIRPORT_LOCATIONS } from '../../utils/airportLocations';
import flightService from '../../services/flightService';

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
      <section className="mx-auto max-w-5xl rounded-xl border border-[#DFD9D0] dark:border-[#2C3A50] bg-[#0F1E2E] px-5 py-10 text-white sm:px-10 shadow-soft">
        <div className="mx-auto max-w-3xl space-y-3 text-center">
          <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[#90D2D0]">
            <Plane className="h-4 w-4" aria-hidden="true" />
            <span>Domestic India Flight Search</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Compare flights on provider sites
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Enter your Indian route and travel details, then continue to a flight provider to check live schedules, fares, and availability.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="mx-auto mt-8 max-w-4xl space-y-5 rounded-xl border border-[#DFD9D0] dark:border-[#2C3A50] bg-[#FAF8F5] dark:bg-[#151F2E] p-5 text-[#1A1917] dark:text-[#F5F1EB] shadow-card sm:p-7"
        >
          <div className="flex gap-5 border-b border-[#DFD9D0] dark:border-[#2C3A50] pb-3 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setIsRoundTrip(false)}
              className={`border-b-2 pb-2 transition-colors ${
                !isRoundTrip
                  ? 'border-[#226867] text-[#226867] dark:border-[#90D2D0] dark:text-[#90D2D0]'
                  : 'border-transparent text-[#57534E] dark:text-[#C4C6CC]'
              }`}
            >
              One way
            </button>
            <button
              type="button"
              onClick={() => setIsRoundTrip(true)}
              className={`border-b-2 pb-2 transition-colors ${
                isRoundTrip
                  ? 'border-[#226867] text-[#226867] dark:border-[#90D2D0] dark:text-[#90D2D0]'
                  : 'border-transparent text-[#57534E] dark:text-[#C4C6CC]'
              }`}
            >
              Round trip
            </button>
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
            <label className="block text-xs font-semibold tracking-wide text-[#1A1917] dark:text-[#F5F1EB]">
              <span className="mb-1.5 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#78716C]" aria-hidden="true" /> Travelers
              </span>
              <select
                value={travelersCount}
                onChange={(event) => setTravelersCount(event.target.value)}
                className="w-full rounded-md border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#0B111A] px-3 py-2.5 text-sm text-[#1A1917] dark:text-[#F5F1EB] focus:border-[#226867] focus:outline-none focus:ring-1 focus:ring-[#226867]"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'traveler' : 'travelers'}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold tracking-wide text-[#1A1917] dark:text-[#F5F1EB]">
              <span className="mb-1.5 block">Cabin class</span>
              <select
                value={cabinClass}
                onChange={(event) => setCabinClass(event.target.value)}
                className="w-full rounded-md border border-[#DFD9D0] dark:border-[#2C3A50] bg-white dark:bg-[#0B111A] px-3 py-2.5 text-sm text-[#1A1917] dark:text-[#F5F1EB] focus:border-[#226867] focus:outline-none focus:ring-1 focus:ring-[#226867]"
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

          <div className="flex flex-col gap-4 border-t border-[#DFD9D0] dark:border-[#2C3A50] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-xs text-[#57534E] dark:text-[#C4C6CC]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332] dark:text-[#90D2D0]" aria-hidden="true" />
              <span>TripPilot opens provider searches. Prices and availability are confirmed on the provider site.</span>
            </p>
            <Button type="submit" variant="primary" size="md" icon={Search} isLoading={loading}>
              Find flights
            </Button>
          </div>
        </form>
      </section>

      {search && (
        <section className="mx-auto max-w-5xl">
          <FlightHandoffCard searchParams={search.searchParams} handoffLinks={search.handoffLinks} />
        </section>
      )}
    </main>
  );
}
