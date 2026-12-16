const { fetchJson, requestHttps, TtlCache } = require('../utils/httpClient');
const imageService = require('./image.service');

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
];

const researchCache = new TtlCache(200);
const CACHE_TTL_MS = 60 * 60 * 1000;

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

function inferAttractionMetadata(tags = {}, title = '') {
  const text = `${title} ${Object.values(tags).join(' ')}`.toLowerCase();

  if (tags.natural === 'beach' || /\bbeach\b|coast|seafront|shore/.test(text)) {
    return { category: 'Beaches', durationMinutes: 150, bestTimeOfDay: 'evening', isIndoor: false, defaultHours: 'Open all day (best sunrise & sunset)' };
  }
  if (tags.waterway === 'waterfall' || tags.natural === 'waterfall' || /\bfalls?\b|waterfall|cascade/.test(text)) {
    return { category: 'Waterfalls & Nature', durationMinutes: 180, bestTimeOfDay: 'morning', isIndoor: false, defaultHours: 'Daylight hours (~06:00 AM - 05:30 PM)' };
  }
  if (tags.historic || /\bfort\b|palace|mahal|haveli|tomb|stepwell|vav|ruins|citadel|monument|gate/.test(text)) {
    return { category: 'Heritage & Forts', durationMinutes: 120, bestTimeOfDay: 'morning', isIndoor: false, defaultHours: 'Typically ~08:30 AM - 06:00 PM (confirm locally)' };
  }
  if (tags.tourism === 'museum' || tags.tourism === 'gallery' || /\bmuseum\b|gallery|planetarium|science|memorial/.test(text)) {
    return { category: 'Museums & Culture', durationMinutes: 120, bestTimeOfDay: 'afternoon', isIndoor: true, defaultHours: 'Typically ~10:00 AM - 05:30 PM (often closed Mondays)' };
  }
  if (tags.amenity === 'place_of_worship' || /temple|mandir|masjid|mosque|church|cathedral|basilica|gurudwara|ashram|monastery|gompa|stupa/.test(text)) {
    return { category: 'Temples & Spiritual', durationMinutes: 75, bestTimeOfDay: 'morning', isIndoor: true, defaultHours: 'Typically morning & evening prayer hours' };
  }
  if (tags.tourism === 'viewpoint' || tags.natural === 'peak' || /viewpoint|sunset point|sunrise|hill|peak|valley|pass|ridge/.test(text)) {
    return { category: 'Viewpoints & Peaks', durationMinutes: 90, bestTimeOfDay: 'evening', isIndoor: false, defaultHours: 'Best visibility at sunrise or sunset' };
  }
  if (tags.boundary === 'national_park' || tags.leisure === 'nature_reserve' || tags.tourism === 'zoo' || /sanctuary|national park|wildlife|reserve|tiger|bird/.test(text)) {
    return { category: 'Wildlife & Parks', durationMinutes: 210, bestTimeOfDay: 'morning', isIndoor: false, defaultHours: 'Check forest entry permits & morning safari timings' };
  }
  if (tags.shop === 'mall' || tags.amenity === 'marketplace' || /market|bazaar|bazar|chowk|haat|craft|handloom/.test(text)) {
    return { category: 'Markets & Local Life', durationMinutes: 120, bestTimeOfDay: 'evening', isIndoor: false, defaultHours: 'Typically late morning through evening' };
  }
  if (tags.natural === 'water' || tags.water === 'lake' || /lake|riverfront|backwater|dam|sarovar/.test(text)) {
    return { category: 'Nature & Lakes', durationMinutes: 105, bestTimeOfDay: 'evening', isIndoor: false, defaultHours: 'Daytime and sunset promenade access' };
  }
  return { category: 'Sightseeing', durationMinutes: 90, bestTimeOfDay: 'afternoon', isIndoor: false, defaultHours: 'Confirm local visiting hours before departure' };
}

