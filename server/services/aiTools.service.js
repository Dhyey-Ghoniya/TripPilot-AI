const destinationResolver = require('./destinationResolver.service');
const indiaResearch = require('./indiaResearch.service');
const restaurantService = require('./restaurant.service');
const transportService = require('./transport.service');
const flightService = require('./flight.service');
const hotelService = require('./hotel.service');
const activityService = require('./activity.service');
const weatherService = require('./weather.service');
const mapService = require('./map.service');
const financeService = require('./finance.service');
const imageService = require('./image.service');
const Trip = require('../models/Trip');
const Itinerary = require('../models/Itinerary');

function haversineKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return 2.5;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLonOrLng(dLng) / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function dLonOrLng(v) {
  return v;
}

function chooseLocalTransportMode(distanceKm, destType = 'CITY') {
  if (distanceKm <= 1.2) return { mode: 'Walking', speedKmH: 4.5 };
  if (distanceKm <= 8) {
    if (destType === 'BEACH' || destType === 'ISLAND') return { mode: 'Rental Scooter / Auto', speedKmH: 25 };
    return { mode: 'Auto-Rickshaw / Cab', speedKmH: 24 };
  }
  return { mode: 'Private Cab / Taxi', speedKmH: 34 };
}

/**
 * Partition discovered Indian attractions into N geographically contiguous clusters
 * using bearing angle around the destination centroid + distance grouping.
 */
function clusterAttractionsByGeography(attractions = [], centerLat, centerLng, numDays, interests = []) {
  if (!attractions.length || numDays <= 0) return Array.from({ length: numDays }, () => []);

  const interestSet = new Set((interests || []).map((i) => String(i).toLowerCase()));

  // Score and cap to best ~ (numDays * 3) attractions with diverse categories
  const ranked = attractions
    .map((a) => {
      const catMatch = interestSet.has(String(a.category || '').toLowerCase()) ? 25 : 0;
      return { ...a, rankScore: (a.score || 40) + catMatch };
    })
    .sort((a, b) => b.rankScore - a.rankScore);

  const desiredTotal = Math.min(ranked.length, Math.max(numDays * 3, 6));
  const pool = ranked.slice(0, desiredTotal);

  // Sort spatially by bearing angle from destination centroid (groups North/East/South/West together cleanly)
  const spatiallySorted = pool
    .map((spot) => {
      const sLat = spot.coordinates?.lat ?? centerLat;
      const sLng = spot.coordinates?.lng ?? centerLng;
      const angle = Math.atan2(sLng - centerLng, sLat - centerLat);
      return { ...spot, _angle: angle };
    })
    .sort((a, b) => a._angle - b._angle);

  const clusters = Array.from({ length: numDays }, () => []);
  const perDay = Math.ceil(spatiallySorted.length / numDays);

  spatiallySorted.forEach((spot, index) => {
    const bucketIdx = Math.min(numDays - 1, Math.floor(index / Math.max(1, perDay)));
    clusters[bucketIdx].push(spot);
  });

  // Order within each day by nearest-neighbor starting from most morning-suited attraction
  return clusters.map((daySpots) => {
    if (daySpots.length <= 1) return daySpots;
    const slotOrder = { morning: 0, afternoon: 1, evening: 2 };
    const sortedStart = [...daySpots].sort(
      (a, b) => (slotOrder[a.bestTimeOfDay] ?? 1) - (slotOrder[b.bestTimeOfDay] ?? 1)
    );
    const ordered = [sortedStart[0]];
    const remaining = sortedStart.slice(1);
    while (remaining.length > 0) {
      const last = ordered[ordered.length - 1];
      let nearestIdx = 0;
      let nearestDist = Infinity;
      remaining.forEach((cand, i) => {
        const d = haversineKm(
          last.coordinates?.lat,
          last.coordinates?.lng,
          cand.coordinates?.lat,
          cand.coordinates?.lng
        );
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = i;
        }
      });
      ordered.push(remaining.splice(nearestIdx, 1)[0]);
    }
    return ordered;
  });
}

class AiToolsService {
  async searchDestination(query) {
    const context = await destinationResolver.resolveDestination(query);
    return {
      success: Boolean(context?.isResolved),
      tool: 'searchDestination',
      source: context?.provenance?.source || 'DYNAMIC_INDIA_GEOCODER',
      data: context,
    };
  }

