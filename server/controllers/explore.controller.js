const exploreService = require('../services/explore.service');
const restaurantService = require('../services/restaurant.service');
const destinationResolver = require('../services/destinationResolver.service');
const ApiResponse = require('../utils/apiResponse');

class ExploreController {
  /**
   * GET /api/v1/explore
   * Retrieve all 5 sections for the Explore Discovery Layer:
   * 1. Recommended for You
   * 2. AI Discoveries
   * 3. Travel Collections
   * 4. Popular Experiences
   * 5. Weekend Ideas
   */
  async getExploreData(req, res, next) {
    try {
      const userId = req.user ? req.user._id : null;
      const result = await exploreService.getExploreData(userId);
      return ApiResponse.success(res, result.data, 'Explore discovery layer loaded.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/explore/ai-discovery
   * Process natural language AI discovery prompt:
   * Examples:
   *   - "Find destinations like my previous trip."
   *   - "Suggest a 4-day adventure trip."
   *   - "Where can I travel under ₹30,000?"
   */
  async handleAiDiscovery(req, res, next) {
    try {
      const userId = req.user ? req.user._id : null;
      const { prompt } = req.body;

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return ApiResponse.error(res, 'Discovery prompt is required.', 400);
      }

      const result = await exploreService.handleAiDiscovery(userId, prompt.trim());
      return ApiResponse.success(res, result, result.message || 'AI discovery processed.');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/explore/restaurants
   * Discover genuine Indian restaurants near any location or lat/lng coordinates.
   */
  async searchRestaurants(req, res, next) {
    try {
      const { destination = '', lat, lng, vegetarian, cuisine, maxDistanceKm, limit } = req.query;
      let targetLat = lat ? Number(lat) : null;
      let targetLng = lng ? Number(lng) : null;
      let targetName = String(destination || '').trim();

      if ((!Number.isFinite(targetLat) || !Number.isFinite(targetLng)) && targetName) {
        const resolved = await destinationResolver.resolveDestination(targetName, { includeResearch: false });
        if (!resolved?.isResolved) {
          return ApiResponse.error(res, resolved?.message || 'TripPilot AI supports destinations within India only.', 400);
        }
        targetLat = resolved.latitude;
        targetLng = resolved.longitude;
        targetName = resolved.name;
      }

      const data = await restaurantService.searchRestaurants({
        destination: targetName,
        lat: targetLat,
        lng: targetLng,
        vegetarian: vegetarian === 'true',
        cuisine: cuisine || '',
        maxDistanceKm: maxDistanceKm ? Number(maxDistanceKm) : 12,
        limit: limit ? Number(limit) : 12,
      });
      return ApiResponse.success(res, data, 'Indian restaurants discovered successfully.');
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ExploreController();
