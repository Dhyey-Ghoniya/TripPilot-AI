const aiExtractor = require('./aiExtractor.service');
const destinationResolver = require('./destinationResolver.service');
const restaurantService = require('./restaurant.service');
const transportService = require('./transport.service');
const aiTools = require('./aiTools.service');
const userPreferenceService = require('./userPreference.service');
const flightService = require('./flight.service');
const hotelService = require('./hotel.service');
const activityService = require('./activity.service');
const weatherService = require('./weather.service');
const mapService = require('./map.service');
const financeService = require('./finance.service');
const mapProvider = require('./mapProviders/MapProvider');
const Trip = require('../models/Trip');
const Itinerary = require('../models/Itinerary');
const { assertTripEditAccess } = require('../utils/tripAccess');

class TravelOrchestratorService {
  async orchestrateTripPlanning({
    prompt,
    userId = null,
    tripId = null,
    sessionParams = {},
    forceSynthesis = false,
    confirm = false,
    confirmToken = null,
  }) {
    const lowerCmd = (prompt || '').toLowerCase().trim();

    // 0. Confirmation for destructive actions
    const isDestructive =
      lowerCmd.includes('delete trip') ||
      lowerCmd.includes('clear itinerary') ||
      lowerCmd.includes('reset trip') ||
      lowerCmd.includes('cancel booking');

    if (isDestructive && !confirm && !confirmToken) {
      const token = `token_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      return {
        status: 'confirmation_required',
        isComplete: false,
        requiresConfirmation: true,
        confirmationToken: token,
        action: 'CONFIRMATION_REQUIRED',
        source: 'USER_INPUT',
        copilotMessage: 'Are you sure you want to perform this destructive action? This will reset active trip data.',
        warning: 'Destructive command requested. User confirmation is required before proceeding.',
      };
    }

    // Load active trip & itinerary context
    let activeTrip = null;
    let activeItinerary = null;
    if (tripId) {
      activeTrip = await Trip.findById(tripId).populate('itineraryId');
      activeItinerary = activeTrip?.itineraryId;
      if (!activeTrip) throw Object.assign(new Error('Trip not found'), { statusCode: 404 });
      assertTripEditAccess(activeTrip, userId);
    }

    // Weather indoor swap on active trip
    if (activeTrip && activeItinerary && /\b(rain|raining|indoors|indoor)\b/.test(lowerCmd)) {
      const dayMatch = lowerCmd.match(/day\s*(\d+)/i);
      const day = dayMatch ? activeItinerary.days.find((item) => item.dayNumber === Number(dayMatch[1])) : null;
      if (day) {
        const destName = activeTrip.destinations?.[0]?.name || '';
        const catalog = await activityService.searchActivities({ destination: destName, category: 'all' });
        const indoorOption = (catalog.results || []).find(
          (item) => item.isIndoor || /museum|gallery|temple|church|palace|market/i.test(`${item.category || ''} ${item.name || ''}`)
        );
        const oldActivity = (day.activities || []).find(
          (item) => !/museum|gallery|market|mall|temple|palace|indoor/i.test(`${item.activity || ''} ${item.category || ''}`)
        );
        if (indoorOption && oldActivity) {
          const oldCost = Number(oldActivity.estimatedCost || 0);
          const newCost = Number(indoorOption.price?.amount || 200);
          oldActivity.activity = indoorOption.name || indoorOption.title;
          oldActivity.location = indoorOption.location?.address || destName;
          oldActivity.coordinates = indoorOption.coordinates || oldActivity.coordinates;
          oldActivity.estimatedCost = newCost;
          oldActivity.imageUrl = indoorOption.coverImage || '';
          oldActivity.notes = 'Indoor alternative suggested for wet weather. Confirm opening hours locally.';
          await activeItinerary.save();
          if (activeTrip.budget?.breakdown) {
            activeTrip.budget.breakdown.activities = Math.max(0, Number(activeTrip.budget.breakdown.activities || 0) - oldCost + newCost);
            await activeTrip.save();
          }
          return {
            status: 'completed',
            isComplete: true,
            action: 'WEATHER_ACTIVITY_SWAP',
            source: 'DYNAMIC_INDIA_RESEARCH',
            copilotMessage: `Updated Day ${day.dayNumber} with an indoor option (${oldActivity.activity}) suited for rain.`,
            structuredData: { activities: [indoorOption] },
            trip: activeTrip,
            itinerary: activeItinerary,
          };
        }
      }
    }

    // 1. Road Trip Detector (India-Only, Dynamic Midpoint Lookup)
    if (!activeTrip && (lowerCmd.includes('road trip') || (lowerCmd.includes('drive') && lowerCmd.includes('from')))) {
      const originMatch = prompt.match(/from\s+([A-Za-z\s,]+?)\s+to/i);
      const destMatch = prompt.match(/to\s+([A-Za-z\s,]+?)(?=\s+for|\s+under|\s+with|\.|$)/i);

      const originName = originMatch ? originMatch[1].trim() : 'Mumbai';
      const destName = destMatch ? destMatch[1].trim() : 'Goa';

      const [originGeo, destGeo] = await Promise.all([
        destinationResolver.resolveDestination(originName, { includeResearch: false }),
        destinationResolver.resolveDestination(destName, { includeResearch: true }),
      ]);

      for (const [label, g] of [['origin', originGeo], ['destination', destGeo]]) {
        if (!g?.isResolved) {
          return {
            status: g?.isInternational ? 'international_rejected' : 'need_clarification',
            isComplete: false,
            isInternational: Boolean(g?.isInternational),
            action: 'INDIA_ONLY_VALIDATION',
            copilotMessage: g?.message || `Please enter a valid ${label} within India.`,
          };
        }
      }

      const transportPlan = await transportService.planRoute({
        originContext: originGeo,
        destinationContext: destGeo,
        preferRoadTrip: true,
      });

      const approxDistKm = transportPlan.roadDistanceKm;
      const approxDrivingHours = transportPlan.estimatedDriveHours;
      const durationMatch = lowerCmd.match(/(\d+)\s*days?/);
      const durationDays = durationMatch ? Number(durationMatch[1]) : approxDistKm > 400 ? Math.max(4, Math.ceil(approxDistKm / 260) + 1) : 3;

      const stops = [];
      if (approxDistKm > 350) {
        const midLat = (originGeo.latitude + destGeo.latitude) / 2;
        const midLng = (originGeo.longitude + destGeo.longitude) / 2;
        const midRev = await mapProvider.reverseGeocode(midLat, midLng).catch(() => null);
        const midLabel = midRev?.city || midRev?.state || 'Highway Midpoint';
        stops.push({
          name: `Midpoint Rest Stop near ${midLabel}`,
          distanceKm: Math.round(approxDistKm * 0.5),
          dayNumber: 1,
          notes: `Suggested overnight halt (~${Math.round(approxDistKm * 0.5)} km from ${originGeo.name}) to keep daily driving comfortable.`,
          type: 'overnight',
          coordinates: { lat: midLat, lng: midLng },
        });
      }

      if (!userId) {
        return {
          status: 'authentication_required',
          isComplete: false,
          action: 'SIGN_IN_TO_SAVE',
          copilotMessage: 'Your Indian road trip blueprint is ready. Sign in or register to save it to your trips.',
        };
      }

      const budgetRes = await aiTools.estimateBudget({
        destinationContext: destGeo,
        transportPlan,
        durationDays,
        travelersCount: 2,
      });

      const saveRes = await aiTools.saveTrip(userId, {
        title: `Road Trip: ${originGeo.name} to ${destGeo.name}`,
        destinationContext: destGeo,
        originContext: originGeo,
        durationDays,
        travelersCount: 2,
        budget: budgetRes.data,
        transportPlan,
      });
      const trip = saveRes.data;
      trip.tripType = 'road_trip';
      trip.isRoadTrip = true;
      trip.roadTripData = {
        originCity: originGeo.name,
        destinationCity: destGeo.name,
        totalDistanceKm: approxDistKm,
        totalDrivingHours: approxDrivingHours,
        suggestedDailyKm: 350,
        fuelEstimateCost: Math.round(approxDistKm * 9.5),
        tollEstimateCost: Math.round(approxDistKm * 1.4),
        stops,
      };
      await trip.save();

      const itineraryRes = await aiTools.createItinerary(trip._id, destGeo, durationDays, { transportPlan });
      return {
        status: 'completed',
        isComplete: true,
        action: 'ROAD_TRIP_CREATED',
        source: 'ROAD_TRIP_ENGINE',
        copilotMessage: `Planned a ${durationDays}-day India road trip from ${originGeo.name} to ${destGeo.name} (${approxDistKm} km, ~${approxDrivingHours} hrs driving). Fuel & toll estimates are in INR.`,
        trip,
        itinerary: itineraryRes.data,
        structuredData: { isRoadTrip: true, totalDistanceKm: approxDistKm, totalDrivingHours: approxDrivingHours, stops },
      };
    }

    // 2. Make Day N less crowded
    if (activeTrip && activeItinerary && (lowerCmd.includes('less crowded') || lowerCmd.includes('lighter') || lowerCmd.includes('relax'))) {
      const dayMatch = lowerCmd.match(/day\s*(\d+)/i);
      const targetDayNum = dayMatch ? Number(dayMatch[1]) : 1;
      const day = activeItinerary.days.find((d) => d.dayNumber === targetDayNum);
      if (day && day.activities.length > 2) {
        const keepCount = 2;
        const removedNames = day.activities.slice(keepCount).map((a) => a.activity);
        day.activities = day.activities.slice(0, keepCount);
        day.dayNotes = `${day.dayNotes ? `${day.dayNotes} ` : ''}Trimmed to a relaxed pace.`;
        day.estimatedDayCost = day.activities.reduce((s, a) => s + (a.estimatedCost || 0), 0) + 800;
        activeItinerary.totalEstimatedCost = activeItinerary.days.reduce((s, d) => s + (d.estimatedDayCost || 0), 0);
        await activeItinerary.save();
        return {
          status: 'completed',
          isComplete: true,
          action: 'RELAX_DAY',
          source: 'USER_INPUT',
          copilotMessage: `Lightened Day ${targetDayNum} to focus on ${day.activities.map((a) => a.activity).join(' and ')} (removed ${removedNames.join(', ')}).`,
          trip: activeTrip,
          itinerary: activeItinerary,
        };
      }
    }

    // 3. Change departure city
    if (activeTrip && (lowerCmd.includes('departure city') || lowerCmd.includes('starting city') || lowerCmd.includes('origin'))) {
      const originMatch = prompt.match(/(?:to|from)\s+([A-Za-z\s,]+?)(?:\.|$)/i);
      const newOriginQuery = originMatch ? originMatch[1].trim() : '';
      if (newOriginQuery) {
        const newOrigin = await destinationResolver.resolveDestination(newOriginQuery, { includeResearch: false });
        if (!newOrigin?.isResolved) {
          return {
            status: 'india_only_validation',
            isComplete: false,
            isInternational: Boolean(newOrigin?.isInternational),
            copilotMessage: newOrigin?.message || 'Departure city must be located within India.',
            trip: activeTrip,
            itinerary: activeItinerary,
          };
        }
        const dest = activeTrip.destinations?.[0];
        const transportPlan = await transportService.planRoute({
          originContext: newOrigin,
          destinationContext: {
            name: dest?.name,
            state: dest?.state,
            latitude: dest?.coordinates?.lat,
            longitude: dest?.coordinates?.lng,
            destinationType: dest?.destinationType,
          },
          departureDate: activeTrip.dates?.startDate,
          returnDate: activeTrip.dates?.endDate,
          travelersCount: activeTrip.travelers?.count || 2,
          budgetTotal: activeTrip.budget?.total,
        });
        activeTrip.origin = {
          name: newOrigin.name,
          city: newOrigin.city,
          state: newOrigin.state,
          country: 'India',
          coordinates: { lat: newOrigin.latitude, lng: newOrigin.longitude },
        };
        activeTrip.transportPlan = transportPlan;
        await activeTrip.save();

        if (activeItinerary?.days?.length > 0) {
          const day1 = activeItinerary.days[0];
          if (day1.activities[0]?.category === 'Transport') {
            day1.activities[0].activity = `${transportPlan.recommendedMode} from ${newOrigin.name} to ${dest.name}`;
            day1.activities[0].location = `${newOrigin.name} to ${dest.name}`;
            day1.title = `Day 1: Arrival from ${newOrigin.name} & ${dest.name} Exploration`;
          }
          const lastDay = activeItinerary.days[activeItinerary.days.length - 1];
          const lastAct = lastDay.activities[lastDay.activities.length - 1];
          if (lastAct?.category === 'Transport') {
            lastAct.activity = `Return ${transportPlan.recommendedMode} from ${dest.name} to ${newOrigin.name}`;
            lastAct.location = `${dest.name} to ${newOrigin.name}`;
          }
          await activeItinerary.save();
        }

        return {
          status: 'completed',
          isComplete: true,
          action: 'CHANGE_ORIGIN',
          source: 'DYNAMIC_INDIA_RESEARCH',
          copilotMessage: `Updated departure city to ${newOrigin.name}${newOrigin.state ? `, ${newOrigin.state}` : ''}. Recalculated Indian transport routes (~${transportPlan.roadDistanceKm} km overland, recommended: ${transportPlan.recommendedMode}).`,
          trip: activeTrip,
          itinerary: activeItinerary,
        };
      }
    }

    // 4. Destination swap / change ("Change Goa to Udaipur")
    if (activeTrip && (lowerCmd.includes('change') || lowerCmd.includes('replace') || lowerCmd.includes('switch')) && !lowerCmd.includes('hotel') && (lowerCmd.includes('to') || lowerCmd.includes('with'))) {
      const targetDestMatch = prompt.match(/(?:to|with)\s+([A-Za-z\s,]+?)(?=\s+for|\s+under|\s+with|\.|$)/i);
      if (targetDestMatch) {
        const newDestName = targetDestMatch[1].trim();
        const newDestContext = await destinationResolver.resolveDestination(newDestName, { includeResearch: true });
        if (!newDestContext?.isResolved) {
          return {
            status: newDestContext?.isInternational ? 'international_rejected' : 'need_clarification',
            isComplete: false,
            isInternational: Boolean(newDestContext?.isInternational),
            copilotMessage: newDestContext?.message || 'Destination must be within India.',
            trip: activeTrip,
            itinerary: activeItinerary,
          };
        }

        activeTrip.title = `${activeTrip.dates?.durationDays || 5}-Day India Trip: ${newDestContext.name}`;
        activeTrip.destinations = [{
          name: newDestContext.name,
          city: newDestContext.city,
          state: newDestContext.state,
          country: 'India',
          destinationType: newDestContext.destinationType,
          coordinates: { lat: newDestContext.latitude, lng: newDestContext.longitude },
          coverImage: newDestContext.coverImage || '',
        }];
        await activeTrip.save();

        const newItineraryRes = await aiTools.createItinerary(activeTrip._id, newDestContext, activeTrip.dates?.durationDays || 5);
        return {
          status: 'completed',
          isComplete: true,
          action: 'SWAP_DESTINATION',
          source: 'DYNAMIC_INDIA_RESEARCH',
          copilotMessage: `Rebuilt your India trip for ${newDestContext.name}${newDestContext.state ? `, ${newDestContext.state}` : ''} with freshly researched attractions, photos, and nearby dining.`,
          trip: activeTrip,
          itinerary: newItineraryRes.data,
        };
      }
    }

    // 5. Add day(s) ("Add 2 days", "Add a day to my trip", "Make it 8 days")
    if (
      activeTrip &&
      (/\b(?:add|extend)\s+(?:\d+|a|an|one)\s+days?\b|\bmake\s+(?:it|my\s+trip|trip)\s+\d+\s+days?\b/i.test(lowerCmd))
    ) {
      const numberMatch = lowerCmd.match(/(\d+)/);
      const delta = numberMatch ? parseInt(numberMatch[1], 10) : /\ba\s+day\b|\banother\s+day\b|\bone\s+day\b/i.test(lowerCmd) ? 1 : null;
      if (delta) {
        const currentDur = activeTrip.dates?.durationDays || activeItinerary?.days?.length || 5;
        const newTotalDuration = lowerCmd.includes('add') || lowerCmd.includes('extend') ? currentDur + delta : delta;

        activeTrip.dates.durationDays = newTotalDuration;
        if (activeTrip.dates.startDate) {
          activeTrip.dates.endDate = new Date(new Date(activeTrip.dates.startDate).getTime() + (newTotalDuration - 1) * 86400000);
        }
        activeTrip.duration = newTotalDuration;
        activeTrip.title = `${newTotalDuration}-Day India Trip: ${activeTrip.destinations[0]?.name || 'Destination'}`;
        await activeTrip.save();

        const destContext = await destinationResolver.resolveDestination(activeTrip.destinations[0]?.name, { includeResearch: true });
        const newItineraryRes = await aiTools.createItinerary(activeTrip._id, destContext, newTotalDuration);

        return {
          status: 'completed',
          isComplete: true,
          action: 'CHANGE_DATES',
          source: 'DYNAMIC_INDIA_RESEARCH',
          copilotMessage: `Extended your trip to ${newTotalDuration} days and updated the day-by-day route.`,
          trip: activeTrip,
          itinerary: newItineraryRes.data,
        };
      }
    }

    // 6. Search / Suggest REAL Indian Restaurants (Vegetarian, Nearby, Day-specific)
    if (lowerCmd.includes('restaurant') || lowerCmd.includes('dining') || lowerCmd.includes('food') || lowerCmd.includes('vegetarian') || lowerCmd.includes('eat')) {
      const dest = activeTrip?.destinations?.[0];
      const destName = dest?.name || sessionParams.destination || '';
      if (!destName) {
        return {
          status: 'need_clarification',
          isComplete: false,
          copilotMessage: 'Which Indian destination would you like restaurant recommendations for?',
        };
      }

      const dayMatch = lowerCmd.match(/day\s*(\d+)/i);
      const targetDay = dayMatch && activeItinerary ? activeItinerary.days.find((d) => d.dayNumber === Number(dayMatch[1])) : null;
      const targetCoords = targetDay?.activities?.find((a) => a.coordinates?.lat)?.coordinates || dest?.coordinates;

      let lat = targetCoords?.lat;
      let lng = targetCoords?.lng;
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
        const resolved = await destinationResolver.resolveDestination(destName, { includeResearch: false });
        if (!resolved?.isResolved) {
          return {
            status: 'international_rejected',
            isComplete: false,
            copilotMessage: resolved?.message || 'Restaurants can only be searched for Indian destinations.',
          };
        }
        lat = resolved.latitude;
        lng = resolved.longitude;
      }

      const vegOnly = lowerCmd.includes('veg') || lowerCmd.includes('vegetarian');
      const restData = await restaurantService.searchRestaurants({
        destination: destName,
        lat,
        lng,
        vegetarian: vegOnly,
        maxDistanceKm: vegOnly ? 25 : 12,
        limit: 8,
      });

      const restaurants = restData.results || [];
      if (targetDay && restaurants.length > 0 && activeItinerary) {
        targetDay.recommendedRestaurants = restaurants.slice(0, 3);
        await activeItinerary.save();
      }

      return {
        status: 'completed',
        isComplete: true,
        action: 'SEARCH_RESTAURANTS',
        source: 'OPENSTREETMAP_OR_GOOGLE_PLACES',
        copilotMessage:
          restaurants.length > 0
            ? `Found ${restaurants.length} ${vegOnly ? 'vegetarian-friendly ' : ''}restaurants near ${targetDay ? `Day ${targetDay.dayNumber} stops in ` : ''}${destName} from verified map directories.`
            : `No matching restaurants were returned in OpenStreetMap for ${destName} within 10 km. Try broadening the location.`,
        structuredData: { restaurants },
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 7. Booking Checklist (India Domestic)
    if (lowerCmd.includes('checklist') || lowerCmd.includes('need to be booked') || lowerCmd.includes('bookings')) {
      const destName = activeTrip?.destinations?.[0]?.name || 'your destination';
      const checklist = [
        { item: `Round-trip Flight / IRCTC Train / Bus tickets to ${destName}`, type: 'flight', status: activeTrip?.flights?.length > 0 ? 'booked' : 'pending' },
        { item: `Hotel / Stay confirmation in ${destName}`, type: 'hotel', status: activeTrip?.hotels?.length > 0 ? 'booked' : 'pending' },
        { item: `Valid Indian Govt Photo ID (Aadhaar, PAN, Voter ID, or Driving Licence)`, type: 'id', status: 'pending' },
        { item: `Local Transport (Rental two-wheeler / cab / railhead transfer)`, type: 'transit', status: 'pending' },
        { item: `Attraction entry tickets & forest/ILP permits if applicable`, type: 'activity', status: 'pending' },
        { item: `UPI apps + emergency cash for remote or rural stops`, type: 'payment', status: 'pending' },
      ];

      if (activeTrip) {
        activeTrip.bookingChecklist = checklist;
        await activeTrip.save();
      }

      return {
        status: 'completed',
        isComplete: true,
        action: 'SHOW_BOOKING_CHECKLIST',
        source: 'INTERNAL',
        copilotMessage: `Here is your domestic India booking checklist for ${destName}:`,
        structuredData: { bookingChecklist: checklist },
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 8. Travel Requirements (India Domestic)
    if (lowerCmd.includes('requirement') || lowerCmd.includes('permit') || lowerCmd.includes('id') || lowerCmd.includes('visa') || lowerCmd.includes('entry')) {
      const destName = activeTrip?.destinations?.[0]?.name || 'India';
      const stateName = activeTrip?.destinations?.[0]?.state || '';
      const needsSpecialPermit = /arunachal|nagaland|mizoram|manipur|sikkim|ladakh|andaman|spiti|lakshadweep/i.test(`${destName} ${stateName}`);
      const requirements = {
        visa: 'Domestic Indian travel requires no visa or passport. Carry a valid government-issued photo ID (Aadhaar, Driving Licence, PAN, or Voter ID).',
        permits: needsSpecialPermit
          ? `Special Inner Line Permit (ILP) or Restricted Area / wildlife permits may apply in parts of ${stateName || destName}. Verify official state portal rules before travel.`
          : 'No special state travel permit is typically required for standard sightseeing routes.',
        currencyAdvice: 'UPI is widely accepted across Indian cities and towns; carry sufficient cash in INR (₹) for remote hills, beaches, and local buses.',
        plugAdapter: 'Standard Indian 230V Type C / D / M sockets.',
      };

      return {
        status: 'completed',
        isComplete: true,
        action: 'SHOW_TRAVEL_REQUIREMENTS',
        source: 'INTERNAL',
        copilotMessage: `Domestic India travel requirements for ${destName}:`,
        structuredData: { travelRequirements: requirements },
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 9. Packing List
    if (lowerCmd.includes('pack') || lowerCmd.includes('what to bring')) {
      const destName = activeTrip?.destinations?.[0]?.name || 'India Trip';
      const packingList = [
        { category: 'Documents & Money', items: [{ name: 'Aadhaar / Driving Licence / Govt Photo ID', packed: true }, { name: 'Confirmed Ticket & Hotel Copies', packed: true }, { name: 'Cash (INR) + Active UPI', packed: false }] },
        { category: 'Clothing & Footwear', items: [{ name: 'Comfortable Walking Shoes / Sandals', packed: false }, { name: 'Breathable Cotton Wear + Modest Attire for Temples', packed: false }, { name: 'Light Jacket / Rain Layer', packed: false }] },
        { category: 'Tech & Health', items: [{ name: 'Phone, Charger & Power Bank', packed: true }, { name: 'Offline Maps Downloaded', packed: false }, { name: 'Personal Meds, Sunscreen & Reusable Water Bottle', packed: false }] },
      ];
      return {
        status: 'completed',
        isComplete: true,
        action: 'SHOW_PACKING_LIST',
        source: 'INTERNAL',
        copilotMessage: `Packing checklist tailored for ${destName}:`,
        structuredData: { packingList },
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 10. Flight Search Dispatch
    if (lowerCmd.includes('find flight') || lowerCmd.includes('search flight') || lowerCmd.includes('flights')) {
      const origin = activeTrip?.origin?.city || sessionParams.origin;
      const destination = activeTrip?.destinations?.[0]?.name || sessionParams.destination;
      if (!origin || !destination) {
        return {
          status: 'need_clarification',
          isComplete: false,
          copilotMessage: 'Provide both your Indian origin and destination to generate domestic flight links.',
        };
      }
      const flightToolRes = await aiTools.searchFlights({
        originAirport: origin,
        destinationAirport: destination,
        departureDate: activeTrip?.dates?.startDate,
        returnDate: activeTrip?.dates?.endDate,
        travelersCount: activeTrip?.travelers?.count || 1,
      }, userId);
      return {
        status: 'completed',
        isComplete: true,
        action: 'SEARCH_FLIGHTS',
        source: 'PARTNER_HANDOFF',
        copilotMessage: `Compare real domestic INR fares from ${origin} to ${destination} using these links. TripPilot does not display live ticket inventory.`,
        structuredData: flightToolRes.data,
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 11. Hotel Search / Replace / Cheaper Hotel
    if (lowerCmd.includes('hotel') || lowerCmd.includes('stay') || lowerCmd.includes('accommodation')) {
      const destination = activeTrip?.destinations?.[0]?.name || sessionParams.destination;
      if (!destination) {
        return {
          status: 'need_clarification',
          isComplete: false,
          copilotMessage: 'Which Indian destination would you like to search stays for?',
        };
      }

      const wantCheaper = lowerCmd.includes('cheaper') || lowerCmd.includes('budget') || lowerCmd.includes('affordable');
      const wantReplace = lowerCmd.includes('replace') || lowerCmd.includes('change') || lowerCmd.includes('swap');

      const hotelToolRes = await aiTools.searchHotels({
        destination,
        accommodationType: wantCheaper ? 'guest_house' : null,
        tripId: activeTrip?._id,
      }, userId);
      let hotels = hotelToolRes.data?.results || [];
      if (wantCheaper && hotels.length === 0) {
        const allRes = await aiTools.searchHotels({ destination, tripId: activeTrip?._id }, userId);
        hotels = allRes.data?.results || [];
      }

      if (activeTrip && (wantReplace || wantCheaper) && hotels.length > 0) {
        const currentHotelName = activeTrip.hotels?.[0]?.name?.toLowerCase() || '';
        const picked = hotels.find((h) => h.name.toLowerCase() !== currentHotelName) || hotels[0];
        activeTrip.hotels = [{
          name: picked.name,
          address: picked.address,
          neighborhood: picked.neighborhood || '',
          roomType: picked.accommodationType || 'hotel',
          checkIn: activeTrip.dates?.startDate,
          checkOut: activeTrip.dates?.endDate,
          pricePerNight: picked.pricePerNight?.amount || 0,
          totalCost: picked.pricePerNight?.amount ? picked.pricePerNight.amount * Math.max(1, (activeTrip.dates?.durationDays || 2) - 1) : 0,
          rating: picked.rating || null,
          reviewsCount: picked.reviewsCount || null,
          amenities: picked.amenities || [],
          distanceFromCenterKm: picked.distanceFromCenterKm || null,
          bookingUrl: picked.bookingUrl || '',
          bookingOptions: picked.bookingOptions || [],
          providerName: picked.providerName || 'OpenStreetMap Directory',
          inventoryVerified: false,
          isEstimatedPrice: true,
          coordinates: picked.coordinates,
          imageUrl: picked.coverImage || '',
          status: 'shortlisted',
        }];
        await activeTrip.save();
        return {
          status: 'completed',
          isComplete: true,
          action: 'REPLACE_HOTEL',
          source: 'PROVIDER',
          copilotMessage: `Updated your stay shortlist to "${picked.name}" (${picked.address}). Check current INR tariffs and availability directly on the booking provider link.`,
          structuredData: { hotels: hotels.slice(0, 6), selectedHotel: picked },
          trip: activeTrip,
          itinerary: activeItinerary,
        };
      }

      return {
        status: 'completed',
        isComplete: true,
        action: 'SEARCH_HOTELS',
        source: 'PROVIDER',
        copilotMessage: `Found ${hotels.length} stays in ${destination}. Verify live room rates and availability via the provider booking links.`,
        structuredData: { hotels, totalResults: hotels.length },
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 12. Add Activity to Specific Day ("Add Dudhsagar Falls to Day 5", "Add more beaches")
    if (activeTrip && activeItinerary && (lowerCmd.startsWith('add ') || lowerCmd.includes('add activity') || lowerCmd.includes('include '))) {
      const destName = activeTrip.destinations?.[0]?.name || 'India';
      const dayMatch = prompt.match(/to\s+day\s*(\d+)|on\s+day\s*(\d+)|day\s*(\d+)/i);
      const targetDay = dayMatch ? Number(dayMatch[1] || dayMatch[2] || dayMatch[3]) : Math.min(2, activeItinerary.days.length);

      let activityTitle = prompt
        .replace(/^(add|include)\s+/i, '')
        .replace(/\s+(to|on)\s+day\s*\d+/i, '')
        .replace(/\s+to\s+my\s+(trip|itinerary)/i, '')
        .trim();

      if (/more\s+beaches|another\s+beach/i.test(activityTitle)) {
        const res = await activityService.searchActivities({ destination: destName, category: 'Beaches' });
        const existingTitles = new Set(activeItinerary.days.flatMap((d) => d.activities.map((a) => a.activity.toLowerCase())));
        const freshBeach = (res.results || []).find((spot) => !existingTitles.has(spot.name.toLowerCase()));
        if (freshBeach) activityTitle = freshBeach.name;
      }

      // Dynamically geocode & find photo for the added Indian attraction
      const spotGeo = await destinationResolver.resolveDestination(`${activityTitle}, ${destName}`, { includeResearch: false }).catch(() => null);
      const addRes = await aiTools.addActivity(
        activeItinerary._id,
        targetDay,
        {
          title: activityTitle.charAt(0).toUpperCase() + activityTitle.slice(1),
          location: spotGeo?.isResolved ? spotGeo.canonicalName : destName,
          coordinates: spotGeo?.isResolved ? { lat: spotGeo.latitude, lng: spotGeo.longitude } : undefined,
          estimatedCost: 250,
          notes: `Added to Day ${targetDay} via TripPilot AI Copilot.`,
        },
        destName
      );

      activeTrip.itineraryId = addRes.data;
      return {
        status: 'completed',
        isComplete: true,
        action: 'ADD_ACTIVITY',
        source: 'DYNAMIC_INDIA_RESEARCH',
        copilotMessage: `Added "${activityTitle}" to Day ${targetDay} of your itinerary${addRes.addedActivity?.imageUrl ? ' with a matched photo' : ''}.`,
        structuredData: { addedActivity: addRes.addedActivity, dayNumber: targetDay },
        trip: activeTrip,
        itinerary: addRes.data,
      };
    }

    // 13. Remove Activity ("Remove expensive activities", "Remove <name>")
    if (activeTrip && activeItinerary && (lowerCmd.startsWith('remove ') || lowerCmd.includes('delete activity') || lowerCmd.includes('drop '))) {
      if (lowerCmd.includes('expensive')) {
        let removedCount = 0;
        for (const day of activeItinerary.days) {
          const before = day.activities.length;
          day.activities = day.activities.filter((a) => a.category === 'Transport' || (Number(a.estimatedCost || 0) <= 500));
          if (day.activities.length === 0 && before > 0) {
            day.activities.push({
              time: '10:00 AM',
              timeSlot: 'morning',
              activity: `Free Heritage & Scenic Walk in ${activeTrip.destinations?.[0]?.name || 'town'}`,
              category: 'Sightseeing',
              estimatedCost: 0,
              isPriceEstimate: true,
              durationMinutes: 90,
            });
          } else {
            removedCount += before - day.activities.length;
          }
          day.estimatedDayCost = day.activities.reduce((s, a) => s + (a.estimatedCost || 0), 0);
        }
        activeItinerary.totalEstimatedCost = activeItinerary.days.reduce((s, d) => s + (d.estimatedDayCost || 0), 0);
        await activeItinerary.save();
        return {
          status: 'completed',
          isComplete: true,
          action: 'REMOVE_EXPENSIVE_ACTIVITIES',
          source: 'USER_INPUT',
          copilotMessage: `Removed ${removedCount} high-cost discretionary stops and updated your estimated INR itinerary costs.`,
          trip: activeTrip,
          itinerary: activeItinerary,
        };
      }

      const keyword = prompt.replace(/^(remove|drop)\s+/i, '').replace(/from\s+my\s+(trip|itinerary)/i, '').trim();
      const removeRes = await aiTools.removeActivity(activeItinerary._id, null, keyword);
      activeTrip.itineraryId = removeRes.data;
      return {
        status: 'completed',
        isComplete: true,
        action: 'REMOVE_ACTIVITY',
        source: 'USER_INPUT',
        copilotMessage: `Removed "${keyword}" from your itinerary and recalculated day expenses.`,
        structuredData: { removedActivity: removeRes.removedActivity },
        trip: activeTrip,
        itinerary: removeRes.data,
      };
    }

    // 14. Dynamic INR Budget Optimization ("Optimize the complete trip under ₹40,000", "under 20000")
    if (lowerCmd.includes('cheap') || lowerCmd.includes('budget') || lowerCmd.includes('reduce') || lowerCmd.includes('under') || lowerCmd.includes('below') || lowerCmd.includes('optimi')) {
      if (activeTrip && activeItinerary && !lowerCmd.includes('route') && !lowerCmd.includes('map')) {
        const capMatch = prompt.match(/(?:under|below|max|budget(?:\s+of)?)\s*(?:₹|inr|rs\.?)?\s*([\d,]+)/i);
        const lakhCap = prompt.match(/(?:under|below)\s*(?:₹|inr|rs\.?)?\s*([\d.]+)\s*(?:lakh|lac)/i);
        let newBudget = activeTrip.budget?.total || 40000;
        if (lakhCap) newBudget = Math.round(parseFloat(lakhCap[1]) * 100000);
        else if (capMatch) newBudget = parseInt(capMatch[1].replace(/,/g, ''), 10);
        else if (lowerCmd.includes('cheaper')) newBudget = Math.round(newBudget * 0.78);

        const durationDays = activeTrip.dates?.durationDays || activeItinerary.days.length || 5;
        const travelersCount = activeTrip.travelers?.count || 2;
        const dest = activeTrip.destinations?.[0];

        const budgetRes = await aiTools.estimateBudget({
          destinationContext: { name: dest?.name, state: dest?.state },
          transportPlan: activeTrip.transportPlan,
          durationDays,
          travelersCount,
          totalBudget: newBudget,
        });

        activeTrip.budget = {
          ...activeTrip.budget,
          total: newBudget,
          currency: 'INR',
          breakdown: budgetRes.data.breakdown,
        };
        await activeTrip.save();

        const destName = dest?.name || '';
        const lowCapPerNight = Math.round((budgetRes.data.breakdown.hotel || 0) / Math.max(1, durationDays - 1));
        const budgetHotels = await hotelService.searchHotels({
          destination: destName,
          accommodationType: newBudget / (durationDays * travelersCount) < 2500 ? 'hostel' : 'guest_house',
          tripId: activeTrip._id,
        }, userId).catch(() => ({ results: [] }));

        return {
          status: 'completed',
          isComplete: true,
          action: 'OPTIMIZE_BUDGET',
          source: 'INR_BUDGET_ESTIMATE',
          copilotMessage: `Re-balanced your ${durationDays}-day ${destName} budget around ₹${newBudget.toLocaleString('en-IN')} (estimated: Transport ₹${budgetRes.data.breakdown.flights.toLocaleString('en-IN')}, Stays ~₹${lowCapPerNight.toLocaleString('en-IN')}/night, Food ₹${budgetRes.data.breakdown.food.toLocaleString('en-IN')}, Activities ₹${budgetRes.data.breakdown.activities.toLocaleString('en-IN')}). Check Indian Railways / Bus & budget guesthouses for live rates.`,
          structuredData: {
            optimizedBudget: budgetRes.data,
            suggestedStays: (budgetHotels.results || []).slice(0, 3),
            isEstimate: true,
          },
          trip: activeTrip,
          itinerary: activeItinerary,
        };
      }
    }

    // 15. Weather Optimization
    if (activeTrip && activeItinerary && (lowerCmd.includes('outdoor') || lowerCmd.includes('sunny') || lowerCmd.includes('weather'))) {
      const weatherRes = await weatherService.executeAiWeatherCommand(prompt, activeTrip._id);
      const reloadedItinerary = await Itinerary.findById(activeItinerary._id);
      return {
        status: 'completed',
        isComplete: true,
        action: 'OPTIMIZE_WEATHER',
        source: 'PROVIDER',
        copilotMessage: weatherRes.message || 'Checked forecast and adjusted outdoor activities.',
        structuredData: weatherRes,
        trip: activeTrip,
        itinerary: reloadedItinerary,
      };
    }

    // 16. Route Optimization
    if (activeTrip && activeItinerary && lowerCmd.includes('optimize') && (lowerCmd.includes('route') || lowerCmd.includes('map') || lowerCmd.includes('distance'))) {
      const routeRes = await mapService.optimizeTripRoute(activeTrip._id);
      const reloadedItinerary = await Itinerary.findById(activeItinerary._id);
      return {
        status: 'completed',
        isComplete: true,
        action: 'OPTIMIZE_ROUTE',
        source: 'API',
        copilotMessage: routeRes.message || 'Optimized attraction order to reduce travel time.',
        structuredData: routeRes,
        trip: activeTrip,
        itinerary: reloadedItinerary,
      };
    }

    if (activeTrip) {
      return {
        status: 'needs_clarification',
        isComplete: false,
        action: 'UNSUPPORTED_TRIP_REQUEST',
        copilotMessage: 'Try asking to add an attraction to a specific day, replace or find a cheaper hotel, suggest vegetarian or nearby restaurants, make a day less crowded, change your departure city, or optimize under a ₹ budget.',
        trip: activeTrip,
        itinerary: activeItinerary,
      };
    }

    // 17. Full India-Only Multi-Day Trip Synthesis
    const extraction = aiExtractor.extractParameters(prompt, sessionParams);
    const { params, missingFields } = extraction;

    if (userId) {
      try {
        const userPrefs = await userPreferenceService.getUserTravelPreferences(userId);
        if (userPrefs) {
          params.budgetRange = params.budgetRange || userPrefs.budgetRange || 'Moderate';
          params.travelStyle = params.travelStyle || userPrefs.travelStyle || 'balanced';
          params.preferredTransport = params.preferredTransport?.length > 0 ? params.preferredTransport : userPrefs.preferredTransport || [];
          params.interests = params.interests?.length > 0 ? params.interests : userPrefs.interests || [];
        }
      } catch (err) {
        console.warn('[TravelOrchestrator] Preference warning:', err.message);
      }
    }

    if (missingFields.includes('destination') && !forceSynthesis) {
      return {
        status: 'need_clarification',
        isComplete: false,
        missingFields,
        copilotMessage: 'Which destination in India would you like to visit, and for how many days?',
        extractedParams: params,
        source: 'USER_INPUT',
        trip: null,
        itinerary: null,
      };
    }

    if (!params.durationDays) params.durationDays = 5;

    // Resolve destination(s) dynamically inside India (reject international politely)
    const destContexts = await destinationResolver.resolveMultipleIndianDestinations(params.destination, { includeResearch: true });
    for (const ctx of destContexts) {
      if (ctx?.isInternational || ctx?.isSpecialDestination) {
        return {
          status: 'international_rejected',
          isComplete: false,
          isInternational: Boolean(ctx.isInternational),
          action: 'INDIA_ONLY_VALIDATION',
          copilotMessage: ctx.message,
          extractedParams: params,
          trip: null,
          itinerary: null,
        };
      }
      if (ctx?.isAmbiguous) {
        return {
          status: 'need_clarification',
          isComplete: false,
          isAmbiguous: true,
          action: 'AMBIGUOUS_DESTINATION',
          copilotMessage: ctx.copilotMessage,
          candidates: ctx.candidates,
          extractedParams: params,
          trip: null,
          itinerary: null,
        };
      }
      if (!ctx?.isResolved) {
        return {
          status: 'need_clarification',
          isComplete: false,
          action: 'DESTINATION_NOT_FOUND',
          copilotMessage: ctx?.message || `Could not locate "${params.destination}" in India.`,
          extractedParams: params,
          trip: null,
          itinerary: null,
        };
      }
    }

    const destinationContext = destContexts[0];

    // Resolve Indian Origin (validate India if provided)
    let originContext = null;
    if (params.origin) {
      originContext = await destinationResolver.resolveDestination(params.origin, { includeResearch: false });
      if (originContext?.isInternational || originContext?.isSpecialDestination) {
        return {
          status: 'international_rejected',
          isComplete: false,
          isInternational: true,
          action: 'INDIA_ONLY_VALIDATION',
          copilotMessage: `TripPilot AI supports domestic journeys starting within India only. "${params.origin}" appears to be outside India.`,
          extractedParams: params,
          trip: null,
          itinerary: null,
        };
      }
    }
    if (!originContext || !originContext.isResolved) {
      originContext = {
        name: params.origin || 'Ahmedabad',
        city: params.origin || 'Ahmedabad',
        state: params.origin ? '' : 'Gujarat',
        country: 'India',
        latitude: 23.0225,
        longitude: 72.5714,
      };
    }

    const travelersCount = params.travelersCount || 2;
    const startDate = params.startDate ? new Date(params.startDate) : new Date(Date.now() + 7 * 86400000);
    const endDate = params.endDate
      ? new Date(params.endDate)
      : new Date(startDate.getTime() + (params.durationDays - 1) * 86400000);

    // Intercity & Intra-city Indian Transport Planning
    const transportPlan = await transportService.planRoute({
      originContext,
      destinationContext,
      departureDate: startDate.toISOString().slice(0, 10),
      returnDate: endDate.toISOString().slice(0, 10),
      travelersCount,
      budgetTotal: params.budget,
    });

    // INR Budget Estimation
    const budgetRes = await aiTools.estimateBudget({
      destinationContext,
      transportPlan,
      durationDays: params.durationDays,
      travelersCount,
      totalBudget: params.budget,
    });
    const budget = budgetRes.data;

    if (!userId) {
      return {
        status: 'authentication_required',
        isComplete: false,
        action: 'SIGN_IN_TO_SAVE',
        copilotMessage: `Your ${params.durationDays}-day India plan from ${originContext.name} to ${destContexts.map((d) => d.name).join(' & ')} is ready (${destinationContext.attractionsDetailed?.length || 0} researched spots). Sign in or create an account to save and open the visual itinerary.`,
        extractedParams: params,
        destinationContext,
        structuredData: { transportPlan, budget },
      };
    }

    const tripRes = await aiTools.saveTrip(userId, {
      destinationContext,
      destinationContexts: destContexts,
      originContext,
      origin: originContext.name,
      durationDays: params.durationDays,
      startDate,
      endDate,
      travelersCount,
      travelersType: params.travelersType,
      budget,
      transportPlan,
      travelStyle: params.travelStyle,
      interests: params.interests,
    });
    const trip = tripRes.data;

    // Fetch real Indian hotels + weather in parallel alongside itinerary building
    const [itineraryRes, hotelRes, weatherRes] = await Promise.all([
      aiTools.createItinerary(trip._id, destinationContext, params.durationDays, {
        origin: originContext.name,
        transportPlan,
      }),
      aiTools.searchHotels({
        destination: destinationContext.name,
        lat: destinationContext.latitude,
        lng: destinationContext.longitude,
        state: destinationContext.state,
        tripId: trip._id,
      }, userId).catch(() => ({ data: { results: [] } })),
      aiTools.getWeather(
        { lat: destinationContext.latitude, lng: destinationContext.longitude },
        params.durationDays,
        startDate
      ).catch(() => ({ data: [] })),
    ]);

    const itinerary = itineraryRes.data;
    const hotelOptions = (hotelRes.data?.results || []).slice(0, 6);
    const weatherData = weatherRes.data || [];

    // Attach shortlisted real directory hotels & live weather snapshot to Trip
    if (hotelOptions.length > 0) {
      trip.hotels = hotelOptions.map((h) => ({
        name: h.name,
        address: h.address,
        neighborhood: h.neighborhood || '',
        roomType: h.accommodationType || 'hotel',
        checkIn: startDate,
        checkOut: endDate,
        pricePerNight: h.pricePerNight?.amount || 0,
        totalCost: h.pricePerNight?.amount ? h.pricePerNight.amount * Math.max(1, params.durationDays - 1) : 0,
        rating: h.rating || null,
        reviewsCount: h.reviewsCount || null,
        amenities: h.amenities || [],
        distanceFromCenterKm: h.distanceFromCenterKm || null,
        bookingUrl: h.bookingUrl || '',
        bookingOptions: h.bookingOptions || [],
        providerName: h.providerName || 'OpenStreetMap Directory',
        isEstimatedPrice: true,
        inventoryVerified: Boolean(h.inventoryVerified),
        coordinates: h.coordinates,
        imageUrl: h.coverImage || '',
        status: 'searched',
      }));
    }
    if (Array.isArray(weatherData) && weatherData.length > 0) {
      trip.weatherForecast = weatherData.slice(0, 7).map((w) => ({
        date: w.date ? new Date(w.date) : new Date(),
        tempMin: w.tempMinC ?? null,
        tempMax: w.tempMaxC ?? null,
        condition: w.condition || '',
        icon: w.conditionCode || 'clear',
        advisory: w.advisory || '',
      }));
    }
    await trip.save();

    const populatedTrip = await Trip.findById(trip._id).populate('itineraryId');

    return {
      status: 'completed',
      isComplete: true,
      action: 'CREATE_TRIP',
      source: 'DYNAMIC_INDIA_RESEARCH',
      copilotMessage: `Created a ${params.durationDays}-day India itinerary from ${originContext.name} to ${destContexts.map((d) => d.name).join(' & ')} (${budget.currency} ${budget.total.toLocaleString('en-IN')} estimated budget, ${hotelOptions.length} verified stay listings, and day-wise clustered sightseeing).`,
      extractedParams: params,
      destinationContext,
      dataSources: {
        destination: destinationContext.provenance?.source || 'DYNAMIC_INDIA_GEOCODER',
        research: destinationContext.provenance?.researchSources || [],
        transport: 'INDIA_MULTIMODAL_ENGINE',
        budget: 'INR_BUDGET_ESTIMATE',
        hotels: 'OPENSTREETMAP_OR_GOOGLE_PLACES',
        restaurants: 'OPENSTREETMAP_OR_GOOGLE_PLACES',
        weather: 'OPEN_METEO',
      },
      structuredData: {
        transportPlan,
        searchParams: { origin: originContext.name, destination: destinationContext.name },
        handoffLinks: transportPlan.flightHandoffLinks || [],
        hotelsCount: hotelOptions.length,
        hotels: hotelOptions,
        weatherForecastDays: weatherData.length || params.durationDays,
      },
      trip: populatedTrip,
      itinerary,
    };
  }
}

module.exports = new TravelOrchestratorService();