  async searchFlights(searchParams = {}, userId = null) {
    const results = await flightService.searchFlights(searchParams, userId);
    return {
      success: true,
      tool: 'searchFlights',
      source: 'PARTNER_HANDOFF',
      data: results,
    };
  }

  async searchHotels(searchParams = {}, userId = null) {
    const results = await hotelService.searchHotels(searchParams, userId);
    return {
      success: true,
      tool: 'searchHotels',
      source: 'PROVIDER',
      data: results,
    };
  }

  async searchRestaurants(searchParams = {}) {
    const results = await restaurantService.searchRestaurants(searchParams);
    return {
      success: true,
      tool: 'searchRestaurants',
      source: 'OPENSTREETMAP_OR_GOOGLE_PLACES',
      data: results,
    };
  }

  async searchActivities(searchParams = {}) {
    const results = await activityService.searchActivities(searchParams);
    return {
      success: true,
      tool: 'searchActivities',
      source: 'DYNAMIC_RESEARCH',
      data: results,
    };
  }

  async getWeather(destination, durationDays = 5, startDate = new Date()) {
    const forecast = await weatherService.getWeatherForecast(destination, startDate, null, durationDays);
    return {
      success: true,
      tool: 'getWeather',
      source: 'PROVIDER',
      data: forecast,
    };
  }

  async calculateRoute(origin, destination, waypoints = []) {
    const route = await mapService.calculateRoute(origin, destination, waypoints);
    return {
      success: true,
      tool: 'calculateRoute',
      source: 'API',
      data: route,
    };
  }

  /**
   * India-only INR Budget Estimator distinguishing estimated ranges cleanly.
   */
  async estimateBudget({
    destinationContext,
    transportPlan = null,
    durationDays = 5,
    travelersCount = 2,
    totalBudget = null,
  }) {
    const isBudgetTight = totalBudget && totalBudget / (durationDays * travelersCount) < 2500;
    const baseDailyPerPerson = isBudgetTight ? 1900 : 3400;
    const defaultTotal =
      (transportPlan?.estimatedIntercityCostInr || travelersCount * 4500) +
      baseDailyPerPerson * durationDays * travelersCount;

    const estimatedTotal = totalBudget ? Math.round(totalBudget) : Math.round(defaultTotal);

    const intercityCost = transportPlan?.estimatedIntercityCostInr
      ? Math.min(Math.round(estimatedTotal * 0.35), transportPlan.estimatedIntercityCostInr)
      : Math.round(estimatedTotal * 0.25);

    const remaining = Math.max(1000, estimatedTotal - intercityCost);
    const hotel = Math.round(remaining * 0.44);
    const food = Math.round(remaining * 0.24);
    const activities = Math.round(remaining * 0.16);
    const transit = Math.round(remaining * 0.11);
    const misc = Math.max(0, estimatedTotal - (intercityCost + hotel + food + activities + transit));

    return {
      success: true,
      tool: 'estimateBudget',
      source: 'INR_BUDGET_ESTIMATE',
      data: {
        total: estimatedTotal,
        currency: 'INR',
        spent: 0,
        perPerson: Math.round(estimatedTotal / Math.max(1, travelersCount)),
        breakdown: {
          flights: intercityCost,
          hotel,
          activities,
          food,
          transit,
          misc,
        },
        isEstimate: true,
        budgetTier: isBudgetTight ? 'Value / Budget India' : 'Balanced India',
      },
    };
  }

