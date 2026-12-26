import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Handshake,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import partnerService from '../../services/partnerService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const BUSINESS_TYPES = [
  { id: 'hotel', label: 'Hotel' },
  { id: 'homestay', label: 'Homestay' },
  { id: 'hostel', label: 'Hostel' },
  { id: 'villa', label: 'Villa' },
  { id: 'activity', label: 'Activity provider' },
  { id: 'transport', label: 'Transport operator' },
  { id: 'agency', label: 'Travel agency' },
];

const LISTING_KINDS = [
  { id: 'stay', label: 'Stay' },
  { id: 'activity', label: 'Activity' },
  { id: 'transport', label: 'Transport' },
];

const PRICE_UNITS = [
  { id: 'night', label: 'per night' },
  { id: 'person', label: 'per person' },
  { id: 'day', label: 'per day' },
  { id: 'trip', label: 'per trip' },
];

const AVAILABILITY = [
  { id: 'available', label: 'Available' },
  { id: 'limited', label: 'Limited' },
  { id: 'unavailable', label: 'Unavailable' },
];

const EMPTY_PROFILE = {
  businessName: '',
  businessType: 'homestay',
  contactName: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  address: '',
  website: '',
  description: '',
};

const EMPTY_LISTING = {
  title: '',
  kind: 'stay',
  description: '',
  city: '',
  state: '',
  pricePerUnit: '',
  priceUnit: 'night',
  capacity: '',
  availability: 'available',
  imageUrl: '',
  bookingUrl: '',
};

const REQUEST_STATUS_META = {
  requested: { label: 'New request', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'emerald' },
  declined: { label: 'Declined', variant: 'danger' },
  completed: { label: 'Completed', variant: 'neutral' },
};

const STATUS_META = {
  pending: { label: 'Under review', variant: 'warning', icon: Clock },
  verified: { label: 'Verified', variant: 'emerald', icon: CheckCircle2 },
  rejected: { label: 'Not approved', variant: 'danger', icon: ShieldAlert },
};

const formatMoney = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;

const PartnerDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [partner, setPartner] = useState(null);
  const [listings, setListings] = useState([]);
  const [profileForm, setProfileForm] = useState(EMPTY_PROFILE);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [listingForm, setListingForm] = useState(EMPTY_LISTING);
  const [showListingForm, setShowListingForm] = useState(false);
  const [editingListingId, setEditingListingId] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [requests, setRequests] = useState([]);
  const [replies, setReplies] = useState({});
  const [busyRequestId, setBusyRequestId] = useState('');

  const loadPartner = useCallback(async () => {
    setIsLoading(true);
    try {
      const [meRes, listingsRes, requestsRes] = await Promise.all([
        partnerService.getMe(),
        partnerService.getMyListings(),
        partnerService.getReceivedRequests(),
      ]);
      const loadedPartner = meRes?.data?.partner || null;
      setPartner(loadedPartner);
      setListings(listingsRes?.data?.listings || []);
      setRequests(requestsRes?.data?.requests || []);
      if (loadedPartner) {
        setProfileForm({
          businessName: loadedPartner.businessName || '',
          businessType: loadedPartner.businessType || 'homestay',
          contactName: loadedPartner.contactName || '',
          email: loadedPartner.email || user?.email || '',
          phone: loadedPartner.phone || '',
          city: loadedPartner.city || '',
          state: loadedPartner.state || '',
          address: loadedPartner.address || '',
          website: loadedPartner.website || '',
          description: loadedPartner.description || '',
        });
      } else {
        setProfileForm({
          ...EMPTY_PROFILE,
          contactName: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
          email: user?.email || '',
        });
      }
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not load your partner profile.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast, user?.email, user?.firstName, user?.lastName]);

  useEffect(() => {
    loadPartner();
  }, [loadPartner]);

  const handleProfileChange = (field, value) => {
    setProfileForm((current) => ({ ...current, [field]: value }));
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    if (profileForm.businessName.trim().length < 2) {
      showToast('Enter your business name.', 'error');
      return;
    }
    setIsBusy(true);
    try {
      const response = partner ? await partnerService.updateMe(profileForm) : await partnerService.apply(profileForm);
      const saved = response?.data?.partner;
      if (saved) {
        setPartner(saved);
        setProfileForm({
          businessName: saved.businessName || '',
          businessType: saved.businessType || 'homestay',
          contactName: saved.contactName || '',
          email: saved.email || '',
          phone: saved.phone || '',
          city: saved.city || '',
          state: saved.state || '',
          address: saved.address || '',
          website: saved.website || '',
          description: saved.description || '',
        });
      }
      setShowProfileForm(false);
      showToast(partner ? 'Business profile updated.' : 'Business profile sent for review.', 'success');
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not save your business profile.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleListingChange = (field, value) => {
    setListingForm((current) => ({ ...current, [field]: value }));
  };

  const resetListingForm = () => {
    setListingForm({ ...EMPTY_LISTING, city: partner?.city || '', state: partner?.state || '' });
    setEditingListingId('');
    setShowListingForm(false);
  };

  const openEditListing = (listing) => {
    setListingForm({
      title: listing.title || '',
      kind: listing.kind || 'stay',
      description: listing.description || '',
      city: listing.city || '',
      state: listing.state || '',
      pricePerUnit: listing.pricePerUnit ? String(listing.pricePerUnit) : '',
      priceUnit: listing.priceUnit || 'night',
      capacity: listing.capacity ? String(listing.capacity) : '',
      availability: listing.availability || 'available',
      imageUrl: listing.imageUrl || '',
      bookingUrl: listing.bookingUrl || '',
    });
    setEditingListingId(listing._id);
    setShowListingForm(true);
  };

  const handleListingSubmit = async (e) => {
    e.preventDefault();
    if (isBusy) return;
    if (listingForm.title.trim().length < 2) {
      showToast('Enter a listing title.', 'error');
      return;
    }
    setIsBusy(true);
    try {
      const payload = { ...listingForm, pricePerUnit: Number(listingForm.pricePerUnit) || 0, capacity: Number(listingForm.capacity) || 0 };
      const response = editingListingId
        ? await partnerService.updateListing(editingListingId, payload)
        : await partnerService.addListing(payload);
      setListings(response?.data?.listings || []);
      resetListingForm();
      showToast(editingListingId ? 'Listing updated.' : 'Listing added.', 'success');
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not save the listing.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteListing = async (listing) => {
    if (isBusy) return;
    const confirmed = window.confirm(`Remove "${listing.title}" from your listings?`);
    if (!confirmed) return;
    setIsBusy(true);
    try {
      const response = await partnerService.deleteListing(listing._id);
      setListings(response?.data?.listings || []);
      showToast('Listing removed.', 'success');
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not remove the listing.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleActive = async (listing) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const response = await partnerService.updateListing(listing._id, {
        title: listing.title,
        kind: listing.kind,
        description: listing.description,
        city: listing.city,
        state: listing.state,
        pricePerUnit: listing.pricePerUnit,
        priceUnit: listing.priceUnit,
        capacity: listing.capacity,
        availability: listing.availability,
        imageUrl: listing.imageUrl,
        bookingUrl: listing.bookingUrl,
        isActive: !listing.isActive,
      });
      setListings(response?.data?.listings || []);
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not change the listing.', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRequestUpdate = async (request, status) => {
    if (busyRequestId) return;
    setBusyRequestId(request._id);
    try {
      const response = await partnerService.updateBookingRequest(request._id, {
        status,
        partnerReply: replies[request._id] ?? request.partnerReply ?? '',
      });
      setRequests(response?.data?.requests || []);
      showToast(
        status === 'confirmed'
          ? 'Request confirmed. The traveller can see your reply.'
          : status === 'declined'
            ? 'Request declined.'
            : 'Request marked as completed.',
        'success'
      );
    } catch (error) {
      showToast(error.customMessage || error.response?.data?.message || 'Could not update the request.', 'error');
    } finally {
      setBusyRequestId('');
    }
  };

  if (isLoading) {
    return <div className="flex min-h-[40vh] items-center justify-center"><Spinner size="lg" /></div>;
  }

  const status = partner?.status || 'pending';
  const statusMeta = STATUS_META[status] || STATUS_META.pending;
  const StatusIcon = statusMeta.icon;
  const isVerified = status === 'verified';

  return (
    <div className="space-y-6 pb-16">
      <div className="max-w-3xl space-y-2.5">
        <p className="section-kicker">
          <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
          Partner platform
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#24231F] dark:text-[#F3EEE3] sm:text-4xl">
          {partner ? partner.businessName : 'List your travel business on TripPilot'}
        </h1>
        <p className="text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
          Register your stay, activity or transport service in India. An admin reviews each profile before it appears in the partner directory.
          You can only view and change your own profile and listings.
        </p>
      </div>

      {!partner && (
        <Card className="space-y-3 p-6">
          <h2 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">How partner accounts work</h2>
          <ol className="space-y-2.5">
            {[
              'Send your business details for review.',
              'An admin verifies the business. You can see the status on this page.',
              'After verification, add listings with prices, capacity and availability.',
              'TripPilot does not process payments yet. Each listing can link to your own booking page.',
            ].map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F6E7DD] font-mono text-xs font-semibold text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F3EEE3]">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {partner && (
        <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F6E7DD] text-[#B85C3B] dark:bg-[#6E3320] dark:text-[#F3EEE3]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">{partner.businessName}</p>
                <Badge variant={statusMeta.variant} size="sm">
                  <StatusIcon className="mr-1 inline h-3 w-3" aria-hidden="true" />
                  {statusMeta.label}
                </Badge>
              </div>
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                {BUSINESS_TYPES.find((type) => type.id === partner.businessType)?.label || partner.businessType}
                {[partner.city, partner.state].filter(Boolean).length > 0
                  ? ` - ${[partner.city, partner.state].filter(Boolean).join(', ')}`
                  : ''}
              </p>
              {status === 'pending' && (
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">Your profile is waiting for an admin review.</p>
              )}
              {status === 'rejected' && (
                <p className="text-xs text-[#BA1A1A] dark:text-[#FFB4AB]">
                  {partner.adminNote ? `Admin note: ${partner.adminNote}` : 'Update your profile and submit it for another review.'}
                </p>
              )}
              {status === 'verified' && (
                <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                  Verified{partner.verifiedAt ? ` on ${new Date(partner.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}. Your active listings can appear in the partner directory.
                </p>
              )}
            </div>
          </div>
          <Button variant="outline" icon={Pencil} onClick={() => setShowProfileForm((prev) => !prev)}>
            {showProfileForm ? 'Close edit' : 'Edit profile'}
          </Button>
        </Card>
      )}

      {(showProfileForm || !partner) && (
        <Card className="p-6">
          <h2 className="mb-4 text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">
            {partner ? 'Edit business profile' : 'Business profile'}
          </h2>
          <form onSubmit={handleProfileSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="partner-name" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Business name *</label>
              <input id="partner-name" type="text" required value={profileForm.businessName} onChange={(e) => handleProfileChange('businessName', e.target.value)} placeholder="e.g. Sahyadri View Homestay" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-type" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Business type *</label>
              <select id="partner-type" value={profileForm.businessType} onChange={(e) => handleProfileChange('businessType', e.target.value)} className="planner-field">
                {BUSINESS_TYPES.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-contact" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Contact person</label>
              <input id="partner-contact" type="text" value={profileForm.contactName} onChange={(e) => handleProfileChange('contactName', e.target.value)} placeholder="Full name" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-phone" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Phone</label>
              <input id="partner-phone" type="tel" value={profileForm.phone} onChange={(e) => handleProfileChange('phone', e.target.value)} placeholder="+91" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-email" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Business email</label>
              <input id="partner-email" type="email" value={profileForm.email} onChange={(e) => handleProfileChange('email', e.target.value)} placeholder="hello@yourbusiness.in" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-website" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Website (optional)</label>
              <input id="partner-website" type="url" value={profileForm.website} onChange={(e) => handleProfileChange('website', e.target.value)} placeholder="https://" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-city" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">City or town</label>
              <input id="partner-city" type="text" value={profileForm.city} onChange={(e) => handleProfileChange('city', e.target.value)} placeholder="e.g. Munnar" className="planner-field" />
            </div>
            <div className="space-y-1">
              <label htmlFor="partner-state" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">State</label>
              <input id="partner-state" type="text" value={profileForm.state} onChange={(e) => handleProfileChange('state', e.target.value)} placeholder="e.g. Kerala" className="planner-field" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="partner-address" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Address</label>
              <input id="partner-address" type="text" value={profileForm.address} onChange={(e) => handleProfileChange('address', e.target.value)} placeholder="Street, landmark, PIN code" className="planner-field" />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="partner-description" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">About your business</label>
              <textarea id="partner-description" rows={3} maxLength={1500} value={profileForm.description} onChange={(e) => handleProfileChange('description', e.target.value)} placeholder="What do you offer, where is it, and what makes it useful for travellers?" className="planner-field resize-none" />
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Button type="submit" variant="primary" isLoading={isBusy} disabled={isBusy}>
                {partner ? 'Save profile' : 'Send for review'}
              </Button>
              {partner && (
                <Button type="button" variant="ghost" onClick={() => setShowProfileForm(false)}>Cancel</Button>
              )}
            </div>
          </form>
        </Card>
      )}

      {partner && (
        <Card className="space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">Your listings</h2>
              <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
                {isVerified
                  ? 'Active listings with available capacity can appear in the partner directory.'
                  : 'Listings open after an admin verifies your business.'}
              </p>
            </div>
            {isVerified && !showListingForm && (
              <Button variant="teal" icon={Plus} onClick={() => { setListingForm({ ...EMPTY_LISTING, city: partner.city || '', state: partner.state || '' }); setEditingListingId(''); setShowListingForm(true); }}>
                Add listing
              </Button>
            )}
          </div>

          {!isVerified && listings.length === 0 ? null : listings.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No listings yet. Add your first stay, activity or transport option.</p>
          ) : (
            <ul className="space-y-3">
              {listings.map((listing) => (
                <li key={listing._id} className="flex flex-col gap-3 rounded-xl border border-[#DED3C2] bg-[#F6F1E8] p-4 dark:border-[#3A362F] dark:bg-[#1F1D19] sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">{listing.title}</p>
                      <Badge variant="neutral" size="xs">{LISTING_KINDS.find((kind) => kind.id === listing.kind)?.label || listing.kind}</Badge>
                      <Badge variant={listing.availability === 'available' ? 'emerald' : listing.availability === 'limited' ? 'warning' : 'neutral'} size="xs">
                        {AVAILABILITY.find((item) => item.id === listing.availability)?.label || listing.availability}
                      </Badge>
                      {!listing.isActive && <Badge variant="neutral" size="xs">Hidden</Badge>}
                    </div>
                    <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                      {[listing.city, listing.state].filter(Boolean).join(', ') || 'Location not set'}
                      {listing.pricePerUnit > 0 ? ` - ${formatMoney(listing.pricePerUnit)} ${PRICE_UNITS.find((unit) => unit.id === listing.priceUnit)?.label || ''}` : ''}
                      {listing.capacity > 0 ? ` - up to ${listing.capacity} guests` : ''}
                    </p>
                    {listing.description && <p className="text-xs leading-relaxed text-[#6B6257] dark:text-[#C4BCAF]">{listing.description}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleToggleActive(listing)} disabled={isBusy}>
                      {listing.isActive ? 'Hide' : 'Show'}
                    </Button>
                    <Button variant="outline" size="sm" icon={Pencil} onClick={() => openEditListing(listing)} disabled={isBusy}>
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" icon={Trash2} onClick={() => handleDeleteListing(listing)} disabled={isBusy}>
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {isVerified && showListingForm && (
            <form onSubmit={handleListingSubmit} className="space-y-4 rounded-xl border border-[#DED3C2] bg-white p-5 dark:border-[#3A362F] dark:bg-[#25231E]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#24231F] dark:text-[#F3EEE3]">{editingListingId ? 'Edit listing' : 'New listing'}</h3>
                <button type="button" onClick={resetListingForm} aria-label="Close listing form" className="rounded-md p-1 text-[#6B6257] hover:bg-[#F6F1E8] dark:text-[#C4BCAF] dark:hover:bg-[#2E2B25]">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="listing-title" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Title *</label>
                  <input id="listing-title" type="text" required value={listingForm.title} onChange={(e) => handleListingChange('title', e.target.value)} placeholder="e.g. Tea estate cottage with valley view" className="planner-field" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-kind" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Listing type</label>
                  <select id="listing-kind" value={listingForm.kind} onChange={(e) => handleListingChange('kind', e.target.value)} className="planner-field">
                    {LISTING_KINDS.map((kind) => <option key={kind.id} value={kind.id}>{kind.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-availability" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Availability</label>
                  <select id="listing-availability" value={listingForm.availability} onChange={(e) => handleListingChange('availability', e.target.value)} className="planner-field">
                    {AVAILABILITY.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-price" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Price (INR)</label>
                  <input id="listing-price" type="number" min={0} step={100} value={listingForm.pricePerUnit} onChange={(e) => handleListingChange('pricePerUnit', e.target.value)} placeholder="e.g. 3500" className="planner-field" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-unit" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Price unit</label>
                  <select id="listing-unit" value={listingForm.priceUnit} onChange={(e) => handleListingChange('priceUnit', e.target.value)} className="planner-field">
                    {PRICE_UNITS.map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-capacity" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Capacity (guests)</label>
                  <input id="listing-capacity" type="number" min={0} value={listingForm.capacity} onChange={(e) => handleListingChange('capacity', e.target.value)} placeholder="e.g. 6" className="planner-field" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-city" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">City or town</label>
                  <input id="listing-city" type="text" value={listingForm.city} onChange={(e) => handleListingChange('city', e.target.value)} className="planner-field" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-state" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">State</label>
                  <input id="listing-state" type="text" value={listingForm.state} onChange={(e) => handleListingChange('state', e.target.value)} className="planner-field" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="listing-image" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Image URL (optional)</label>
                  <input id="listing-image" type="url" value={listingForm.imageUrl} onChange={(e) => handleListingChange('imageUrl', e.target.value)} placeholder="https://" className="planner-field" />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="listing-booking" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Your booking page or contact link (optional)</label>
                  <input id="listing-booking" type="url" value={listingForm.bookingUrl} onChange={(e) => handleListingChange('bookingUrl', e.target.value)} placeholder="https://yourbusiness.in/book" className="planner-field" />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="listing-description" className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">Description</label>
                  <textarea id="listing-description" rows={2} maxLength={1200} value={listingForm.description} onChange={(e) => handleListingChange('description', e.target.value)} className="planner-field resize-none" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" variant="primary" isLoading={isBusy} disabled={isBusy}>
                  {editingListingId ? 'Save listing' : 'Add listing'}
                </Button>
                <Button type="button" variant="ghost" onClick={resetListingForm}>Cancel</Button>
              </div>
            </form>
          )}
        </Card>
      )}

      {partner && (
        <Card className="space-y-5 p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#24231F] dark:text-[#F3EEE3]">Booking requests</h2>
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">
              Requests sent by travellers from the partner directory. Confirm, decline or mark them complete, and add a reply.
              TripPilot does not take payment or hold inventory.
            </p>
          </div>

          {requests.length === 0 ? (
            <p className="text-sm text-[#6B6257] dark:text-[#C4BCAF]">No booking requests yet.</p>
          ) : (
            <ul className="space-y-3">
              {requests.map((request) => {
                const meta = REQUEST_STATUS_META[request.status] || REQUEST_STATUS_META.requested;
                const replyValue = replies[request._id] ?? request.partnerReply ?? '';
                return (
                  <li
                    key={request._id}
                    className="space-y-3 rounded-xl border border-[#DED3C2] bg-[#F6F1E8] p-4 dark:border-[#3A362F] dark:bg-[#1F1D19]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                          {request.travelerName || 'Traveller'}
                          {request.travelerEmail ? <span className="ml-2 text-xs font-normal text-[#6B6257] dark:text-[#C4BCAF]">{request.travelerEmail}</span> : null}
                        </p>
                        <p className="text-xs text-[#6B6257] dark:text-[#C4BCAF]">{request.listingTitle || 'Listing'}</p>
                      </div>
                      <Badge variant={meta.variant} size="sm">{meta.label}</Badge>
                    </div>

                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6257] dark:text-[#C4BCAF]">
                      {(request.startDate || request.endDate) && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {[request.startDate, request.endDate]
                            .filter(Boolean)
                            .map((value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))
                            .join(' to ')}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {request.guests} {request.guests === 1 ? 'guest' : 'guests'}
                      </span>
                      {request.createdAt && (
                        <span>Sent {new Date(request.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                      )}
                    </p>

                    {request.message && (
                      <p className="rounded-lg border border-[#DED3C2] bg-white px-3 py-2 text-xs leading-relaxed text-[#24231F] dark:border-[#3A362F] dark:bg-[#25231E] dark:text-[#F3EEE3]">
                        {request.message}
                      </p>
                    )}

                    <div className="space-y-1">
                      <label htmlFor={`reply-${request._id}`} className="block text-xs font-semibold text-[#24231F] dark:text-[#F3EEE3]">
                        Your reply to the traveller (optional)
                      </label>
                      <input
                        id={`reply-${request._id}`}
                        type="text"
                        maxLength={600}
                        value={replyValue}
                        onChange={(e) => setReplies((current) => ({ ...current, [request._id]: e.target.value }))}
                        placeholder="e.g. Room available. Call us to confirm arrival time."
                        className="planner-field"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="teal"
                        size="sm"
                        icon={Check}
                        disabled={busyRequestId === request._id || request.status === 'confirmed'}
                        onClick={() => handleRequestUpdate(request, 'confirmed')}
                      >
                        Confirm
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={XCircle}
                        disabled={busyRequestId === request._id || request.status === 'declined'}
                        onClick={() => handleRequestUpdate(request, 'declined')}
                      >
                        Decline
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={CheckCircle2}
                        disabled={busyRequestId === request._id || request.status === 'completed'}
                        onClick={() => handleRequestUpdate(request, 'completed')}
                      >
                        Mark completed
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
};

export default PartnerDashboard;
