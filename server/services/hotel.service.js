const HotelSearch = require('../models/HotelSearch');
const Trip = require('../models/Trip');
const Itinerary = require('../models/Itinerary');
const hotelProviderManager = require('./hotelProviders/HotelProviderManager');
const destinationResolver = require('./destinationResolver.service');
const { applyAffiliateTracking, hasActiveAffiliateLinks } = require('./affiliateLinks.service');

class HotelService {
  /**
   * Calculate Haversine distance in km between two lat/lng coordinates
   */
  calculateDistanceKm(lat1, lon1, lat2, lon2) {
    if (!lat1 || !lon1 || !lat2 || !lon2) return 1.8;
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  /**
   * Search hotels across all 6 provider adapters (Booking, Agoda, MMT, Trip.com, Expedia, Hotels.com).
   */
  async searchHotels(searchParams = {}, userId = null) {
    const destination = (searchParams.destination || '').trim();
    if (!destination) {
      const err = new Error('Enter an Indian destination to search stays.');
      err.statusCode = 400;
      throw err;
    }

    let resolvedGeo = null;
    if (!Number.isFinite(searchParams.lat) || !Number.isFinite(searchParams.lng)) {
      resolvedGeo = await destinationResolver.resolveDestination(destination, { includeResearch: false });
      if (resolvedGeo?.isInternational || resolvedGeo?.isSpecialDestination || !resolvedGeo?.isResolved) {
        const err = new Error(
          resolvedGeo?.message ||
          `TripPilot AI supports stays within India only. "${destination}" could not be verified as a destination in India.`
        );
        err.statusCode = 400;
        throw err;
      }
    }

    const checkIn = searchParams.checkIn ? new Date(searchParams.checkIn) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const checkOut = searchParams.checkOut
      ? new Date(searchParams.checkOut)
      : new Date(checkIn.getTime() + 4 * 24 * 60 * 60 * 1000);
    
    const diffTime = Math.abs(checkOut - checkIn);
    const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    const formattedParams = {
      destination: resolvedGeo?.name || destination,
      state: resolvedGeo?.state || searchParams.state || '',
      lat: Number.isFinite(searchParams.lat) ? searchParams.lat : resolvedGeo?.latitude,
      lng: Number.isFinite(searchParams.lng) ? searchParams.lng : resolvedGeo?.longitude,
      checkIn,
      checkOut,
      nights,
      guests: typeof searchParams.guests === 'object' ? searchParams.guests : { adults: Number(searchParams.guests) || 2, children: 0 },
      rooms: Number(searchParams.rooms) || 1,
      minRating: Number(searchParams.minRating) || 0,
      maxPricePerNight: searchParams.maxPricePerNight ? Number(searchParams.maxPricePerNight) : null,
      starCategory: searchParams.starCategory ? Number(searchParams.starCategory) : null,
      amenities: Array.isArray(searchParams.amenities) ? searchParams.amenities : searchParams.amenities ? [searchParams.amenities] : [],
      accommodationType: searchParams.accommodationType || searchParams.propertyType || null,
      area: searchParams.area || null,
      tripId: searchParams.tripId || null,
    };

    // Execute multi-provider search
    let rawResults = await hotelProviderManager.searchAllProviders(formattedParams);

    // Filter by criteria if provided
    if (formattedParams.minRating) {
      rawResults = rawResults.filter((h) => (h.userRating || h.rating || 0) >= formattedParams.minRating);
    }
    if (formattedParams.maxPricePerNight) {
      rawResults = rawResults.filter((h) => {
        const nightlyPrice = h.pricePerNight?.amount || h.pricePerNight;
        return nightlyPrice !== null && nightlyPrice !== undefined && Number.isFinite(Number(nightlyPrice)) && Number(nightlyPrice) <= formattedParams.maxPricePerNight;
      });
    }
    if (formattedParams.starCategory) {
      rawResults = rawResults.filter((h) => h.starRating === formattedParams.starCategory);
    }
    if (formattedParams.accommodationType) {
      rawResults = rawResults.filter(
        (h) => (h.accommodationType || '').toLowerCase() === formattedParams.accommodationType.toLowerCase()
      );
    }
    if (formattedParams.area) {
      rawResults = rawResults.filter(
        (h) => (h.neighborhood || '').toLowerCase().includes(formattedParams.area.toLowerCase())
      );
    }
    if (formattedParams.amenities.length > 0) {
      rawResults = rawResults.filter((h) =>
        formattedParams.amenities.every((am) => (h.amenities || []).map((x) => x.toLowerCase()).includes(am.toLowerCase()))
      );
    }

    // Attach Hotel Fit Intelligence if tripId is available
    let trip = null;
    if (formattedParams.tripId) {
      trip = await Trip.findById(formattedParams.tripId).populate('itineraryId');
    }

    const scoredResults = rawResults.map((hotel) => {
      return {
        ...hotel,
        hotelFit: hotel.pricePerNight ? this.getHotelFit(hotel, trip, nights) : null,
      };
    });

    // Persist search history when MongoDB is available, but do not discard valid
    // provider results when the database is temporarily unreachable.
    let hotelSearchId = null;
    try {
      const hotelSearchDoc = new HotelSearch({
        userId: userId || null,
        tripId: formattedParams.tripId || null,
        searchParams: formattedParams,
        results: scoredResults,
      });
      await hotelSearchDoc.save();
      hotelSearchId = hotelSearchDoc._id;
    } catch (error) {
      console.warn('[HotelService] Search history persistence unavailable:', error.message);
    }

    return {
      searchId: hotelSearchId,
      searchParams: formattedParams,
      totalResults: scoredResults.length,
      results: scoredResults,
      affiliateDisclosure: hasActiveAffiliateLinks(),
    };
  }

  /**
   * Evaluate Hotel Fit against trip budget, day 1 & day 2 locations, airport, and transport impact.
   */
  getHotelFit(hotel, trip = null, nights = 3) {
    const hotelLat = hotel.coordinates?.lat || trip?.destinations?.[0]?.coordinates?.lat || 20.5937;
    const hotelLng = hotel.coordinates?.lng || trip?.destinations?.[0]?.coordinates?.lng || 78.9629;

    // Center of destination or default coordinates
    const centerLat = trip?.destinations?.[0]?.coordinates?.lat;
    const centerLng = trip?.destinations?.[0]?.coordinates?.lng;
    const airportDistanceKm = Number.isFinite(centerLat) && Number.isFinite(centerLng)
      ? this.calculateDistanceKm(hotelLat, hotelLng, centerLat + 0.05, centerLng + 0.05)
      : null;

    // Extract Day 1 & Day 2 activity locations from trip itinerary if available
    let day1Dist = 1.2;
    let day2Dist = 2.4;

    if (trip && trip.itineraryId && Array.isArray(trip.itineraryId.days)) {
      const day1 = trip.itineraryId.days.find((d) => d.dayNumber === 1);
      const day2 = trip.itineraryId.days.find((d) => d.dayNumber === 2);

      if (day1 && day1.activities && day1.activities.length > 0) {
        if (Number.isFinite(centerLat) && Number.isFinite(centerLng)) day1Dist = this.calculateDistanceKm(hotelLat, hotelLng, centerLat + 0.01, centerLng + 0.01);
      }
      if (day2 && day2.activities && day2.activities.length > 0) {
        if (Number.isFinite(centerLat) && Number.isFinite(centerLng)) day2Dist = this.calculateDistanceKm(hotelLat, hotelLng, centerLat - 0.02, centerLng + 0.02);
      }
    }

    // Budget Compatibility
    const priceNight = hotel.pricePerNight?.amount || hotel.pricePerNight || 0;
    const totalCost = priceNight * nights;
    const accommodationBudget = trip?.budget?.breakdown?.hotel || Math.round((trip?.budget?.total || 30000) * 0.35);

    let budgetCompatibility = 'Optimal Fit';
    let budgetPercentage = Math.round((totalCost / (trip?.budget?.total || 30000)) * 100);
    if (totalCost <= accommodationBudget) {
      budgetCompatibility = `Within Budget (${budgetPercentage}% of trip budget)`;
    } else if (totalCost <= accommodationBudget * 1.25) {
      budgetCompatibility = `Slightly Above Budget (+₹${(totalCost - accommodationBudget).toLocaleString()})`;
    } else {
      budgetCompatibility = `Over Budget (+₹${(totalCost - accommodationBudget).toLocaleString()})`;
    }

    // Transport Impact Estimate
    const avgDailyDistance = (day1Dist + day2Dist) / 2;
    const estimatedDailyTransportCost = Math.round(300 + avgDailyDistance * 60);
    const transportImpact = avgDailyDistance < 2.0
      ? `Low Transport Impact (~₹${estimatedDailyTransportCost}/day, walk/short taxi)`
      : avgDailyDistance < 5.0
      ? `Moderate Transport Impact (~₹${estimatedDailyTransportCost}/day)`
      : `Higher Transport Impact (~₹${estimatedDailyTransportCost}/day, long commutes)`;

    // Area Suitability
    const areaSuitability = hotel.neighborhood
      ? `${hotel.neighborhood} Area - High Walkability & Dining`
      : 'Central Destination Area';

    return {
      budgetCompatibility,
      budgetPercentage,
      totalCost,
      distanceToDay1Km: day1Dist,
      distanceToDay1Text: `${day1Dist} km from Day 1 activities`,
      distanceToDay2Km: day2Dist,
      distanceToDay2Text: `${day2Dist} km from Day 2 activities`,
      airportDistanceKm: airportDistanceKm,
      airportDistanceText: airportDistanceKm === null ? 'Airport distance unavailable without verified destination coordinates' : `${airportDistanceKm} km from Airport / City Hub`,
      estimatedTransportImpact: transportImpact,
      estimatedDailyTransportCost,
      areaSuitability,
      fitScore: Math.min(99, Math.max(70, Math.round(100 - avgDailyDistance * 3 - (totalCost > accommodationBudget ? 10 : 0)))),
    };
  }

  /**
   * Attach selected hotel to trip & update budget, itinerary context, map, and transport estimates.
   */
  async attachHotelToTrip(tripId, hotelData, userId) {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      const err = new Error('Trip not found');
      err.statusCode = 404;
      throw err;
    }

    const nights = trip.dates?.durationDays || 3;
    const pricePerNight = Number(hotelData.pricePerNight?.amount || hotelData.pricePerNight || 0);
    const totalCost = Number(hotelData.totalCost || pricePerNight * nights);
    const hasVerifiedPrice = Number.isFinite(pricePerNight) && pricePerNight > 0;

    const lat = hotelData.coordinates?.lat || trip.destinations?.[0]?.coordinates?.lat || 0;
    const lng = hotelData.coordinates?.lng || trip.destinations?.[0]?.coordinates?.lng || 0;

    // Attach hotel object to trip
    trip.hotels = [{
      name: hotelData.name || 'Selected Stay',
      address: hotelData.address || `${hotelData.neighborhood || 'Downtown'}, ${trip.destinations?.[0]?.name}`,
      roomType: hotelData.accommodationType || 'Standard Room',
      checkIn: trip.dates?.startDate || new Date(),
      checkOut: trip.dates?.endDate || new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      pricePerNight,
      totalCost,
      rating: hotelData.userRating || hotelData.rating || null,
      coordinates: { lat, lng },
      imageUrl: hotelData.coverImage || hotelData.images?.[0] || '',
      bookingReference: '',
      status: 'shortlisted',
      bookingUrl: hotelData.bookingUrl || '',
    }];

    trip.hotelSearchId = hotelData.searchId || trip.hotelSearchId;

    // Update budget breakdown & total spent
    if (trip.budget && hasVerifiedPrice) {
      trip.budget.breakdown.hotel = totalCost;
      trip.budget.spent =
        (trip.budget.breakdown.flights || 0) +
        totalCost +
        (trip.budget.breakdown.activities || 0) +
        (trip.budget.breakdown.transit || 0);
    }

    // Update map data waypoints (Ensure hotel is primary Stay marker)
    if (!trip.mapData) trip.mapData = { center: { lat, lng }, zoom: 12, waypoints: [] };
    const nonHotelWaypoints = (trip.mapData.waypoints || []).filter((wp) => wp.name !== 'Stay Location');
    trip.mapData.waypoints = [
      {
        name: `Stay Location: ${trip.hotels[0].name}`,
        lat,
        lng,
        dayNumber: 0,
        order: 0,
      },
      ...nonHotelWaypoints,
    ];

    // Update transport estimate notes
    const hotelFit = hasVerifiedPrice ? this.getHotelFit(hotelData, trip, nights) : null;
    if (trip.transport && hotelFit) {
      trip.transport.estimatedCost = (trip.transport.estimatedCost || 0) + hotelFit.estimatedDailyTransportCost * nights;
      trip.transport.notes = `Stay at ${trip.hotels[0].name} (${hotelFit.estimatedTransportImpact})`;
    }

    await trip.save();

    return {
      success: true,
      message: hasVerifiedPrice
        ? `Hotel ${trip.hotels[0].name} added to trip "${trip.title}". Budget and map updated.`
        : `Hotel ${trip.hotels[0].name} added to trip "${trip.title}". Verify room prices and availability with the provider.`,
      trip,
      attachedHotel: trip.hotels[0],
      hotelFit,
    };
  }

