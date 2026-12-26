import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  MapPin,
  Tag,
  DollarSign,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Edit3,
  MoveRight,
  Info,
  Navigation,
  Utensils,
} from 'lucide-react';
import Card from '../common/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../common/Modal';
import ActivityPhoto from '../common/ActivityPhoto';

const CATEGORY_COLORS = {
  Sightseeing: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  Dining: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  Cultural: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
  Shopping: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  Relaxation: 'bg-olive-500/10 text-olive-600 dark:text-olive-400 border-olive-500/20',
  Adventure: 'bg-secondary-500/10 text-secondary-700 dark:text-secondary-400 border-secondary-500/20',
};

const InteractiveTimeline = ({
  itinerary,
  tripId,
  destination,
  selectedDay,
  onSelectDay,
  onAddActivity,
  onDeleteActivity,
  onReorderActivities,
  onRegenerateDay,
  onRegenerateItinerary,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newActivityForm, setNewActivityForm] = useState({
    time: '10:00 AM',
    timeSlot: 'morning',
    activity: '',
    location: '',
    durationMinutes: 90,
    estimatedCost: 500,
    category: 'Sightseeing',
    notes: '',
  });

  const days = itinerary?.days || [];
  const currentDayObj = days.find((d) => d.dayNumber === selectedDay) || days[0];

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newActivityForm.activity) return;
    onAddActivity(selectedDay, newActivityForm);
    setIsAddModalOpen(false);
    setNewActivityForm({
      time: '10:00 AM',
      timeSlot: 'morning',
      activity: '',
      location: '',
      durationMinutes: 90,
      estimatedCost: 500,
      category: 'Sightseeing',
      notes: '',
    });
  };

  const moveActivityPosition = (currentIndex, direction) => {
    if (!currentDayObj || !currentDayObj.activities) return;
    const activities = [...currentDayObj.activities];
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= activities.length) return;

    // Swap items
    const temp = activities[currentIndex];
    activities[currentIndex] = activities[targetIndex];
    activities[targetIndex] = temp;

    const orderedIds = activities.map((a) => a._id);
    onReorderActivities(selectedDay, orderedIds);
  };

  return (
    <div className="space-y-6">
      {/* Day Picker & Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-stone-200 dark:border-stone-800">
        {/* Day Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full scrollbar-none">
          {days.map((d) => {
            const isSelected = d.dayNumber === selectedDay;
            return (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => onSelectDay(d.dayNumber)}
                className={`relative px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 ${
                  isSelected
                    ? 'text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="timeline-day-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#C96B45] shadow-sm -z-10"
                  />
                )}
                <span>Day {d.dayNumber}</span>
                <span className="text-[10px] opacity-80">({d.activities?.length || 0})</span>
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={() => onRegenerateDay(selectedDay)}
          >
            Regenerate Day {selectedDay}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setIsAddModalOpen(true)}
          >
            Add Activity
          </Button>
        </div>
      </div>

      {/* Selected Day Theme Banner */}
      {currentDayObj && (
        <Card className="p-4 bg-[#1C1B18] text-white border-none flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF9F68] block">
              Day {currentDayObj.dayNumber} Focus
            </span>
            <h3 className="font-display text-lg font-bold text-white">{currentDayObj.title || `Day ${currentDayObj.dayNumber}`}</h3>
            <p className="text-xs text-stone-300 mt-0.5">{currentDayObj.summary}</p>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] text-[#9A9184] uppercase font-bold block">Estimated Cost</span>
            <span className="text-base font-bold text-[#C96B45]">
              ₹{(currentDayObj.estimatedDayCost || 0).toLocaleString()}
            </span>
          </div>
        </Card>
      )}

      {/* Vertical Interactive Timeline */}
      {!currentDayObj?.activities || currentDayObj.activities.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border-dashed border-2 border-stone-300 dark:border-stone-700">
          <Clock className="w-8 h-8 text-stone-400 mx-auto" />
          <h4 className="text-sm font-bold text-stone-700 dark:text-stone-300">
            No activities scheduled for Day {selectedDay}
          </h4>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsAddModalOpen(true)}>
            Add First Activity
          </Button>
        </Card>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-stone-200 dark:before:bg-stone-800">
          <AnimatePresence mode="popLayout">
          {currentDayObj.activities.map((item, index) => {
            const categoryStyle =
              CATEGORY_COLORS[item.category] ||
              'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200';

            return (
              <motion.div
                key={item._id || `${selectedDay}-${index}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
                className="relative group"
              >
                {/* Node Timeline Marker */}
                <div className="absolute -left-6 sm:-left-8 top-4 w-6 h-6 rounded-md bg-white dark:bg-stone-900 border-2 border-secondary-500 text-secondary-600 flex items-center justify-center shadow-md">
                  <div className="w-2 h-2 rounded-sm bg-secondary-500" />
                </div>

                <Card className="p-0 overflow-hidden hover:shadow-lg transition border border-stone-200/80 dark:border-stone-800 flex flex-col sm:flex-row">
                  <ActivityPhoto
                    activity={item}
                    destination={destination}
                    tripId={tripId}
                    activityKey={`${selectedDay}-${item._id || index}`}
                    className="h-32 w-full object-cover sm:h-auto sm:w-40"
                  />
                  <div className="p-5 flex-1 space-y-3">
                    {/* Top Bar: Time, Category Badge, Reorder & Delete */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-stone-900 dark:text-white px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-secondary-500" />
                          {item.time || '10:00 AM'}
                        </span>
                        <span className="text-xs text-stone-500 font-semibold">
                          ({item.durationMinutes || 90} mins)
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${categoryStyle}`}
                        >
                          {item.category || item.timeSlot || 'Sightseeing'}
                        </span>
                      </div>

                      {/* Reorder & Action Controls */}
                      <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition">
                        <button
                          onClick={() => moveActivityPosition(index, 'up')}
                          disabled={index === 0}
                          className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 disabled:opacity-30"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveActivityPosition(index, 'down')}
                          disabled={index === currentDayObj.activities.length - 1}
                          className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 disabled:opacity-30"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteActivity(selectedDay, item._id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 transition"
                          title="Delete Activity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Title & Location */}
                    <div>
                      <h4 className="text-base font-bold text-stone-900 dark:text-white">
                        {item.activity}
                      </h4>
                      {item.location && (
                        <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-secondary-500" />
                          {item.location}
                        </p>
                      )}
                    </div>

                    {/* Metrics Footer (Cost, Distance, Travel Time) */}
                    <div className="pt-2 border-t border-stone-100 dark:border-stone-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-4 text-stone-600 dark:text-stone-400">
                        <span className="font-bold text-olive-600 dark:text-olive-400 flex items-center gap-1">
                          <DollarSign className="w-3.5 h-3.5" />
                          {item.estimatedCost > 0 ? `~₹${Number(item.estimatedCost).toLocaleString('en-IN')} est.` : 'Free / Open Access'}
                        </span>
                        <span className="flex items-center gap-1 text-[11px]">
                          <Navigation className="w-3 h-3 text-sky-500" />
                          {item.distanceToNextKm ? `${item.distanceToNextKm} km · ` : ''}{item.transportModeToNext || 'Cab'} ({item.transportDurationMinutes || 15} mins)
                        </span>
                        {item.mapUrl && (
                          <a href={item.mapUrl} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-[#C96B45] hover:underline">
                            Map
                          </a>
                        )}
                      </div>

                      {item.notes && (
                        <span className="text-[11px] text-stone-400 italic">
                          Note: {item.notes}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
          </AnimatePresence>
        </div>
      )}

      {/* Nearby Restaurants for Current Day */}
      {Array.isArray(currentDayObj?.recommendedRestaurants) && currentDayObj.recommendedRestaurants.length > 0 && (
        <Card className="p-5 space-y-3 border border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C96B45]">
            <Utensils className="w-4 h-4" />
            <span>Nearby Indian Dining Options for Day {selectedDay}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {currentDayObj.recommendedRestaurants.map((rest, idx) => (
              <div key={rest.restaurantId || rest.name || idx} className="rounded-lg border border-stone-200 dark:border-stone-700 overflow-hidden bg-stone-50 dark:bg-stone-800/40">
                {rest.imageUrl ? (
                  <img
                    src={rest.imageUrl.startsWith('/api/') ? rest.imageUrl : `/api/images/proxy?url=${encodeURIComponent(rest.imageUrl)}`}
                    alt={rest.name}
                    className="h-24 w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-14 flex items-center justify-center bg-stone-100 dark:bg-stone-800 text-[11px] text-stone-400">
                    No photo available
                  </div>
                )}
                <div className="p-3 space-y-1">
                  <p className="text-xs font-bold text-stone-900 dark:text-white line-clamp-1">{rest.name}</p>
                  <p className="text-[11px] text-stone-500 line-clamp-1">{rest.cuisine}{rest.vegetarianFriendly ? ' · Vegetarian' : ''}</p>
                  {rest.priceRange && <p className="text-[10px] text-stone-400">{rest.priceRange}</p>}
                  {rest.mapUrl && (
                    <a href={rest.mapUrl} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-[#C96B45] hover:underline inline-block pt-1">
                      Open Map
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ADD ACTIVITY MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={`Add Activity to Day ${selectedDay}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4 text-xs sm:text-sm">
          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1">
              Activity Title *
            </label>
            <input
              type="text"
              placeholder="e.g. Visit Fort Aguada or Sunset Point"
              value={newActivityForm.activity}
              onChange={(e) => setNewActivityForm({ ...newActivityForm, activity: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-semibold"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1">
                Start Time
              </label>
              <input
                type="text"
                placeholder="10:00 AM"
                value={newActivityForm.time}
                onChange={(e) => setNewActivityForm({ ...newActivityForm, time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1">
                Duration (Mins)
              </label>
              <input
                type="number"
                value={newActivityForm.durationMinutes}
                onChange={(e) => setNewActivityForm({ ...newActivityForm, durationMinutes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1">
              Location / Neighborhood
            </label>
            <input
              type="text"
              placeholder="e.g. North Goa / Old City"
              value={newActivityForm.location}
              onChange={(e) => setNewActivityForm({ ...newActivityForm, location: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={newActivityForm.category}
                onChange={(e) => setNewActivityForm({ ...newActivityForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
              >
                <option value="Sightseeing">Sightseeing</option>
                <option value="Dining">Dining</option>
                <option value="Cultural">Cultural</option>
                <option value="Shopping">Shopping</option>
                <option value="Relaxation">Relaxation</option>
                <option value="Adventure">Adventure</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1">
                Estimated Cost (₹)
              </label>
              <input
                type="number"
                value={newActivityForm.estimatedCost}
                onChange={(e) => setNewActivityForm({ ...newActivityForm, estimatedCost: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-stone-100 dark:border-stone-800">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Add to Schedule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default InteractiveTimeline;
