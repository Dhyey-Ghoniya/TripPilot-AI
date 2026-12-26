const planService = require('../services/plan.service');
const ApiResponse = require('../utils/apiResponse');

class SubscriptionController {
  async getPlans(req, res, next) {
    try {
      const plans = await planService.listPublicPlans();
      return ApiResponse.success(res, { plans }, 'Plans retrieved');
    } catch (error) { next(error); }
  }

  async getMySubscription(req, res, next) {
    try {
      const result = await planService.getMySubscription(req.user._id);
      return ApiResponse.success(res, result, 'Subscription retrieved');
    } catch (error) { next(error); }
  }

  async requestPlan(req, res, next) {
    try {
      const result = await planService.requestPlan(req.user._id, req.body.planCode, req.body.note);
      return ApiResponse.success(res, result, 'Plan request sent. An admin will review it. No payment was taken.');
    } catch (error) { next(error); }
  }

  async cancelRequest(req, res, next) {
    try {
      const result = await planService.cancelRequest(req.user._id);
      return ApiResponse.success(res, result, 'Plan request cancelled');
    } catch (error) { next(error); }
  }
}

module.exports = new SubscriptionController();