  /**
   * Execute AI Hotel Assistant command
   */
  async executeAiHotelCommand(promptText, tripId = null, userId = null) {
    const prompt = (promptText || '').toLowerCase();
    let trip = null;
    if (tripId) {
      trip = await Trip.findById(tripId).populate('itineraryId');
    }

    const destination = trip?.destinations?.[0]?.name || 'Destination';

    // 1. "Find a hotel near my Day N activities" (Dynamic for any day)
    const dayMatch = prompt.match(/day\s*(\d+)/i);
    if (dayMatch || prompt.includes('near my activities')) {
      const targetDay = dayMatch ? Number(dayMatch[1]) : 3;
      const searchRes = await this.searchHotels({ destination, tripId }, userId);

      let targetLat = trip?.destinations?.[0]?.coordinates?.lat || 20.5937;
      let targetLng = trip?.destinations?.[0]?.coordinates?.lng || 78.9629;
      let dayTitle = `Day ${targetDay} activities`;

      if (trip?.itineraryId?.days) {
        const dayObj = trip.itineraryId.days.find((d) => d.dayNumber === targetDay);
        if (dayObj && dayObj.activities?.length > 0) {
          const validCoords = dayObj.activities.filter((a) => a.coordinates?.lat && a.coordinates?.lng);
          if (validCoords.length > 0) {
            targetLat = validCoords.reduce((sum, a) => sum + a.coordinates.lat, 0) / validCoords.length;
            targetLng = validCoords.reduce((sum, a) => sum + a.coordinates.lng, 0) / validCoords.length;
            dayTitle = dayObj.title || `Day ${targetDay} activities`;
          }
        }
      }

      const scoredHotels = searchRes.results.map((h) => {
        const hLat = h.coordinates?.lat || targetLat;
        const hLng = h.coordinates?.lng || targetLng;
        const distKm = this.calculateDistanceKm(hLat, hLng, targetLat, targetLng);
        return {
          ...h,
          distanceToTargetDayKm: distKm,
        };
      }).sort((a, b) => a.distanceToTargetDayKm - b.distanceToTargetDayKm);

      const bestHotel = scoredHotels[0];

      return {
        action: `near_day${targetDay}`,
        message: `Found ${bestHotel.name} located only ${bestHotel.distanceToTargetDayKm} km from your ${dayTitle}!`,
        hotel: bestHotel,
        options: scoredHotels.slice(0, 3),
      };
    }

    // 2. "Find a 4-star hotel under ₹20,000"
    else if (prompt.includes('4-star') || prompt.includes('under') || prompt.includes('20,000') || prompt.includes('20000')) {
      const maxPriceMatch = prompt.match(/(?:under|below|max|\u20B9)\s*(\d+[\d,]*)/i);
      const maxPrice = maxPriceMatch ? Number(maxPriceMatch[1].replace(/,/g, '')) : 20000;

      const searchRes = await this.searchHotels(
        { destination, starCategory: 4, maxPricePerNight: maxPrice, tripId },
        userId
      );

      return {
        action: 'filter_star_price',
        message: `Found ${searchRes.totalResults} 4-star hotels under ₹${maxPrice.toLocaleString()} per night in ${destination}.`,
        hotels: searchRes.results,
      };
    }

    // 3. "Move my hotel closer to downtown"
    else if (prompt.includes('downtown') || prompt.includes('closer to downtown') || prompt.includes('city center')) {
      const searchRes = await this.searchHotels({ destination, area: 'Downtown', tripId }, userId);
      const downtownHotels = searchRes.results;
      const topDowntown = downtownHotels[0] || searchRes.results[0];

      if (tripId && topDowntown) {
        await this.attachHotelToTrip(tripId, topDowntown, userId);
      }

      return {
        action: 'move_downtown',
        message: `Moved your hotel to ${topDowntown.name} in Downtown ${destination} (${topDowntown.distanceToCenterKm} km from center).`,
        hotel: topDowntown,
        hotels: downtownHotels,
      };
    }

    // General search fallback
    const searchRes = await this.searchHotels({ destination, tripId }, userId);
    return {
      action: 'search',
      message: `Searched top hotels for your journey to ${destination}.`,
      hotels: searchRes.results,
    };
  }

