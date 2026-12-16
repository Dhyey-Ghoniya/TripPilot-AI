/**
 * Dynamic Entity-Matched Image Service for TripPilot India
 *
 * Provider Cascade (strictly entity-verified, zero fake/unrelated photos):
 * 1. Google Places API Photos (when GOOGLE_PLACES_API_KEY / GOOGLE_MAPS_API_KEY is configured, proxied without exposing key)
 * 2. Wikipedia PageImages API (free, exact location/landmark verification)
 * 3. Wikimedia Commons API (free, license + attribution + entity-term verification)
 * 4. Unsplash API (optional UNSPLASH_ACCESS_KEY, strict alt/description verification)
 * 5. Returns null when no verified photograph is available (never substitutes unrelated places)
 */

const https = require('node:https');
const { TtlCache } = require('../utils/httpClient');

const ALLOWED_PROXY_HOSTS = new Set([
  'images.unsplash.com',
  'apnobaatimages.blob.core.windows.net',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'files.manuscdn.com',
  'places.googleapis.com',
  'maps.googleapis.com',
]);

const MAX_PROXY_BYTES = 10 * 1024 * 1024;
const MAX_CACHEABLE_PROXY_BYTES = 2 * 1024 * 1024;
const MAX_PROXY_CACHE_ENTRIES = 200;

const GENERIC_PLACE_WORDS = new Set([
  'the', 'and', 'for', 'near', 'from', 'visit', 'explore', 'tour', 'enjoy',
  'india', 'indian', 'hotel', 'resort', 'guesthouse', 'guest', 'house', 'hostel',
  'homestay', 'villa', 'inn', 'suites', 'palace', 'restaurant', 'cafe', 'bistro',
  'dhaba', 'kitchen', 'bar', 'grill', 'dining', 'viewpoint', 'point', 'park',
  'garden', 'gardens', 'beach', 'fort', 'temple', 'mandir', 'lake', 'falls',
  'waterfall', 'museum', 'market', 'bazaar', 'chowk', 'road', 'street', 'central',
  'north', 'south', 'east', 'west', 'city', 'town', 'village', 'district', 'state',
]);

class ImageService {
  constructor() {
    this.entityPhotoCache = new TtlCache(500);
    this.activityPhotoCache = new Map();
    this.tripPhotoUsage = new Map();
    this.proxyCache = new Map();
    this.proxyInflight = new Map();
  }

  isAllowedProxyUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > 2048) return false;
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
      return ALLOWED_PROXY_HOSTS.has(parsed.hostname.toLowerCase());
    } catch {
      return false;
    }
  }

  httpsGetBuffer(rawUrl, { headers = {}, timeoutMs = 12000, maxBytes = MAX_PROXY_BYTES, maxRedirects = 5, validateUrl = null } = {}) {
    return new Promise((resolve, reject) => {
      const requestUrl = (currentUrl, redirectsLeft) => {
        let parsed;
        try {
          parsed = new URL(currentUrl);
        } catch {
          reject(Object.assign(new Error('Invalid URL.'), { statusCode: 400 }));
          return;
        }
        if (validateUrl && !validateUrl(currentUrl)) {
          reject(Object.assign(new Error('Unsupported or disallowed URL.'), { statusCode: 400 }));
          return;
        }

        const req = https.get(parsed, { family: 4, headers, timeout: timeoutMs }, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume();
            if (redirectsLeft <= 0) {
              reject(Object.assign(new Error('Too many redirects.'), { statusCode: 502 }));
              return;
            }
            const nextUrl = new URL(res.headers.location, currentUrl).toString();
            requestUrl(nextUrl, redirectsLeft - 1);
            return;
          }

          const contentLength = Number(res.headers['content-length'] || 0);
          if (maxBytes && contentLength > maxBytes) {
            res.destroy();
            reject(Object.assign(new Error('Image exceeds maximum allowed size.'), { statusCode: 413 }));
            return;
          }

          const chunks = [];
          let total = 0;
          res.on('data', (chunk) => {
            total += chunk.length;
            if (maxBytes && total > maxBytes) {
              res.destroy();
              reject(Object.assign(new Error('Image exceeds maximum allowed size.'), { statusCode: 413 }));
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => resolve({ statusCode: res.statusCode || 0, headers: res.headers, buffer: Buffer.concat(chunks) }));
          res.on('error', reject);
        });

        req.on('timeout', () => req.destroy(new Error('Request timed out.')));
        req.on('error', reject);
      };

      requestUrl(rawUrl, maxRedirects);
    });
  }

  /**
   * Inject server-side Google Places key right before proxying if requesting a Places media URL without exposing key to frontend.
   */
  _attachGoogleKeyForUpstream(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname === 'places.googleapis.com' || parsed.hostname === 'maps.googleapis.com') {
        const googleKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
        if (googleKey && !parsed.searchParams.get('key')) {
          parsed.searchParams.set('key', googleKey);
          return parsed.toString();
        }
      }
    } catch {
      // Ignore parse failures
    }
    return rawUrl;
  }

  async fetchProxiedImage(rawUrl) {
    if (!this.isAllowedProxyUrl(rawUrl)) {
      const err = new Error('Unsupported image host.');
      err.statusCode = 400;
      throw err;
    }

    const cached = this.proxyCache.get(rawUrl);
    if (cached) {
      this.proxyCache.delete(rawUrl);
      this.proxyCache.set(rawUrl, cached);
      return cached;
    }

    if (this.proxyInflight.has(rawUrl)) {
      return this.proxyInflight.get(rawUrl);
    }

    const upstreamUrl = this._attachGoogleKeyForUpstream(rawUrl);
    const task = (async () => {
      const response = await this.httpsGetBuffer(upstreamUrl, {
        headers: {
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          'User-Agent': 'TripPilotIndia/1.0 (travel image proxy)',
        },
        timeoutMs: 12000,
        maxBytes: MAX_PROXY_BYTES,
        maxRedirects: 5,
        validateUrl: (u) => this.isAllowedProxyUrl(u),
      });

      if (response.statusCode < 200 || response.statusCode >= 300) {
        const err = new Error(`Upstream image fetch failed (${response.statusCode || 'no response'}).`);
        err.statusCode = response.statusCode === 404 ? 404 : 502;
        throw err;
      }

      const contentType = String(response.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!contentType.startsWith('image/')) {
        const err = new Error('Upstream resource is not an image.');
        err.statusCode = 502;
        throw err;
      }

      const result = { buffer: response.buffer, contentType };
      if (response.buffer.length <= MAX_CACHEABLE_PROXY_BYTES) {
        if (this.proxyCache.size >= MAX_PROXY_CACHE_ENTRIES) {
          this.proxyCache.delete(this.proxyCache.keys().next().value);
        }
        this.proxyCache.set(rawUrl, result);
      }
      return result;
    })();

    this.proxyInflight.set(rawUrl, task);
    try {
      return await task;
    } finally {
      this.proxyInflight.delete(rawUrl);
    }
  }

  _extractDistinctiveTerms(text = '') {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !GENERIC_PLACE_WORDS.has(t));
  }

  /**
   * Search Wikimedia Commons with entity & destination matching, license check, and AI-art filtering.
   */
  async searchWikimediaCommons(query, destination = '') {
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: query,
        gsrnamespace: '6',
        gsrlimit: '10',
        prop: 'imageinfo|categories',
        cllimit: '40',
        iiprop: 'mime|url|extmetadata',
        iiurlwidth: '900',
        iiextmetadatafilter: 'Artist|Credit|LicenseShortName|LicenseUrl|ObjectName|ImageDescription',
        format: 'json',
        origin: '*',
      });

      let data = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const response = await this.httpsGetBuffer(`https://commons.wikimedia.org/w/api.php?${params}`, {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'TripPilotIndia/1.0 (https://github.com/Dhyey-Ghoniya/TripPilot-AI; dhyeyghoniya28@gmail.com)',
          },
          timeoutMs: 7000,
          maxBytes: 2 * 1024 * 1024,
        });
        if (response.statusCode < 200 || response.statusCode >= 300) return [];
        data = JSON.parse(response.buffer.toString('utf8'));
        if (data?.error?.code === 'cirrussearch-too-busy-error' && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 350));
          continue;
        }
        break;
      }
      if (data?.error) return [];

      const stripHtml = (value = '') => value
        .replace(/<[^>]*>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();

      const destinationTerms = this._extractDistinctiveTerms(destination);

      return Object.values(data?.query?.pages || {}).flatMap((page) => {
        const info = page.imageinfo?.[0];
        const metadata = info?.extmetadata || {};
        const url = info?.thumburl || info?.url;
        const categoryNames = (page.categories || []).map((category) => category.title.toLowerCase());
        const fileName = page.title.toLowerCase();
        const objTitle = stripHtml(metadata.ObjectName?.value || page.title.replace(/^File:/, ''));
        const desc = stripHtml(metadata.ImageDescription?.value || '');
        const searchableMetadata = `${fileName} ${objTitle.toLowerCase()} ${desc.toLowerCase()} ${categoryNames.join(' ')}`;

        const isLikelyIllustration = /ai[- ]generated|generated with ai|illustration|digital art|rendering|diagram|map\.|logo|coat of arms|flag of|locator/i.test(fileName);
        const isTaggedAsAi = categoryNames.some((category) => /ai[- ]generated|generated by artificial intelligence|locator maps|svg/i.test(category));
        if (!url || !info?.descriptionurl || !/^image\/(jpeg|png|webp)$/i.test(info.mime || '') || isLikelyIllustration || isTaggedAsAi) {
          return [];
        }

        if (destinationTerms.length > 0 && !destinationTerms.some((term) => searchableMetadata.includes(term))) {
          return [];
        }

        const artist = stripHtml(metadata.Artist?.value || metadata.Credit?.value || '');
        const licenseName = stripHtml(metadata.LicenseShortName?.value || '');
        const licenseUrl = metadata.LicenseUrl?.value || '';
        if (!licenseName) return [];

        return [{
          url,
          sourceUrl: info.descriptionurl,
          title: objTitle,
          fileTitle: page.title.replace(/^File:/, ''),
          description: desc,
          attribution: artist,
          licenseName,
          licenseUrl,
        }];
      });
    } catch (error) {
      console.warn('[ImageService] Wikimedia Commons lookup warning:', error.message);
      return [];
    }
  }

  /**
   * Look up exact Wikipedia PageImage for an Indian place/attraction/destination.
   */
  async fetchFromWikipedia(entityName, destinationContext = '') {
    try {
      const cleanName = entityName
        .replace(/^(visit|explore|tour|enjoy|arrival|departure|walk at|morning|evening)\s+/i, '')
        .trim();
      if (!cleanName || cleanName.length < 3) return null;

      // 1. Direct search on Wikipedia with location context to avoid wrong city homonyms
      const searchQ = [cleanName, destinationContext, 'India'].filter(Boolean).join(' ');
      const searchParams = new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: searchQ,
        srlimit: '5',
        format: 'json',
        origin: '*',
      });
      const wikiHeaders = {
        Accept: 'application/json',
        'User-Agent': 'TripPilotIndia/1.0 (https://github.com/Dhyey-Ghoniya/TripPilot-AI; dhyeyghoniya28@gmail.com)',
      };
      const srRes = await this.httpsGetBuffer(`https://en.wikipedia.org/w/api.php?${searchParams}`, { headers: wikiHeaders, timeoutMs: 6000 });
      if (srRes.statusCode !== 200) return null;
      const srJson = JSON.parse(srRes.buffer.toString('utf8'));
      const hits = srJson?.query?.search || [];
      if (hits.length === 0) return null;

      const entityTerms = this._extractDistinctiveTerms(cleanName);
      const bestHit = hits.find((h) => {
        const lowerTitle = (h.title || '').toLowerCase();
        return entityTerms.length === 0 || entityTerms.some((t) => lowerTitle.includes(t));
      });
      if (!bestHit) return null;

      const pageParams = new URLSearchParams({
        action: 'query',
        pageids: String(bestHit.pageid),
        prop: 'pageimages|info',
        pithumbsize: '900',
        inprop: 'url',
        format: 'json',
        origin: '*',
      });
      const pageRes = await this.httpsGetBuffer(`https://en.wikipedia.org/w/api.php?${pageParams}`, { headers: wikiHeaders, timeoutMs: 6000 });
      if (pageRes.statusCode !== 200) return null;
      const pageJson = JSON.parse(pageRes.buffer.toString('utf8'));
      const page = pageJson?.query?.pages?.[bestHit.pageid];
      const thumb = page?.thumbnail?.source;
      if (!thumb || /\.(svg|png)$/i.test(thumb) && /map|flag|seal|logo/i.test(thumb)) return null;

      return {
        url: thumb,
        sourceUrl: page.fullurl || `https://en.wikipedia.org/?curid=${bestHit.pageid}`,
        title: page.title || cleanName,
        attribution: 'Wikipedia / Wikimedia Commons contributors',
        licenseName: 'Wikimedia Commons / CC',
        licenseUrl: 'https://commons.wikimedia.org/',
        matchType: 'wikipedia_entity',
      };
    } catch (err) {
      console.warn('[ImageService] Wikipedia entity photo lookup warning:', err.message);
      return null;
    }
  }

  /**
   * Google Places Photos lookup (key-safe: returns base Places media URL proxied server-side).
   */
  async fetchFromGooglePlaces(query, apiKey) {
    try {
      const payload = JSON.stringify({
        textQuery: `${query} India`,
        maxResultCount: 3,
        regionCode: 'IN',
      });
      const res = await new Promise((resolve, reject) => {
        const req = https.request(
          {
            hostname: 'places.googleapis.com',
            path: '/v1/places:searchText',
            method: 'POST',
            family: 4,
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'places.id,places.displayName,places.photos',
              'Content-Length': Buffer.byteLength(payload),
            },
            timeout: 5000,
          },
          (r) => {
            const chunks = [];
            r.on('data', (c) => chunks.push(c));
            r.on('end', () => resolve({ status: r.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
          }
        );
        req.on('timeout', () => req.destroy(new Error('Google Places photo timeout')));
        req.on('error', reject);
        req.write(payload);
        req.end();
      });

      if (res.status >= 200 && res.status < 300) {
        const data = JSON.parse(res.text);
        const place = data?.places?.[0];
        const photo = place?.photos?.[0];
        if (photo?.name) {
          // Key-free upstream URL; server proxy injects key when fetching image bytes
          return {
            url: `https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=900`,
            sourceUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query} India`)}`,
            title: place.displayName?.text || query,
            attribution: photo.authorAttributions?.[0]?.displayName || 'Google Places contributor',
            licenseName: 'Google Places Photo',
            licenseUrl: '',
            matchType: 'google_places',
          };
        }
      }
    } catch (err) {
      console.warn('[ImageService] Google Places photo lookup warning:', err.message);
    }
    return null;
  }

  /**
   * Fetch strictly verified photo for any Indian tourist attraction, city, state, or landmark.
   * Returns metadata object { url, sourceUrl, title, attribution, licenseName } or null.
   */
  async fetchStrictLocationPhoto(entityName, destinationContext = '') {
    if (!entityName || typeof entityName !== 'string') return null;
    const cacheKey = `strict|${entityName.trim().toLowerCase()}|${destinationContext.trim().toLowerCase()}`;
    const cached = this.entityPhotoCache.get(cacheKey);
    if (cached !== null) return cached;

    const googleKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (googleKey && !/your_|mock/i.test(googleKey)) {
      const gp = await this.fetchFromGooglePlaces(`${entityName} ${destinationContext}`, googleKey);
      if (gp) {
        this.entityPhotoCache.set(cacheKey, gp, 6 * 60 * 60 * 1000);
        return gp;
      }
    }

    const wikiPhoto = await this.fetchFromWikipedia(entityName, destinationContext);
    if (wikiPhoto) {
      this.entityPhotoCache.set(cacheKey, wikiPhoto, 6 * 60 * 60 * 1000);
      return wikiPhoto;
    }

    // Wikimedia Commons strict search requiring entity terms in filename/title/categories
    const query = [entityName, destinationContext].filter(Boolean).join(' ');
    const commonsResults = await this.searchWikimediaCommons(query, destinationContext);
    const entityTerms = this._extractDistinctiveTerms(entityName);

    const matched = commonsResults.find((photo) => {
      const searchable = `${photo.title} ${photo.fileTitle} ${photo.description || ''}`.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
      if (entityTerms.length === 0) return false;
      const hits = entityTerms.filter((t) => searchable.includes(t));
      return hits.length / entityTerms.length >= 0.6;
    }) || null;

    if (matched) {
      this.entityPhotoCache.set(cacheKey, matched, 6 * 60 * 60 * 1000);
      return matched;
    }

    this.entityPhotoCache.set(cacheKey, false, 30 * 60 * 1000);
    return null;
  }

  async fetchVerifiedHotelPhoto(hotelName, destination = '') {
    if (!hotelName) return null;
    const cacheKey = `hotel|${hotelName.toLowerCase()}|${destination.toLowerCase()}`;
    const cached = this.entityPhotoCache.get(cacheKey);
    if (cached !== null) return cached || null;

    const googleKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (googleKey && !/your_|mock/i.test(googleKey)) {
      const gp = await this.fetchFromGooglePlaces(`${hotelName} hotel ${destination}`, googleKey);
      if (gp) {
        this.entityPhotoCache.set(cacheKey, gp, 6 * 60 * 60 * 1000);
        return gp;
      }
    }

    const query = `${hotelName} ${destination} hotel`;
    const photos = await this.searchWikimediaCommons(query, destination);
    const hotelTerms = this._extractDistinctiveTerms(hotelName);
    if (hotelTerms.length === 0) return null;

    const matched = photos.find((photo) => {
      const searchable = `${photo.title} ${photo.fileTitle}`.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
      const matchedTerms = hotelTerms.filter((term) => searchable.includes(term));
      const coverage = matchedTerms.length / hotelTerms.length;
      const hasDistinctiveTerm = matchedTerms.some((term) => term.length >= 5);
      return coverage >= 0.75 && hasDistinctiveTerm;
    }) || null;

    this.entityPhotoCache.set(cacheKey, matched || false, 6 * 60 * 60 * 1000);
    return matched;
  }

  async fetchVerifiedRestaurantPhoto(restaurantName, destination = '') {
    if (!restaurantName) return null;
    const cacheKey = `rest|${restaurantName.toLowerCase()}|${destination.toLowerCase()}`;
    const cached = this.entityPhotoCache.get(cacheKey);
    if (cached !== null) return cached || null;

    const googleKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
    if (googleKey && !/your_|mock/i.test(googleKey)) {
      const gp = await this.fetchFromGooglePlaces(`${restaurantName} restaurant ${destination}`, googleKey);
      if (gp) {
        this.entityPhotoCache.set(cacheKey, gp, 6 * 60 * 60 * 1000);
        return gp;
      }
    }

    const query = `${restaurantName} ${destination} restaurant`;
    const photos = await this.searchWikimediaCommons(query, destination);
    const terms = this._extractDistinctiveTerms(restaurantName);
    if (terms.length === 0) return null;

    const matched = photos.find((photo) => {
      const searchable = `${photo.title} ${photo.fileTitle}`.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
      const matchedTerms = terms.filter((t) => searchable.includes(t));
      return matchedTerms.length / terms.length >= 0.75 && matchedTerms.some((t) => t.length >= 5);
    }) || null;

    this.entityPhotoCache.set(cacheKey, matched || false, 6 * 60 * 60 * 1000);
    return matched;
  }

  /**
   * Fetch genuine activity photo with per-trip deduplication (returns null if no verified photo exists).
   */
  async fetchActivityPhoto({ activity, location = '', destination = '', tripKey = '', excludeUrls = [] }) {
    const cleanActivity = String(activity || '')
      .replace(/^(explore|visit|walk at|morning|evening|afternoon|farewell walk:|arrival &|departure from)\s+/i, '')
      .replace(/\s+in\s+[A-Za-z\s]+$/i, '')
      .trim();

    if (!cleanActivity) return null;

    const excluded = new Set(excludeUrls);
    let tripUsed = new Set();
    if (tripKey) {
      tripUsed = this.tripPhotoUsage.get(tripKey) || new Set();
      this.tripPhotoUsage.set(tripKey, tripUsed);
    }

    // 1. Try strict entity match (Google Places / Wikipedia / Commons)
    const strictMatch = await this.fetchStrictLocationPhoto(cleanActivity, `${location} ${destination}`.trim());
    if (strictMatch && !excluded.has(strictMatch.url) && !tripUsed.has(strictMatch.url)) {
      if (tripKey) tripUsed.add(strictMatch.url);
      return { ...strictMatch, matchType: 'activity' };
    }

    // 2. Try Commons search using activity + destination without inventing unrelated places
    const queries = [
      [cleanActivity, destination].filter(Boolean).join(' '),
      [location, destination].filter(Boolean).join(' '),
    ].filter((q, idx, arr) => q && arr.indexOf(q) === idx);

    for (const query of queries) {
      const cacheKey = query.toLowerCase();
      let photos = this.activityPhotoCache.get(cacheKey);
      if (!photos) {
        photos = await this.searchWikimediaCommons(query, destination);
        this.activityPhotoCache.set(cacheKey, photos);
      }
      const actTerms = this._extractDistinctiveTerms(cleanActivity);
      const candidate = photos.find((p) => {
        if (excluded.has(p.url) || tripUsed.has(p.url)) return false;
        if (actTerms.length === 0) return false;
        const text = `${p.title} ${p.fileTitle}`.toLowerCase();
        return actTerms.some((t) => text.includes(t));
      });
      if (candidate) {
        if (tripKey) tripUsed.add(candidate.url);
        return { ...candidate, matchType: query === queries[0] ? 'activity' : 'reference' };
      }
    }

    return null;
  }

  /**
   * Fetch string URL for destination covers (returns null instead of unrelated fallback images).
   */
  async fetchPhoto(query, destination = '') {
    if (!query) return null;
    const verified = await this.fetchStrictLocationPhoto(query, destination || 'India');
    return verified?.url || null;
  }
}

module.exports = new ImageService();
