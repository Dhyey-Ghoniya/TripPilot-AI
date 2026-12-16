const { fetchJson, TtlCache } = require('../../utils/httpClient');

const geoCache = new TtlCache(200);

class WeatherProvider {
  constructor() {
    this.name = 'Open-Meteo Weather API';
  }

  async _resolveCoordinates(loc) {
    if (loc && typeof loc === 'object' && Number.isFinite(loc.lat) && Number.isFinite(loc.lng) && (loc.lat !== 0 || loc.lng !== 0)) {
      return { lat: Number(loc.lat), lng: Number(loc.lng) };
    }
    const name = typeof loc === 'string' ? loc.trim() : '';
    if (!name) return { lat: 20.5937, lng: 78.9629 };

    const cached = geoCache.get(name.toLowerCase());
    if (cached) return cached;

    try {
      const params = new URLSearchParams({
        name,
        countryCode: 'IN',
        count: '1',
        language: 'en',
        format: 'json',
      });
      const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { timeoutMs: 6000 });
      const top = data?.results?.[0];
      if (top && Number.isFinite(top.latitude) && Number.isFinite(top.longitude)) {
        const coords = { lat: Number(top.latitude), lng: Number(top.longitude) };
        geoCache.set(name.toLowerCase(), coords, 12 * 60 * 60 * 1000);
        return coords;
      }
    } catch (err) {
      console.warn('[WeatherProvider] Geocode fallback:', err.message);
    }

    return { lat: 20.5937, lng: 78.9629 };
  }

  async getCurrentWeather(location) {
    const coords = await this._resolveCoordinates(location);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&current_weather=true&timezone=Asia/Kolkata`;
      const data = await fetchJson(url, { timeoutMs: 7000 });
      if (data?.current_weather) {
        const cw = data.current_weather;
        const condition = this._mapWeatherCode(cw.weathercode);
        return {
          location: typeof location === 'string' ? location : 'Destination',
          tempC: Math.round(cw.temperature),
          windSpeedKm: cw.windspeed,
          condition: condition.label,
          conditionCode: condition.code,
          isRainy: condition.isRainy,
          isOutdoorFriendly: condition.isOutdoorFriendly,
          source: this.name,
        };
      }
    } catch (err) {
      console.warn('[WeatherProvider] Open-Meteo current weather unavailable:', err.message);
    }

    return {
      location: typeof location === 'string' ? location : 'Destination',
      tempC: null,
      windSpeedKm: null,
      condition: 'Forecast temporarily unavailable',
      conditionCode: 'unknown',
      isRainy: false,
      isOutdoorFriendly: true,
      source: 'UNAVAILABLE',
    };
  }

  async getForecast(location, startDate = new Date(), daysCount = 5) {
    const coords = await this._resolveCoordinates(location);
    const start = startDate ? new Date(startDate) : new Date();

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&timezone=Asia/Kolkata&forecast_days=16`;
      const data = await fetchJson(url, { timeoutMs: 8000 });

      if (data?.daily && Array.isArray(data.daily.time)) {
        const daily = data.daily;
        const forecast = [];
        for (let i = 0; i < Math.min(daysCount, daily.time.length); i++) {
          const dayDate = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
          const codeInfo = this._mapWeatherCode(daily.weathercode[i] || 0);
          const rainProb = daily.precipitation_probability_max ? (daily.precipitation_probability_max[i] ?? 0) : 0;
          const tempMax = Math.round(daily.temperature_2m_max[i]);
          const tempMin = Math.round(daily.temperature_2m_min[i]);

          forecast.push({
            dayNumber: i + 1,
            date: dayDate.toISOString().split('T')[0],
            tempMaxC: tempMax,
            tempMinC: tempMin,
            rainProbabilityPercent: rainProb,
            condition: codeInfo.label,
            conditionCode: codeInfo.code,
            isRainy: rainProb >= 40 || codeInfo.isRainy,
            isOutdoorFriendly: rainProb < 35 && tempMax < 39 && !codeInfo.isRainy,
            isExtremeHeat: tempMax >= 39,
            advisory: this._buildWeatherAdvisory(codeInfo.label, rainProb, tempMax),
            source: this.name,
          });
        }
        return forecast;
      }
    } catch (err) {
      console.warn('[WeatherProvider] Open-Meteo forecast unavailable:', err.message);
    }

    const unavailableForecast = [];
    for (let i = 0; i < daysCount; i++) {
      const dayDate = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
      unavailableForecast.push({
        dayNumber: i + 1,
        date: dayDate.toISOString().split('T')[0],
        tempMaxC: null,
        tempMinC: null,
        rainProbabilityPercent: null,
        condition: 'Live forecast unavailable',
        conditionCode: 'unknown',
        isRainy: false,
        isOutdoorFriendly: true,
        isExtremeHeat: false,
        advisory: 'Check live local weather forecast for this Indian region before departure.',
        source: 'UNAVAILABLE',
      });
    }
    return unavailableForecast;
  }

  async getHistoricalClimate(location, month = 10) {
    return {
      location: typeof location === 'string' ? location : 'Destination',
      month,
      avgHighC: null,
      avgLowC: null,
      historicalRainyDays: null,
      climateSummary: 'Check India Meteorological Department (IMD) seasonal conditions for your selected month and state.',
    };
  }

  _mapWeatherCode(code) {
    if (code === 0) return { label: 'Clear Sky', code: 'clear', isRainy: false, isOutdoorFriendly: true };
    if ([1, 2, 3].includes(code)) return { label: 'Partly Cloudy', code: 'clouds', isRainy: false, isOutdoorFriendly: true };
    if ([45, 48].includes(code)) return { label: 'Fog / Mist', code: 'fog', isRainy: false, isOutdoorFriendly: true };
    if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { label: 'Rain Showers', code: 'rain', isRainy: true, isOutdoorFriendly: false };
    if ([95, 96, 99].includes(code)) return { label: 'Thunderstorms', code: 'heavy_rain', isRainy: true, isOutdoorFriendly: false };
    return { label: 'Fair Conditions', code: 'clear', isRainy: false, isOutdoorFriendly: true };
  }

  _buildWeatherAdvisory(label, rainProb, tempMax) {
    if (rainProb >= 60) return `High rain probability (${rainProb}%). Prioritize indoor heritage sites or keep rain gear ready.`;
    if (tempMax >= 39) return `High heat alert (${tempMax}°C). Schedule outdoor sights in the early morning or after 4:30 PM.`;
    return `${label} (${tempMax}°C max). Favorable for outdoor sightseeing.`;
  }
}

module.exports = new WeatherProvider();
