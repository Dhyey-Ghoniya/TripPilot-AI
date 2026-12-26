const partnerService = require('../services/partner.service');
const ApiResponse = require('../utils/apiResponse');

class PartnerController {
  async getPublicPartners(req, res, next) {
    try {
      const partners = await partnerService.listPublicPartners({
        type: req.query.type,
        city: req.query.city,
      });
      return ApiResponse.success(res, { partners }, 'Partner listings retrieved');
    } catch (error) { next(error); }
  }

  async getMyPartner(req, res, next) {
    try {
      const partner = await partnerService.getMyPartner(req.user._id);
      return ApiResponse.success(res, { partner }, 'Partner profile retrieved');
    } catch (error) { next(error); }
  }

  async apply(req, res, next) {
    try {
      const partner = await partnerService.applyOrUpdateProfile(req.user._id, req.body);
      return ApiResponse.success(res, { partner }, 'Business profile saved for review', 201);
    } catch (error) { next(error); }
  }

  async updateMyPartner(req, res, next) {
    try {
      const partner = await partnerService.applyOrUpdateProfile(req.user._id, req.body);
      return ApiResponse.success(res, { partner }, 'Business profile updated');
    } catch (error) { next(error); }
  }

  async getMyListings(req, res, next) {
    try {
      const result = await partnerService.listMyListings(req.user._id);
      return ApiResponse.success(res, result, 'Listings retrieved');
    } catch (error) { next(error); }
  }

  async addListing(req, res, next) {
    try {
      const result = await partnerService.addListing(req.user._id, req.body);
      return ApiResponse.success(res, result, 'Listing added', 201);
    } catch (error) { next(error); }
  }

  async updateListing(req, res, next) {
    try {
      const result = await partnerService.updateListing(req.user._id, req.params.listingId, req.body);
      return ApiResponse.success(res, result, 'Listing updated');
    } catch (error) { next(error); }
  }

  async deleteListing(req, res, next) {
    try {
      const result = await partnerService.deleteListing(req.user._id, req.params.listingId);
      return ApiResponse.success(res, result, 'Listing removed');
    } catch (error) { next(error); }
  }

  async createBookingRequest(req, res, next) {
    try {
      const result = await partnerService.createBookingRequest(
        req.params.partnerId,
        req.params.listingId,
        req.user._id,
        req.body
      );
      return ApiResponse.success(res, result, 'Request sent. This is not a confirmed booking.', 201);
    } catch (error) { next(error); }
  }

  async getMyRequests(req, res, next) {
    try {
      const requests = await partnerService.listMyRequests(req.user._id);
      return ApiResponse.success(res, { requests }, 'Your booking requests retrieved');
    } catch (error) { next(error); }
  }

  async getReceivedRequests(req, res, next) {
    try {
      const requests = await partnerService.listReceivedRequests(req.user._id);
      return ApiResponse.success(res, { requests }, 'Booking requests retrieved');
    } catch (error) { next(error); }
  }

  async updateBookingRequest(req, res, next) {
    try {
      const requests = await partnerService.updateBookingRequest(req.user._id, req.params.requestId, req.body);
      return ApiResponse.success(res, { requests }, 'Booking request updated');
    } catch (error) { next(error); }
  }
}

module.exports = new PartnerController();
