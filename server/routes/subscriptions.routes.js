const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscription.controller');
const { authenticate } = require('../middleware/auth.middleware');

// Public plan list for the pricing page
router.get('/plans', subscriptionController.getPlans);

// Logged-in user plan and requests
router.use(authenticate);
router.get('/me', subscriptionController.getMySubscription);
router.post('/request', subscriptionController.requestPlan);
router.delete('/request', subscriptionController.cancelRequest);

module.exports = router;
