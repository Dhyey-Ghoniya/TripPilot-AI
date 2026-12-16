const aiSessionService = require('./aiSession.service');
const aiExtractor = require('./aiExtractor.service');
const destinationResolver = require('./destinationResolver.service');
const indiaResearch = require('./indiaResearch.service');
const restaurantService = require('./restaurant.service');
const transportService = require('./transport.service');
const imageService = require('./image.service');
const travelOrchestrator = require('./travelOrchestrator.service');
const aiTools = require('./aiTools.service');
const financeService = require('./finance.service');
const mapService = require('./map.service');
const weatherService = require('./weather.service');
const activityService = require('./activity.service');

/**
 * Core Agent unifying TripPilot AI's India-only dynamic travel planning architecture.
 */
class TripPilotAgent {
  constructor() {
    this.intentEngine = aiExtractor;
    this.conversationManager = aiSessionService;
    this.destinationResolver = destinationResolver;
    this.indiaDestinationResearchEngine = indiaResearch;
    this.attractionResearchTool = activityService;
    this.locationImageTool = imageService;
    this.flightTool = aiTools.searchFlights.bind(aiTools);
    this.trainTool = transportService;
    this.busTool = transportService;
    this.hotelTool = aiTools.searchHotels.bind(aiTools);
    this.hotelImageTool = imageService.fetchVerifiedHotelPhoto.bind(imageService);
    this.restaurantTool = restaurantService;
    this.restaurantImageTool = imageService.fetchVerifiedRestaurantPhoto.bind(imageService);
    this.mapsTool = mapService;
    this.weatherTool = weatherService;
    this.itineraryEngine = aiTools.createItinerary.bind(aiTools);
    this.routeOptimizationEngine = mapService;
    this.budgetOptimizer = financeService;
    this.bookingEngine = transportService;
    this.tripMemory = aiSessionService;
    this.tripPlanner = travelOrchestrator;
  }

  async processInteraction(sessionId, messageText, userId = null) {
    return this.conversationManager.handleUserMessage(sessionId, messageText, userId);
  }
}

module.exports = new TripPilotAgent();
