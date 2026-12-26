import React, { useMemo, useState } from 'react';
import {
  Backpack,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import Card from '../common/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import tripService from '../../services/tripService';
import { useToast } from '../../context/ToastContext';

const STARTER_PACKING_LIST = [
  {
    category: 'Documents',
    items: [
      'Passport or government photo ID',
      'Printed and digital tickets',
      'Hotel booking confirmations',
      'Travel insurance policy',
      'Emergency contact list',
    ],
  },
  {
    category: 'Clothing',
    items: [
      'Comfortable walking shoes',
      'Clothes for warm and cool days',
      'Light jacket or rain layer',
      'Hat or cap',
      'Sunglasses',
    ],
  },
  {
    category: 'Health',
    items: [
      'Personal medicines with prescription',
      'Basic first-aid kit',
      'Hand sanitiser',
      'Mosquito repellent',
      'ORS packets',
    ],
  },
  {
    category: 'Electronics',
    items: [
      'Phone charger and power bank',
      'Camera and memory card',
      'Universal plug adapter',
      'Headphones',
    ],
  },
  {
    category: 'Money',
    items: [
      'Debit or credit cards',
      'Some cash in small notes',
      'UPI app set up and tested',
    ],
  },
];

const BOOKING_TYPES = ['Flight', 'Stay', 'Train or bus', 'Activity', 'Insurance', 'Other'];

const BOOKING_STATUS = [
  { id: 'pending', label: 'Pending' },
  { id: 'booked', label: 'Booked' },
  { id: 'not_needed', label: 'Not needed' },
];

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

const TripPrepPanel = ({ trip, itinerary, onTripUpdated }) => {
  const { addToast } = useToast();

  const packingList = useMemo(() => trip?.packingList || [], [trip?.packingList]);
  const bookingChecklist = useMemo(() => trip?.bookingChecklist || [], [trip?.bookingChecklist]);
  const travelRequirements = trip?.travelRequirements || {};
  const weatherForecast = trip?.weatherForecast || [];
  const canEdit = !trip?.isReadOnly;

  const [newPackingItem, setNewPackingItem] = useState('');
  const [newPackingCategory, setNewPackingCategory] = useState('General');
  const [newBookingItem, setNewBookingItem] = useState('');
  const [newBookingType, setNewBookingType] = useState('Flight');
  const [isBusy, setIsBusy] = useState(false);

  const categories = packingList.map((group) => group.category || 'General');
  const categoryOptions = [...new Set([...categories, 'General', 'Documents', 'Clothing', 'Health', 'Electronics', 'Money'])];

  const persist = async (payload, successMessage) => {
    if (!trip?._id || isBusy) return false;
    setIsBusy(true);
    try {
      const response = await tripService.updateTripPrep(trip._id, payload);
      const result = response?.data || response;
      onTripUpdated?.(result);
      if (successMessage) addToast(successMessage, 'success');
      return true;
    } catch (error) {
      addToast(error.customMessage || error.response?.data?.message || 'Could not save your change.', 'error');
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const totalItems = packingList.reduce((sum, group) => sum + (group.items || []).length, 0);
  const packedItems = packingList.reduce(
    (sum, group) => sum + (group.items || []).filter((item) => item.packed).length,
    0
  );
  const packedPercent = totalItems > 0 ? Math.round((packedItems / totalItems) * 100) : 0;

  const handleTogglePacked = (categoryIndex, itemIndex) => {
    if (!canEdit) return;
    const nextList = packingList.map((group, ci) =>
      ci !== categoryIndex
        ? { category: group.category, items: group.items || [] }
        : {
            category: group.category,
            items: (group.items || []).map((item, ii) =>
              ii === itemIndex ? { name: item.name, packed: !item.packed } : { name: item.name, packed: item.packed }
            ),
          }
    );
    persist({ packingList: nextList });
  };

  const handleAddPackingItem = (e) => {
    e.preventDefault();
    const name = newPackingItem.trim();
    if (!name || !canEdit) return;
    const nextList = packingList.map((group) => ({
      category: group.category,
      items: (group.items || []).map((item) => ({ name: item.name, packed: item.packed })),
    }));
    const existing = nextList.find((group) => group.category === newPackingCategory);
    if (existing) {
      existing.items.push({ name, packed: false });
    } else {
      nextList.push({ category: newPackingCategory, items: [{ name, packed: false }] });
    }
    setNewPackingItem('');
    persist({ packingList: nextList }, 'Item added to your packing list.');
  };

  const handleRemovePackingItem = (categoryIndex, itemIndex) => {
    if (!canEdit) return;
    const nextList = packingList
      .map((group, ci) =>
        ci !== categoryIndex
          ? { category: group.category, items: group.items || [] }
          : { category: group.category, items: (group.items || []).filter((_, ii) => ii !== itemIndex) }
      )
      .filter((group) => group.items.length > 0)
      .map((group) => ({ category: group.category, items: group.items.map((item) => ({ name: item.name, packed: item.packed })) }));
    persist({ packingList: nextList });
  };

  const handleStarterPackingList = () => {
    if (!canEdit) return;
    persist({ packingList: STARTER_PACKING_LIST }, 'Starter packing list added. Change it to fit your trip.');
  };

  const handleBookingStatus = (index, status) => {
    if (!canEdit) return;
    const nextList = bookingChecklist.map((entry, i) => ({
      item: entry.item,
      type: entry.type || 'other',
      status: i === index ? status : entry.status || 'pending',
      reference: entry.reference || '',
    }));
    persist({ bookingChecklist: nextList });
  };

  const handleBookingReference = (index, reference) => {
    if (!canEdit) return;
    const current = bookingChecklist[index]?.reference || '';
    if (reference.trim() === current.trim()) return;
    const nextList = bookingChecklist.map((entry, i) => ({
      item: entry.item,
      type: entry.type || 'other',
      status: entry.status || 'pending',
      reference: i === index ? reference.trim() : entry.reference || '',
    }));
    persist({ bookingChecklist: nextList });
  };

  const handleAddBookingItem = (e) => {
    e.preventDefault();
    const item = newBookingItem.trim();
    if (!item || !canEdit) return;
    const nextList = [
      ...bookingChecklist.map((entry) => ({
        item: entry.item,
        type: entry.type || 'other',
        status: entry.status || 'pending',
        reference: entry.reference || '',
      })),
      { item, type: newBookingType.toLowerCase(), status: 'pending', reference: '' },
    ];
    setNewBookingItem('');
    persist({ bookingChecklist: nextList }, 'Booking item added.');
  };

  const handleRemoveBookingItem = (index) => {
    if (!canEdit) return;
    const nextList = bookingChecklist
      .filter((_, i) => i !== index)
      .map((entry) => ({
        item: entry.item,
        type: entry.type || 'other',
        status: entry.status || 'pending',
        reference: entry.reference || '',
      }));
    persist({ bookingChecklist: nextList });
  };

  const requirementRows = [
    { label: 'Visa', value: travelRequirements.visa },
    { label: 'Passport validity', value: travelRequirements.passportValidity },
    {
      label: 'Vaccinations',
      value: Array.isArray(travelRequirements.vaccinations) ? travelRequirements.vaccinations.join(', ') : travelRequirements.vaccinations,
    },
    { label: 'Insurance', value: travelRequirements.insurance },
    { label: 'Currency advice', value: travelRequirements.currencyAdvice },
    { label: 'Power adapter', value: travelRequirements.adapters || travelRequirements.plugAdapter },
  ].filter((row) => row.value);

  const days = itinerary?.days || trip?.itineraryId?.days || [];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] items-start">
      {/* Packing checklist */}
      <div className="space-y-5">
        <Card className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="section-kicker">
                <Backpack className="h-3.5 w-3.5" aria-hidden="true" />
                Packing checklist
              </p>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">
                Pack for {days.length || trip?.dates?.durationDays || 1} days
              </h2>
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                {totalItems === 0
                  ? 'No packing list yet. Add items, or start from a simple India packing list.'
                  : `${packedItems} of ${totalItems} items packed.`}
              </p>
            </div>
            {totalItems > 0 && (
              <span className="font-mono text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{packedPercent}%</span>
            )}
          </div>

          {totalItems > 0 && (
            <div className="h-2 overflow-hidden rounded-full bg-[#EFE8DA] dark:bg-[#2E2B25]" role="progressbar" aria-valuenow={packedPercent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-[#B85C3B] transition-all duration-300 dark:bg-[#E8A87C]" style={{ width: `${packedPercent}%` }} />
            </div>
          )}

          {totalItems === 0 ? (
            canEdit ? (
              <Button variant="teal" icon={Plus} disabled={isBusy} onClick={handleStarterPackingList}>
                Start with a simple packing list
              </Button>
            ) : (
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">The trip owner has not added a packing list yet.</p>
            )
          ) : (
            <div className="space-y-4">
              {packingList.map((group, categoryIndex) => (
                <div key={`${group.category}-${categoryIndex}`} className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
                    {group.category || 'General'}
                  </h3>
                  <ul className="space-y-1.5">
                    {(group.items || []).map((item, itemIndex) => (
                      <li
                        key={`${item.name}-${itemIndex}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2 dark:border-[#3A362F] dark:bg-[#1F1D19]"
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={Boolean(item.packed)}
                            disabled={!canEdit}
                            onChange={() => handleTogglePacked(categoryIndex, itemIndex)}
                            className="h-4 w-4 shrink-0 accent-[#B85C3B]"
                          />
                          <span
                            className={`truncate text-sm ${
                              item.packed
                                ? 'text-[#6B6257] line-through dark:text-[#9A9184]'
                                : 'text-[#24231F] dark:text-[#F3EEE3]'
                            }`}
                          >
                            {item.name}
                          </span>
                        </label>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleRemovePackingItem(categoryIndex, itemIndex)}
                            aria-label={`Remove ${item.name}`}
                            className="rounded-md p-1 text-[#6B6257] transition-colors hover:bg-white hover:text-[#BA1A1A] dark:text-[#C4BCAF] dark:hover:bg-[#2E2B25]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {canEdit && (
            <form onSubmit={handleAddPackingItem} className="flex flex-col gap-2 border-t border-[#DED3C2] pt-4 dark:border-[#3A362F] sm:flex-row">
              <label htmlFor="packing-category" className="sr-only">Category</label>
              <select
                id="packing-category"
                value={newPackingCategory}
                onChange={(e) => setNewPackingCategory(e.target.value)}
                className="planner-field sm:w-40"
              >
                {categoryOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <label htmlFor="packing-item" className="sr-only">Item name</label>
              <input
                id="packing-item"
                type="text"
                value={newPackingItem}
                onChange={(e) => setNewPackingItem(e.target.value)}
                placeholder="Add an item, e.g. Rain poncho"
                maxLength={90}
                className="planner-field flex-1"
              />
              <Button type="submit" variant="primary" icon={Plus} disabled={!newPackingItem.trim() || isBusy}>
                Add
              </Button>
            </form>
          )}
        </Card>

        {/* Booking checklist */}
        <Card className="space-y-4 p-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">
              <ClipboardList className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              Bookings to confirm
            </h2>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Mark each item as booked when you pay, and save the reference. TripPilot does not make bookings.
            </p>
          </div>

          {bookingChecklist.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No booking items yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {bookingChecklist.map((entry, index) => {
                const status = entry.status || 'pending';
                return (
                  <li
                    key={`${entry.item}-${index}`}
                    className="space-y-2.5 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] p-3 dark:border-[#3A362F] dark:bg-[#1F1D19]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{entry.item}</p>
                        <p className="text-[11px] uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
                          {entry.type || 'other'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={status === 'booked' ? 'emerald' : status === 'not_needed' ? 'neutral' : 'warning'} size="xs">
                          {BOOKING_STATUS.find((option) => option.id === status)?.label || 'Pending'}
                        </Badge>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleRemoveBookingItem(index)}
                            aria-label={`Remove ${entry.item}`}
                            className="rounded-md p-1 text-[#6B6257] transition-colors hover:bg-white hover:text-[#BA1A1A] dark:text-[#C4BCAF] dark:hover:bg-[#2E2B25]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {canEdit && (
                      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Status for ${entry.item}`}>
                        {BOOKING_STATUS.map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => handleBookingStatus(index, option.id)}
                            aria-pressed={status === option.id}
                            disabled={isBusy}
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                              status === option.id
                                ? 'border-[#24231F] bg-[#24231F] text-white dark:border-[#E8A87C] dark:bg-[#E8A87C] dark:text-[#2A1A12]'
                                : 'border-[#DED3C2] bg-white text-[#6B6257] hover:border-[#B85C3B] dark:border-[#443F37] dark:bg-[#25231E] dark:text-[#C4BCAF]'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {canEdit ? (
                      <input
                        type="text"
                        defaultValue={entry.reference || ''}
                        key={`${entry.item}-${index}-${entry.reference || ''}`}
                        onBlur={(e) => handleBookingReference(index, e.target.value)}
                        placeholder="Booking reference or confirmation number (optional)"
                        maxLength={80}
                        aria-label={`Booking reference for ${entry.item}`}
                        className="planner-field text-xs"
                      />
                    ) : (
                      entry.reference && (
                        <p className="font-mono text-xs text-[#6B6257] dark:text-[#C4BCAF]">Ref: {entry.reference}</p>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {canEdit && (
            <form onSubmit={handleAddBookingItem} className="flex flex-col gap-2 border-t border-[#DED3C2] pt-4 dark:border-[#3A362F] sm:flex-row">
              <label htmlFor="booking-type" className="sr-only">Booking type</label>
              <select
                id="booking-type"
                value={newBookingType}
                onChange={(e) => setNewBookingType(e.target.value)}
                className="planner-field sm:w-40"
              >
                {BOOKING_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              <label htmlFor="booking-item" className="sr-only">Booking item</label>
              <input
                id="booking-item"
                type="text"
                value={newBookingItem}
                onChange={(e) => setNewBookingItem(e.target.value)}
                placeholder="e.g. Return flight, Day 2 houseboat"
                maxLength={120}
                className="planner-field flex-1"
              />
              <Button type="submit" variant="primary" icon={Plus} disabled={!newBookingItem.trim() || isBusy}>
                Add
              </Button>
            </form>
          )}
        </Card>
      </div>

      {/* Requirements + weather */}
      <div className="space-y-5">
        <Card className="space-y-4 p-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">
              <ShieldCheck className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              Travel requirements
            </h2>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Saved for this trip. Confirm current rules with official government sources before you travel.
            </p>
          </div>

          {requirementRows.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              No travel requirements are saved yet. Open the AI Copilot tab and ask it to list travel requirements for this trip.
            </p>
          ) : (
            <dl className="space-y-2.5">
              {requirementRows.map((row) => (
                <div key={row.label} className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6257] dark:text-[#C4BCAF]">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-sm text-[#24231F] dark:text-[#F3EEE3]">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <p className="flex items-start gap-2 rounded-lg border border-[#DED3C2] bg-white px-3 py-2.5 text-xs leading-relaxed text-[#6B6257] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#C4BCAF]">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            For domestic trips in India, carry a government photo ID. Carry original documents for flights and hotel check-in.
          </p>
        </Card>

        <Card className="space-y-4 p-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3]">
              <CloudSun className="h-5 w-5 text-[#B85C3B] dark:text-[#E8A87C]" aria-hidden="true" />
              Weather forecast
            </h2>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Forecast saved with the trip plan. Check a current weather source close to your travel date.
            </p>
          </div>

          {weatherForecast.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No weather forecast is saved for this trip yet.</p>
          ) : (
            <ul className="space-y-2">
              {weatherForecast.slice(0, 7).map((day, index) => (
                <li
                  key={`${day.date || index}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 dark:border-[#3A362F] dark:bg-[#1F1D19]"
                >
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                    <CalendarDays className="h-3.5 w-3.5 text-[#6B6257] dark:text-[#C4BCAF]" aria-hidden="true" />
                    {formatDate(day.date) || `Day ${index + 1}`}
                  </span>
                  <span className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                    {day.condition || 'Forecast'}
                    {day.tempMin != null && day.tempMax != null ? ` - ${Math.round(day.tempMin)} to ${Math.round(day.tempMax)} C` : ''}
                  </span>
                  {day.advisory && (
                    <span className="flex w-full items-center gap-1.5 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {day.advisory}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
};

export default TripPrepPanel;