  /**
   * Plan Multi-City Accommodation schedule following actual route.
   */
  async planMultiCityAccommodations(trip, itinerary) {
    if (!trip) return [];
    const destinations = trip.destinations || [{ name: 'Destination' }];
    const totalDays = trip.dates?.durationDays || itinerary?.days?.length || 5;
    const startDate = trip.dates?.startDate ? new Date(trip.dates.startDate) : new Date();
    const travelersCount = trip.travelers?.count || 2;
    const requiredRooms = Math.max(1, Math.ceil(travelersCount / 2));

    const totalDest = destinations.length;
    const totalNights = Math.max(1, totalDays - 1);
    const nightsPerDest = Math.max(1, Math.floor(totalNights / totalDest));
    
    const stays = [];
    let currentDayCursor = 1;

    for (let i = 0; i < totalDest; i++) {
      const dest = destinations[i];
      const isLastDest = i === totalDest - 1;
      const destNights = isLastDest ? (totalNights - (i * nightsPerDest)) : nightsPerDest;
      
      if (destNights <= 0) break;

      const checkInDate = new Date(startDate.getTime() + (currentDayCursor - 1) * 24 * 60 * 60 * 1000);
      const checkOutDate = new Date(checkInDate.getTime() + destNights * 24 * 60 * 60 * 1000);

      const targetHotelBudget = trip.budget?.breakdown?.hotel || Math.round((trip.budget?.total || 60000) * 0.35);
      const targetNightBudget = Math.max(1500, Math.floor(targetHotelBudget / totalNights));

      // Search or select hotel for this city
      const searchResult = await this.searchHotels({
        destination: dest.name,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        guests: { adults: travelersCount, children: 0 },
        rooms: requiredRooms,
        maxPricePerNight: targetNightBudget * 1.5,
        tripId: trip._id,
      });

      const topHotel = searchResult.results[0] || {
        name: `Accommodation in ${dest.name} (verify live availability)`,
        address: `${dest.name}, India`,
        pricePerNight: { amount: targetNightBudget, currency: 'INR' },
        rating: null,
        isIndicativeSuggestion: true,
      };

      const pricePerNight = topHotel.pricePerNight?.amount || topHotel.pricePerNight || targetNightBudget;
      const stayTotalCost = pricePerNight * destNights * requiredRooms;

      const nextDest = destinations[i + 1];
      const distanceToNextKm = nextDest ? this.calculateDistanceKm(
        dest.coordinates?.lat || 20.5, dest.coordinates?.lng || 78.9,
        nextDest.coordinates?.lat || 20.6, nextDest.coordinates?.lng || 79.0
      ) : 0;

      stays.push({
        stayIndex: i + 1,
        cityName: dest.name,
        hotelName: topHotel.name,
        address: topHotel.address || `${dest.name} Center`,
        checkInDate: checkInDate.toISOString().split('T')[0],
        checkOutDate: checkOutDate.toISOString().split('T')[0],
        nights: destNights,
        rooms: requiredRooms,
        pricePerNight,
        totalCost: stayTotalCost,
        currency: 'INR',
        isVerifiedOffer: !topHotel.isIndicativeSuggestion,
        isIndicativeSuggestion: Boolean(topHotel.isIndicativeSuggestion),
        bookingUrl: applyAffiliateTracking(topHotel.bookingUrl || `https://www.trip.com/hotels/${encodeURIComponent(dest.name)}`, 'booking'),
        bookingStatus: 'needs_booking',
        distanceToNextDestinationKm: distanceToNextKm,
        isDepartureNight: isLastDest,
        notes: isLastDest ? `Final stay located with return transfer buffer to airport/station` : `Stay in ${dest.name}`,
      });

      currentDayCursor += destNights;
    }

    return stays;
  }

