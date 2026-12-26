import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  Handshake,
  MapPin,
  Search,
  Send,
  Users,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import partnerService from '../../services/partnerService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const BUSINESS_TYPES = [
  { id: 'all', label: 'All' },
  { id: 'hotel', label: 'Hotels' },
  { id: 'homestay', label: 'Homestays' },
  { id: 'hostel', label: 'Hostels' },
  { id: 'villa', label: 'Villas' },
  { id: 'activity', label: 'Activities' },
  { id: 'transport', label: 'Transport' },
  { id: 'agency', label: 'Agencies' },
];

const PRICE_UNIT_LABEL = {
  night: 'per night',
  person: 'per person',
  day: 'per day',
  trip: 'per trip',
};

const REQUEST_STATUS = {
  requested: { label: 'Requested', variant: 'warning' },
  confirmed: { label: 'Confirmed by partner', variant: 'emerald' },
  declined: { label: 'Declined', variant: 'danger' },
  completed: { label: 'Completed', variant: 'neutral' },
};

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

const Partners = () => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [partners, setPartners] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [cityInput, setCityInput] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [myRequests, setMyRequests] = useState([]);

  const [requestTarget, setRequestTarget] = useState(null); // { partner, listing }
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [guests, setGuests] = useState('2');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  const loadPartners = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {};
      if (typeFilter !== 'all') params.type = typeFilter;
      if (cityQuery) params.city = cityQuery;
      const response = await partnerService.getPublicPartners(params);
      setPartners(response?.data?.partners || []);
    } catch (error) {
      showToast(error.customMessage || 'Could not load partner listings.', 'error');
      setPartners([]);
    } finally {
      setIsLoading(false);
    }
  }, [typeFilter, cityQuery, showToast]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const loadMyRequests = useCallback(async () => {
    if (!isAuthenticated) {
      setMyRequests([]);
      return;
    }
    try {
      const response = await partnerService.getMyRequests();
      setMyRequests(response?.data?.requests || []);
    } catch {
      setMyRequests([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadMyRequests();
  }, [loadMyRequests]);

  const openRequest = (partner, listing) => {
    setRequestTarget({ partner, listing });
    setStartDate('');
    setEndDate('');
    setGuests('2');
    setMessage('');
  };

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget || isSending) return;
    if (startDate && endDate && endDate < startDate) {
      showToast('End date must be on or after the start date.', 'error');
      return;
    }
    setIsSending(true);
    try {
      await partnerService.requestBooking(
        requestTarget.partner._id,
        requestTarget.listing._id,
        { startDate: startDate || null, endDate: endDate || null, guests: Number(guests) || 1, message }
      );
      showToast('Request sent to the partner. This is not a confirmed booking.', 'success');
      setRequestTarget(null);
      await loadMyRequests();
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not send the request.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-[#F6F1E8] text-[#24231F] dark:bg-[#171613] dark:text-[#F3EEE3]">
      <div className="page-shell space-y-8 py-10 pb-20">
        {/* Header */}
        <div className="max-w-3xl space-y-3">
          <span className="section-kicker">
            <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
            Partner directory
          </span>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Verified stays, activities and transport across India
          </h1>
          <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF] sm:text-base">
            Every business here was reviewed by a TripPilot admin. Send a booking request and the partner replies on TripPilot.
            A request is not a confirmed booking. No payment is taken here.
          </p>
          <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
            Run a travel business?{' '}
            <Link to="/partner" className="font-semibold text-[#B85C3B] hover:underline dark:text-[#E8A87C]">
              Register your business
            </Link>
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by business type">
            {BUSINESS_TYPES.map((type) => {
              const active = typeFilter === type.id;
              return (
                <button
                  key={type.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTypeFilter(type.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#24231F] text-white dark:bg-[#E8A87C] dark:text-[#2A1A12]'
                      : 'border border-[#DED3C2] bg-white text-[#24231F] hover:border-[#B85C3B] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#F3EEE3]'
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCityQuery(cityInput.trim());
            }}
            className="flex max-w-md items-center gap-2"
          >
            <label htmlFor="partner-city-search" className="sr-only">Search by city or town</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6257] dark:text-[#C4BCAF]" aria-hidden="true" />
              <input
                id="partner-city-search"
                type="search"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                placeholder="Search by city or town, e.g. Munnar"
                className="planner-field pl-9"
              />
            </div>
            <Button type="submit" variant="primary" size="sm">Search</Button>
            {cityQuery && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => { setCityInput(''); setCityQuery(''); }}
              >
                Clear
              </Button>
            )}
          </form>
        </div>

        {/* Directory */}
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : partners.length === 0 ? (
          <Card className="space-y-2 p-8 text-center">
            <h2 className="font-display text-xl font-semibold">No verified partners match this search yet.</h2>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Partner listings are new. Try a different type or city, or check back soon.
            </p>
          </Card>
        ) : (
          <div className="space-y-5">
            {partners.map((partner) => (
              <Card key={partner._id} className="space-y-5 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F3EEE3]">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <h2 className="font-display text-2xl font-semibold leading-tight">{partner.businessName}</h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        <Badge variant="secondary" size="xs">
                          {BUSINESS_TYPES.find((type) => type.id === partner.businessType)?.label || partner.businessType}
                        </Badge>
                        {(partner.city || partner.state) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {[partner.city, partner.state].filter(Boolean).join(', ')}
                          </span>
                        )}
                        {partner.website && (
                          <a
                            href={partner.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#B85C3B] hover:underline dark:text-[#E8A87C]"
                          >
                            Visit website
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <Badge variant="emerald" size="sm">Verified partner</Badge>
                </div>

                {partner.description && (
                  <p className="max-w-3xl text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{partner.description}</p>
                )}

                <ul className="space-y-3">
                  {(partner.listings || []).map((listing) => (
                    <li
                      key={listing._id}
                      className="flex flex-col gap-4 rounded-xl border border-[#DED3C2] bg-[#F6F1E8] p-4 dark:border-[#3A362F] dark:bg-[#1F1D19] sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold">{listing.title}</h3>
                          <Badge variant={listing.availability === 'available' ? 'emerald' : 'warning'} size="xs">
                            {listing.availability === 'available' ? 'Available' : 'Limited'}
                          </Badge>
                        </div>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                          {listing.pricePerUnit > 0 && (
                            <span className="font-mono font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                              {formatMoney(listing.pricePerUnit)} {PRICE_UNIT_LABEL[listing.priceUnit] || ''}
                            </span>
                          )}
                          {listing.capacity > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" aria-hidden="true" />
                              Up to {listing.capacity} guests
                            </span>
                          )}
                          {[listing.city, listing.state].filter(Boolean).length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              {[listing.city, listing.state].filter(Boolean).join(', ')}
                            </span>
                          )}
                        </p>
                        {listing.description && (
                          <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{listing.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {listing.bookingUrl && (
                          <a
                            href={listing.bookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-lg border border-[#DED3C2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#24231F] transition-colors hover:border-[#B85C3B] dark:border-[#443F37] dark:bg-[#25231E] dark:text-[#F3EEE3]"
                          >
                            Provider page
                          </a>
                        )}
                        {isAuthenticated ? (
                          <Button variant="teal" size="sm" icon={Send} onClick={() => openRequest(partner, listing)}>
                            Request booking
                          </Button>
                        ) : (
                          <Link to="/login">
                            <Button variant="outline" size="sm">Log in to request</Button>
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        )}

        {/* Traveller requests */}
        {isAuthenticated && myRequests.length > 0 && (
          <section className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold">Your booking requests</h2>
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                Requests you sent to partners. A confirmed request means the partner accepted it. Payment and final terms are between you and the partner.
              </p>
            </div>
            <ul className="space-y-3">
              {myRequests.map((request) => {
                const meta = REQUEST_STATUS[request.status] || REQUEST_STATUS.requested;
                return (
                  <li key={request._id}>
                    <Card className="space-y-2 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">{request.listingTitle || 'Listing'}</p>
                          <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                            {request.businessName}
                            {[request.city, request.state].filter(Boolean).length > 0
                              ? ` - ${[request.city, request.state].filter(Boolean).join(', ')}`
                              : ''}
                          </p>
                        </div>
                        <Badge variant={meta.variant} size="sm">{meta.label}</Badge>
                      </div>
                      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                        {(request.startDate || request.endDate) && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {[formatDate(request.startDate), formatDate(request.endDate)].filter(Boolean).join(' to ')}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {request.guests} {request.guests === 1 ? 'guest' : 'guests'}
                        </span>
                        {request.createdAt && <span>Sent {formatDate(request.createdAt)}</span>}
                      </p>
                      {request.message && (
                        <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Your note: {request.message}</p>
                      )}
                      {request.partnerReply && (
                        <p className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2 text-xs text-[#24231F] dark:border-[#3A362F] dark:bg-[#1F1D19] dark:text-[#F3EEE3]">
                          Partner reply: {request.partnerReply}
                        </p>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      {/* Request modal */}
      <Modal
        isOpen={Boolean(requestTarget)}
        onClose={() => (!isSending ? setRequestTarget(null) : null)}
        title="Send a booking request"
      >
        {requestTarget && (
          <form onSubmit={handleSendRequest} className="space-y-4">
            <div className="rounded-lg border border-[#DED3C2] bg-[#F6F1E8] px-3 py-2.5 text-sm dark:border-[#3A362F] dark:bg-[#1F1D19]">
              <p className="font-semibold">{requestTarget.listing.title}</p>
              <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                {requestTarget.partner.businessName}
                {requestTarget.listing.pricePerUnit > 0
                  ? ` - ${formatMoney(requestTarget.listing.pricePerUnit)} ${PRICE_UNIT_LABEL[requestTarget.listing.priceUnit] || ''}`
                  : ''}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="request-start" className="block text-xs font-semibold">Start date</label>
                <input id="request-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="planner-field" />
              </div>
              <div className="space-y-1">
                <label htmlFor="request-end" className="block text-xs font-semibold">End date</label>
                <input id="request-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="planner-field" />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="request-guests" className="block text-xs font-semibold">Number of guests</label>
              <input
                id="request-guests"
                type="number"
                min={1}
                max={50}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="planner-field"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="request-message" className="block text-xs font-semibold">Message to the partner (optional)</label>
              <textarea
                id="request-message"
                rows={3}
                maxLength={600}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your group size, arrival time, or any question."
                className="planner-field resize-none"
              />
            </div>

            <p className="rounded-lg border border-[#DED3C2] bg-white px-3 py-2.5 text-xs leading-relaxed text-[#6B6257] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#C4BCAF]">
              This sends a request to the partner. It does not confirm a booking and does not take payment. The partner will confirm or decline in their dashboard.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setRequestTarget(null)} disabled={isSending}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" icon={Send} isLoading={isSending} disabled={isSending}>
                Send request
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Partners;
