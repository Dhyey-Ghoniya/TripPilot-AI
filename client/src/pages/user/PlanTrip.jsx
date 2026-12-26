import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Map, MapPin, MessageCircle, SlidersHorizontal, Users, Wallet } from 'lucide-react';
import TripPilotChat from '../../components/chat/TripPilotChat';

const GROUP_SIZE_PRESETS = [2, 4, 6, 10];
const MIN_GROUP_SIZE = 1;
const MAX_GROUP_SIZE = 30;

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
  const [groupSize, setGroupSize] = useState('4');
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
    const safeGroupSize = Math.min(MAX_GROUP_SIZE, Math.max(MIN_GROUP_SIZE, Number(groupSize) || 1));
    const travelerText = ` for a group of ${safeGroupSize} ${safeGroupSize === 1 ? 'person' : 'people'}`;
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
    <div className="min-h-screen bg-[#F6F1E8] py-8 pb-20 dark:bg-[#171613] sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Page Header */}
        <div className="max-w-3xl space-y-2.5 animate-fadeUp">
          <p className="section-kicker">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>TripPilot India Travel Desk</span>
          </p>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-[#24231F] dark:text-[#F3EEE3] sm:text-5xl">
            Explore India. Plan Smarter. Travel Better.
          </h1>
          <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
            Plan a trip for India only, for solo travel or a whole group. Enter any city, state, town, village, beach, waterfall, or mountain destination in India. TripPilot builds one shared plan with flights, stays, activities, nearby dining, transport options, and an INR budget. Send one link and everyone in the group sees the same plan.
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
          <aside className="lg:col-span-4 rounded-xl bg-white dark:bg-[#25231E] border border-[#DED3C2] dark:border-[#3A362F] p-5 sm:p-6 shadow-soft flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[#DED3C2] dark:border-[#3A362F] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                <h2 className="font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                  Trip Requirement Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowSummaryEditor((prev) => !prev)}
                className="text-xs font-semibold text-[#B85C3B] dark:text-[#E8A87C] hover:underline"
              >
                {showSummaryEditor ? 'Hide Form' : 'Edit Setup'}
              </button>
            </div>

            <dl className="flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Starting location</dt>
                <dd className="font-semibold text-[#24231F] dark:text-[#F3EEE3] text-right">{originCity || 'Any Indian city'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Destination</dt>
                <dd className="font-semibold text-[#24231F] dark:text-[#F3EEE3] text-right">{quickDestination || 'Not selected yet'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Travel dates</dt>
                <dd className="font-mono font-medium text-[#24231F] dark:text-[#F3EEE3] text-right">{startDate || 'Flexible dates'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Duration</dt>
                <dd className="font-mono font-medium text-[#24231F] dark:text-[#F3EEE3] text-right">
                  {quickDays || 5} Days / {Math.max(1, Number(quickDays || 5) - 1)} Nights
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Group size</dt>
                <dd className="font-semibold text-[#24231F] dark:text-[#F3EEE3] text-right">
                  Group of {Math.min(MAX_GROUP_SIZE, Math.max(MIN_GROUP_SIZE, Number(groupSize) || 1))}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Budget cap</dt>
                <dd className="font-mono font-semibold text-[#1B4332] dark:text-[#E8A87C] text-right">{displayBudget}</dd>
              </div>
              {selectedPrefs.length > 0 && (
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B6257] dark:text-[#C4BCAF]">Preferences</dt>
                  <dd className="font-semibold text-[#24231F] dark:text-[#F3EEE3] text-right">{selectedPrefs.join(', ')}</dd>
                </div>
              )}
            </dl>

            {showSummaryEditor && (
              <form onSubmit={handleApplyQuickSetup} className="pt-4 border-t border-[#DED3C2] dark:border-[#3A362F] space-y-3.5">
                <div className="space-y-1">
                  <label htmlFor="quick-origin" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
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
                  <label htmlFor="quick-dest" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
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
                    <label htmlFor="quick-start-date" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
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
                    <label htmlFor="quick-days" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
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
                  <label htmlFor="quick-group-size" className="flex items-center gap-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                    <Users className="h-3.5 w-3.5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                    Group size
                  </label>
                  <input
                    id="quick-group-size"
                    type="number"
                    min={MIN_GROUP_SIZE}
                    max={MAX_GROUP_SIZE}
                    value={groupSize}
                    onChange={(e) => setGroupSize(e.target.value)}
                    className="planner-field"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {GROUP_SIZE_PRESETS.map((count) => {
                      const active = Number(groupSize) === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setGroupSize(String(count))}
                          aria-pressed={active}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#B85C3B] bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F2D3BC]'
                              : 'border-[#DED3C2] bg-[#F6F1E8] text-[#6B6257] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#C4BCAF]'
                          }`}
                        >
                          {count} people
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
                    Group of {Math.min(MAX_GROUP_SIZE, Math.max(MIN_GROUP_SIZE, Number(groupSize) || 1))} people. After the plan is ready, send one invite link so everyone sees the same trip.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Budget (INR)</span>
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
                              ? 'border-[#24231F] bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]'
                              : 'border-[#DED3C2] bg-[#F6F1E8] text-[#24231F] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#F3EEE3]'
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
                  <span className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Interests</span>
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
                              ? 'border-[#B85C3B] bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F2D3BC]'
                              : 'border-[#DED3C2] bg-[#F6F1E8] text-[#6B6257] dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#C4BCAF]'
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
                  className="w-full rounded-lg bg-[#24231F] hover:bg-[#B85C3B] disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white dark:bg-[#E8A87C] dark:text-[#2A1A12] transition-colors"
                >
                  Generate India itinerary
                </button>
              </form>
            )}
          </aside>
        </div>

        {/* Highlights Strip */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 pt-2">
          {[
            {
              icon: MessageCircle,
              title: 'Any Indian location',
              text: 'Works dynamically for cities, states, hill stations, beaches, waterfalls, wildlife parks, and lesser-known villages. India only.',
            },
            {
              icon: Users,
              title: 'One plan for the group',
              text: 'Set the group size, invite everyone with one link, and let each person see and edit the same flights, stays, activities, and budget.',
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
              className="rounded-lg border border-[#DED3C2] bg-white p-5 dark:border-[#3A362F] dark:bg-[#25231E] shadow-soft"
            >
              <Icon className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              <h3 className="mt-3 font-headline text-base font-semibold text-[#24231F] dark:text-[#F3EEE3]">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlanTrip;