  /**
   * Build a geographically optimized, location-agnostic multi-day Indian itinerary
   * backed by dynamically discovered attractions, verified photos, and nearby restaurants.
   */
  async createItinerary(tripId, destinationContext, durationDays = 5, options = {}) {
    const trip = await Trip.findById(tripId);
    const destName = destinationContext?.name || trip?.destinations?.[0]?.name || 'India Destination';
    const stateName = destinationContext?.state || trip?.destinations?.[0]?.state || '';
    const originName = trip?.origin?.name || trip?.origin?.city || options.origin || 'Ahmedabad';
    const destLat = Number(destinationContext?.latitude ?? trip?.destinations?.[0]?.coordinates?.lat ?? 20.5937);
    const destLng = Number(destinationContext?.longitude ?? trip?.destinations?.[0]?.coordinates?.lng ?? 78.9629);
    const destType = destinationContext?.destinationType || trip?.destinations?.[0]?.destinationType || 'CITY';
    const startDate = trip?.dates?.startDate ? new Date(trip.dates.startDate) : new Date(Date.now() + 7 * 86400000);
    const travelersCount = trip?.travelers?.count || 2;
    const totalBudget = trip?.budget?.total || null;
    const isBudgetTight = Boolean(totalBudget && totalBudget / (durationDays * travelersCount) < 2800);
    const isDifferentCity = originName.toLowerCase().trim() !== destName.toLowerCase().trim();

    // Ensure rich dynamic attractions exist (research if missing)
    let attractionsPool = Array.isArray(destinationContext?.attractionsDetailed) && destinationContext.attractionsDetailed.length > 0
      ? destinationContext.attractionsDetailed
      : [];

    if (attractionsPool.length === 0) {
      const researched = await indiaResearch.researchIndianDestination({
        name: destName,
        state: stateName,
        latitude: destLat,
        longitude: destLng,
        destinationType: destType,
      });
      attractionsPool = researched.attractions || [];
    }

    // Build spatial clusters across the itinerary days
    const clusters = clusterAttractionsByGeography(
      attractionsPool,
      destLat,
      destLng,
      durationDays,
      trip?.interests || []
    );

    const transportPlan = options.transportPlan || trip?.transportPlan || null;
    const primaryTransportMode = transportPlan?.recommendedMode || (isBudgetTight ? 'Train / Bus' : 'Flight / Express Train');

    // Fetch real restaurants near the destination centroid once, plus near distinct day clusters
    const centerRestRes = await restaurantService.searchRestaurants({
      destination: destName,
      lat: destLat,
      lng: destLng,
      vegetarian: Boolean(options.vegetarian),
      budgetTier: isBudgetTight ? 'budget' : 'moderate',
      maxDistanceKm: 18,
      limit: 12,
    });
    const destinationRestaurants = centerRestRes.results || [];

    const days = [];
    for (let d = 1; d <= durationDays; d++) {
      const dayDate = new Date(startDate.getTime() + (d - 1) * 86400000);
      const daySpots = clusters[d - 1] || [];

      const clusterCenter = daySpots.length > 0
        ? {
            lat: daySpots.reduce((s, a) => s + (a.coordinates?.lat || destLat), 0) / daySpots.length,
            lng: daySpots.reduce((s, a) => s + (a.coordinates?.lng || destLng), 0) / daySpots.length,
          }
        : { lat: destLat, lng: destLng };

      // Match closest restaurants to THIS day's cluster coordinates!
      const dayRestaurants = destinationRestaurants
        .map((r) => ({
          ...r,
          distanceKm: r.coordinates?.lat
            ? haversineKm(clusterCenter.lat, clusterCenter.lng, r.coordinates.lat, r.coordinates.lng)
            : r.distanceKm,
        }))
        .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
        .slice(0, 3);

      const zoneNames = [...new Set(daySpots.map((s) => String(s.location || '').split(',')[0].trim()).filter(Boolean))];
      const areaFocus = zoneNames.slice(0, 2).join(' & ') || destName;

      let dayTitle = '';
      let dayTheme = '';
      if (d === 1 && isDifferentCity) {
        dayTitle = `Arrival from ${originName} & ${areaFocus} Exploration`;
        dayTheme = `Arrival & ${areaFocus}`;
      } else if (d === durationDays && isDifferentCity) {
        dayTitle = `${areaFocus} Morning Highlights & Return to ${originName}`;
        dayTheme = `Final Exploration & Departure`;
      } else if (daySpots.length > 0) {
        const categories = [...new Set(daySpots.map((s) => s.category))];
        dayTheme = `${categories.slice(0, 2).join(' & ')} (${areaFocus})`;
        dayTitle = `${areaFocus}: ${daySpots.slice(0, 2).map((s) => s.name).join(' & ')}`;
      } else {
        dayTheme = `Local Exploration around ${destName}`;
        dayTitle = `Explore ${destName}${stateName ? `, ${stateName}` : ''}`;
      }

      const activities = [];

      // Day 1 Outbound Transit + Check-in
      if (d === 1 && isDifferentCity) {
        const intercityPerPerson = transportPlan?.intercityOptions?.find((o) => o.mode === primaryTransportMode)?.estimatedCostPerPersonInr
          || Math.round((transportPlan?.estimatedIntercityCostInr || 4500) / Math.max(1, travelersCount));
        activities.push({
          time: 'Morning',
          timeSlot: 'morning',
          activity: `${primaryTransportMode} from ${originName} to ${destName}`,
          category: 'Transport',
          description: `Intercity journey from ${originName} to ${destName}${transportPlan?.roadDistanceKm ? ` (~${transportPlan.roadDistanceKm} km route)` : ''}. Check live schedules and fares with provider.`,
          location: `${originName} to ${destName}`,
          coordinates: { lat: destLat, lng: destLng },
          durationMinutes: Math.round((transportPlan?.intercityOptions?.[0]?.estimatedDurationHours || 3) * 60),
          openingHours: 'Check provider timetable',
          estimatedCost: Math.round(intercityPerPerson * 0.5),
          isPriceEstimate: true,
          distanceToNextKm: 3.5,
          transportModeToNext: 'Taxi / Auto-Rickshaw',
          transportDurationMinutes: 20,
          mapUrl: transportPlan?.mapsRouteUrl || `https://www.google.com/maps/dir/${encodeURIComponent(originName)}/${encodeURIComponent(`${destName}, India`)}`,
          notes: `Estimated outbound fare per person for budgeting; verify exact availability on IRCTC / Google Flights / RedBus.`,
          imageUrl: '',
        });

        activities.push({
          time: '01:00 PM',
          timeSlot: 'afternoon',
          activity: `Hotel Check-in & Local Lunch around ${areaFocus}`,
          category: 'Accommodation',
          description: `Check into your stay in ${destName}, freshen up, and enjoy regional cuisine nearby.`,
          location: areaFocus,
          coordinates: { lat: clusterCenter.lat, lng: clusterCenter.lng },
          durationMinutes: 90,
          openingHours: 'Standard Indian check-in ~12:00 PM - 02:00 PM',
          estimatedCost: isBudgetTight ? 350 : 650,
          isPriceEstimate: true,
          distanceToNextKm: daySpots[0] ? haversineKm(clusterCenter.lat, clusterCenter.lng, daySpots[0].coordinates?.lat, daySpots[0].coordinates?.lng) : 2.0,
          transportModeToNext: chooseLocalTransportMode(2.0, destType).mode,
          transportDurationMinutes: 15,
          mapUrl: `https://www.openstreetmap.org/?mlat=${clusterCenter.lat}&mlon=${clusterCenter.lng}#map=15/${clusterCenter.lat}/${clusterCenter.lng}`,
          notes: dayRestaurants[0] ? `Nearby lunch option: ${dayRestaurants[0].name}` : 'Select from recommended stays and nearby restaurants.',
          imageUrl: '',
        });

        // Add up to 2 afternoon/evening spots near check-in for Day 1
        daySpots.slice(0, 2).forEach((spot, idx) => {
          const nextSpot = daySpots[idx + 1];
          const distKm = nextSpot
            ? haversineKm(spot.coordinates?.lat, spot.coordinates?.lng, nextSpot.coordinates?.lat, nextSpot.coordinates?.lng)
            : 2.0;
          const transit = chooseLocalTransportMode(distKm, destType);
          activities.push({
            time: idx === 0 ? '03:30 PM' : '06:00 PM',
            timeSlot: idx === 0 ? 'afternoon' : 'evening',
            activity: spot.name,
            category: spot.category || 'Sightseeing',
            description: spot.description || '',
            location: spot.location || destName,
            coordinates: spot.coordinates,
            durationMinutes: spot.durationMinutes || 110,
            openingHours: spot.openingHours || '',
            estimatedCost: isBudgetTight ? 150 : 300,
            isPriceEstimate: true,
            distanceToNextKm: distKm,
            transportModeToNext: transit.mode,
            transportDurationMinutes: Math.max(5, Math.round((distKm / transit.speedKmH) * 60)),
            mapUrl: spot.mapUrl || '',
            notes: `${spot.category} exploration in ${spot.location}`,
            imageUrl: spot.imageUrl || '',
            imageSourceUrl: spot.imageSourceUrl || '',
            imageAttribution: spot.imageAttribution || '',
            imageLicenseName: spot.imageLicenseName || '',
            imageLicenseUrl: spot.imageLicenseUrl || '',
          });
        });
      }
      // Final Day Return Transit + Final Morning Exploration
      else if (d === durationDays && isDifferentCity) {
        const morningSpot = daySpots[0];
        if (morningSpot) {
          const transit = chooseLocalTransportMode(4, destType);
          activities.push({
            time: '08:30 AM',
            timeSlot: 'morning',
            activity: morningSpot.name,
            category: morningSpot.category || 'Sightseeing',
            description: morningSpot.description || '',
            location: morningSpot.location || destName,
            coordinates: morningSpot.coordinates,
            durationMinutes: morningSpot.durationMinutes || 90,
            openingHours: morningSpot.openingHours || '',
            estimatedCost: isBudgetTight ? 100 : 250,
            isPriceEstimate: true,
            distanceToNextKm: 4.0,
            transportModeToNext: transit.mode,
            transportDurationMinutes: 20,
            mapUrl: morningSpot.mapUrl || '',
            notes: `Morning visit before hotel checkout.`,
            imageUrl: morningSpot.imageUrl || '',
            imageSourceUrl: morningSpot.imageSourceUrl || '',
            imageAttribution: morningSpot.imageAttribution || '',
            imageLicenseName: morningSpot.imageLicenseName || '',
            imageLicenseUrl: morningSpot.imageLicenseUrl || '',
          });
        }

        activities.push({
          time: '11:30 AM',
          timeSlot: 'afternoon',
          activity: `Hotel Check-out & Local Bazaar Visit in ${destName}`,
          category: 'Markets & Local Life',
          description: `Check out (standard ~11:00 AM), pick up regional handicrafts/snacks, and head toward your departure terminal.`,
          location: destName,
          coordinates: { lat: destLat, lng: destLng },
          durationMinutes: 120,
          openingHours: 'Check hotel checkout timing',
          estimatedCost: isBudgetTight ? 400 : 800,
          isPriceEstimate: true,
          distanceToNextKm: 12.0,
          transportModeToNext: 'Taxi / Cab',
          transportDurationMinutes: 35,
          mapUrl: `https://www.openstreetmap.org/?mlat=${destLat}&mlon=${destLng}#map=14/${destLat}/${destLng}`,
          notes: 'Allow adequate travel buffer for railway station / airport / highway.',
          imageUrl: '',
        });

        const intercityPerPerson = transportPlan?.intercityOptions?.find((o) => o.mode === primaryTransportMode)?.estimatedCostPerPersonInr
          || Math.round((transportPlan?.estimatedIntercityCostInr || 4500) / Math.max(1, travelersCount));
        activities.push({
          time: 'Evening',
          timeSlot: 'evening',
          activity: `Return ${primaryTransportMode} from ${destName} to ${originName}`,
          category: 'Transport',
          description: `Return journey back to ${originName}. Verify exact departure schedule and platform/terminal with your provider.`,
          location: `${destName} to ${originName}`,
          coordinates: { lat: destLat, lng: destLng },
          durationMinutes: Math.round((transportPlan?.intercityOptions?.[0]?.estimatedDurationHours || 3) * 60),
          openingHours: 'Check provider timetable',
          estimatedCost: Math.round(intercityPerPerson * 0.5),
          isPriceEstimate: true,
          distanceToNextKm: 0,
          transportModeToNext: 'Arrival',
          transportDurationMinutes: 0,
          mapUrl: transportPlan?.mapsRouteUrl || '',
          notes: 'Estimated return fare allowance for budgeting.',
          imageUrl: '',
        });
      }
      // Full Sightseeing Days (Geographically clustered, real distances, lunch/dinner guidance)
      else {
        const slotLabels = [
          { time: '09:00 AM', timeSlot: 'morning' },
          { time: '02:00 PM', timeSlot: 'afternoon' },
          { time: '05:15 PM', timeSlot: 'evening' },
        ];

        if (daySpots.length === 0) {
          // Remote destination with fewer OSM/Wiki nodes: transparent slow exploration day rather than invented landmarks
          activities.push({
            time: '09:30 AM',
            timeSlot: 'morning',
            activity: `Scenic Walk & Local Village Exploration in ${destName}`,
            category: 'Nature & Local Life',
            description: `Slow-paced exploration around ${destName}${stateName ? `, ${stateName}` : ''}. Speak with local hosts for unmapped trails and seasonal viewpoints.`,
            location: destName,
            coordinates: { lat: destLat, lng: destLng },
            durationMinutes: 180,
            openingHours: 'Daylight hours',
            estimatedCost: isBudgetTight ? 200 : 400,
            isPriceEstimate: true,
            distanceToNextKm: 2.5,
            transportModeToNext: 'Walking / Local Taxi',
            transportDurationMinutes: 15,
            mapUrl: `https://www.openstreetmap.org/?mlat=${destLat}&mlon=${destLng}#map=14/${destLat}/${destLng}`,
            notes: 'Fewer tagged landmarks exist in public map data here; local guidance is recommended.',
            imageUrl: '',
          });
        } else {
          daySpots.slice(0, 3).forEach((spot, idx) => {
            const slot = slotLabels[idx] || { time: '04:00 PM', timeSlot: 'evening' };
            const nextSpot = daySpots[idx + 1];
            const distKm = nextSpot
              ? haversineKm(spot.coordinates?.lat, spot.coordinates?.lng, nextSpot.coordinates?.lat, nextSpot.coordinates?.lng)
              : 2.0;
            const transit = chooseLocalTransportMode(distKm, destType);

            activities.push({
              time: slot.time,
              timeSlot: slot.timeSlot,
              activity: spot.name,
              category: spot.category || 'Sightseeing',
              description: spot.description || '',
              location: spot.location || destName,
              coordinates: spot.coordinates,
              durationMinutes: spot.durationMinutes || 120,
              openingHours: spot.openingHours || '',
              estimatedCost: isBudgetTight ? 150 : 350,
              isPriceEstimate: true,
              distanceToNextKm: distKm,
              transportModeToNext: transit.mode,
              transportDurationMinutes: Math.max(5, Math.round((distKm / transit.speedKmH) * 60)),
              mapUrl: spot.mapUrl || '',
              notes: `${spot.category} in ${spot.location} (${spot.durationMinutes || 120} mins approx.).`,
              imageUrl: spot.imageUrl || '',
              imageSourceUrl: spot.imageSourceUrl || '',
              imageAttribution: spot.imageAttribution || '',
              imageLicenseName: spot.imageLicenseName || '',
              imageLicenseUrl: spot.imageLicenseUrl || '',
            });
          });
        }
      }

      const dayCost = activities.reduce((s, a) => s + (Number(a.estimatedCost) || 0), 0) + (isBudgetTight ? 600 : 1200);

      days.push({
        dayNumber: d,
        date: dayDate,
        title: `Day ${d}: ${dayTitle}`,
        theme: dayTheme,
        areaFocus,
        summary:
          daySpots.length > 0
            ? `Clustered around ${areaFocus}: visits ${daySpots.map((s) => s.name).join(', ')} with minimal backtracking.`
            : `Exploring ${destName}${stateName ? `, ${stateName}` : ''}.`,
        activities,
        recommendedRestaurants: dayRestaurants.map((r) => ({
          restaurantId: r.restaurantId,
          name: r.name,
          cuisine: r.cuisine,
          location: r.location || destName,
          distanceKm: r.distanceKm,
          priceRange: r.priceRange,
          openingHours: r.openingHours || 'Confirm hours on Maps',
          rating: r.rating,
          reviewsCount: r.reviewsCount,
          vegetarianFriendly: r.vegetarianFriendly,
          imageUrl: r.imageUrl || '',
          mapUrl: r.mapUrl || '',
          source: r.source || 'OPENSTREETMAP',
        })),
        meals: {
          breakfast: `Local breakfast near stay in ${destName}`,
          lunch: dayRestaurants[0]?.name ? `${dayRestaurants[0].name} (${dayRestaurants[0].cuisine})` : `Regional dining near ${areaFocus}`,
          dinner: dayRestaurants[1]?.name ? `${dayRestaurants[1].name} (${dayRestaurants[1].cuisine})` : `Evening dining in ${areaFocus}`,
        },
        travelTips: [
          daySpots.length >= 2
            ? `Stops are grouped within ${areaFocus} to save transit time.`
            : `Check local weather and sunrise/sunset timings in ${destName}.`,
          'Carry drinking water, sun protection, and a valid photo ID.',
        ],
        dayNotes: `Focus area: ${areaFocus}. All fares and food costs are estimated in INR (₹).`,
        estimatedDayCost: dayCost,
      });
    }

    const itinerary = new Itinerary({
      tripId,
      title: `${durationDays}-Day India Itinerary: ${destName}${stateName ? `, ${stateName}` : ''}`,
      days,
      totalEstimatedCost: days.reduce((s, d) => s + (d.estimatedDayCost || 0), 0),
      isAiGenerated: true,
      aiModelUsed: 'TripPilot India Dynamic Research Engine v2',
      optimizationGoal: isBudgetTight ? 'budget_saving' : 'balanced',
    });

    await itinerary.save();

    // Sync restaurants & coordinates snapshot onto Trip document as well
    const flattenedRestaurants = days
      .flatMap((d) =>
        (d.recommendedRestaurants || []).map((r) => ({
          name: r.name,
          cuisine: r.cuisine,
          location: r.location,
          dayNumber: d.dayNumber,
          timeSlot: 'afternoon',
          distanceKm: r.distanceKm,
          rating: r.rating,
          reviewsCount: r.reviewsCount,
          priceRange: r.priceRange,
          openingHours: r.openingHours,
          vegetarianFriendly: r.vegetarianFriendly,
          imageUrl: r.imageUrl,
          mapUrl: r.mapUrl,
        }))
      )
      .slice(0, 15);

    await Trip.findByIdAndUpdate(tripId, {
      itineraryId: itinerary._id,
      restaurants: flattenedRestaurants,
    });

    return {
      success: true,
      tool: 'createItinerary',
      source: 'DYNAMIC_INDIA_RESEARCH',
      data: itinerary,
    };
  }

