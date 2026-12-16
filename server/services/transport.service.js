const { fetchJson, TtlCache } = require('../utils/httpClient');
const { buildFlightHandoff } = require('./flightHandoff.service');

const routeCache = new TtlCache(200);

function haversineKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return 0;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

class IndianTransportService {
  /**
   * Compute actual OSRM road route between Indian coordinates when reachable by land.
   */
  async computeOsrmRoadDistance(originCoords, destCoords) {
    if (!originCoords || !destCoords) return null;
    const key = `${originCoords.lat.toFixed(3)},${originCoords.lng.toFixed(3)}->${destCoords.lat.toFixed(3)},${destCoords.lng.toFixed(3)}`;
    const cached = routeCache.get(key);
    if (cached) return cached;

    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${originCoords.lng},${originCoords.lat};${destCoords.lng},${destCoords.lat}?overview=false`;
      const data = await fetchJson(url, { timeoutMs: 8000 });
      const route = data?.routes?.[0];
      if (route && Number.isFinite(route.distance) && Number.isFinite(route.duration)) {
        const result = {
          distanceKm: Math.round(route.distance / 1000),
          durationHours: Math.max(0.5, Math.round((route.duration / 3600) * 10) / 10),
          source: 'OSRM_DRIVING_ROUTE',
        };
        routeCache.set(key, result, 6 * 60 * 60 * 1000);
        return result;
      }
    } catch {
      // Fallback to Haversine road approximation below
    }
    return null;
  }

  /**
   * Build multi-modal India travel plan (Flights, Indian Railways, Intercity Buses, Road/Self-drive)
   * + Intra-city recommendations without fabricating live fares.
   */
  async planRoute({
    originContext,
    destinationContext,
    departureDate = null,
    returnDate = null,
    travelersCount = 2,
    budgetTotal = null,
    preferRoadTrip = false,
  }) {
    const originName = originContext?.name || 'Origin City';
    const destName = destinationContext?.name || 'Destination';
    const isSameCity = originName.toLowerCase().trim() === destName.toLowerCase().trim();

    const straightKm =
      originContext?.latitude && destinationContext?.latitude
        ? haversineKm(originContext.latitude, originContext.longitude, destinationContext.latitude, destinationContext.longitude)
        : 0;

    const isIsland =
      destinationContext?.destinationType === 'ISLAND' ||
      /andaman|nicobar|lakshadweep|port blair|havelock|swaraj/i.test(`${destName} ${destinationContext?.state || ''}`);

    const osrm = !isIsland && !isSameCity && straightKm > 5
      ? await this.computeOsrmRoadDistance(
          { lat: originContext.latitude, lng: originContext.longitude },
          { lat: destinationContext.latitude, lng: destinationContext.longitude }
        )
      : null;

    const roadDistanceKm = isIsland ? 0 : osrm?.distanceKm || Math.round(straightKm * 1.28);
    const driveHours = osrm?.durationHours || Math.round((roadDistanceKm / 52) * 10) / 10;

    const flightHandoff = buildFlightHandoff({
      origin: originName,
      destination: destName,
      departureDate: departureDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      returnDate,
      travelersCount,
    });

    const googleFlightsUrl = flightHandoff.handoffLinks.find((l) => l.providerName === 'Google Flights')?.url || 'https://www.google.com/travel/flights?gl=in&curr=INR';
    const irctcSearchUrl = 'https://www.irctc.co.in/nget/train-search';
    const ixigoTrainsUrl = 'https://www.ixigo.com/trains';
    const redBusUrl = 'https://www.redbus.in/';
    const mapsRouteUrl =
      originContext?.latitude && destinationContext?.latitude
        ? `https://www.google.com/maps/dir/?api=1&origin=${originContext.latitude},${originContext.longitude}&destination=${destinationContext.latitude},${destinationContext.longitude}`
        : `https://www.google.com/maps/dir/${encodeURIComponent(originName)}/${encodeURIComponent(`${destName}, India`)}`;

    const options = [];
    const lowBudgetTrip = budgetTotal && travelersCount && budgetTotal / travelersCount <= 12000;

    if (!isSameCity) {
      // 1. Flight option (always valid for >350km or islands)
      if (isIsland || straightKm >= 250) {
        const flightHours = Math.max(1.0, Math.round((straightKm / 680 + 0.5) * 10) / 10);
        const estRoundTripPerPerson = Math.round(Math.max(5500, Math.min(18000, 3200 + straightKm * 4.2)));
        options.push({
          mode: 'Flight',
          provider: 'IndiGo / Air India / Akasa Air via Google Flights',
          departure: `${originName} Airport`,
          arrival: isIsland ? `${destName} (Port Blair / Agatti gateway)` : `Nearest airport to ${destName}`,
          estimatedDurationHours: flightHours,
          estimatedDurationText: `~${flightHours} hrs flight (+ airport transfers)`,
          estimatedCostPerPersonInr: estRoundTripPerPerson,
          estimatedGroupRoundTripInr: estRoundTripPerPerson * travelersCount,
          priceType: 'estimate',
          recommended: !preferRoadTrip && !lowBudgetTrip && (isIsland || straightKm >= 550),
          bookingUrl: googleFlightsUrl,
          notes: `Estimated domestic round-trip range for budgeting only. Check live fares and schedules on provider sites.`,
        });
      }

      // 2. Train option (overland Indian destinations)
      if (!isIsland && roadDistanceKm >= 80) {
        const trainHours = Math.max(2, Math.round((roadDistanceKm / 58) * 10) / 10);
        const estTrainPerPersonRound = Math.round(Math.max(800, Math.min(7000, 500 + roadDistanceKm * 2.1)));
        options.push({
          mode: 'Train',
          provider: 'Indian Railways (IRCTC / Vande Bharat / Express)',
          departure: `${originName} Railway Station`,
          arrival: `Nearest railhead to ${destName}`,
          estimatedDurationHours: trainHours,
          estimatedDurationText: `~${trainHours} hrs (${roadDistanceKm} km route)`,
          estimatedCostPerPersonInr: estTrainPerPersonRound,
          estimatedGroupRoundTripInr: estTrainPerPersonRound * travelersCount,
          priceType: 'estimate',
          recommended: !preferRoadTrip && (lowBudgetTrip || (roadDistanceKm >= 220 && roadDistanceKm <= 950)),
          bookingUrl: ixigoTrainsUrl,
          secondaryBookingUrl: irctcSearchUrl,
          notes: `Estimated 3AC/CC round-trip rail budget. Verify exact trains, stations, and seat availability on IRCTC / Ixigo.`,
        });
      }

      // 3. Intercity Bus option (under ~900km)
      if (!isIsland && roadDistanceKm > 0 && roadDistanceKm <= 950) {
        const busHours = Math.max(1.5, Math.round((roadDistanceKm / 46) * 10) / 10);
        const estBusRound = Math.round(Math.max(600, Math.min(5500, 400 + roadDistanceKm * 2.3)));
        options.push({
          mode: 'Bus',
          provider: 'State RTC / Private AC Sleeper (RedBus)',
          departure: `${originName} Bus Terminal`,
          arrival: `${destName} Bus Stand`,
          estimatedDurationHours: busHours,
          estimatedDurationText: `~${busHours} hrs overnight/day coach`,
          estimatedCostPerPersonInr: estBusRound,
          estimatedGroupRoundTripInr: estBusRound * travelersCount,
          priceType: 'estimate',
          recommended: roadDistanceKm <= 450 && lowBudgetTrip,
          bookingUrl: redBusUrl,
          notes: `Estimated AC sleeper/seater round-trip cost. Confirm live bus operators and boarding points on RedBus / State RTC.`,
        });
      }

      // 4. Road / Cab / Self-Drive option
      if (!isIsland && roadDistanceKm > 0) {
        const fuelAndTollsRoundTrip = Math.round((roadDistanceKm * 2 * 9.5) + (roadDistanceKm * 2 * 1.4));
        options.push({
          mode: preferRoadTrip ? 'Self-Drive / Road Trip' : 'Private Cab / Car',
          provider: 'Google Maps Route / Self-Drive / Intercity Cab',
          departure: originName,
          arrival: destName,
          distanceKm: roadDistanceKm,
          estimatedDurationHours: driveHours,
          estimatedDurationText: `~${driveHours} hrs drive (${roadDistanceKm} km one-way)`,
          estimatedCostPerPersonInr: Math.round(fuelAndTollsRoundTrip / travelersCount),
          estimatedGroupRoundTripInr: fuelAndTollsRoundTrip,
          priceType: 'estimate',
          recommended: preferRoadTrip || roadDistanceKm <= 300,
          bookingUrl: mapsRouteUrl,
          notes:
            roadDistanceKm > 450
              ? `Long drive (${roadDistanceKm} km each way); break the journey with a halfway overnight halt.`
              : `Direct highway drive (${roadDistanceKm} km one-way via ${osrm ? 'OSRM road network' : 'estimated route'}).`,
        });
      }
    }

    // Determine best recommended primary option
    const recommendedOption = options.find((o) => o.recommended) || options[0] || null;

    // Intra-destination local mobility modes in India
    const destType = destinationContext?.destinationType || 'CITY';
    const localTransportOptions = [];
    if (destType === 'BEACH' || destType === 'ISLAND') {
      localTransportOptions.push('Rental Scooter / Two-Wheeler (approx. ₹400 - ₹700/day, carry driving licence)');
      localTransportOptions.push('Local Taxi / Tourist Cab for coastal transfers');
      localTransportOptions.push('Walking along beach promenades & heritage lanes');
    } else if (destType === 'HILL_STATION' || destType === 'VILLAGE' || destType === 'NATIONAL_PARK') {
      localTransportOptions.push('Local Union Taxi / Point-to-Point Shared Cab');
      localTransportOptions.push('HRTC / State Hill Buses on main valleys');
      localTransportOptions.push('Guided walking trails for viewpoints and waterfalls');
    } else {
      localTransportOptions.push('App-based Cabs (Uber / Ola) & Auto-Rickshaws');
      localTransportOptions.push('City Metro / Local Buses where available');
      localTransportOptions.push('Full-day hired cab for clustered outskirts sightseeing');
    }

    return {
      origin: originName,
      destination: destName,
      isSameCity,
      isIsland,
      roadDistanceKm,
      straightLineKm: Math.round(straightKm),
      estimatedDriveHours: driveHours,
      mapsRouteUrl,
      recommendedMode: recommendedOption?.mode || 'Local Transit',
      estimatedIntercityCostInr: recommendedOption?.estimatedGroupRoundTripInr || 0,
      intercityOptions: options,
      localTransportOptions,
      flightHandoffLinks: flightHandoff.handoffLinks,
    };
  }
}

module.exports = new IndianTransportService();
