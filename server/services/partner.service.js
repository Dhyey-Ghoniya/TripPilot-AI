const Partner = require('../models/Partner');
const User = require('../models/User');

const REQUEST_STATUSES = ['requested', 'confirmed', 'declined', 'completed'];
const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const BUSINESS_TYPES = ['hotel', 'homestay', 'hostel', 'villa', 'activity', 'transport', 'agency'];
const LISTING_KINDS = ['stay', 'activity', 'transport'];
const PRICE_UNITS = ['night', 'person', 'day', 'trip'];
const AVAILABILITY = ['available', 'limited', 'unavailable'];

const fail = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const clean = (value, maxLength) => String(value ?? '').trim().slice(0, maxLength);

const validateWebsite = (value) => {
  if (!value) return '';
  const url = clean(value, 200);
  if (!/^https?:\/\//i.test(url)) {
    throw fail('Website must start with http:// or https://.', 400);
  }
  return url;
};

class PartnerService {
  async getMyPartner(userId) {
    const partner = await Partner.findOne({ userId }).lean();
    return partner || null;
  }

  async applyOrUpdateProfile(userId, payload = {}) {
    const businessName = clean(payload.businessName, 120);
    if (businessName.length < 2) throw fail('Business name is required.', 400);

    const businessType = String(payload.businessType || '').toLowerCase();
    if (!BUSINESS_TYPES.includes(businessType)) {
      throw fail('Choose a valid business type.', 400);
    }

    const profile = {
      businessName,
      businessType,
      contactName: clean(payload.contactName, 120),
      email: clean(payload.email, 160).toLowerCase(),
      phone: clean(payload.phone, 30),
      city: clean(payload.city, 80),
      state: clean(payload.state, 80),
      address: clean(payload.address, 240),
      description: clean(payload.description, 1500),
      website: validateWebsite(payload.website),
    };

    let partner = await Partner.findOne({ userId });
    if (!partner) {
      partner = new Partner({ ...profile, userId, status: 'pending' });
    } else {
      Object.assign(partner, profile);
      // A rejected partner who updates the profile goes back to review.
      if (partner.status === 'rejected') {
        partner.status = 'pending';
        partner.adminNote = '';
      }
    }

    await partner.save();
    return partner.toObject();
  }

  async listMyListings(userId) {
    const partner = await Partner.findOne({ userId }).lean();
    if (!partner) return { status: null, listings: [] };
    return { status: partner.status, listings: partner.listings || [] };
  }

  buildListingPayload(payload = {}) {
    const title = clean(payload.title, 120);
    if (title.length < 2) throw fail('Listing title is required.', 400);

    const kind = LISTING_KINDS.includes(payload.kind) ? payload.kind : 'stay';
    const priceUnit = PRICE_UNITS.includes(payload.priceUnit) ? payload.priceUnit : 'night';
    const availability = AVAILABILITY.includes(payload.availability) ? payload.availability : 'available';
    const rawPrice = Number(payload.pricePerUnit);
    const rawCapacity = Number(payload.capacity);

    return {
      title,
      kind,
      description: clean(payload.description, 1200),
      city: clean(payload.city, 80),
      state: clean(payload.state, 80),
      pricePerUnit: Number.isFinite(rawPrice) ? Math.max(0, Math.min(10000000, Math.round(rawPrice))) : 0,
      priceUnit,
      capacity: Number.isFinite(rawCapacity) ? Math.max(0, Math.min(10000, Math.round(rawCapacity))) : 0,
      availability,
      imageUrl: validateWebsite(payload.imageUrl) || '',
      bookingUrl: validateWebsite(payload.bookingUrl) || '',
      isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
    };
  }

  async addListing(userId, payload = {}) {
    const partner = await Partner.findOne({ userId });
    if (!partner) throw fail('Create your business profile first.', 404);
    if (partner.status !== 'verified') {
      throw fail('Your business must be verified before you add listings.', 403);
    }
    if ((partner.listings || []).length >= 100) {
      throw fail('You have reached the listing limit. Remove an old listing first.', 400);
    }

    partner.listings.push(this.buildListingPayload(payload));
    await partner.save();
    return { status: partner.status, listings: partner.listings };
  }

  async updateListing(userId, listingId, payload = {}) {
    const partner = await Partner.findOne({ userId });
    if (!partner) throw fail('Create your business profile first.', 404);
    if (partner.status !== 'verified') {
      throw fail('Your business must be verified before you change listings.', 403);
    }

    // Ownership check: the listing can only come from this partner's own record.
    const listing = partner.listings.id(listingId);
    if (!listing) throw fail('Listing not found.', 404);

    Object.assign(listing, this.buildListingPayload(payload));
    await partner.save();
    return { status: partner.status, listings: partner.listings };
  }

