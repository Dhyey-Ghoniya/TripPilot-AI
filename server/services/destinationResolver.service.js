const mongoose = require('mongoose');
const Destination = require('../models/Destination');
const { fetchJson, TtlCache } = require('../utils/httpClient');
const imageService = require('./image.service');
const indiaResearch = require('./indiaResearch.service');

const SPECIAL_DESTINATIONS = [
  'moon', 'luna', 'mars', 'jupiter', 'saturn', 'venus', 'mercury', 'pluto',
  'space', 'international space station', 'iss', 'hogwarts', 'narnia',
  'atlantis', 'asgard', 'krypton', 'middle earth', 'mordor', 'shire', 'death star', 'wakanda', 'gotham', 'metropolis',
];

const INTERNATIONAL_EXPLICIT_PATTERNS = [
  /\b(uae|united arab emirates|dubai|abu dhabi|sharjah|japan|tokyo|kyoto|osaka|france|paris|nice|italy|rome|milan|venice|amalfi|uk|united kingdom|london|england|scotland|usa|united states|new york|los angeles|san francisco|chicago|iceland|reykjavik|thailand|bangkok|phuket|krabi|indonesia|bali|singapore|malaysia|kuala lumpur|vietnam|hanoi|switzerland|zurich|geneva|maldives|sri lanka|colombo|nepal|kathmandu|pokhara|bhutan|thimphu|paro|turkey|istanbul|egypt|cairo|australia|sydney|melbourne|canada|toronto|vancouver|germany|berlin|spain|madrid|barcelona|greece|santorini|athens|south africa|cape town|argentina|buenos aires|korea|seoul|europe|africa|america)\b/i,
];

const VALID_OSM_PLACE_CLASSES = new Set([
  'place',
  'boundary',
  'natural',
  'waterway',
  'leisure',
  'historic',
  'tourism',
]);

const DISALLOWED_OSM_LOCAL_TYPES = new Set([
  'hotel', 'motel', 'guest_house', 'hostel', 'apartment', 'apartments',
  'chalet', 'restaurant', 'cafe', 'fast_food', 'bar', 'pub', 'shop',
  'mall', 'supermarket', 'house', 'residential', 'commercial', 'industrial',
]);

const INDIA_STATES_AND_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

const geocodeResultCache = new TtlCache(300);
let lastNominatimCallAt = 0;

const normalizeText = (s = '') =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

async function throttleNominatim() {
  const waitMs = Math.max(0, 1050 - (Date.now() - lastNominatimCallAt));
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  lastNominatimCallAt = Date.now();
}

