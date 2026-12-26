const mongoose = require('mongoose');

const PlanSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    tagline: { type: String, default: '', trim: true, maxlength: 160 },
    priceInr: { type: Number, default: 0, min: 0 },
    interval: { type: String, enum: ['month', 'year'], default: 'month' },
    features: [{ type: String, trim: true, maxlength: 160 }],
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Plan', PlanSchema);
