const imageService = require('../image.service');
const { fetchJson, requestHttps, TtlCache } = require('../../utils/httpClient');

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
];

const HOTEL_TYPES = new Set(['hotel', 'motel', 'guest_house', 'hostel', 'apartment', 'chalet', 'resort', 'homestay']);
const SEARCH_LIMIT = 80;
const geocodeCache = new TtlCache(250);
const directoryCache = new TtlCache(200);
const photoCache = new TtlCache(500);
let lastGeocodeAt = 0;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

function extractOsmAmenities(tags = {}) {
  const amenities = [];
  if (tags.internet_access && tags.internet_access !== 'no') amenities.push('Wi-Fi');
  if (tags.air_conditioning === 'yes') amenities.push('Air Conditioning');
  if (tags.parking && tags.parking !== 'no') amenities.push('Parking');
  if (tags.swimming_pool === 'yes') amenities.push('Swimming Pool');
  if (tags.restaurant === 'yes') amenities.push('In-house Dining');
  if (tags.wheelchair === 'yes') amenities.push('Wheelchair Accessible');
  if (tags.breakfast && tags.breakfast !== 'no') amenities.push('Breakfast Available');
  return amenities;
}

function buildBookingLinks(name, locality) {
  const providerSearch = encodeURIComponent(`${name} ${locality} India`);
  return {
    bookingUrl: `https://www.booking.com/searchresults.html?ss=${providerSearch}&selected_currency=INR`,
    bookingOptions: [
      { provider: 'Booking.com', url: `https://www.booking.com/searchresults.html?ss=${providerSearch}&selected_currency=INR` },
      { provider: 'MakeMyTrip', url: 'https://www.makemytrip.com/hotels/' },
      { provider: 'Agoda', url: `https://www.agoda.com/search?textToSearch=${providerSearch}&currency=INR` },
    ],
  };
}

class OpenStreetMapProvider {
  constructor() {
    this.name = 'OpenStreetMap';
    this.code = 'OPENSTREETMAP';
    this.logoUrl = '';
  }

  async resolveDestination(destination) {
    const cacheKey = destination.trim().toLowerCase();
    const cached = geocodeCache.get(cacheKey);
    if (cached) return cached;

    const remainingDelay = Math.max(0, 1050 - (Date.now() - lastGeocodeAt));
    if (remainingDelay) await wait(remainingDelay);
    lastGeocodeAt = Date.now();

    const url = new URL(NOMINATIM_URL);
    url.searchParams.set('q', destination);
    url.searchParams.set('countrycodes', 'in');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '1');
    url.searchParams.set('addressdetails', '1');

    const places = await fetchJson(url.toString(), { timeoutMs: 10000 });
    const place = Array.isArray(places) ? places[0] : null;
    if (!place) {
      throw new Error(`Could not find "${destination}" in India on OpenStreetMap.`);
    }

