const Plan = require('../models/Plan');
const User = require('../models/User');
const Trip = require('../models/Trip');

const DEFAULT_PLANS = [
  {
    code: 'free',
    name: 'Free',
    tagline: 'Plan trips across India and explore destinations.',
    priceInr: 0,
    interval: 'month',
    features: ['AI trip planning for India', 'Explore destinations and attractions', 'Saved trips and wishlist', 'Group invite links'],
    sortOrder: 1,
  },
  {
    code: 'plus',
    name: 'Plus',
    tagline: 'For frequent travellers who plan more trips.',
    priceInr: 199,
    interval: 'month',
    features: ['Everything in Free', 'More saved trips', 'Budget and expense tools', 'Priority email support'],
    sortOrder: 2,
  },
  {
    code: 'premium',
    name: 'Premium',
    tagline: 'For groups, families and long journeys.',
    priceInr: 499,
    interval: 'month',
    features: ['Everything in Plus', 'Group planning and consensus tools', 'Trip preparation checklists', 'Early access to new tools'],
    sortOrder: 3,
  },
];

const fail = (message, statusCode) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const clean = (value, maxLength) => String(value ?? '').trim().slice(0, maxLength);

class PlanService {
  async ensureDefaultPlans() {
    const count = await Plan.countDocuments();
    if (count === 0) {
      await Plan.insertMany(DEFAULT_PLANS);
    }
  }

  async listPublicPlans() {
    await this.ensureDefaultPlans();
    return Plan.find({ isActive: true }).sort({ sortOrder: 1, priceInr: 1 }).lean();
  }

  async listAllPlans() {
    await this.ensureDefaultPlans();
    return Plan.find().sort({ sortOrder: 1, priceInr: 1 }).lean();
  }

  async getMySubscription(userId) {
    await this.ensureDefaultPlans();
    const user = await User.findById(userId).select('subscription');
    if (!user) throw fail('User not found.', 404);

    const subscription = user.subscription || {};
    const plan = (await Plan.findOne({ code: subscription.planCode || 'free' }).lean())
      || (await Plan.findOne({ code: 'free' }).lean());
    const tripsCount = await Trip.countDocuments({ userId });

    return {
      subscription: {
        planCode: subscription.planCode || 'free',
        status: subscription.status || 'active',
        startedAt: subscription.startedAt || null,
        expiresAt: subscription.expiresAt || null,
        requestedPlanCode: subscription.requestedPlanCode || '',
        requestNote: subscription.requestNote || '',
        requestedAt: subscription.requestedAt || null,
      },
      plan,
      usage: { trips: tripsCount },
    };
  }

  /**
   * A user asks for a plan. No payment is taken here. An admin activates the plan manually.
   */
  async requestPlan(userId, planCode, note) {
    await this.ensureDefaultPlans();
    const code = clean(planCode, 40).toLowerCase();
    const plan = await Plan.findOne({ code, isActive: true });
    if (!plan) throw fail('This plan is not available.', 404);

    const user = await User.findById(userId);
    if (!user) throw fail('User not found.', 404);
    if ((user.subscription?.planCode || 'free') === plan.code) {
      throw fail('You are already on this plan.', 400);
    }

    user.subscription = {
      ...(user.subscription?.toObject ? user.subscription.toObject() : user.subscription || {}),
      planCode: user.subscription?.planCode || 'free',
      status: user.subscription?.status || 'active',
      requestedPlanCode: plan.code,
      requestNote: clean(note, 300),
      requestedAt: new Date(),
    };
    await user.save();
    return this.getMySubscription(userId);
  }

  async cancelRequest(userId) {
    const user = await User.findById(userId);
    if (!user) throw fail('User not found.', 404);
    if (user.subscription) {
      user.subscription.requestedPlanCode = '';
      user.subscription.requestNote = '';
      user.subscription.requestedAt = null;
      await user.save();
    }
    return this.getMySubscription(userId);
  }

  // ── Admin ──────────────────────────────────────────────────────────

  async upsertPlan(code, payload = {}) {
    const safeCode = clean(code, 40).toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(safeCode)) {
      throw fail('Plan code must use 2 to 40 lowercase letters, numbers or hyphens.', 400);
    }
    const name = clean(payload.name, 60);
    if (name.length < 2) throw fail('Plan name is required.', 400);

    const rawPrice = Number(payload.priceInr);
    const rawOrder = Number(payload.sortOrder);
    const features = Array.isArray(payload.features)
      ? payload.features.map((item) => clean(item, 160)).filter(Boolean).slice(0, 12)
      : [];

    const update = {
      code: safeCode,
      name,
      tagline: clean(payload.tagline, 160),
      priceInr: Number.isFinite(rawPrice) ? Math.max(0, Math.min(10000000, Math.round(rawPrice))) : 0,
      interval: payload.interval === 'year' ? 'year' : 'month',
      features,
      isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
      sortOrder: Number.isFinite(rawOrder) ? Math.round(rawOrder) : 0,
    };

    return Plan.findOneAndUpdate(
      { code: safeCode },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    ).lean();
  }

  async listUpgradeRequests() {
    const users = await User.find({ 'subscription.requestedPlanCode': { $nin: ['', null] } })
      .select('firstName lastName name email subscription createdAt')
      .sort({ 'subscription.requestedAt': 1 })
      .lean();
    return users;
  }

  async resolveUpgradeRequest(userId, payload = {}) {
    await this.ensureDefaultPlans();
    const user = await User.findById(userId);
    if (!user) throw fail('User not found.', 404);

    const approve = Boolean(payload.approve);
    const current = user.subscription?.planCode || 'free';
    let requestedCode = user.subscription?.requestedPlanCode || '';

    if (approve) {
      const targetCode = clean(payload.planCode || requestedCode, 40).toLowerCase();
      const plan = await Plan.findOne({ code: targetCode });
      if (!plan) throw fail('Plan not found.', 404);

      const now = new Date();
      const days = plan.interval === 'year' ? 365 : 30;
      user.subscription = {
        ...(user.subscription?.toObject ? user.subscription.toObject() : user.subscription || {}),
        planCode: plan.code,
        status: 'active',
        startedAt: now,
        expiresAt: new Date(now.getTime() + days * 24 * 60 * 60 * 1000),
        requestedPlanCode: '',
        requestNote: '',
        requestedAt: null,
      };
    } else {
      user.subscription = {
        ...(user.subscription?.toObject ? user.subscription.toObject() : user.subscription || {}),
        planCode: current,
        status: user.subscription?.status || 'active',
        requestedPlanCode: '',
        requestNote: clean(payload.note, 300),
        requestedAt: null,
      };
    }

    await user.save();
    return {
      userId: user._id,
      planCode: user.subscription.planCode,
      requestedPlanCode: user.subscription.requestedPlanCode,
      status: user.subscription.status,
    };
  }
}

module.exports = new PlanService();
