import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Map, MapPin, MessageCircle, Users, Wallet } from 'lucide-react';
import TripPilotChat from '../../components/chat/TripPilotChat';
import { Reveal, StaggerItem } from '../../components/common/MotionPrimitives';

const TRAVELER_PRESETS = [
  { id: 'solo', label: 'Solo', countText: '1 person' },
  { id: 'couple', label: 'Couple', countText: '2 people' },
  { id: 'family', label: 'Family', countText: '4 people' },
  { id: 'group', label: 'Friends', countText: '5 people' },
];

const BUDGET_PRESETS = [
  { id: 'budget', label: 'Budget', hint: 'under ₹20,000' },
  { id: 'balanced', label: 'Balanced', hint: 'under ₹40,000' },
  { id: 'comfort', label: 'Comfort', hint: 'around ₹80,000' },
];

const PREFERENCE_TAGS = ['Culture & Heritage', 'Beaches', 'Mountains', 'Food & Markets', 'Nature & Waterfalls', 'Vegetarian Dining'];

const PlanTrip = () => {
  const [searchParams] = useSearchParams();
  const destination = searchParams.get('destination')?.trim() || '';
  const durationFromQuery = searchParams.get('duration')?.trim() || '5';
  const initialPrompt = destination ? `Plan a ${durationFromQuery}-day trip to ${destination}` : '';

  const [originCity, setOriginCity] = useState('Ahmedabad');
  const [quickDestination, setQuickDestination] = useState(destination);
  const [startDate, setStartDate] = useState('');
  const [quickDays, setQuickDays] = useState(durationFromQuery);
  const [selectedTraveler, setSelectedTraveler] = useState(TRAVELER_PRESETS[1]);
  const [selectedBudget, setSelectedBudget] = useState(BUDGET_PRESETS[1]);
  const [customBudget, setCustomBudget] = useState('');
  const [selectedPrefs, setSelectedPrefs] = useState([]);
  const [submittedPrompt, setSubmittedPrompt] = useState('');

  const togglePref = (pref) => {
    setSelectedPrefs((prev) => (prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]));
  };

  const handleApplyQuickSetup = (e) => {
    e.preventDefault();
    const target = quickDestination.trim();
    if (!target) return;
    const originPart = originCity.trim() ? ` from ${originCity.trim()}` : '';
    const daysText = quickDays ? `${quickDays}-day ` : '';
    const datePart = startDate ? ` starting ${startDate}` : '';
    const travelerText = selectedTraveler ? ` for ${selectedTraveler.countText}` : '';
    const budgetText = customBudget.trim()
      ? ` under ₹${Number(customBudget.replace(/[^0-9]/g, '')).toLocaleString('en-IN')}`
      : selectedBudget
        ? ` ${selectedBudget.hint}`
        : '';
    const prefsText = selectedPrefs.length > 0 ? ` focusing on ${selectedPrefs.join(', ')}` : '';
    setSubmittedPrompt(`Plan a ${daysText}trip${originPart} to ${target}${travelerText}${datePart}${budgetText}${prefsText}.`);
  };

  const chatPrompt = submittedPrompt || initialPrompt;
  const shouldAutoSend = Boolean(submittedPrompt || destination);

  return (
    <div className="min-h-screen bg-[#F7F8F5] py-10 pb-20 dark:bg-[#0B141E] sm:py-14">
      <div className="page-shell space-y-10">
        <Reveal className="max-w-3xl space-y-3">
          <p className="section-kicker">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            TripPilot India Travel Desk
          </p>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-[#101D2C] dark:text-white sm:text-5xl">
            Explore India. Plan Smarter. Travel Better.
          </h1>
          <p className="max-w-2xl text-base leading-7 text-[#788493] dark:text-slate-400">
            Enter any city, state, town, village, beach, waterfall, or mountain destination across India. TripPilot builds a geographically clustered itinerary with real location photos, stay listings, nearby dining, transport routes, and INR (₹) budgets.
          </p>
        </Reveal>

        <Reveal delay={60}>
          <form
            onSubmit={handleApplyQuickSetup}
            className="rounded-xl border border-[#E4E7EB] bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#101D2C] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E7EB] pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#16A6A1]" aria-hidden="true" />
                <h2 className="font-display text-sm font-bold text-[#101D2C] dark:text-white">India Trip Planner Setup</h2>
              </div>
              <span className="text-xs text-[#788493] dark:text-slate-400">India-only planner · All budgets in INR (₹)</span>
            </div>

            <div className="grid gap-4 md:grid-cols-12">
              <div className="md:col-span-3 space-y-1.5">
                <label htmlFor="quick-origin" className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Starting city (India)
                </label>
                <input
                  id="quick-origin"
                  type="text"
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  placeholder="e.g. Ahmedabad, Mumbai, Delhi"
                  className="planner-field"
                />
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <label htmlFor="quick-dest" className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Destination in India *
                </label>
                <input
                  id="quick-dest"
                  type="text"
                  value={quickDestination}
                  onChange={(e) => setQuickDestination(e.target.value)}
                  placeholder="Any city, beach, village or state (e.g. Goa, Ziro Valley, Tirthan Valley)"
                  className="planner-field"
                />
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label htmlFor="quick-start-date" className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Start date (optional)
                </label>
                <input
                  id="quick-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="planner-field"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label htmlFor="quick-days" className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Days
                </label>
                <input
                  id="quick-days"
                  type="number"
                  min={1}
                  max={30}
                  value={quickDays}
                  onChange={(e) => setQuickDays(e.target.value)}
                  className="planner-field"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-12 items-end">
              <div className="md:col-span-5 space-y-1.5">
                <span className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Travelers
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {TRAVELER_PRESETS.map((preset) => {
                    const active = selectedTraveler?.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setSelectedTraveler(active ? null : preset)}
                        className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors duration-200 ${
                          active
                            ? 'border-[#16A6A1] bg-[#16A6A1]/10 text-[#128B87] dark:bg-[#16A6A1]/20 dark:text-[#76D1CE]'
                            : 'border-[#E4E7EB] bg-[#F7F8F5] text-[#202B38] hover:bg-[#EDF0F3] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Users className="mx-auto mb-1 h-3.5 w-3.5" aria-hidden="true" />
                        <span className="block truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-4 space-y-1.5">
                <span className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Budget preset (INR)
                </span>
                <div className="flex flex-wrap gap-2">
                  {BUDGET_PRESETS.map((tier) => {
                    const active = !customBudget && selectedBudget?.id === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => {
                          setCustomBudget('');
                          setSelectedBudget(active ? null : tier);
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors duration-200 ${
                          active
                            ? 'border-[#16A6A1] bg-[#16A6A1] text-white'
                            : 'border-[#E4E7EB] bg-white text-[#202B38] hover:bg-[#F7F8F5] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {tier.label} ({tier.hint})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-3 space-y-1.5">
                <label htmlFor="custom-budget" className="block text-xs font-semibold text-[#202B38] dark:text-slate-300">
                  Or exact budget (₹)
                </label>
                <input
                  id="custom-budget"
                  type="number"
                  min={3000}
                  step={1000}
                  value={customBudget}
                  onChange={(e) => setCustomBudget(e.target.value)}
                  placeholder="e.g. 40000"
                  className="planner-field"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1 border-t border-[#E4E7EB] dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[#788493] dark:text-slate-400 mr-1">Interests:</span>
                {PREFERENCE_TAGS.map((pref) => {
                  const active = selectedPrefs.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => togglePref(pref)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#16A6A1] bg-[#16A6A1]/15 text-[#128B87] dark:text-[#76D1CE]'
                          : 'border-[#E4E7EB] bg-[#F7F8F5] text-[#202B38] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {pref}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={!quickDestination.trim()}
                className="rounded-lg bg-[#16A6A1] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-200 hover:bg-[#128B87] disabled:opacity-50 shrink-0"
              >
                Generate India itinerary
              </button>
            </div>
          </form>
        </Reveal>

        <TripPilotChat
          key={chatPrompt || 'new-trip'}
          initialPrompt={chatPrompt}
          autoSendInitialPrompt={shouldAutoSend}
          title="TripPilot India travel desk"
          className="max-w-none rounded-xl border-[#E4E7EB] bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-[#101D2C] sm:p-7"
        />

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: MessageCircle,
              title: 'Any Indian location',
              text: 'Works dynamically for cities, states, hill stations, beaches, waterfalls, wildlife parks, and lesser-known villages.',
            },
            {
              icon: Map,
              title: 'Geographically grouped days',
              text: 'Clusters nearby attractions per day, attaches real place photos, and suggests nearby restaurants along your route.',
            },
            {
              icon: Wallet,
              title: 'Modify conversationally',
              text: 'Ask to add a waterfall to Day 5, switch stays, find vegetarian restaurants, or rebalance under a ₹ budget.',
            },
          ].map(({ icon: Icon, title, text }, idx) => (
            <StaggerItem key={title} index={idx}>
              <div className="h-full rounded-xl border border-[#E4E7EB] bg-white p-5 dark:border-slate-800 dark:bg-[#101D2C]">
                <Icon className="h-5 w-5 text-[#16A6A1]" aria-hidden="true" />
                <h2 className="mt-3 font-display text-lg font-bold text-[#101D2C] dark:text-white">{title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-[#788493] dark:text-slate-400">{text}</p>
              </div>
            </StaggerItem>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlanTrip;
