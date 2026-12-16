const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');

// Optional auth wrapper
const optionalAuthenticate = (req, res, next) => {
  let token = null;
  if (req.cookies && req.cookies.token) token = req.cookies.token;
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (token) {
    const { verifyToken } = require('../utils/jwt');
    const User = require('../models/User');
    try {
      const decoded = verifyToken(token);
      if (decoded && decoded.userId) {
        User.findById(decoded.userId).then((user) => {
          if (user && user.isActive) req.user = user;
          next();
        }).catch(() => next());
        return;
      }
    } catch (e) {}
  }
  next();
};

router.post('/plan', optionalAuthenticate, aiController.planTrip);

router.post('/transport', optionalAuthenticate, async (req, res, next) => {
  try {
    const destinationResolver = require('../services/destinationResolver.service');
    const transportService = require('../services/transport.service');
    const ApiResponse = require('../utils/apiResponse');
    const { origin, destination, departureDate, returnDate, travelersCount = 2, budget = null, preferRoadTrip = false } = req.body || {};
    if (!origin || !destination) {
      return ApiResponse.error(res, 'Both origin and destination in India are required.', 400);
    }
    const [originContext, destinationContext] = await Promise.all([
      destinationResolver.resolveDestination(origin, { includeResearch: false }),
      destinationResolver.resolveDestination(destination, { includeResearch: false }),
    ]);
    if (!originContext?.isResolved) {
      return ApiResponse.error(res, originContext?.message || 'Origin must be within India.', 400);
    }
    if (!destinationContext?.isResolved) {
      return ApiResponse.error(res, destinationContext?.message || 'Destination must be within India.', 400);
    }
    const plan = await transportService.planRoute({
      originContext,
      destinationContext,
      departureDate,
      returnDate,
      travelersCount: Number(travelersCount) || 2,
      budgetTotal: budget ? Number(budget) : null,
      preferRoadTrip: Boolean(preferRoadTrip),
    });
    return ApiResponse.success(res, plan, 'Indian transport route calculated');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
