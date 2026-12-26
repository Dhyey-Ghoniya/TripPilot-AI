const express = require('express');
const router = express.Router();
const partnerController = require('../controllers/partner.controller');
const { authenticate } = require('../middleware/auth.middleware');

// Public directory of verified partners and active listings
router.get('/', partnerController.getPublicPartners);

// All other partner routes require login
router.use(authenticate);

router.post('/apply', partnerController.apply);
router.get('/me', partnerController.getMyPartner);
router.get('/me/requests', partnerController.getMyRequests);
router.get('/me/booking-requests', partnerController.getReceivedRequests);
router.patch('/me/booking-requests/:requestId', partnerController.updateBookingRequest);
router.post('/:partnerId/listings/:listingId/requests', partnerController.createBookingRequest);
router.put('/me', partnerController.updateMyPartner);
router.get('/me/listings', partnerController.getMyListings);
router.post('/me/listings', partnerController.addListing);
router.put('/me/listings/:listingId', partnerController.updateListing);
router.delete('/me/listings/:listingId', partnerController.deleteListing);

module.exports = router;
