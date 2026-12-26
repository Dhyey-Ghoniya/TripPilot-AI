import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  IndianRupee,
  Plus,
  ThumbsUp,
  Users,
  Wallet,
} from 'lucide-react';
import Card from '../common/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Spinner from '../ui/Spinner';
import tripService from '../../services/tripService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const INTEREST_OPTIONS = [
  'Heritage & Culture',
  'Beaches',
  'Mountains',
  'Food & Markets',
  'Nature & Waterfalls',
  'Adventure',
  'Spiritual',
  'Shopping',
  'Relaxation',
];

const PACE_OPTIONS = [
  { id: 'relaxed', label: 'Relaxed', hint: 'Fewer stops each day' },
  { id: 'balanced', label: 'Balanced', hint: 'Steady pace' },
  { id: 'packed', label: 'Packed', hint: 'See as much as possible' },
];

const PACE_LABEL = { relaxed: 'Relaxed', balanced: 'Balanced', packed: 'Packed' };

const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

const GroupConsensusPanel = ({ trip, itinerary, onTripUpdated }) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const currentUserId = String(user?._id || user?.id || '');

  const preferences = useMemo(() => trip?.groupPreferences || [], [trip?.groupPreferences]);
  const votes = useMemo(() => trip?.groupVotes || [], [trip?.groupVotes]);

  const myPreference = useMemo(
    () => preferences.find((entry) => String(entry.userId) === currentUserId),
    [preferences, currentUserId]
  );

  const [budgetInput, setBudgetInput] = useState('');
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [pace, setPace] = useState('balanced');
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [votingKey, setVotingKey] = useState('');

  // Fill the form with the member's saved inputs when the trip loads.
  useEffect(() => {
    if (!myPreference) return;
    setBudgetInput(myPreference.budgetPerPerson ? String(myPreference.budgetPerPerson) : '');
    setSelectedInterests(myPreference.interests || []);
    setPace(myPreference.pace || 'balanced');
    setNote(myPreference.note || '');
  }, [myPreference]);

  const memberCount = 1 + (trip?.collaborators?.length || 0);
  const groupSize = trip?.travelers?.count || 1;

  const summary = useMemo(() => {
    const budgets = preferences.map((entry) => entry.budgetPerPerson).filter((value) => value > 0);
    const averageBudget = budgets.length
      ? Math.round(budgets.reduce((sum, value) => sum + value, 0) / budgets.length)
      : 0;
    const interestCounts = {};
    preferences.forEach((entry) => {
      (entry.interests || []).forEach((item) => {
        interestCounts[item] = (interestCounts[item] || 0) + 1;
      });
    });
    const topInterests = Object.entries(interestCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const paceCounts = {};
    preferences.forEach((entry) => {
      const key = entry.pace || 'balanced';
      paceCounts[key] = (paceCounts[key] || 0) + 1;
    });
    return { averageBudget, topInterests, paceCounts };
  }, [preferences]);

  const voteCount = (kind, itemKey) => {
    const vote = votes.find((entry) => entry.kind === kind && entry.itemKey === itemKey);
    return (vote?.voters || []).length;
  };

  const hasMyVote = (kind, itemKey) => {
    const vote = votes.find((entry) => entry.kind === kind && entry.itemKey === itemKey);
    return (vote?.voters || []).some((voterId) => String(voterId) === currentUserId);
  };

  const stayCandidates = useMemo(
    () =>
      (trip?.hotels || []).map((hotel, index) => ({
        kind: 'stay',
        itemKey: `stay:${hotel._id || hotel.name || index}`,
        label: hotel.name || 'Stay option',
        meta: [hotel.neighborhood, hotel.pricePerNight > 0 ? `${formatMoney(hotel.pricePerNight)} per night` : '']
          .filter(Boolean)
          .join(' - '),
      })),
    [trip?.hotels]
  );

  const activityCandidates = useMemo(() => {
    const days = itinerary?.days || trip?.itineraryId?.days || [];
    return days.flatMap((day, dayIndex) =>
      (day.activities || []).map((activity, activityIndex) => ({
        kind: 'activity',
        itemKey: `activity:${day.dayNumber || dayIndex + 1}:${activity._id || activityIndex}`,
        label: activity.activity || activity.title || 'Planned activity',
        meta: `Day ${day.dayNumber || dayIndex + 1}${activity.time || activity.timeSlot ? ` - ${activity.time || activity.timeSlot}` : ''}`,
      }))
    );
  }, [itinerary, trip?.itineraryId]);

  const splitRows = useMemo(() => {
    const breakdown = trip?.budget?.breakdown || {};
    const rows = [
      { key: 'flights', label: 'Flights', value: breakdown.flights || 0 },
      { key: 'hotel', label: 'Stays', value: breakdown.hotel || 0 },
      { key: 'activities', label: 'Activities', value: breakdown.activities || 0 },
      { key: 'food', label: 'Food', value: breakdown.food || 0 },
      { key: 'transit', label: 'Local transit', value: breakdown.transit || 0 },
      { key: 'misc', label: 'Misc', value: breakdown.misc || 0 },
    ].filter((row) => row.value > 0);
    return rows.map((row) => ({ ...row, perPerson: Math.round(row.value / Math.max(1, groupSize)) }));
  }, [trip?.budget?.breakdown, groupSize]);

  const totalBudget = trip?.budget?.total || 0;
  const perPersonTotal = Math.round(totalBudget / Math.max(1, groupSize));

  const toggleInterest = (interest) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!trip?._id || isSaving) return;
    setIsSaving(true);
    try {
      const response = await tripService.saveGroupPreference(trip._id, {
        budgetPerPerson: Number(budgetInput) || 0,
        interests: selectedInterests,
        pace,
        note,
      });
      const result = response?.data || response;
      onTripUpdated?.(result);
      addToast('Your group preferences are saved.', 'success');
    } catch (error) {
      addToast(error.customMessage || error.response?.data?.message || 'Could not save your preferences.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleVote = async (candidate) => {
    if (!trip?._id || votingKey) return;
    setVotingKey(candidate.itemKey);
    try {
      const response = await tripService.toggleGroupVote(trip._id, {
        kind: candidate.kind,
        itemKey: candidate.itemKey,
        label: candidate.label,
      });
      const result = response?.data || response;
      onTripUpdated?.(result);
    } catch (error) {
      addToast(error.customMessage || error.response?.data?.message || 'Could not save your vote.', 'error');
    } finally {
      setVotingKey('');
    }
  };

  const pendingMembers = Math.max(0, memberCount - preferences.length);

  const renderVoteRow = (candidate) => {
    const count = voteCount(candidate.kind, candidate.itemKey);
    const mine = hasMyVote(candidate.kind, candidate.itemKey);
    return (
      <li
        key={candidate.itemKey}
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{candidate.label}</p>
          {candidate.meta && <p className="truncate text-xs text-[#6B6257] dark:text-[#C4BCAF]">{candidate.meta}</p>}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">
            {count} {count === 1 ? 'vote' : 'votes'}
          </span>
          <button
            type="button"
            onClick={() => handleVote(candidate)}
            disabled={votingKey === candidate.itemKey}
            aria-pressed={mine}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
              mine
                ? 'border-[#B85C3B] bg-[#B85C3B] text-white hover:bg-[#8E4227]'
                : 'border-[#DED3C2] bg-white text-[#24231F] hover:border-[#B85C3B] hover:text-[#B85C3B] dark:border-[#443F37] dark:bg-[#25231E] dark:text-[#F3EEE3] dark:hover:border-[#E8A87C] dark:hover:text-[#E8A87C]'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
            {mine ? 'You voted' : 'Vote'}
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Member inputs */}
        <Card className="space-y-5 p-6">
          <div className="space-y-1.5">
            <p className="section-kicker">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Group consensus
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">
              Share your budget and interests
            </h2>
            <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
              Each member sets a per-person budget, interests, and travel pace. TripPilot compares all answers
              and shows the group where you agree.
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="group-budget" className="flex items-center gap-1.5 text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                <IndianRupee className="h-3.5 w-3.5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
                Your budget per person (INR)
              </label>
              <input
                id="group-budget"
                type="number"
                min={0}
                step={500}
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="e.g. 25000"
                className="planner-field"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Your interests</span>
              <div className="flex flex-wrap gap-1.5">
                {INTEREST_OPTIONS.map((interest) => {
                  const active = selectedInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      aria-pressed={active}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#B85C3B] bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F3EEE3]'
                          : 'border-[#DED3C2] bg-[#F6F1E8] text-[#6B6257] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#C4BCAF]'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Travel pace</span>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Travel pace">
                {PACE_OPTIONS.map((option) => {
                  const active = pace === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setPace(option.id)}
                      aria-pressed={active}
                      className={`rounded-lg border px-2 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#B85C3B] bg-[#F6E7DD] dark:bg-[#6E3320]'
                          : 'border-[#DED3C2] bg-[#F6F1E8] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#1F1D19]'
                      }`}
                    >
                      <span className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">{option.label}</span>
                      <span className="block text-[10px] text-[#6B6257] dark:text-[#C4BCAF]">{option.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="group-note" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                Anything the group should know (optional)
              </label>
              <textarea
                id="group-note"
                rows={2}
                maxLength={280}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Vegetarian food only, no early morning starts"
                className="planner-field resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="primary" isLoading={isSaving} disabled={isSaving}>
                {myPreference ? 'Update my inputs' : 'Save my inputs'}
              </Button>
              {myPreference && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#747653] dark:text-[#B9BB94]" aria-hidden="true" />
                  Saved for this trip
                </span>
              )}
            </div>
          </form>
        </Card>

        {/* Consensus summary */}
        <div className="space-y-5">
          <Card className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">What the group says</h3>
              <Badge variant="secondary" size="sm">
                {preferences.length} of {memberCount} responded
              </Badge>
            </div>

            {preferences.length === 0 ? (
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                No member has shared inputs yet. Save yours first so the group can compare budgets and interests.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
                      Average budget per person
                    </p>
                    <p className="mt-0.5 font-mono text-xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      {summary.averageBudget > 0 ? formatMoney(summary.averageBudget) : 'Not set'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
                      Still pending
                    </p>
                    <p className="mt-0.5 font-mono text-xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                      {pendingMembers} {pendingMembers === 1 ? 'person' : 'people'}
                    </p>
                  </div>
                </div>

                {summary.topInterests.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Common interests</p>
                    <ul className="space-y-1.5">
                      {summary.topInterests.map(([label, count]) => (
                        <li key={label} className="flex items-center gap-2 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#B85C3B] dark:bg-[#E8A87C]" aria-hidden="true" />
                          <span className="text-[#24231F] dark:text-[#F3EEE3]">{label}</span>
                          <span className="ml-auto font-mono">
                            {count} of {preferences.length}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(summary.paceCounts).map(([key, count]) => (
                    <span
                      key={key}
                      className="rounded-md border border-[#DED3C2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#6B6257] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#C4BCAF]"
                    >
                      {PACE_LABEL[key] || key}: {count}
                    </span>
                  ))}
                </div>
              </>
            )}
          </Card>

          {preferences.length > 0 && (
            <Card className="space-y-3 p-6">
              <h3 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">Member inputs</h3>
              <ul className="space-y-2.5">
                {preferences.map((entry) => (
                  <li
                    key={String(entry.userId)}
                    className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                        {entry.name || 'Member'}
                        {String(entry.userId) === currentUserId && (
                          <span className="ml-1.5 text-[11px] font-medium text-[#B85C3B] dark:text-[#E8A87C]">(you)</span>
                        )}
                      </p>
                      <span className="font-mono text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                        {entry.budgetPerPerson > 0 ? formatMoney(entry.budgetPerPerson) : 'No budget set'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                      {PACE_LABEL[entry.pace] || 'Balanced'}
                      {entry.interests?.length ? ` - ${entry.interests.join(', ')}` : ''}
                    </p>
                    {entry.note && (
                      <p className="mt-1 text-xs italic text-[#6B6257] dark:text-[#C4BCAF]">&quot;{entry.note}&quot;</p>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {/* Votes */}
      <Card className="space-y-5 p-6">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">
            <ThumbsUp className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
            Vote on stays and activities
          </h3>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            Vote for the options you want to keep. The group sees every vote, and the most voted options are
            the easiest to book first.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
              Stays
            </h4>
            {stayCandidates.length === 0 ? (
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No stays are in the plan yet.</p>
            ) : (
              <ul className="space-y-2">{stayCandidates.map(renderVoteRow)}</ul>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
              Activities
            </h4>
            {activityCandidates.length === 0 ? (
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No activities are in the plan yet.</p>
            ) : (
              <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">{activityCandidates.map(renderVoteRow)}</ul>
            )}
          </div>
        </div>
      </Card>

      {/* Estimated split */}
      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">
              <Wallet className="h-4 w-4 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              Estimated split for {groupSize} {groupSize === 1 ? 'traveller' : 'travellers'}
            </h3>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Plan estimates divided equally across the group. This is a budget guide, not a payment record.
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
              Per person
            </p>
            <p className="font-mono text-2xl font-semibold text-[#24231F] dark:text-[#F3EEE3]">
              {formatMoney(perPersonTotal)}
            </p>
          </div>
        </div>

        {splitRows.length === 0 ? (
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            No category estimates are available yet. Total estimate: {formatMoney(totalBudget)}.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {splitRows.map((row) => (
              <li
                key={row.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]"
              >
                <span className="text-sm font-medium text-[#24231F] dark:text-[#F3EEE3]">{row.label}</span>
                <span className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  {formatMoney(row.perPerson)} each
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="flex items-center gap-1.5 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Group total estimate: {formatMoney(totalBudget)}
        </p>
      </Card>
    </div>
  );
};

export default GroupConsensusPanel;
