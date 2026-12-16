const imageService = require('../services/image.service');
const ApiResponse = require('../utils/apiResponse');

class ImagesController {
  async findActivityPhoto(req, res, next) {
    try {
      const { activity, location = '', destination = '', tripId = '' } = req.query;
      if (typeof activity !== 'string' || activity.trim().length < 2 || activity.length > 200) {
        return ApiResponse.error(res, 'An activity name is required.', 400);
      }

      const photo = await imageService.fetchActivityPhoto({
        activity: activity.trim(),
        location: typeof location === 'string' ? location.trim() : '',
        destination: typeof destination === 'string' ? destination.trim() : '',
        tripKey: typeof tripId === 'string' && tripId.length <= 64 ? tripId : '',
      });
      return ApiResponse.success(res, { photo }, photo ? 'Verified activity photo found.' : 'No matching photo found.');
    } catch (error) {
      next(error);
    }
  }

  async proxyImage(req, res, next) {
    try {
      const { url } = req.query;
      if (typeof url !== 'string' || !url.trim()) {
        return ApiResponse.error(res, 'An image URL is required.', 400);
      }

      const { buffer, contentType } = await imageService.fetchProxiedImage(url.trim());
      res.set({
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      });
      return res.status(200).send(buffer);
    } catch (error) {
      if (error.statusCode) {
        return ApiResponse.error(res, error.message, error.statusCode);
      }
      next(error);
    }
  }
}

module.exports = new ImagesController();