  async deleteListing(userId, listingId) {
    const partner = await Partner.findOne({ userId });
    if (!partner) throw fail('Create your business profile first.', 404);
    const listing = partner.listings.id(listingId);
    if (!listing) throw fail('Listing not found.', 404);
    listing.deleteOne();
    await partner.save();
    return { status: partner.status, listings: partner.listings };
  }

  /**
   * Traveller sends a booking request to a verified partner for one listing.
   * This is a request only. It does not confirm or pay for a booking.
   */
  async createBookingRequest(partnerId, listingId, userId, payload = {}) {
    const partner = await Partner.findOne({ _id: partnerId, status: 'verified' });
    if (!partner) throw fail('This partner is not available for requests.', 404);
    if (String(partner.userId) === String(userId)) {
      throw fail('You cannot send a booking request to your own business.', 400);
    }

    const listing = partner.listings.id(listingId);
    if (!listing || !listing.isActive || listing.availability === 'unavailable') {
      throw fail('This listing is not open for requests.', 404);
    }
    if ((partner.bookingRequests || []).length >= 500) {
      throw fail('This partner cannot take more requests right now.', 400);
    }

    const rawGuests = Number(payload.guests);
    const guests = Number.isFinite(rawGuests) ? Math.max(1, Math.min(50, Math.round(rawGuests))) : 1;
    const startDate = parseDate(payload.startDate);
    const endDate = parseDate(payload.endDate);
    if (startDate && endDate && endDate < startDate) {
      throw fail('End date must be on or after the start date.', 400);
    }

    const user = await User.findById(userId).select('firstName lastName name email');
    const travelerName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.name || 'Traveler';

    partner.bookingRequests.push({
      userId,
      travelerName,
      travelerEmail: user?.email || '',
      listingId: listing._id,
      listingTitle: listing.title,
      startDate,
      endDate,
      guests,
      message: clean(payload.message, 600),
      status: 'requested',
    });
    await partner.save();

    const request = partner.bookingRequests[partner.bookingRequests.length - 1];
    return { requestId: request._id, status: request.status };
  }

  /**
   * Partner inbox: requests received by the logged-in partner's own business.
   */
  async listReceivedRequests(userId) {
    const partner = await Partner.findOne({ userId }).lean();
    if (!partner) return [];
    return (partner.bookingRequests || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async updateBookingRequest(userId, requestId, payload = {}) {
    const partner = await Partner.findOne({ userId });
    if (!partner) throw fail('Create your business profile first.', 404);

    const request = partner.bookingRequests.id(requestId);
    if (!request) throw fail('Booking request not found.', 404);

    const status = String(payload.status || '');
    if (!['confirmed', 'declined', 'completed'].includes(status)) {
      throw fail('Status must be confirmed, declined or completed.', 400);
    }

    request.status = status;
    if (payload.partnerReply !== undefined) {
      request.partnerReply = clean(payload.partnerReply, 600);
    }
    await partner.save();

    return (partner.bookingRequests || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  /**
   * Traveller history: requests the logged-in user sent to any partner.
   */
  async listMyRequests(userId) {
    const partners = await Partner.find({ 'bookingRequests.userId': userId })
      .select('businessName businessType city state bookingRequests')
      .lean();

    const rows = [];
    partners.forEach((partner) => {
      (partner.bookingRequests || []).forEach((request) => {
        if (String(request.userId) !== String(userId)) return;
        rows.push({
          _id: request._id,
          partnerId: partner._id,
          businessName: partner.businessName,
          businessType: partner.businessType,
          city: partner.city,
          state: partner.state,
          listingTitle: request.listingTitle,
          startDate: request.startDate,
          endDate: request.endDate,
          guests: request.guests,
          message: request.message,
          status: request.status,
          partnerReply: request.partnerReply,
          createdAt: request.createdAt,
        });
      });
    });

    return rows.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  /**
   * Public directory: verified partners with active listings only.
   * Contact phone and email are never exposed here.
   */
  async listPublicPartners({ type, city } = {}) {
    const query = { status: 'verified' };
    if (type && BUSINESS_TYPES.includes(String(type).toLowerCase())) {
      query.businessType = String(type).toLowerCase();
    }
    if (city) {
      query.city = new RegExp(String(city).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }

    const partners = await Partner.find(query)
      .select('businessName businessType city state description website listings createdAt')
      .sort({ verifiedAt: -1 })
      .limit(50)
      .lean();

    return partners
      .map((partner) => ({
        ...partner,
        listings: (partner.listings || []).filter((listing) => listing.isActive && listing.availability !== 'unavailable'),
      }))
      .filter((partner) => partner.listings.length > 0);
  }
}

module.exports = new PartnerService();
module.exports.REQUEST_STATUSES = REQUEST_STATUSES;