  async updateItinerary(itineraryId, updates) {
    const itinerary = await Itinerary.findByIdAndUpdate(itineraryId, { $set: updates }, { new: true });
    return {
      success: true,
      tool: 'updateItinerary',
      source: 'INTERNAL',
      data: itinerary,
    };
  }

  async addActivity(itineraryId, dayNumber, activityData, destinationContext = '') {
    const itinerary = await Itinerary.findById(itineraryId);
    if (!itinerary) throw new Error('Itinerary not found');

    let dayObj = itinerary.days.find((d) => d.dayNumber === Number(dayNumber));
    if (!dayObj) {
      dayObj = itinerary.days[itinerary.days.length - 1] || { dayNumber: 1, activities: [] };
    }

    const title = activityData.title || activityData.activity || 'Custom Activity';
    let photo = null;
    if (!activityData.imageUrl) {
      try {
        photo = await imageService.fetchStrictLocationPhoto(title, destinationContext || activityData.location || 'India');
      } catch {
        photo = null;
      }
    }

    const newAct = {
      time: activityData.time || '03:00 PM',
      timeSlot: activityData.timeSlot || 'afternoon',
      activity: title,
      category: activityData.category || 'Sightseeing',
      description: activityData.description || '',
      location: activityData.location || destinationContext || '',
      coordinates: activityData.coordinates || undefined,
      durationMinutes: activityData.durationMinutes || 120,
      estimatedCost: activityData.estimatedCost ?? 300,
      isPriceEstimate: true,
      transportModeToNext: 'Auto / Cab',
      transportDurationMinutes: 20,
      mapUrl: activityData.mapUrl || '',
      notes: activityData.notes || 'Added via AI Copilot',
      imageUrl: activityData.imageUrl || photo?.url || '',
      imageSourceUrl: photo?.sourceUrl || '',
      imageAttribution: photo?.attribution || '',
    };

    dayObj.activities.push(newAct);
    dayObj.estimatedDayCost = dayObj.activities.reduce((s, a) => s + (a.estimatedCost || 0), 0);
    itinerary.totalEstimatedCost = itinerary.days.reduce((s, d) => s + (d.estimatedDayCost || 0), 0);

    await itinerary.save();

    return {
      success: true,
      tool: 'addActivity',
      source: 'USER_INPUT',
      data: itinerary,
      addedActivity: newAct,
    };
  }