class IndiaDestinationResearchEngine {
  /**
   * Dynamically query Overpass API across Indian landmarks without hardcoded attraction lists.
   */
  async queryOverpassAttractions(lat, lng, radiusMeters = 22000) {
    const query = `
[out:json][timeout:6];
(
  nwr["tourism"~"^(attraction|viewpoint|museum|gallery|theme_park|zoo|aquarium)$"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["historic"~"^(fort|palace|monument|ruins|memorial|castle|archaeological_site|heritage|city_gate)$"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["natural"~"^(beach|waterfall|peak|cave_entrance|hot_spring)$"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["waterway"="waterfall"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["boundary"="national_park"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["leisure"~"^(nature_reserve|park|garden)$"]["wikipedia"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["amenity"="place_of_worship"]["wikipedia"]["name"](around:${radiusMeters},${lat},${lng});
  nwr["amenity"="marketplace"]["name"](around:${radiusMeters},${lat},${lng});
);
out tags center 120;
`.trim();

    const body = new URLSearchParams({ data: query }).toString();

    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const res = await requestHttps(endpoint, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          },
          body,
          timeoutMs: 5500,
        });
        if (!res.ok || !res.text.trim().startsWith('{')) continue;
        const payload = JSON.parse(res.text);
        if (Array.isArray(payload.elements)) {
          return payload.elements;
        }
      } catch (err) {
        console.warn(`[IndiaResearch] Overpass endpoint ${new URL(endpoint).hostname} skipped:`, err.message);
      }
    }
    return [];
  }

  /**
   * Fast Photon / Nominatim bounded attraction search when Overpass mirrors are busy.
   */
  async queryPhotonAttractions(destinationName, lat, lng, radiusKm = 35) {
    const queries = ['beach', 'fort', 'temple', 'waterfall', 'museum', 'viewpoint'];
    const found = [];
    try {
      const responses = await Promise.all(
        queries.map((q) =>
          fetchJson(
            `https://photon.komoot.io/api/?q=${encodeURIComponent(`${q} ${destinationName}`)}&lat=${lat}&lon=${lng}&limit=10&location_bias_scale=0.6`,
            { timeoutMs: 5000 }
          ).catch(() => ({ features: [] }))
        )
      );
      for (const r of responses) {
        for (const f of r?.features || []) {
          const p = f.properties || {};
          if (String(p.countrycode || '').toUpperCase() !== 'IN' || !p.name) continue;
          if (p.osm_key === 'highway' || /\b(road|street|school|institute|college|university|hospital|clinic|bank|office|apartment|residency|colony|nagar|chowk|lane|marg|showroom|agency)\b/i.test(p.name)) continue;
          const [pLng, pLat] = f.geometry?.coordinates || [];
          const distKm = haversineKm(lat, lng, pLat, pLng);
          if (distKm > radiusKm) continue;
          const meta = inferAttractionMetadata({ natural: p.osm_value, historic: p.osm_key === 'historic' ? p.osm_value : undefined, tourism: p.osm_key === 'tourism' ? p.osm_value : undefined }, p.name);
          found.push({
            id: `photon-${p.osm_type || 'n'}-${p.osm_id || found.length}`,
            name: p.name,
            category: meta.category,
            description: `${meta.category} near ${p.city || destinationName}${p.state ? `, ${p.state}` : ''}.`,
            coordinates: { lat: pLat, lng: pLng },
            distanceFromCenterKm: distKm,
            location: [p.city || p.district || destinationName, p.state].filter(Boolean).join(', '),
            durationMinutes: meta.durationMinutes,
            bestTimeOfDay: meta.bestTimeOfDay,
            isIndoor: meta.isIndoor,
            openingHours: meta.defaultHours,
            imageUrl: null,
            mapUrl: `https://www.openstreetmap.org/?mlat=${pLat}&mlon=${pLng}#map=16/${pLat}/${pLng}`,
            source: 'PHOTON_OSM',
            score: 45 + Math.max(0, 20 - distKm * 0.4),
          });
        }
      }
    } catch {
      // Non-fatal
    }
    return found;
  }

  /**
   * Dynamically query Wikipedia Geosearch + Search around coordinates for real Indian landmarks,
   * summaries, and verified PageImages photos.
   */
  async queryWikipediaNearbyAndSearch(destinationName, stateName, lat, lng, radiusMeters = 20000) {
    const resultsMap = new Map();

    try {
      const geoParams = new URLSearchParams({
        action: 'query',
        list: 'geosearch',
        gscoord: `${lat}|${lng}`,
        gsradius: '10000',
        gslimit: '40',
        format: 'json',
        origin: '*',
      });
      const geoData = await fetchJson(`https://en.wikipedia.org/w/api.php?${geoParams}`, { timeoutMs: 8000 });
      for (const item of geoData?.query?.geosearch || []) {
        if (!item?.title) continue;
        if (/^(List of|District|Taluka|Tehsil|Lok Sabha|Vidhan Sabha|Railway station|Airport|National Highway)/i.test(item.title)) continue;
        resultsMap.set(item.pageid, {
          pageid: item.pageid,
          title: item.title,
          lat: item.lat,
          lng: item.lon,
          distanceKm: item.dist ? Math.round((item.dist / 1000) * 10) / 10 : haversineKm(lat, lng, item.lat, item.lon),
        });
      }
    } catch (err) {
      console.warn('[IndiaResearch] Wikipedia geosearch warning:', err.message);
    }

    const searchQuery = [destinationName, stateName, 'India', 'tourist attractions landmarks'].filter(Boolean).join(' ');
    try {
      const srParams = new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: searchQuery,
        srlimit: '20',
        format: 'json',
        origin: '*',
      });
      const srData = await fetchJson(`https://en.wikipedia.org/w/api.php?${srParams}`, { timeoutMs: 8000 });
      for (const item of srData?.query?.search || []) {
        if (!item?.title || resultsMap.has(item.pageid)) continue;
        if (/^(Tourism in|List of|Culture of|History of|Geography of|Economy of|Transport in)/i.test(item.title)) continue;
        resultsMap.set(item.pageid, {
          pageid: item.pageid,
          title: item.title,
          lat: null,
          lng: null,
          distanceKm: null,
        });
      }
    } catch (err) {
      console.warn('[IndiaResearch] Wikipedia search warning:', err.message);
    }

    const pageIds = Array.from(resultsMap.keys()).slice(0, 45);
    if (pageIds.length === 0) return [];

    const enriched = [];
    for (let i = 0; i < pageIds.length; i += 20) {
      const batchIds = pageIds.slice(i, i + 20);
      try {
        const infoParams = new URLSearchParams({
          action: 'query',
          pageids: batchIds.join('|'),
          prop: 'extracts|pageimages|coordinates|info',
          exintro: '1',
          explaintext: '1',
          exsentences: '2',
          pithumbsize: '900',
          piprop: 'thumbnail|name',
          inprop: 'url',
          format: 'json',
          origin: '*',
        });
        const infoData = await fetchJson(`https://en.wikipedia.org/w/api.php?${infoParams}`, { timeoutMs: 8000 });
        const pages = infoData?.query?.pages || {};
        for (const page of Object.values(pages)) {
          if (!page?.title || page.missing) continue;
          const base = resultsMap.get(page.pageid) || {};
          const coord = page.coordinates?.[0];
          const pLat = coord?.lat ?? base.lat;
          const pLng = coord?.lon ?? base.lng;
          if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;

          const distKm = haversineKm(lat, lng, pLat, pLng);
          if (distKm > 120) continue;

          const extract = (page.extract || '').trim();
          const titleLower = page.title.toLowerCase();
          if (titleLower === destinationName.toLowerCase()) continue;
          if (/\b(politician|cricketer|actor|actress|film|album|constituency|election|airport|railway station)\b/i.test(extract)) continue;

          const meta = inferAttractionMetadata({}, page.title + ' ' + extract);
          enriched.push({
            id: `wiki-${page.pageid}`,
            name: page.title,
            category: meta.category,
            description: extract || `Verified Indian point of interest near ${destinationName}.`,
            coordinates: { lat: pLat, lng: pLng },
            distanceFromCenterKm: distKm,
            location: `${destinationName}${stateName ? `, ${stateName}` : ''}`,
            durationMinutes: meta.durationMinutes,
            bestTimeOfDay: meta.bestTimeOfDay,
            isIndoor: meta.isIndoor,
            openingHours: meta.defaultHours,
            imageUrl: page.thumbnail?.source || null,
            imageSourceUrl: page.fullurl || null,
            imageAttribution: page.thumbnail?.source ? 'Wikipedia / Wikimedia Commons contributors' : '',
            mapUrl: `https://www.openstreetmap.org/?mlat=${pLat}&mlon=${pLng}#map=16/${pLat}/${pLng}`,
            wikipediaUrl: page.fullurl || null,
            source: 'WIKIPEDIA_GEOSEARCH',
            score: (page.thumbnail?.source ? 40 : 15) + (meta.category !== 'Sightseeing' ? 25 : 10) + Math.max(0, 30 - distKm * 0.4),
          });
        }
      } catch (err) {
        console.warn('[IndiaResearch] Wikipedia batch details warning:', err.message);
      }
    }

    return enriched;
  }

  /**
   * Optional Google Places API enhancement when GOOGLE_PLACES_API_KEY or GOOGLE_MAPS_API_KEY is configured.
   */
  async queryGooglePlacesAttractions(destinationName, stateName, lat, lng) {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || /your_|mock/i.test(apiKey)) return [];

    try {
      const res = await requestHttps('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount,places.regularOpeningHours,places.photos,places.editorialSummary',
        },
        body: JSON.stringify({
          textQuery: `top tourist attractions in ${destinationName} ${stateName || ''} India`,
          locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 30000 } },
          maxResultCount: 20,
          regionCode: 'IN',
        }),
        timeoutMs: 8000,
      });
      if (!res.ok) return [];
      const payload = JSON.parse(res.text);
      return (payload.places || []).map((place) => {
        const name = place.displayName?.text || '';
        const pLat = place.location?.latitude;
        const pLng = place.location?.longitude;
        const meta = inferAttractionMetadata({}, `${name} ${(place.types || []).join(' ')}`);
        const photoName = place.photos?.[0]?.name;
        const photoUrl = photoName
          ? `/api/images/proxy?url=${encodeURIComponent(`https://places.googleapis.com/v1/${photoName}/media?key=${apiKey}&maxWidthPx=900`)}`
          : null;
        return {
          id: `gplace-${place.id}`,
          name,
          category: meta.category,
          description: place.editorialSummary?.text || `${name} in ${destinationName}, India.`,
          coordinates: { lat: pLat, lng: pLng },
          distanceFromCenterKm: haversineKm(lat, lng, pLat, pLng),
          location: place.formattedAddress || `${destinationName}, India`,
          durationMinutes: meta.durationMinutes,
          bestTimeOfDay: meta.bestTimeOfDay,
          isIndoor: meta.isIndoor,
          openingHours: place.regularOpeningHours?.weekdayDescriptions?.[0] || meta.defaultHours,
          rating: place.rating || null,
          reviewsCount: place.userRatingCount || null,
          imageUrl: photoUrl,
          imageSourceUrl: 'https://maps.google.com/?q=' + encodeURIComponent(`${name} ${destinationName}`),
          imageAttribution: place.photos?.[0]?.authorAttributions?.[0]?.displayName || 'Google Places contributor',
          mapUrl: `https://www.google.com/maps/search/?api=1&query=${pLat},${pLng}`,
          source: 'GOOGLE_PLACES',
          score: 75 + (place.rating || 4) * 5,
        };
      }).filter((item) => item.name && Number.isFinite(item.coordinates.lat));
    } catch (err) {
      console.warn('[IndiaResearch] Google Places attractions warning:', err.message);
      return [];
    }
  }

  /**
   * Main location-agnostic dynamic research method for ANY resolved Indian destination.
   */
  async researchIndianDestination(destContext, options = {}) {
    if (!destContext?.latitude || !destContext?.longitude) {
      return { attractions: [], subRegions: [], researchSources: [] };
    }

    const cacheKey = `${destContext.name}|${destContext.state}|${destContext.latitude.toFixed(3)}|${destContext.longitude.toFixed(3)}`.toLowerCase();
    const cached = researchCache.get(cacheKey);
    if (cached && !options.bypassCache) {
      return cached;
    }

    const { name, state, latitude: lat, longitude: lng, destinationType } = destContext;
    const baseRadius = ['STATE', 'ISLAND', 'NATIONAL_PARK', 'VALLEY'].includes(destinationType) ? 35000 : 22000;

    // Fetch Overpass, Wikipedia, Photon, and optional Google Places in parallel
    const [osmInitial, wikiPlaces, photonAttractions, googlePlaces] = await Promise.all([
      this.queryOverpassAttractions(lat, lng, baseRadius),
      this.queryWikipediaNearbyAndSearch(name, state, lat, lng, baseRadius),
      this.queryPhotonAttractions(name, lat, lng, Math.round(baseRadius / 1000) + 15),
      this.queryGooglePlacesAttractions(name, state, lat, lng),
    ]);

    let osmElements = osmInitial;
    if (osmElements.length > 0 && osmElements.length < 5 && wikiPlaces.length < 6 && baseRadius < 45000) {
      osmElements = await this.queryOverpassAttractions(lat, lng, 45000);
    }

    const osmAttractions = osmElements.flatMap((el) => {
      const tags = el.tags || {};
      const spotName = (tags['name:en'] || tags.name || '').trim();
      const coords = el.center || el;
      if (!spotName || spotName.length < 3 || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lon)) return [];
      if (spotName.toLowerCase() === name.toLowerCase()) return [];

      const meta = inferAttractionMetadata(tags, spotName);
      const distKm = haversineKm(lat, lng, coords.lat, coords.lon);
      const locality = tags['addr:suburb'] || tags['addr:city'] || tags['addr:town'] || tags['addr:village'] || state || name;
      const hasWiki = Boolean(tags.wikipedia || tags.wikidata);

      let priority = 20;
      if (hasWiki) priority += 25;
      if (tags.historic) priority += 18;
      if (['beach', 'waterfall', 'peak'].includes(tags.natural) || tags.waterway === 'waterfall') priority += 18;
      if (['attraction', 'viewpoint', 'museum'].includes(tags.tourism)) priority += 15;
      if (tags.boundary === 'national_park') priority += 20;
      priority += Math.max(0, 20 - distKm * 0.4);

      return [{
        id: `osm-${el.type}-${el.id}`,
        name: spotName,
        category: meta.category,
        description: tags.description || `${meta.category} located near ${locality}, ${state || 'India'}.`,
        coordinates: { lat: Number(coords.lat), lng: Number(coords.lon) },
        distanceFromCenterKm: distKm,
        location: locality === name ? `${name}${state ? `, ${state}` : ''}` : `${locality}, ${name}`,
        durationMinutes: meta.durationMinutes,
        bestTimeOfDay: meta.bestTimeOfDay,
        isIndoor: meta.isIndoor,
        openingHours: tags.opening_hours || meta.defaultHours,
        wikipediaTag: tags.wikipedia || null,
        imageUrl: null,
        imageSourceUrl: null,
        imageAttribution: '',
        mapUrl: `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lon}#map=16/${coords.lat}/${coords.lon}`,
        source: 'OPENSTREETMAP_OVERPASS',
        score: priority,
      }];
    });

    // Merge & deduplicate by normalized name or near-identical coordinates (<250m with token overlap)
    const combined = [...googlePlaces, ...wikiPlaces, ...osmAttractions, ...photonAttractions].sort((a, b) => b.score - a.score);
    const merged = [];
    const seenKeys = new Set();

    for (const item of combined) {
      const normName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!normName || seenKeys.has(normName)) continue;

      const existingSimilar = merged.find((m) => {
        const dist = haversineKm(m.coordinates.lat, m.coordinates.lng, item.coordinates.lat, item.coordinates.lng);
        const mNorm = m.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        return dist < 0.3 && (mNorm.includes(normName.slice(0, 6)) || normName.includes(mNorm.slice(0, 6)));
      });

      if (existingSimilar) {
        if (!existingSimilar.imageUrl && item.imageUrl) {
          existingSimilar.imageUrl = item.imageUrl;
          existingSimilar.imageSourceUrl = item.imageSourceUrl;
          existingSimilar.imageAttribution = item.imageAttribution;
        }
        if (existingSimilar.description.length < item.description.length) {
          existingSimilar.description = item.description;
        }
        if (!existingSimilar.rating && item.rating) {
          existingSimilar.rating = item.rating;
          existingSimilar.reviewsCount = item.reviewsCount;
        }
        continue;
      }

      seenKeys.add(normName);
      merged.push(item);
    }

    // Fetch real Wikimedia / Wikipedia images for top 14 attractions missing photos (2 concurrent workers to stay polite to Wikimedia)
    const targetForPhotos = merged.slice(0, 14);
    let idx = 0;
    const photoWorkers = Array.from({ length: Math.min(2, targetForPhotos.length) }, async () => {
      while (idx < targetForPhotos.length) {
        const spot = targetForPhotos[idx++];
        if (spot.imageUrl) continue;
        try {
          const verified = await imageService.fetchStrictLocationPhoto(spot.name, `${name} ${state || ''}`);
          if (verified?.url) {
            spot.imageUrl = verified.url;
            spot.imageSourceUrl = verified.sourceUrl || '';
            spot.imageAttribution = verified.attribution || '';
            spot.imageLicenseName = verified.licenseName || '';
            spot.imageLicenseUrl = verified.licenseUrl || '';
          }
        } catch {
          // Leave imageUrl null when unavailable
        }
      }
    });
    await Promise.all(photoWorkers);

    // Derive dynamic sub-regions from actual attraction localities
    const subRegions = [...new Set(
      merged
        .map((a) => String(a.location || '').split(',')[0].trim())
        .filter((loc) => loc && loc.length > 2 && loc.toLowerCase() !== 'india')
    )].slice(0, 8);

    const sources = [];
    if (osmAttractions.length) sources.push('OpenStreetMap Overpass');
    if (photonAttractions.length) sources.push('OpenStreetMap Photon');
    if (wikiPlaces.length) sources.push('Wikipedia Geosearch');
    if (googlePlaces.length) sources.push('Google Places');

    const result = {
      attractions: merged.slice(0, 40),
      subRegions,
      researchSources: sources,
      totalDiscovered: merged.length,
    };

    researchCache.set(cacheKey, result, CACHE_TTL_MS);
    return result;
  }
}

module.exports = new IndiaDestinationResearchEngine();
