const { fetchJson, requestHttps, TtlCache } = require('../utils/httpClient');
const imageService = require('./image.service');

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
];

const restaurantCache = new TtlCache(250);

function haversineKm(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

class RestaurantService {
  async queryOverpassRestaurants(lat, lng, radiusMeters = 8000) {
    const query = `
[out:json][timeout:6];
(
  nwr["amenity"~"^(restaurant|cafe|fast_food)$"]["name"](around:${radiusMeters},${lat},${lng});
);
out tags center 60;
`.trim();
    const body = new URLSearchParams({ data: query }).toString();

    for (const endpoint of OVERPASS_URLS) {
      try {
        const res = await requestHttps(endpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          },
          body,
          timeoutMs: 5000,
        });
        if (!res.ok || !res.text.trim().startsWith('{')) continue;
        const payload = JSON.parse(res.text);
        if (Array.isArray(payload.elements)) return payload.elements;
      } catch (err) {
        console.warn(`[RestaurantService] Overpass ${new URL(endpoint).hostname} skipped:`, err.message);
      }
    }
    return [];
  }

  async queryPhotonRestaurants({ destination, lat, lng, vegetarian = false, cuisine = '', maxDistanceKm = 12 }) {
    const queryTerm = vegetarian ? 'vegetarian restaurant' : cuisine ? `${cuisine} restaurant` : 'restaurant';
    const [r1, r2] = await Promise.all([
      fetchJson(`https://photon.komoot.io/api/?q=${encodeURIComponent(queryTerm)}&lat=${lat}&lon=${lng}&limit=25&location_bias_scale=0.6`, { timeoutMs: 6000 }).catch(() => ({ features: [] })),
      fetchJson(`https://photon.komoot.io/api/?q=cafe&lat=${lat}&lon=${lng}&limit=12&location_bias_scale=0.6`, { timeoutMs: 6000 }).catch(() => ({ features: [] })),
    ]);

    const items = [];
    for (const f of [...(r1.features || []), ...(r2.features || [])]) {
      const p = f.properties || {};
      if (String(p.countrycode || '').toUpperCase() !== 'IN' || !p.name) continue;
      if (p.osm_key !== 'amenity' || !['restaurant', 'cafe', 'fast_food'].includes(p.osm_value)) continue;
      const [pLng, pLat] = f.geometry?.coordinates || [];
      const distKm = haversineKm(lat, lng, pLat, pLng);
      if (distKm === null || distKm > maxDistanceKm) continue;
      const isVeg = Boolean(vegetarian || /\b(veg|vegetarian|pure veg|udupi|satvik|jain|bhojanalay)\b/i.test(p.name));
      if (vegetarian && !isVeg) continue;
      const locality = p.district || p.city || p.street || destination || '';
      items.push({
        restaurantId: `osm-photon-rest-${p.osm_id || items.length}`,
        name: p.name,
        cuisine: cuisine || (p.osm_value === 'cafe' ? 'Cafe / Snacks' : 'Indian & Regional'),
        address: [locality, p.state || '', 'India'].filter(Boolean).join(', '),
        location: locality || destination,
        coordinates: { lat: pLat, lng: pLng },
        distanceKm: distKm,
        rating: null,
        reviewsCount: null,
        priceRange: 'Menu prices not listed on OpenStreetMap',
        priceIsEstimate: true,
        openingHours: null,
        vegetarianFriendly: isVeg,
        website: null,
        mapUrl: `https://www.openstreetmap.org/?mlat=${pLat}&mlon=${pLng}#map=17/${pLat}/${pLng}`,
        imageUrl: null,
        photo: null,
        source: 'OPENSTREETMAP',
        sourceAttribution: '© OpenStreetMap contributors',
        inventoryVerified: false,
      });
    }
    return items;
  }

  async queryGooglePlacesRestaurants({ destination, lat, lng, vegetarian = false, cuisine = '' }) {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || /your_|mock/i.test(apiKey)) return [];

    try {
      const terms = [vegetarian ? 'vegetarian' : '', cuisine, 'restaurants in', destination, 'India'].filter(Boolean).join(' ');
      const res = await requestHttps('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.regularOpeningHours,places.photos,places.websiteUri,places.servesVegetarianFood,places.primaryTypeDisplayName',
        },
        body: JSON.stringify({
          textQuery: terms,
          locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 12000 } },
          maxResultCount: 15,
          regionCode: 'IN',
        }),
        timeoutMs: 8000,
      });
      if (!res.ok) return [];
      const payload = JSON.parse(res.text);

      const priceLabels = {
        PRICE_LEVEL_FREE: 'Free',
        PRICE_LEVEL_INEXPENSIVE: 'Budget (₹250 - ₹500 for two approx.)',
        PRICE_LEVEL_MODERATE: 'Moderate (₹600 - ₹1,200 for two approx.)',
        PRICE_LEVEL_EXPENSIVE: 'Upscale (₹1,500 - ₹3,000+ for two approx.)',
        PRICE_LEVEL_VERY_EXPENSIVE: 'Fine Dining (₹3,000+ for two approx.)',
      };

      return (payload.places || []).map((place) => {
        const name = place.displayName?.text || '';
        const pLat = place.location?.latitude;
        const pLng = place.location?.longitude;
        const photoName = place.photos?.[0]?.name;
        const photoUrl = photoName
          ? `/api/images/proxy?url=${encodeURIComponent(`https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=800`)}`
          : null;
        return {
          restaurantId: `gplace-rest-${place.id}`,
          name,
          cuisine: place.primaryTypeDisplayName?.text || cuisine || 'Indian / Multi-cuisine',
          address: place.formattedAddress || `${destination}, India`,
          location: place.formattedAddress || destination,
          coordinates: { lat: pLat, lng: pLng },
          distanceKm: haversineKm(lat, lng, pLat, pLng),
          rating: place.rating || null,
          reviewsCount: place.userRatingCount || null,
          priceRange: priceLabels[place.priceLevel] || 'Confirm menu prices locally',
          priceIsEstimate: true,
          openingHours: place.regularOpeningHours?.weekdayDescriptions?.[0] || null,
          vegetarianFriendly: Boolean(place.servesVegetarianFood),
          website: place.websiteUri || null,
          mapUrl: `https://www.google.com/maps/search/?api=1&query=${pLat},${pLng}`,
          imageUrl: photoUrl,
          photo: photoUrl
            ? {
                url: photoUrl,
                title: name,
                attribution: place.photos?.[0]?.authorAttributions?.[0]?.displayName || 'Google Places contributor',
                sourceUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${destination}`)}`,
              }
            : null,
          source: 'GOOGLE_PLACES',
          inventoryVerified: true,
        };
      }).filter((r) => r.name && Number.isFinite(r.coordinates.lat));
    } catch (err) {
      console.warn('[RestaurantService] Google Places warning:', err.message);
      return [];
    }
  }

  /**
   * Discover real restaurants around any Indian coordinates or itinerary attraction.
   */
  async searchRestaurants({
    destination = '',
    lat,
    lng,
    vegetarian = false,
    cuisine = '',
    maxDistanceKm = 12,
    budgetTier = 'moderate',
    limit = 12,
  } = {}) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        results: [],
        totalResults: 0,
        source: 'UNAVAILABLE',
        message: 'Location coordinates are required to look up nearby restaurants in India.',
      };
    }

    const cacheKey = `${lat.toFixed(3)}|${lng.toFixed(3)}|${vegetarian}|${cuisine}|${budgetTier}`.toLowerCase();
    const cached = restaurantCache.get(cacheKey);
    if (cached) return cached;

    const radiusMeters = Math.min(25000, Math.max(3000, Math.round(maxDistanceKm * 1000)));
    const [googleResults, osmElements, photonResults] = await Promise.all([
      this.queryGooglePlacesRestaurants({ destination, lat, lng, vegetarian, cuisine }),
      this.queryOverpassRestaurants(lat, lng, radiusMeters),
      this.queryPhotonRestaurants({ destination, lat, lng, vegetarian, cuisine, maxDistanceKm }),
    ]);

    const seen = new Set();
    const merged = [];

    for (const g of googleResults) {
      const key = g.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(g);
    }

    for (const el of osmElements) {
      const tags = el.tags || {};
      const name = (tags['name:en'] || tags.name || '').trim();
      const coords = el.center || el;
      if (!name || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lon)) continue;

      const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) continue;

      const rawCuisine = (tags.cuisine || tags.amenity || 'Regional').replace(/;/g, ', ').replace(/_/g, ' ');
      const vegTag = String(tags['diet:vegetarian'] || '').toLowerCase();
      const isVeg = ['yes', 'only'].includes(vegTag) || /\b(veg|vegetarian|pure veg|udupi|satvik|jain|bhojanalay)\b/i.test(`${name} ${rawCuisine}`);
      if (vegetarian && !isVeg) continue;
      if (cuisine && !`${name} ${rawCuisine}`.toLowerCase().includes(cuisine.toLowerCase())) continue;

      const distKm = haversineKm(lat, lng, Number(coords.lat), Number(coords.lon));
      if (maxDistanceKm && distKm !== null && distKm > maxDistanceKm) continue;

      seen.add(key);
      const locality = tags['addr:suburb'] || tags['addr:street'] || tags['addr:city'] || destination || '';
      const priceHint =
        tags.amenity === 'fast_food'
          ? 'Estimated ₹250 - ₹500 for two (verify menu)'
          : budgetTier === 'budget'
            ? 'Estimated ₹350 - ₹700 for two (verify menu)'
            : 'Menu prices not listed on OpenStreetMap';

      merged.push({
        restaurantId: `osm-rest-${el.type}-${el.id}`,
        name,
        cuisine: rawCuisine.charAt(0).toUpperCase() + rawCuisine.slice(1),
        address: [locality, tags['addr:state'] || '', 'India'].filter(Boolean).join(', '),
        location: locality || destination,
        coordinates: { lat: Number(coords.lat), lng: Number(coords.lon) },
        distanceKm: distKm,
        rating: null,
        reviewsCount: null,
        priceRange: priceHint,
        priceIsEstimate: true,
        openingHours: tags.opening_hours || null,
        vegetarianFriendly: isVeg,
        website: tags.website || tags['contact:website'] || null,
        mapUrl: `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=17/${coords.lat}/${coords.lon}`,
        imageUrl: null,
        photo: null,
        source: 'OPENSTREETMAP',
        sourceAttribution: '© OpenStreetMap contributors',
        inventoryVerified: false,
      });
    }

    for (const pRest of photonResults) {
      const key = pRest.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(pRest);
    }

    // Sort by proximity & Google ratings
    merged.sort((a, b) => {
      const aHasPhoto = a.imageUrl ? 1 : 0;
      const bHasPhoto = b.imageUrl ? 1 : 0;
      if (aHasPhoto !== bHasPhoto) return bHasPhoto - aHasPhoto;
      return (a.distanceKm ?? 99) - (b.distanceKm ?? 99);
    });

    const selected = merged.slice(0, limit);

    // Attach verified photos from Wikimedia / Places for top listings that lack images
    let idx = 0;
    const workers = Array.from({ length: Math.min(3, selected.length) }, async () => {
      while (idx < selected.length) {
        const rest = selected[idx++];
        if (rest.imageUrl) continue;
        const photo = await imageService.fetchVerifiedRestaurantPhoto(rest.name, destination);
        if (photo?.url) {
          rest.photo = photo;
          rest.imageUrl = photo.url;
        }
      }
    });
    await Promise.all(workers);

    const payload = {
      results: selected,
      totalResults: selected.length,
      destination,
      sources: [...new Set(selected.map((s) => s.source))],
    };
    restaurantCache.set(cacheKey, payload, 30 * 60 * 1000);
    return payload;
  }
}

module.exports = new RestaurantService();
