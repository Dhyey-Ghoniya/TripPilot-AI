const { fetchJson, TtlCache } = require('../../utils/httpClient');

const geoCache = new TtlCache(250);
const routeCache = new TtlCache(300);

class MapProvider {
  constructor(name = 'OSRM / OpenStreetMap India Engine') {
    this.name = name;
    this.speedProfiles = {
      Walking: 4.5,
      Bike: 15.0,
      Scooter: 26.0,
      Bus: 22.0,
      Taxi: 32.0,
      Car: 36.0,
      Metro: 38.0,
      Train: 55.0,
    };
  }

  calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
    if (![lat1, lon1, lat2, lon2].every(Number.isFinite) || (lat1 === 0 && lon1 === 0) || (lat2 === 0 && lon2 === 0)) {
      return 1.5;
    }
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  async geocode(addressOrPlace) {
    if (!addressOrPlace) throw new Error('Location query is required for geocoding');
    const query = addressOrPlace.trim();
    const cacheKey = query.toLowerCase();
    const cached = geoCache.get(cacheKey);
    if (cached) return cached;

    try {
      const params = new URLSearchParams({
        q: query,
        countrycodes: 'in',
        format: 'jsonv2',
        limit: '1',
        addressdetails: '1',
      });
      const results = await fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, { timeoutMs: 8000 });
      const top = Array.isArray(results) ? results[0] : null;
      if (top) {
        const result = {
          lat: Number(top.lat),
          lng: Number(top.lon),
          formattedAddress: top.display_name || `${query}, India`,
          placeId: `osm-${top.osm_type}-${top.osm_id}`,
          source: this.name,
        };
        geoCache.set(cacheKey, result, 6 * 60 * 60 * 1000);
        return result;
      }
    } catch (err) {
      console.warn('[MapProvider] Geocode warning:', err.message);
    }

    throw new Error(`Could not geocode "${query}" within India.`);
  }

  async reverseGeocode(lat, lng) {
    if (lat === undefined || lng === undefined) throw new Error('lat and lng are required for reverseGeocode');
    try {
      const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lng),
        format: 'jsonv2',
        addressdetails: '1',
      });
      const data = await fetchJson(`https://nominatim.openstreetmap.org/reverse?${params}`, { timeoutMs: 7000 });
      const addr = data?.address || {};
      return {
        formattedAddress: data?.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        neighborhood: addr.suburb || addr.neighbourhood || addr.road || '',
        city: addr.city || addr.town || addr.village || addr.state_district || '',
        state: addr.state || '',
        country: addr.country || 'India',
        source: this.name,
      };
    } catch {
      return {
        formattedAddress: `Location at ${Number(lat).toFixed(4)}°, ${Number(lng).toFixed(4)}°`,
        neighborhood: '',
        city: '',
        country: 'India',
        source: this.name,
      };
    }
  }

  async calculateRoute(origin, destination, mode = 'Taxi') {
    const oLat = typeof origin === 'object' ? Number(origin.lat) : null;
    const oLng = typeof origin === 'object' ? Number(origin.lng) : null;
    const dLat = typeof destination === 'object' ? Number(destination.lat) : null;
    const dLng = typeof destination === 'object' ? Number(destination.lng) : null;

    if (![oLat, oLng, dLat, dLng].every(Number.isFinite)) {
      return {
        origin: { lat: 20.5937, lng: 78.9629 },
        destination: { lat: 20.5937, lng: 78.9629 },
        transportMode: mode,
        distanceKm: 0,
        durationMinutes: 0,
        durationText: 'Unavailable',
        distanceText: 'Unavailable',
        pathCoordinates: [],
        steps: [],
        provider: this.name,
      };
    }

    const cacheKey = `${oLat.toFixed(4)},${oLng.toFixed(4)}->${dLat.toFixed(4)},${dLng.toFixed(4)}|${mode}`;
    const cached = routeCache.get(cacheKey);
    if (cached) return cached;

    let pathCoordinates = [
      { lat: oLat, lng: oLng },
      { lat: dLat, lng: dLng },
    ];
    let roadDistanceKm = null;
    let durationMinutes = null;

    if (mode !== 'Walking') {
      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${oLng},${oLat};${dLng},${dLat}?overview=simplified&geometries=geojson`;
        const data = await fetchJson(osrmUrl, { timeoutMs: 4500 });
        const route = data?.routes?.[0];
        if (route && Number.isFinite(route.distance)) {
          roadDistanceKm = Math.round((route.distance / 1000) * 100) / 100;
          const speed = this.speedProfiles[mode] || this.speedProfiles.Taxi;
          durationMinutes = mode === 'Car' || mode === 'Taxi'
            ? Math.max(3, Math.round(route.duration / 60))
            : Math.max(3, Math.round((roadDistanceKm / speed) * 60 + 5));
          const coords = route.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            pathCoordinates = coords.map(([lng, lat]) => ({ lat, lng }));
          }
        }
      } catch {
        // Fallback to Haversine road estimate below
      }
    }

    if (roadDistanceKm === null) {
      const straightKm = this.calculateHaversineDistanceKm(oLat, oLng, dLat, dLng);
      roadDistanceKm = Math.round(straightKm * (mode === 'Walking' ? 1.15 : 1.28) * 100) / 100;
      const speed = this.speedProfiles[mode] || this.speedProfiles.Taxi;
      durationMinutes = Math.max(3, Math.round((roadDistanceKm / speed) * 60 + (mode === 'Walking' ? 0 : 4)));
    }

    const result = {
      origin: { lat: oLat, lng: oLng },
      destination: { lat: dLat, lng: dLng },
      transportMode: mode,
      distanceKm: roadDistanceKm,
      durationMinutes,
      durationText: `${durationMinutes} mins`,
      distanceText: `${roadDistanceKm} km`,
      pathCoordinates,
      steps: [
        { instruction: `Depart via ${mode}`, distanceKm: Math.round(roadDistanceKm * 40) / 100 },
        { instruction: 'Continue along mapped Indian route corridor', distanceKm: Math.round(roadDistanceKm * 60) / 100 },
      ],
      provider: this.name,
    };

    routeCache.set(cacheKey, result, 60 * 60 * 1000);
    return result;
  }

  async calculateDistance(origin, destination, mode = 'Taxi') {
    const route = await this.calculateRoute(origin, destination, mode);
    return {
      distanceKm: route.distanceKm,
      durationMinutes: route.durationMinutes,
      transportMode: mode,
    };
  }
}

module.exports = new MapProvider();