class DestinationResolverService {
  /**
   * Split multi-destination queries like "Jaipur and Udaipur" or "Manali, Kasol".
   */
  parseDestinationList(rawQuery = '') {
    if (!rawQuery || typeof rawQuery !== 'string') return [];
    const cleaned = rawQuery.trim();
    if (!cleaned) return [];

    // Preserve names with ", State" like "Chopta, Uttarakhand" or "Tirthan Valley, Himachal Pradesh"
    const commaParts = cleaned.split(/\s*,\s*/);
    if (
      commaParts.length === 2 &&
      INDIA_STATES_AND_UTS.some((s) => s.toLowerCase() === commaParts[1].toLowerCase() || commaParts[1].toLowerCase() === 'india')
    ) {
      return [cleaned];
    }

    return cleaned
      .split(/\s+(?:and|&|\+)\s+|\s*;\s*/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
  }

  /**
   * Dynamically resolve ANY Indian location (state, city, town, village, beach, waterfall, valley, park)
   * without relying on predefined internal destination lists.
   */
  async resolveDestination(destinationQuery, options = {}) {
    if (!destinationQuery || typeof destinationQuery !== 'string' || !destinationQuery.trim()) {
      return {
        isResolved: false,
        error: 'DESTINATION_REQUIRED',
        message: 'Which Indian destination would you like to explore?',
      };
    }

    const cleanQuery = destinationQuery.trim();
    const lowerQuery = cleanQuery.toLowerCase();

    if (SPECIAL_DESTINATIONS.some((s) => new RegExp(`\\b${s}\\b`, 'i').test(lowerQuery))) {
      return {
        isResolved: false,
        isSpecialDestination: true,
        isInternational: false,
        name: cleanQuery,
        error: 'SPECIAL_DESTINATION_NOT_SUPPORTED',
        message: `TripPilot AI is dedicated to real-world travel planning within India only. "${cleanQuery}" cannot be planned as a travel itinerary.`,
      };
    }

    // Fast path cache check
    const cacheKey = `${lowerQuery}|${options.includeResearch !== false ? 'full' : 'geo'}`;
    const cached = geocodeResultCache.get(cacheKey);
    if (cached) return cached;

    // 1. Query Global + India geocoders dynamically (no hardcoded city list!)
    const { indiaMatches, globalMatches } = await this.queryGeocoders(cleanQuery);

    // 2. Check if query clearly refers to an international destination (and never silently swap it!)
    const internationalVerdict = this.detectInternationalQuery(cleanQuery, indiaMatches, globalMatches);
    if (internationalVerdict) {
      return internationalVerdict;
    }

    // 3. Check MongoDB cache only for verified Indian locations when network geocoders didn't return anything
    if (indiaMatches.length === 0 && mongoose.connection?.readyState === 1) {
      try {
        const searchRegex = new RegExp(`^${cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        const dbMatch = await Destination.findOne({
          $or: [
            { name: searchRegex },
            { city: searchRegex },
            { slug: lowerQuery.replace(/\s+/g, '-') },
          ],
          country: /^india$/i,
          isActive: true,
        }).lean();

        if (dbMatch && Number.isFinite(dbMatch.latitude || dbMatch.coordinates?.lat)) {
          const lat = dbMatch.latitude || dbMatch.coordinates?.lat;
          const lng = dbMatch.longitude || dbMatch.coordinates?.lng;
          if (lat !== 0 && lng !== 0) {
            const formatted = await this.buildResolvedContext(
              {
                name: dbMatch.name,
                city: dbMatch.city || dbMatch.name,
                district: '',
                state: dbMatch.state || '',
                latitude: lat,
                longitude: lng,
                type: 'CITY',
                source: 'MONGODB_INDIA_CACHE',
              },
              options
            );
            geocodeResultCache.set(cacheKey, formatted, 30 * 60 * 1000);
            return formatted;
          }
        }
      } catch (err) {
        console.warn('[DestinationResolver] DB lookup warning:', err.message);
      }
    }

    // 4. Unknown / Unresolvable location: ask user for clarification instead of inventing coordinates
    if (indiaMatches.length === 0) {
      return {
        isResolved: false,
        error: 'DESTINATION_NOT_FOUND',
        query: cleanQuery,
        message: `I could not locate "${cleanQuery}" within India. Please check the spelling or include the nearby town, district, or Indian state (for example, "Tirthan Valley, Himachal Pradesh").`,
      };
    }

    // 5. Ambiguity detection among multiple distinct Indian places
    if (!cleanQuery.includes(',') && indiaMatches.length > 1) {
      const ambiguity = this.checkIndianAmbiguity(cleanQuery, indiaMatches);
      if (ambiguity) return ambiguity;
    }

    const best = indiaMatches[0];
    const resolved = await this.buildResolvedContext(best, options);

    // Background cache to MongoDB (never blocks planning, never restricts destinations)
    this.cacheResearchedDestination(resolved).catch((err) =>
      console.warn('[DestinationResolver] Background cache save warning:', err.message)
    );

    geocodeResultCache.set(cacheKey, resolved, 30 * 60 * 1000);
    return resolved;
  }

  /**
   * Resolve multiple Indian destinations in a single trip (e.g. Jaipur and Udaipur).
   */
  async resolveMultipleIndianDestinations(queryString, options = {}) {
    const names = this.parseDestinationList(queryString);
    if (names.length === 0) {
      return [await this.resolveDestination(queryString, options)];
    }
    const results = [];
    for (const part of names) {
      const res = await this.resolveDestination(part, options);
      results.push(res);
    }
    return results;
  }

  /**
   * Query Open-Meteo Geocoding + OpenStreetMap Nominatim in parallel.
   */
  async queryGeocoders(query) {
    const [openMeteoIndia, openMeteoGlobal, nominatimIndia, photonIndia] = await Promise.all([
      this._fetchOpenMeteo(query, 'IN'),
      this._fetchOpenMeteo(query, null),
      this._fetchNominatim(query, 'in'),
      this._fetchPhotonIndia(query),
    ]);

    let nominatimGlobal = [];
    if ((openMeteoIndia.length === 0 && nominatimIndia.length === 0 && photonIndia.length === 0) || INTERNATIONAL_EXPLICIT_PATTERNS.some((rx) => rx.test(query))) {
      nominatimGlobal = await this._fetchNominatim(query, null);
    }

    // If valley/region queries like "Tirthan Valley" missed direct hits, retry Photon/Nominatim with trimmed suffix and Wikipedia India fallback
    let extraIndia = [];
    if (nominatimIndia.length === 0 && photonIndia.length === 0 && /\s+(valley|falls|waterfall|hills|hill station|range|sanctuary|park)$/i.test(query)) {
      const trimmed = query.replace(/\s+(valley|falls|waterfall|hills|hill station|range)$/i, '').trim();
      const [ph2, nom2, wiki2] = await Promise.all([
        this._fetchPhotonIndia(trimmed),
        this._fetchNominatim(trimmed, 'in'),
        this._fetchWikipediaIndiaFallback(query),
      ]);
      extraIndia = [...nom2, ...ph2, ...wiki2];
    } else if (nominatimIndia.length === 0 && photonIndia.length === 0 && openMeteoIndia.length === 0) {
      extraIndia = await this._fetchWikipediaIndiaFallback(query);
    }

    const combinedIndia = this._mergeIndiaCandidates([...nominatimIndia, ...photonIndia, ...extraIndia], openMeteoIndia, query);
    const combinedGlobal = [
      ...openMeteoGlobal.map((item) => ({
        name: item.name,
        country: item.country || '',
        countryCode: (item.country_code || '').toUpperCase(),
        state: item.admin1 || '',
        population: item.population || 0,
        featureCode: item.feature_code || '',
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
      })),
      ...nominatimGlobal.map((item) => ({
        name: item.namedetails?.['name:en'] || item.name || item.display_name?.split(',')[0] || query,
        country: item.address?.country || '',
        countryCode: (item.address?.country_code || '').toUpperCase(),
        state: item.address?.state || '',
        population: 0,
        importance: item.importance || 0,
        osmClass: item.category || item.class,
        osmType: item.type,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      })),
    ];

    return { indiaMatches: combinedIndia, globalMatches: combinedGlobal };
  }

  async _fetchPhotonIndia(query) {
    try {
      const params = new URLSearchParams({ q: query, lat: '22.5', lon: '78.9', limit: '8', lang: 'en' });
      const data = await fetchJson(`https://photon.komoot.io/api/?${params}`, { timeoutMs: 6000 });
      return (data?.features || [])
        .filter((f) => String(f?.properties?.countrycode || '').toUpperCase() === 'IN')
        .map((f) => {
          const p = f.properties || {};
          const [lon, lat] = f.geometry?.coordinates || [];
          return {
            name: p.name || query,
            category: p.osm_key || 'place',
            type: p.osm_value || 'locality',
            lat,
            lon,
            importance: p.type === 'state' || p.osm_value === 'administrative' ? 0.85 : 0.45,
            address: {
              country_code: 'in',
              state: p.state || '',
              state_district: p.county || p.district || '',
              city: p.city || p.name || '',
            },
            display_name: [p.name, p.city, p.state, 'India'].filter(Boolean).join(', '),
          };
        });
    } catch {
      return [];
    }
  }

  async _fetchWikipediaIndiaFallback(query) {
    try {
      const sr = await fetchJson(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${query} India`)}&srlimit=4&format=json&origin=*`,
        { timeoutMs: 6000 }
      );
      const pageIds = (sr?.query?.search || []).map((x) => x.pageid).slice(0, 4);
      if (pageIds.length === 0) return [];
      const info = await fetchJson(
        `https://en.wikipedia.org/w/api.php?action=query&pageids=${pageIds.join('|')}&prop=coordinates|extracts&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`,
        { timeoutMs: 6000 }
      );
      const qWords = normalizeText(query).split(/\s+/).filter((w) => w.length >= 3);
      const out = [];
      for (const page of Object.values(info?.query?.pages || {})) {
        const c = page?.coordinates?.[0];
        if (!c || c.lat < 6 || c.lat > 38 || c.lon < 68 || c.lon > 98) continue;
        const text = normalizeText(`${page.title} ${page.extract || ''}`);
        if (!qWords.some((w) => text.includes(w))) continue;
        out.push({
          name: page.title || query,
          category: 'natural',
          type: /valley/i.test(query) ? 'valley' : 'locality',
          lat: c.lat,
          lon: c.lon,
          importance: 0.5,
          address: { country_code: 'in', state: '', city: page.title },
          display_name: `${page.title}, India`,
        });
      }
      return out;
    } catch {
      return [];
    }
  }

  async _fetchOpenMeteo(query, countryCode = null) {
    try {
      const params = new URLSearchParams({
        name: query,
        count: '10',
        language: 'en',
        format: 'json',
      });
      if (countryCode) params.set('countryCode', countryCode);
      const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { timeoutMs: 7000 });
      return Array.isArray(data?.results) ? data.results : [];
    } catch (err) {
      console.warn('[DestinationResolver] Open-Meteo geocoding warning:', err.message);
      return [];
    }
  }

  async _fetchNominatim(query, countryCode = 'in') {
    try {
      await throttleNominatim();
      const params = new URLSearchParams({
        q: query,
        format: 'jsonv2',
        limit: '8',
        addressdetails: '1',
        namedetails: '1',
      });
      if (countryCode) params.set('countrycodes', countryCode);
      const data = await fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, { timeoutMs: 8000 });
      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[DestinationResolver] Nominatim geocoding warning:', err.message);
      return [];
    }
  }

  _mergeIndiaCandidates(nominatimIndia = [], openMeteoIndia = [], rawQuery = '') {
    const queryNorm = normalizeText(rawQuery);
    const candidates = [];

    for (const item of nominatimIndia) {
      const osmClass = String(item.category || item.class || '').toLowerCase();
      const osmType = String(item.type || '').toLowerCase();
      const cc = String(item.address?.country_code || 'in').toLowerCase();
      if (cc !== 'in') continue;
      if (!VALID_OSM_PLACE_CLASSES.has(osmClass) && osmClass !== 'landuse') continue;
      if (DISALLOWED_OSM_LOCAL_TYPES.has(osmType)) continue;
      if (osmClass === 'highway' || osmClass === 'shop' || osmClass === 'amenity') continue;

      const addr = item.address || {};
      const state = addr.state || addr.state_district || '';
      const district = addr.state_district || addr.county || '';
      const rawPlaceName = (item.namedetails?.['name:en'] || item.name || addr.city || addr.town || addr.village || state || rawQuery).trim();
      // Prefer readable Latin name when user searched in Latin script and OSM primary tag is regional script
      const isNonLatin = /[^\u0000-\u024f]/.test(rawPlaceName);
      const name = isNonLatin && !/[^\u0000-\u024f]/.test(rawQuery)
        ? rawQuery.trim().replace(/\b\w/g, (c) => c.toUpperCase())
        : rawPlaceName;

      const city = addr.city || addr.town || addr.village || addr.hamlet || addr.state || name;
      const destType = this.inferDestinationTypeFromOsm(osmClass, osmType, name);

      const exactTitleBoost = normalizeText(name) === queryNorm ? 35 : 0;
      const stateOrAdminBoost = ['state', 'administrative', 'city', 'town'].includes(osmType) ? 45 : osmType === 'village' ? 10 : 20;

      candidates.push({
        name,
        canonicalName: [name, state && normalizeText(state) !== normalizeText(name) ? state : null, 'India'].filter(Boolean).join(', '),
        city: city || name,
        district,
        state,
        country: 'India',
        countryCode: 'IN',
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        boundingBox: item.boundingbox ? item.boundingbox.map(Number) : null,
        destinationType: destType,
        importance: Number(item.importance || 0) * 100 + exactTitleBoost + stateOrAdminBoost,
        population: 0,
        source: 'NOMINATIM_INDIA',
      });
    }

    for (const item of openMeteoIndia) {
      if ((item.country_code || '').toUpperCase() !== 'IN') continue;
      const name = (item.name || rawQuery).trim();
      const state = item.admin1 || '';
      const district = item.admin2 || '';
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      const destType = this.inferDestinationType(item.feature_code, name);
      const pop = Number(item.population || 0);

      const existing = candidates.find(
        (c) =>
          normalizeText(c.name) === normalizeText(name) &&
          (!c.state || !state || normalizeText(c.state) === normalizeText(state))
      );

      if (existing) {
        existing.population = Math.max(existing.population, pop);
        if (!existing.state && state) existing.state = state;
        if (!existing.district && district) existing.district = district;
        continue;
      }

      const popScore = pop > 0 ? Math.log10(pop + 10) * 12 : 0;
      candidates.push({
        name,
        canonicalName: [name, state && normalizeText(state) !== normalizeText(name) ? state : null, 'India'].filter(Boolean).join(', '),
        city: name,
        district,
        state,
        country: 'India',
        countryCode: 'IN',
        latitude: lat,
        longitude: lng,
        boundingBox: null,
        destinationType: destType,
        importance: (normalizeText(name) === queryNorm ? 25 : 10) + popScore,
        population: pop,
        source: 'OPEN_METEO_INDIA',
      });
    }

    return candidates.sort((a, b) => (b.importance || 0) - (a.importance || 0));
  }

  detectInternationalQuery(rawQuery, indiaMatches, globalMatches) {
    const queryLower = rawQuery.toLowerCase();

    // Explicit foreign mention like "Dubai", "Paris, France", "Tokyo Japan"
    if (INTERNATIONAL_EXPLICIT_PATTERNS.some((rx) => rx.test(rawQuery)) && indiaMatches.length === 0) {
      const foreignHit = globalMatches.find((m) => m.countryCode && m.countryCode !== 'IN');
      const label = foreignHit ? `${foreignHit.name}${foreignHit.country ? `, ${foreignHit.country}` : ''}` : rawQuery;
      return this.buildInternationalRejection(rawQuery, label, foreignHit?.country || '');
    }

    const nonIndiaMatches = globalMatches.filter((m) => m.countryCode && m.countryCode !== 'IN');
    if (nonIndiaMatches.length === 0) return null;

    const topForeign = nonIndiaMatches.slice().sort((a, b) => (b.population || 0) - (a.population || 0))[0];
    const hasExplicitForeignHint = INTERNATIONAL_EXPLICIT_PATTERNS.some((rx) => rx.test(rawQuery));

    // Reject if there are no Indian matches and foreign matches exist
    if (indiaMatches.length === 0) {
      return this.buildInternationalRejection(rawQuery, topForeign.name || rawQuery, topForeign.country || '');
    }

    // Reject if user wrote a famous foreign city (e.g. "Paris" or "Dubai") and the only Indian hits are tiny hamlets (< 5k pop) or vague non-exact substrings
    const bestIndia = indiaMatches[0];
    const bestIndiaExact = bestIndia.name.toLowerCase() === queryLower;
    if (hasExplicitForeignHint && (!bestIndiaExact || (topForeign.population || 0) > (bestIndia.population || 0) * 10)) {
      return this.buildInternationalRejection(rawQuery, topForeign.name || rawQuery, topForeign.country || '');
    }
    if (!bestIndiaExact && (topForeign.population || 0) > 100000) {
      return this.buildInternationalRejection(rawQuery, topForeign.name || rawQuery, topForeign.country || '');
    }

    return null;
  }

  buildInternationalRejection(rawQuery, displayName, detectedCountry) {
    return {
      isResolved: false,
      isInternational: true,
      error: 'INTERNATIONAL_DESTINATION_NOT_SUPPORTED',
      query: rawQuery,
      detectedCountry: detectedCountry || 'Outside India',
      message: `TripPilot AI currently supports travel planning within India only. ${displayName}${detectedCountry && !displayName.includes(detectedCountry) ? ` (${detectedCountry})` : ''} is an international destination and is not supported. Please enter any destination in India (such as a state, city, hill station, beach, village, or landmark).`,
    };
  }

  checkIndianAmbiguity(rawQuery, indiaMatches) {
    const queryNorm = normalizeText(rawQuery);
    const exactMatches = indiaMatches.filter((m) => normalizeText(m.name) === queryNorm);
    if (exactMatches.length <= 1) return null;

    // Deduplicate by state, keeping the highest population/prominence entry per state
    const byStateMap = new Map();
    for (const m of exactMatches) {
      const stateKey = normalizeText(m.state || m.district || 'india');
      const existing = byStateMap.get(stateKey);
      if (!existing || (m.population || 0) > (existing.population || 0) || (m.importance || 0) > (existing.importance || 0)) {
        byStateMap.set(stateKey, m);
      }
    }
    const byState = Array.from(byStateMap.values());

    if (byState.length <= 1) return null;

    // Sort deduplicated states by population & prominence before checking ambiguity
    byState.sort((a, b) => (b.population || 0) - (a.population || 0) || (b.importance || 0) - (a.importance || 0));

    // Administrative state/UT or major city beats minor village/hamlet of the same name
    if (byState[0].destinationType === 'STATE') return null;
    if (byState[0].destinationType === 'CITY' && ['VILLAGE', 'TOWN', 'LOCALITY'].includes(byState[1].destinationType) && (byState[1].population || 0) < 5000) {
      return null;
    }

    const topPop = byState[0].population || 0;
    const secondPop = byState[1].population || 0;
    if (topPop >= 5000 && secondPop === 0) return null;
    if (topPop > 100000 && topPop > secondPop * 4) return null;

    const candidates = byState.slice(0, 4).map((c) => ({
      name: c.name,
      region: c.state || c.district || '',
      state: c.state || '',
      country: 'India',
      countryCode: 'IN',
      canonicalName: c.canonicalName,
      latitude: c.latitude,
      longitude: c.longitude,
    }));

    const listStr = candidates.map((c, idx) => `${idx + 1}. ${c.canonicalName}`).join('\n');
    return {
      isResolved: false,
      isAmbiguous: true,
      query: rawQuery,
      candidates,
      copilotMessage: `I found multiple destinations in India matching "${rawQuery}". Which one would you like to plan for?\n${listStr}`,
      provenance: {
        source: 'INDIA_GEOCODING_AMBIGUOUS',
        retrievedAt: new Date().toISOString(),
        candidatesCount: candidates.length,
      },
    };
  }

  inferDestinationTypeFromOsm(osmClass, osmType, name = '') {
    const lower = name.toLowerCase();
    if (lower.includes('beach') || osmType === 'beach') return 'BEACH';
    if (lower.includes('waterfall') || lower.includes('falls') || osmType === 'waterfall') return 'WATERFALL';
    if (lower.includes('valley') || lower.includes('hills') || lower.includes('hill') || osmType === 'peak') return 'HILL_STATION';
    if (lower.includes('island') || osmType === 'island' || osmType === 'archipelago') return 'ISLAND';
    if (lower.includes('national park') || lower.includes('sanctuary') || osmType === 'national_park' || osmType === 'nature_reserve') return 'NATIONAL_PARK';
    if (osmClass === 'historic' || /fort|palace|heritage/.test(lower)) return 'HERITAGE';
    if (osmType === 'state') return 'STATE';
    if (osmType === 'village' || osmType === 'hamlet') return 'VILLAGE';
    if (osmType === 'town') return 'TOWN';
    return 'CITY';
  }

  inferDestinationType(featureCode, name = '') {
    const lower = name.toLowerCase();
    if (lower.includes('beach')) return 'BEACH';
    if (lower.includes('waterfall') || lower.includes('falls')) return 'WATERFALL';
    if (lower.includes('valley') || lower.includes('hills')) return 'HILL_STATION';
    if (lower.includes('island')) return 'ISLAND';
    if (lower.includes('park') || lower.includes('sanctuary')) return 'NATIONAL_PARK';
    if (['ADM1'].includes(featureCode)) return 'STATE';
    if (['ISL', 'ISLS'].includes(featureCode)) return 'ISLAND';
    if (['MT', 'MTS'].includes(featureCode)) return 'HILL_STATION';
    return 'CITY';
  }

  async fetchDestinationSummary(name, state) {
    try {
      const q = [name, state, 'India'].filter(Boolean).join(' ');
      const srParams = new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: q,
        srlimit: '3',
        format: 'json',
        origin: '*',
      });
      const sr = await fetchJson(`https://en.wikipedia.org/w/api.php?${srParams}`, { timeoutMs: 6000 });
      const hits = sr?.query?.search || [];
      const firstWord = name.toLowerCase().split(/\s+/)[0];
      const match = hits.find((h) => h.title.toLowerCase().includes(firstWord)) || hits[0];
      if (!match) return null;

      const infoParams = new URLSearchParams({
        action: 'query',
        pageids: String(match.pageid),
        prop: 'extracts|pageimages|info',
        exintro: '1',
        explaintext: '1',
        exsentences: '3',
        pithumbsize: '1200',
        inprop: 'url',
        format: 'json',
        origin: '*',
      });
      const info = await fetchJson(`https://en.wikipedia.org/w/api.php?${infoParams}`, { timeoutMs: 6000 });
      const page = info?.query?.pages?.[match.pageid];
      if (!page) return null;
      return {
        description: page.extract?.trim() || '',
        coverImage: page.thumbnail?.source || null,
        sourceUrl: page.fullurl || null,
      };
    } catch {
      return null;
    }
  }

  async buildResolvedContext(base, options = {}) {
    const includeResearch = options.includeResearch !== false;

    const [wikiSummary, researchData] = await Promise.all([
      this.fetchDestinationSummary(base.name, base.state),
      includeResearch
        ? indiaResearch.researchIndianDestination(base)
        : Promise.resolve({ attractions: [], subRegions: [], researchSources: [] }),
    ]);

    let coverPhoto = null;
    let coverImage = wikiSummary?.coverImage || null;
    if (!coverImage) {
      coverPhoto = await imageService.fetchStrictLocationPhoto(base.name, `${base.state || ''} India`);
      coverImage = coverPhoto?.url || null;
    }

    const attractionsDetailed = researchData.attractions || [];
    const attractionNames = attractionsDetailed.map((a) => a.name);
    const popularAreas = researchData.subRegions?.length > 0
      ? researchData.subRegions
      : [`Central ${base.name}`, base.district || base.state || `${base.name} Surroundings`].filter(Boolean);

    const travelTips = [
      `Plan daily sightseeing clusters in ${base.name}${base.state ? ` (${base.state})` : ''} by proximity to reduce road time.`,
      'Carry a valid Indian government photo ID (Aadhaar, PAN, Voter ID, or Driving Licence) for hotel check-ins and domestic transit.',
      'Check local attraction timings, weekly closed days, and seasonal road/monsoon advisories before starting out.',
    ];
    if (['HILL_STATION', 'VILLAGE', 'NATIONAL_PARK', 'VALLEY'].includes(base.destinationType)) {
      travelTips.push('Keep buffer time for mountain or rural road conditions and download offline maps ahead of travel.');
    }

    return {
      isResolved: true,
      isInternational: false,
      name: base.name,
      canonicalName: base.canonicalName || `${base.name}${base.state ? `, ${base.state}` : ''}, India`,
      city: base.city || base.name,
      district: base.district || '',
      state: base.state || '',
      country: 'India',
      countryCode: 'IN',
      region: base.state || base.district || 'India',
      latitude: base.latitude,
      longitude: base.longitude,
      boundingBox: base.boundingBox || null,
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      language: 'Hindi / English / Regional Languages',
      destinationType: base.destinationType || 'CITY',
      isSpecialDestination: false,
      description:
        wikiSummary?.description ||
        `${base.name}${base.state ? ` in ${base.state}, India` : ', India'} - researched dynamically using live OpenStreetMap and Wikipedia data.`,
      popularAreas,
      attractions: attractionNames,
      attractionsDetailed,
      activities: attractionNames.slice(0, 12),
      transport: ['Domestic Flight', 'Indian Railways (IRCTC)', 'Interstate Bus', 'Taxi / Auto / Two-Wheeler Rental'],
      bestTime: 'Check seasonal weather forecast and local road conditions for your travel dates',
      travelTips,
      coverImage,
      coverPhotoSourceUrl: coverPhoto?.sourceUrl || wikiSummary?.sourceUrl || null,
      provenance: {
        source: base.source || 'DYNAMIC_INDIA_GEOCODER',
        researchSources: researchData.researchSources || [],
        retrievedAt: new Date().toISOString(),
        verifiedFields: ['name', 'canonicalName', 'latitude', 'longitude', 'state', 'country', 'countryCode'],
      },
    };
  }

  async cacheResearchedDestination(context) {
    if (!context || !context.name || context.isSpecialDestination || context.countryCode !== 'IN') return;
    if (!mongoose.connection || mongoose.connection.readyState !== 1) return;

    try {
      const slug = context.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!slug) return;
      const existing = await Destination.findOne({ slug });
      if (!existing && context.coverImage) {
        const newDest = new Destination({
          name: context.name,
          slug,
          city: context.city || context.name,
          state: context.state || '',
          country: 'India',
          description: context.description || `${context.name}, ${context.state || 'India'}.`,
          shortDescription: `${context.name}${context.state ? `, ${context.state}` : ''} - India travel guide.`,
          coverImage: context.coverImage,
          images: [context.coverImage],
          latitude: context.latitude,
          longitude: context.longitude,
          estimatedBudget: { minPerDay: 2200, maxPerDay: 5500 },
          currency: 'INR',
          travelTips: context.travelTips || [],
          isActive: true,
          isFeatured: false,
        });
        await newDest.save();
      }
    } catch (err) {
      console.warn('[DestinationResolver] Cache save warning:', err.message);
    }
  }
}

module.exports = new DestinationResolverService();
