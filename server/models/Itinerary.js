const mongoose = require('mongoose');

const ItineraryActivitySchema = new mongoose.Schema(
  {
    time: { type: String },
    timeSlot: { type: String, enum: ['morning', 'afternoon', 'evening', 'night'], default: 'morning' },
    activity: { type: String, required: true },
    category: { type: String, default: 'Sightseeing' },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
    durationMinutes: { type: Number, default: 90 },
    openingHours: { type: String, default: '' },
    estimatedCost: { type: Number, default: 0 },
    isPriceEstimate: { type: Boolean, default: true },
    distanceToNextKm: { type: Number, default: 0 },
    transportModeToNext: { type: String, default: 'Auto / Cab' },
    transportDurationMinutes: { type: Number, default: 15 },
    mapUrl: { type: String, default: '' },
    notes: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    imageSourceUrl: { type: String, default: '' },
    imageAttribution: { type: String, default: '' },
    imageLicenseName: { type: String, default: '' },
    imageLicenseUrl: { type: String, default: '' },
    isCompleted: { type: Boolean, default: false },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
  },
  { _id: true }
);

const DayRestaurantSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: '' },
    name: { type: String, default: '' },
    cuisine: { type: String, default: '' },
    location: { type: String, default: '' },
    distanceKm: { type: Number, default: null },
    priceRange: { type: String, default: '' },
    openingHours: { type: String, default: '' },
    rating: { type: Number, default: null },
    reviewsCount: { type: Number, default: null },
    vegetarianFriendly: { type: Boolean, default: false },
    imageUrl: { type: String, default: '' },
    mapUrl: { type: String, default: '' },
    source: { type: String, default: 'OPENSTREETMAP' },
  },
  { _id: false }
);

const ItineraryDaySchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true },
  date: { type: Date },
  title: { type: String, default: '' },
  theme: { type: String, default: 'Exploration & Culture' },
  areaFocus: { type: String, default: '' },
  summary: { type: String, default: '' },
  activities: [ItineraryActivitySchema],
  recommendedRestaurants: [DayRestaurantSchema],
  meals: {
    breakfast: { type: String, default: '' },
    lunch: { type: String, default: '' },
    dinner: { type: String, default: '' },
  },
  dayNotes: { type: String, default: '' },
  travelTips: [{ type: String }],
  estimatedDayCost: { type: Number, default: 0 },
});

const ItinerarySchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    title: { type: String, default: 'Generated India Itinerary' },
    days: [ItineraryDaySchema],
    totalEstimatedCost: { type: Number, default: 0 },
    isAiGenerated: { type: Boolean, default: false },
    aiModelUsed: { type: String, default: 'TripPilot India Research Engine v2' },
    optimizationGoal: {
      type: String,
      enum: ['balanced', 'budget_saving', 'relaxed_pace', 'maximum_sights'],
      default: 'balanced',
    },
    weatherChecked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Itinerary', ItinerarySchema);