  async removeActivity(itineraryId, targetDay, keywordOrId) {
    const itinerary = await Itinerary.findById(itineraryId);
    if (!itinerary) throw new Error('Itinerary not found');

    let removed = null;
    const lowerKeyword = (keywordOrId || '').toString().toLowerCase();

    for (const day of itinerary.days) {
      if (targetDay && day.dayNumber !== Number(targetDay)) continue;

      const matchingIndex = day.activities.findIndex(
        (a) =>
          a._id?.toString() === keywordOrId ||
          (a.activity && a.activity.toLowerCase().includes(lowerKeyword))
      );

      if (matchingIndex !== -1) {
        removed = day.activities.splice(matchingIndex, 1)[0];
        day.estimatedDayCost = day.activities.reduce((s, a) => s + (a.estimatedCost || 0), 0);
        break;
      }
    }

    itinerary.totalEstimatedCost = itinerary.days.reduce((s, d) => s + (d.estimatedDayCost || 0), 0);
    await itinerary.save();

    return {
      success: true,
      tool: 'removeActivity',
      source: 'USER_INPUT',
      data: itinerary,
      removedActivity: removed,
    };
  }

  async optimizeTrip(tripId, userId, command) {
    const lowerCmd = (command || '').toLowerCase();

    if (lowerCmd.includes('weather') || lowerCmd.includes('sunny') || lowerCmd.includes('outdoor')) {
      const result = await weatherService.executeAiWeatherCommand(command, tripId);
      return { success: true, tool: 'optimizeTrip', source: 'PROVIDER', data: result };
    }

    if (lowerCmd.includes('route') || lowerCmd.includes('map') || lowerCmd.includes('sequence')) {
      const result = await mapService.optimizeTripRoute(tripId);
      return { success: true, tool: 'optimizeTrip', source: 'API', data: result };
    }

    if (lowerCmd.includes('budget') || lowerCmd.includes('cheaper') || lowerCmd.includes('limit') || lowerCmd.includes('under')) {
      const result = await financeService.processBudgetCommand(tripId, userId, command);
      return { success: true, tool: 'optimizeTrip', source: 'INR_BUDGET_ESTIMATE', data: result };
    }

    return {
      success: true,
      tool: 'optimizeTrip',
      source: 'INTERNAL',
      data: { message: 'Trip optimization executed.' },
    };
  }

