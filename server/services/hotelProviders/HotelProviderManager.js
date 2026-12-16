const openStreetMapProvider = require('./OpenStreetMapProvider');
const { applyAffiliateTracking } = require('../affiliateLinks.service');
const { requestHttps, TtlCache } = require('../../utils/httpClient');

const googleHotelsCache = new TtlCache(150);

function haversineKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null;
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

async function searchGooglePlacesHotels(searchParams) {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey || /your_|mock/i.test(apiKey) || !searchParams.destination) return [];

  const cacheKey = `${searchParams.destination.toLowerCase()}|${searchParams.accommodationType || 'all'}`;
  const cached = googleHotelsCache.get(cacheKey);
  if (cached) return cached;

  try {
    const typeTerm = searchParams.accommodationType && searchParams.accommodationType !== 'all'
      ? searchParams.accommodationType.replace(/_/g, ' ')
      : 'hotels resorts homestays';

    const body = JSON.stringify({
      textQuery: `${typeTerm} in ${searchParams.destination} India`,
      maxResultCount: 15,
      regionCode: 'IN',
      ...(Number.isFinite(searchParams.lat) && Number.isFinite(searchParams.lng)
        ? { locationBias: { circle: { center: { latitude: searchParams.lat, longitude: searchParams.lng }, radius: 25000 } } }
        : {}),
    });

    const res = await requestHttps('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.photos,places.websiteUri,places.primaryTypeDisplayName',
      },
      body,
      timeoutMs: 8000,
    });
    if (!res.ok) return [];
    const payload = JSON.parse(res.text);

    const priceHintMap = {
      PRICE_LEVEL_INEXPENSIVE: 1800,
      PRICE_LEVEL_MODERATE: 4200,
      PRICE_LEVEL_EXPENSIVE: 8500,
      PRICE_LEVEL_VERY_EXPENSIVE: 15000,
    };

    const hotels = (payload.places || []).map((place) => {
      const name = place.displayName?.text || '';
      const pLat = place.location?.latitude;
      const pLng = place.location?.longitude;
      const photoName = place.photos?.[0]?.name;
      const photoUrl = photoName
        ? `/api/images/proxy?url=${encodeURIComponent(`https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=900`)}`
        : null;
      const providerSearch = encodeURIComponent(`${name} ${searchParams.destination} India`);
      const estNight = priceHintMap[place.priceLevel] || null;
      return {
        hotelId: `gplace-${place.id}`,
        name,
        address: place.formattedAddress || `${searchParams.destination}, India`,
        neighborhood: searchParams.destination,
        coordinates: { lat: pLat, lng: pLng },
        distanceFromCenterKm: Number.isFinite(searchParams.lat) ? haversineKm(searchParams.lat, searchParams.lng, pLat, pLng) : null,
        accommodationType: (place.primaryTypeDisplayName?.text || 'hotel').toLowerCase(),
        rating: place.rating || null,
        reviewsCount: place.userRatingCount || null,
        amenities: [],
        pricePerNight: estNight ? { amount: estNight, currency: 'INR', isEstimate: true } : null,
        currency: 'INR',
        images: photoUrl ? [photoUrl] : [],
        coverImage: photoUrl,
        photo: photoUrl
          ? {
              url: photoUrl,
              title: name,
              attribution: place.photos?.[0]?.authorAttributions?.[0]?.displayName || 'Google Places contributor',
              sourceUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${searchParams.destination}`)}`,
              licenseName: 'Google Places Photo',
            }
          : null,
        providerName: 'Google Places',
        providerCode: 'GOOGLE_PLACES',
        bookingUrl: `https://www.booking.com/searchresults.html?ss=${providerSearch}&selected_currency=INR`,
        bookingOptions: [
          { provider: 'Booking.com', url: `https://www.booking.com/searchresults.html?ss=${providerSearch}&selected_currency=INR` },
          { provider: 'MakeMyTrip', url: 'https://www.makemytrip.com/hotels/' },
          { provider: 'Agoda', url: `https://www.agoda.com/search?textToSearch=${providerSearch}&currency=INR` },
        ],
        mapUrl: `https://www.google.com/maps/search/?api=1&query=${pLat},${pLng}`,
        website: place.websiteUri || null,
        inventoryVerified: false,
        dataQuality: 'google_places_directory',
      };
    }).filter((h) => h.name && Number.isFinite(h.coordinates.lat));

    googleHotelsCache.set(cacheKey, hotels, 30 * 60 * 1000);
    return hotels;
  } catch (err) {
    console.warn('[HotelProviderManager] Google Places search warning:', err.message);
    return [];
  }
}

class HotelProviderManager {
  constructor() {
    this.providers = [openStreetMapProvider];
  }

  async searchAllProviders(searchParams) {
    const providerErrors = [];
    const [googleHotels, ...osmNested] = await Promise.all([
      searchGooglePlacesHotels(searchParams),
      ...this.providers.map(async (provider) => {
        try {
          const hotels = await provider.searchHotels(searchParams);
          return hotels.map((hotel) => ({
            ...hotel,
            providerName: provider.name,
            providerCode: provider.code,
            providerLogo: provider.logoUrl,
            bookingUrl: applyAffiliateTracking(hotel.bookingUrl || null, 'booking'),
            isIndicativeSuggestion: false,
            inventoryVerified: false,
            dataQuality: hotel.dataQuality || 'openstreetmap_directory',
          }));
        } catch (err) {
          console.warn(`[HotelProviderManager] ${provider.name} search warning:`, err.message);
          providerErrors.push(err);
          return [];
        }
      }),
    ]);

    const seen = new Set();
    const merged = [];
    for (const h of [...googleHotels, ...osmNested.flat()]) {
      const key = String(h.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(h);
    }

    if (merged.length === 0 && providerErrors.length === this.providers.length) {
      console.warn('[HotelProviderManager] All providers returned empty or errored:', providerErrors[0]?.message);
      return [];
    }

    return merged;
  }
}

module.exports = new HotelProviderManager();
