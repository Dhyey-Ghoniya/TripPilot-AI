const mongoose = require('mongoose');

const ListingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    kind: { type: String, enum: ['stay', 'activity', 'transport'], default: 'stay' },
    description: { type: String, default: '', trim: true, maxlength: 1200 },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    pricePerUnit: { type: Number, default: 0, min: 0 },
    priceUnit: { type: String, enum: ['night', 'person', 'day', 'trip'], default: 'night' },
    capacity: { type: Number, default: 0, min: 0 },
    availability: { type: String, enum: ['available', 'limited', 'unavailable'], default: 'available' },
    imageUrl: { type: String, default: '', trim: true },
    bookingUrl: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
  },
  { _id: true, timestamps: true }
);

const PartnerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    businessName: { type: String, required: true, trim: true, maxlength: 120 },
    businessType: {
      type: String,
      enum: ['hotel', 'homestay', 'hostel', 'villa', 'activity', 'transport', 'agency'],
      required: true,
    },
    contactName: { type: String, default: '', trim: true, maxlength: 120 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    city: { type: String, default: '', trim: true, maxlength: 80 },
    state: { type: String, default: '', trim: true, maxlength: 80 },
    address: { type: String, default: '', trim: true, maxlength: 240 },
    description: { type: String, default: '', trim: true, maxlength: 1500 },
    website: { type: String, default: '', trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    adminNote: { type: String, default: '', trim: true, maxlength: 500 },
    verifiedAt: { type: Date, default: null },
    listings: [ListingSchema],
    // Booking requests from travellers. A request is not a confirmed booking.
    bookingRequests: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        travelerName: { type: String, default: '' },
        travelerEmail: { type: String, default: '' },
        listingId: { type: mongoose.Schema.Types.ObjectId },
        listingTitle: { type: String, default: '' },
        startDate: { type: Date, default: null },
        endDate: { type: Date, default: null },
        guests: { type: Number, default: 1, min: 1 },
        message: { type: String, default: '', trim: true, maxlength: 600 },
        status: {
          type: String,
          enum: ['requested', 'confirmed', 'declined', 'completed'],
          default: 'requested',
          index: true,
        },
        partnerReply: { type: String, default: '', trim: true, maxlength: 600 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Partner', PartnerSchema);