  async saveTrip(userId, tripPayload) {
    const destinationsArray = Array.isArray(tripPayload.destinationContexts) && tripPayload.destinationContexts.length > 0
      ? tripPayload.destinationContexts
      : [tripPayload.destinationContext];

    const primaryDest = destinationsArray[0];
    const originCtx = tripPayload.originContext || {
      name: tripPayload.origin || '',
      city: tripPayload.origin || '',
      state: '',
      country: 'India',
    };

    const destTitles = destinationsArray.map((d) => d.name).join(' & ');

    const trip = new Trip({
      userId,
      title: tripPayload.title || `${tripPayload.durationDays || 5}-Day India Trip: ${destTitles}`,
      status: 'planning',
      countryScope: 'India',
      destinations: destinationsArray.map((dc) => ({
        name: dc.name,
        city: dc.city || dc.name,
        state: dc.state || '',
        country: 'India',
        destinationType: dc.destinationType || 'CITY',
        coordinates: {
          lat: dc.latitude,
          lng: dc.longitude,
        },
        coverImage: dc.coverImage || '',
      })),
      origin: {
        name: originCtx.name || '',
        city: originCtx.city || originCtx.name || '',
        state: originCtx.state || '',
        country: 'India',
        coordinates: {
          lat: originCtx.latitude || 0,
          lng: originCtx.longitude || 0,
        },
      },
      dates: {
        startDate: tripPayload.startDate || new Date(Date.now() + 7 * 86400000),
        endDate:
          tripPayload.endDate ||
          new Date(Date.now() + (7 + (tripPayload.durationDays || 5) - 1) * 86400000),
        durationDays: tripPayload.durationDays || 5,
        isFlexible: !tripPayload.startDate || !tripPayload.endDate,
      },
      duration: tripPayload.durationDays || 5,
      travelers: {
        count: tripPayload.travelersCount || 2,
        type: tripPayload.travelersType || (tripPayload.travelersCount === 1 ? 'solo' : 'couple'),
      },
      budget: tripPayload.budget,
      transportPlan: tripPayload.transportPlan || null,
      travelStyle: tripPayload.travelStyle || 'balanced',
      tags: tripPayload.interests?.length ? tripPayload.interests : ['India', 'Sightseeing', 'Culture'],
      aiRecommendations: (primaryDest.attractionsDetailed || []).slice(0, 12).map((attr) => ({
        title: attr.name,
        category: 'activity',
        description: attr.description || `Discovered highlight in ${primaryDest.name}`,
        confidenceScore: 95,
      })),
    });

    await trip.save();

    return {
      success: true,
      tool: 'saveTrip',
      source: 'INTERNAL',
      data: trip,
    };
  }
}

module.exports = new AiToolsService();
