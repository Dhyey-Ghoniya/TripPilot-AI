import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Map, MapPin, MessageCircle, SlidersHorizontal, Users, Wallet } from 'lucide-react';
import TripPilotChat from '../../components/chat/TripPilotChat';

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

const PREFERENCE_TAGS = [
  'Culture & Heritage',
  'Beaches',
  'Mountains',
  'Food & Markets',
  'Nature & Waterfalls',
  'Vegetarian Dining',
];

const PlanTrip = () => {
  const [searchParams] = useSearchParams();
  const promptFromQuery = searchParams.get('prompt')?.trim() || '';
  const destination = searchParams.get('destination')?.trim() || '';
  const durationFromQuery = searchParams.get('duration')?.trim() || '';

  const initialPrompt = promptFromQuery
    ? promptFromQuery
    : destination
      ? durationFromQuery
        ? `Plan a ${durationFromQuery}-day trip to ${destination}`
        : `Plan a trip to ${destination}`
      : '';

  const [originCity, setOriginCity] = useState('Ahmedabad');
  const [quickDestination, setQuickDestination] = useState(destination);
  const [startDate, setStartDate] = useState('');
  const [quickDays, setQuickDays] = useState(durationFromQuery || '5');
  const [selectedTraveler, setSelectedTraveler] = useState(TRAVELER_PRESETS[1]);
  const [selectedBudget, setSelectedBudget] = useState(BUDGET_PRESETS[1]);
  const [customBudget, setCustomBudget] = useState('');
  const [selectedPrefs, setSelectedPrefs] = useState([]);
  const [submittedPrompt, setSubmittedPrompt] = useState('');
  const [showSummaryEditor, setShowSummaryEditor] = useState(true);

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
  const shouldAutoSend = Boolean(submittedPrompt || destination || promptFromQuery);

  const displayBudget = customBudget.trim()
    ? `₹${Number(customBudget.replace(/[^0-9]/g, '')).toLocaleString('en-IN')} cap`
    : selectedBudget
      ? `${selectedBudget.label} (${selectedBudget.hint})`
      : 'Flexible INR';

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-8 pb-20 dark:bg-[#0F1722] sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <div className="max-w-3xl space-y-2.5">
          <p className="section-kicker">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>TripPilot India Travel Desk</span>
          </p>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-[#0F1E2E] dark:text-[#F5F1EB] sm:text-5xl">
            Explore India. Plan Smarter. Travel Better.
          </h1>
          <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#C4C6CC]">
            Enter any city, state, town, village, beach, waterfall, or mountain destination across India. TripPilot builds a geographically clustered itinerary with real location photos, stays, nearby dining, transport options, and INR budgets.
          </p>
        </div>

        {/* 12-Column Stitch Editorial Planner Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Conversational AI Workspace (8 cols) */}
          <div className="lg:col-span-8">
            <TripPilotChat
              key={chatPrompt || 'new-trip'}
              initialPrompt={chatPrompt}
              autoSendInitialPrompt={shouldAutoSend}
              title="TripPilot AI Copilot"
              className="max-w-none w-full"
            />
          </div>

          {/* Right: Trip Requirement Summary & Preferences (4 cols) */}
          <aside className="lg:col-span-4 rounded-xl bg-white dark:bg-[#151F2E] border border-[#DFD9D0] dark:border-[#2C3A50] p-5 sm:p-6 shadow-soft flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[#DFD9D0] dark:border-[#2C3A50] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
                <h2 className="font-headline text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">
                  Trip Requirement Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSummaryEditor((prev) => !prev)}
                className="text-xs font-semibold text-[#226867] dark:text-[#90D2D0] hover:underline"
              >
                {showSummaryEditor ? 'Hide Form' : 'Edit Setup'}
              </button>
            </div>

            <dl className="flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534E] dark:text-[#C4C6CC]">Starting location</dt>
                <dd className="font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] text-right">{originCity || 'Any Indian city'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534E] dark:text-[#C4C6CC]">Destination</dt>
                <dd className="font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] text-right">{quickDestination || 'Not selected yet'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534E] dark:text-[#C4C6CC]">Travel dates</dt>
                <dd className="font-mono font-medium text-[#0F1E2E] dark:text-[#F5F1EB] text-right">{startDate || 'Flexible dates'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534E] dark:text-[#C4C6CC]">Duration</dt>
                <dd className="font-mono font-medium text-[#0F1E2E] dark:text-[#F5F1EB] text-right">
                  {quickDays || 5} Days / {Math.max(1, Number(quickDays || 5) - 1)} Nights
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534E] dark:text-[#C4C6CC]">Travellers</dt>
                <dd className="font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] text-right">
                  {selectedTraveler ? selectedTraveler.countText : '2 people'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#57534E] dark:text-[#C4C6CC]">Budget cap</dt>
                <dd className="font-mono font-semibold text-[#1B4332] dark:text-[#90D2D0] text-right">{displayBudget}</dd>
              </div>
              {selectedPrefs.length > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#57534E] dark:text-[#C4C6CC]">Preferences</dt>
                  <dd className="font-semibold text-[#0F1E2E] dark:text-[#F5F1EB] text-right">{selectedPrefs.join(', ')}</dd>
                </div>
              )}
            </dl>

            {showSummaryEditor && (
              <form onSubmit={handleApplyQuickSetup} className="pt-4 border-t border-[#DFD9D0] dark:border-[#2C3A50] space-y-3.5">
                <div className="space-y-1">
                  <label htmlFor="quick-origin" className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">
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

                <div className="space-y-1">
                  <label htmlFor="quick-dest" className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">
                    Destination in India *
                  </label>
                  <input
                    id="quick-dest"
                    type="text"
                    value={quickDestination}
                    onChange={(e) => setQuickDestination(e.target.value)}
                    placeholder="e.g. Goa, Ziro Valley, Tirthan Valley"
                    className="planner-field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="quick-start-date" className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">
                      Start date
                    </label>
                    <input
                      id="quick-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="planner-field"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="quick-days" className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">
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

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">Travelers</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {TRAVELER_PRESETS.map((preset) => {
                      const active = selectedTraveler?.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSelectedTraveler(active ? null : preset)}
                          className={`rounded-lg border px-1.5 py-2 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#226867] bg-[#E6F4F3] text-[#226867] dark:bg-[#00504F] dark:text-[#ABEFED]'
                              : 'border-[#DFD9D0] bg-[#FAF8F5] text-[#1A1917] hover:bg-[#F5F1EB] dark:border-[#2C3A50] dark:bg-[#0B111A] dark:text-[#F5F1EB]'
                          }`}
                        >
                          <Users className="mx-auto mb-0.5 h-3.5 w-3.5" aria-hidden="true" />
                          <span className="block truncate">{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">Budget (INR)</span>
                  <div className="flex flex-wrap gap-1.5">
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
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#0F1E2E] bg-[#0F1E2E] text-white dark:bg-[#90D2D0] dark:text-[#003736]'
                              : 'border-[#DFD9D0] bg-[#FAF8F5] text-[#1A1917] hover:border-[#226867] dark:border-[#2C3A50] dark:bg-[#0B111A] dark:text-[#F5F1EB]'
                          }`}
                        >
                          {tier.label} ({tier.hint})
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="custom-budget"
                    type="number"
                    min={3000}
                    step={1000}
                    value={customBudget}
                    onChange={(e) => setCustomBudget(e.target.value)}
                    placeholder="Or custom INR budget, e.g. 40000"
                    className="planner-field mt-1.5"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#1A1917] dark:text-[#F5F1EB]">Interests</span>
                  <div className="flex flex-wrap gap-1.5">
                    {PREFERENCE_TAGS.map((pref) => {
                      const active = selectedPrefs.includes(pref);
                      return (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => togglePref(pref)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-[#226867] bg-[#E6F4F3] text-[#226867] dark:bg-[#00504F] dark:text-[#ABEFED]'
                              : 'border-[#DFD9D0] bg-[#FAF8F5] text-[#57534E] dark:border-[#2C3A50] dark:bg-[#0B111A] dark:text-[#C4C6CC]'
                          }`}
                        >
                          {pref}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!quickDestination.trim()}
                  className="w-full rounded-lg bg-[#0F1E2E] hover:bg-[#226867] disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white dark:bg-[#90D2D0] dark:text-[#003736] transition-colors"
                >
                  Generate India itinerary
                </button>
              </form>
            )}
          </aside>
        </div>

        {/* Highlights Strip */}
        <div className="grid gap-5 md:grid-cols-3 pt-2">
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
              text: 'Ask to add a waterfall to Day 5, switch stays, find vegetarian restaurants, or rebalance under a rupee budget.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="rounded-lg border border-[#DFD9D0] bg-white p-5 dark:border-[#2C3A50] dark:bg-[#151F2E] shadow-soft"
            >
              <Icon className="h-5 w-5 text-[#226867] dark:text-[#90D2D0]" aria-hidden="true" />
              <h3 className="mt-3 font-headline text-base font-semibold text-[#0F1E2E] dark:text-[#F5F1EB]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#C4C6CC]">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlanTrip;
