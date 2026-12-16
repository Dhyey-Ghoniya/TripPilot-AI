const https = require('node:https');

const DEFAULT_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'TripPilotIndia/1.0 (https://github.com/Dhyey-Ghoniya/TripPilot-AI; dhyeyghoniya28@gmail.com)',
};

/**
 * Perform an IPv4 HTTPS request to avoid Windows Node.js IPv6 stall timeouts.
 */
function requestHttps(rawUrl, options = {}) {
  const {
    method = 'GET',
    headers = {},
    body = null,
    timeoutMs = 10000,
    maxRedirects = 3,
  } = options;

  return new Promise((resolve, reject) => {
    const run = (currentUrl, redirectsLeft) => {
      let parsed;
      try {
        parsed = new URL(currentUrl);
      } catch (err) {
        reject(new Error(`Invalid URL: ${currentUrl}`));
        return;
      }

      const reqHeaders = { ...DEFAULT_HEADERS, ...headers };
      if (body && !reqHeaders['Content-Length']) {
        reqHeaders['Content-Length'] = Buffer.byteLength(body);
      }

      const req = https.request(
        {
          protocol: parsed.protocol,
          hostname: parsed.hostname,
          port: parsed.port || 443,
          path: parsed.pathname + parsed.search,
          method,
          family: 4,
          headers: reqHeaders,
          timeout: timeoutMs,
        },
        (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume();
            if (redirectsLeft <= 0) {
              reject(new Error('Too many redirects'));
              return;
            }
            const nextUrl = new URL(res.headers.location, currentUrl).toString();
            run(nextUrl, redirectsLeft - 1);
            return;
          }

          const chunks = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => {
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 0,
              headers: res.headers,
              text: Buffer.concat(chunks).toString('utf8'),
              buffer: Buffer.concat(chunks),
            });
          });
          res.on('error', reject);
        }
      );

      req.on('timeout', () => req.destroy(new Error(`Request timed out after ${timeoutMs}ms`)));
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    };

    run(rawUrl, maxRedirects);
  });
}

async function fetchJson(rawUrl, options = {}) {
  const res = await requestHttps(rawUrl, options);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${new URL(rawUrl).hostname}`);
  }
  return JSON.parse(res.text);
}

/**
 * Bounded in-memory TTL cache for API research results.
 */
class TtlCache {
  constructor(maxEntries = 300) {
    this.maxEntries = maxEntries;
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return null;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key, value, ttlMs = 30 * 60 * 1000) {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }
}

module.exports = {
  requestHttps,
  fetchJson,
  TtlCache,
};