    const value = {
      lat: Number(place.lat),
      lng: Number(place.lon),
      address: place.address || {},
      displayName: place.display_name || destination,
      osmId: place.osm_id,
      osmType: place.osm_type,
    };
    geocodeCache.set(cacheKey, value, 6 * 60 * 60 * 1000);
    return value;
  }

  async fetchDirectory(destination, center) {
    const cacheKey = `${destination.trim().toLowerCase()}|${center.lat.toFixed(2)}|${center.lng.toFixed(2)}`;
    const cached = directoryCache.get(cacheKey);
    if (cached) return cached;

    const query = `[out:json][timeout:6];(nwr["tourism"~"^(hotel|motel|guest_house|hostel|apartment|chalet|resort|homestay)$"]["name"](around:25000,${center.lat},${center.lng}););out tags center ${SEARCH_LIMIT};`;
    const body = new URLSearchParams({ data: query }).toString();
    let data = null;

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
        if (payload.remark && !Array.isArray(payload.elements)) continue;
        data = payload;
        break;
      } catch {
        // Fallback to Photon/Nominatim below
      }
    }

    const locality = center.address?.city || center.address?.town || center.address?.village || center.address?.state || destination;
    const sourceUpdatedAt = data?.osm3s?.timestamp_osm_base || null;
    const seen = new Set();
    let hotels = [];

    if (data?.elements) {
      hotels = (data.elements || []).flatMap((element) => {
        const tags = element.tags || {};
        const name = (tags['name:en'] || tags.name || '').trim();
        const accommodationType = tags.tourism;
        const coordinates = element.center || element;
        if (!name || !HOTEL_TYPES.has(accommodationType) || !Number.isFinite(coordinates.lat) || !Number.isFinite(coordinates.lon)) {
          return [];
        }

        const neighborhood = tags['addr:suburb'] || tags['addr:district'] || tags['addr:neighbourhood'] || '';
        const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
        const stateName = tags['addr:state'] || center.address?.state || '';
        const address = [street, neighborhood, tags['addr:city'] || locality, stateName, 'India'].filter(Boolean).join(', ');
        const identity = `${name.toLowerCase()}|${address.toLowerCase()}`;
        if (seen.has(identity)) return [];
        seen.add(identity);

        const parsedStars = Number.parseInt(tags.stars, 10);
        const starRating = Number.isFinite(parsedStars) && parsedStars >= 1 && parsedStars <= 5 ? parsedStars : null;
        const links = buildBookingLinks(name, locality);

        return [{
          hotelId: `osm-${element.type}-${element.id}`,
          name,
          address: address || `${locality}, India`,
          neighborhood: neighborhood || locality || null,
          coordinates: { lat: Number(coordinates.lat), lng: Number(coordinates.lon) },
          distanceFromCenterKm: haversineKm(center.lat, center.lng, Number(coordinates.lat), Number(coordinates.lon)),
          accommodationType,
          starRating,
          rating: null,
          reviewsCount: null,
          amenities: extractOsmAmenities(tags),
          roomInfo: tags.rooms ? `${tags.rooms} rooms listed on OpenStreetMap` : null,
          website: tags.website || tags['contact:website'] || null,
          phone: tags.phone || tags['contact:phone'] || null,
          pricePerNight: null,
          totalEstimate: null,
          currency: 'INR',
          images: [],
          coverImage: null,
          photo: null,
          providerName: 'OpenStreetMap Directory',
          providerCode: this.code,
          providerLogo: '',
          bookingUrl: links.bookingUrl,
          bookingOptions: links.bookingOptions,
          mapUrl: `https://www.openstreetmap.org/?mlat=${coordinates.lat}&mlon=${coordinates.lon}#map=17/${coordinates.lat}/${coordinates.lon}`,
          inventoryVerified: false,
          dataQuality: 'openstreetmap_directory',
          sourceAttribution: '© OpenStreetMap contributors',
          sourceUpdatedAt,
        }];
      });
    }

    if (hotels.length === 0) {
      hotels = await this.fetchFastOsmHotelsFallback(destination, center, locality);
    }

    const value = hotels.slice(0, SEARCH_LIMIT);
    directoryCache.set(cacheKey, value, 30 * 60 * 1000);
    return value;
  }

  async fetchFastOsmHotelsFallback(destination, center, locality) {
    const out = [];
    const seen = new Set();
    const { lat, lng } = center;
    const minLon = lng - 0.35;
    const maxLon = lng + 0.35;
    const minLat = lat - 0.35;
    const maxLat = lat + 0.35;

    const [photonHotelRes, photonResortRes, nomRes] = await Promise.all([
      fetchJson(`https://photon.komoot.io/api/?q=hotel&lat=${lat}&lon=${lng}&limit=25&location_bias_scale=0.6`, { timeoutMs: 6000 }).catch(() => ({ features: [] })),
      fetchJson(`https://photon.komoot.io/api/?q=resort&lat=${lat}&lon=${lng}&limit=15&location_bias_scale=0.6`, { timeoutMs: 6000 }).catch(() => ({ features: [] })),
      fetchJson(`https://nominatim.openstreetmap.org/search?q=hotel&countrycodes=in&format=jsonv2&addressdetails=1&bounded=1&viewbox=${minLon},${maxLat},${maxLon},${minLat}&limit=20`, { timeoutMs: 6000 }).catch(() => []),
    ]);

    for (const f of [...(photonHotelRes.features || []), ...(photonResortRes.features || [])]) {
      const p = f.properties || {};
      if (String(p.countrycode || '').toUpperCase() !== 'IN' || !p.name) continue;
      if (p.osm_key !== 'tourism' || !HOTEL_TYPES.has(p.osm_value)) continue;
      const [hLng, hLat] = f.geometry?.coordinates || [];
      const distKm = haversineKm(lat, lng, hLat, hLng);
      if (distKm === null || distKm > 35) continue;
      const normKey = p.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!normKey || seen.has(normKey)) continue;
      seen.add(normKey);

      const addr = [p.street, p.district, p.city || locality, p.state, 'India'].filter(Boolean).join(', ');
      const links = buildBookingLinks(p.name, locality);
      out.push({
        hotelId: `osm-photon-${p.osm_id || out.length}`,
        name: p.name,
        address: addr || `${locality}, India`,
        neighborhood: p.district || p.city || locality || null,
        coordinates: { lat: hLat, lng: hLng },
        distanceFromCenterKm: distKm,
        accommodationType: p.osm_value,
        starRating: null,
        rating: null,
        reviewsCount: null,
        amenities: [],
        pricePerNight: null,
        currency: 'INR',
        images: [],
        coverImage: null,
        photo: null,
        providerName: 'OpenStreetMap Directory',
        providerCode: this.code,
        bookingUrl: links.bookingUrl,
        bookingOptions: links.bookingOptions,
        mapUrl: `https://www.openstreetmap.org/?mlat=${hLat}&mlon=${hLng}#map=17/${hLat}/${hLng}`,
        inventoryVerified: false,
        dataQuality: 'openstreetmap_directory',
        sourceAttribution: '© OpenStreetMap contributors',
      });
    }

    for (const item of Array.isArray(nomRes) ? nomRes : []) {
      const osmType = String(item.type || '').toLowerCase();
      if (!HOTEL_TYPES.has(osmType)) continue;
      const name = (item.name || '').trim();
      if (!name || name.toLowerCase() === 'hotel') continue;
      const hLat = Number(item.lat);
      const hLng = Number(item.lon);
      const distKm = haversineKm(lat, lng, hLat, hLng);
      const normKey = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!normKey || seen.has(normKey)) continue;
      seen.add(normKey);

      const addrObj = item.address || {};
      const addr = [addrObj.road, addrObj.suburb, addrObj.city || locality, addrObj.state, 'India'].filter(Boolean).join(', ');
      const links = buildBookingLinks(name, locality);
      out.push({
        hotelId: `osm-nom-${item.osm_id}`,
        name,
        address: addr || `${locality}, India`,
        neighborhood: addrObj.suburb || addrObj.city || locality || null,
        coordinates: { lat: hLat, lng: hLng },
        distanceFromCenterKm: distKm,
        accommodationType: osmType,
        starRating: null,
        rating: null,
        reviewsCount: null,
        amenities: [],
        pricePerNight: null,
        currency: 'INR',
        images: [],
        coverImage: null,
        photo: null,
        providerName: 'OpenStreetMap Directory',
        providerCode: this.code,
        bookingUrl: links.bookingUrl,
        bookingOptions: links.bookingOptions,
        mapUrl: `https://www.openstreetmap.org/?mlat=${hLat}&mlon=${hLng}#map=17/${hLat}/${hLng}`,
        inventoryVerified: false,
        dataQuality: 'openstreetmap_directory',
        sourceAttribution: '© OpenStreetMap contributors',
      });
    }

    return out.sort((a, b) => (a.distanceFromCenterKm ?? 99) - (b.distanceFromCenterKm ?? 99));
  }

  async attachVerifiedPhotos(hotels, destination) {
    let nextIndex = 0;
    const worker = async () => {
      while (nextIndex < hotels.length) {
        const hotel = hotels[nextIndex++];
        const key = `${hotel.hotelId}`.toLowerCase();
        const cached = photoCache.get(key);
        if (cached !== null) {
          const photo = cached || null;
          hotel.photo = photo;
          hotel.coverImage = photo?.url || null;
          hotel.images = photo ? [photo.url] : [];
          continue;
        }

        const photo = await imageService.fetchVerifiedHotelPhoto(hotel.name, destination);
        photoCache.set(key, photo || false, 24 * 60 * 60 * 1000);
        hotel.photo = photo;
        hotel.coverImage = photo?.url || null;
        hotel.images = photo ? [photo.url] : [];
      }
    };

    await Promise.all(Array.from({ length: Math.min(4, hotels.length) }, worker));
    return hotels;
  }

  async searchHotels(searchParams = {}) {
    const destination = (searchParams.destination || '').trim();
    if (!destination) return [];

    const center = Number.isFinite(searchParams.lat) && Number.isFinite(searchParams.lng)
      ? { lat: Number(searchParams.lat), lng: Number(searchParams.lng), address: { city: destination, state: searchParams.state || '' } }
      : await this.resolveDestination(destination);

    const results = await this.fetchDirectory(destination, center);
    const matchingType = searchParams.accommodationType || searchParams.propertyType;
    const filtered = matchingType && matchingType !== 'all'
      ? results.filter((hotel) => hotel.accommodationType === matchingType.toLowerCase().replace(/\s+/g, '_'))
      : results;

    return this.attachVerifiedPhotos(filtered.slice(0, 12), destination);
  }
}

module.exports = new OpenStreetMapProvider();