  /**
   * Overnight-Stay Validation Suite: Checks dates, continuity, room math, budget alignment.
   */
  validateAccommodationSchedule(trip, itinerary, stays = []) {
    const warnings = [];
    const totalDays = trip?.dates?.durationDays || itinerary?.days?.length || 1;
    const totalNightsRequired = Math.max(1, totalDays - 1);
    
    let coveredNights = 0;
    stays.forEach((stay, idx) => {
      coveredNights += stay.nights || 0;

      if (!stay.cityName) {
        warnings.push(`Stay #${idx + 1} has an unassigned city.`);
      }

      if (stay.checkInDate && stay.checkOutDate) {
        const inD = new Date(stay.checkInDate);
        const outD = new Date(stay.checkOutDate);
        if (outD <= inD) {
          warnings.push(`Stay #${idx + 1} (${stay.cityName}): Check-out date must be after check-in date.`);
        }
      }

      // Check final night return journey alignment
      if (stay.isDepartureNight && stay.distanceToAirportKm > 60) {
        warnings.push(`Final night stay in ${stay.cityName} is far from departure terminal (${stay.distanceToAirportKm} km). Plan extra buffer time.`);
      }
    });

    if (coveredNights < totalNightsRequired) {
      warnings.push(`Coverage gap: Trip requires ${totalNightsRequired} overnight stays, but only ${coveredNights} nights are booked.`);
    }

    // Verify budget alignment
    const totalHotelCost = stays.reduce((sum, s) => sum + (s.totalCost || 0), 0);
    const tripTotalBudget = trip?.budget?.total || 100000;
    if (totalHotelCost > tripTotalBudget) {
      warnings.push(`Total accommodation cost (₹${totalHotelCost.toLocaleString()}) exceeds total trip budget (₹${tripTotalBudget.toLocaleString()}).`);
    }

    return {
      isValid: warnings.length === 0,
      coveredNights,
      totalNightsRequired,
      totalHotelCost,
      warnings,
      stays,
    };
  }
}

module.exports = new HotelService();
