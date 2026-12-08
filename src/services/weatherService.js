/**
 * Open-Meteo Tabanlı Canlı 7 Günlük Hava Durumu & Konum Arama Servisi (API anahtarı gerektirmez)
 * - /admin üzerinden yapılandırılan konum, enlem/boylam, saat dilimi ve yenileme süresini kullanır
 * - Çevrimdışı / zaman aşımı durumunda güvenli yedek veri döner
 */

const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6000;

const DAYS_SHORT_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

let cachedWeather = null;
let cachedAt = 0;
let cachedKey = '';

function resolveWeatherConfig(override = null) {
  const location = String(
    override?.location || process.env.WEATHER_LOCATION || 'Aydın, Efeler'
  )
    .trim()
    .slice(0, 60);
  const rawLat = override?.lat !== undefined ? Number(override.lat) : Number(process.env.WEATHER_LAT);
  const rawLon = override?.lon !== undefined ? Number(override.lon) : Number(process.env.WEATHER_LON);
  const lat = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90 ? rawLat : 37.8444;
  const lon = Number.isFinite(rawLon) && rawLon >= -180 && rawLon <= 180 ? rawLon : 27.8458;
  const timezone = String(
    override?.timezone || process.env.WEATHER_TIMEZONE || 'Europe/Istanbul'
  )
    .trim()
    .slice(0, 48);
  const refreshMinutes = Number(override?.refreshMinutes);
  const ttlMs =
    Number.isFinite(refreshMinutes) && refreshMinutes >= 5 && refreshMinutes <= 180
      ? refreshMinutes * 60 * 1000
      : DEFAULT_CACHE_TTL_MS;
  return { location, lat, lon, timezone, ttlMs };
}

export function invalidateWeatherCache() {
  cachedWeather = null;
  cachedAt = 0;
  cachedKey = '';
}

function mapWmoCode(code) {
  const c = Number(code);
  if (c === 0) return { label: 'Açık', icon: 'weatherSun' };
  if (c === 1) return { label: 'Az Bulutlu', icon: 'weatherPartly' };
  if (c === 2) return { label: 'Parçalı Bulutlu', icon: 'weatherPartly' };
  if (c === 3) return { label: 'Bulutlu', icon: 'weatherCloud' };
  if (c === 45 || c === 48) return { label: 'Sisli', icon: 'weatherFog' };
  if (c >= 51 && c <= 57) return { label: 'Çiseleme', icon: 'weatherRain' };
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return { label: 'Yağmurlu', icon: 'weatherRain' };
  if ((c >= 71 && c <= 77) || (c >= 85 && c <= 86)) return { label: 'Karlı', icon: 'weatherSnow' };
  if (c >= 95 && c <= 99) return { label: 'Fırtınalı', icon: 'weatherStorm' };
  return { label: 'Parçalı Bulutlu', icon: 'weatherPartly' };
}

function buildFallbackWeather(cfg) {
  const today = new Date();
  const sampleDays = [
    { code: 2, max: 21, min: 10 },
    { code: 0, max: 22, min: 11 },
    { code: 3, max: 19, min: 9 },
    { code: 61, max: 16, min: 8 },
    { code: 61, max: 15, min: 7 },
    { code: 2, max: 18, min: 9 },
    { code: 0, max: 20, min: 10 },
  ];

  const daily = sampleDays.map((item, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() + idx);
    const meta = mapWmoCode(item.code);
    return {
      date: d.toISOString().slice(0, 10),
      dayLabel: idx === 0 ? 'Bugün' : DAYS_SHORT_TR[d.getDay()],
      isToday: idx === 0,
      max: item.max,
      min: item.min,
      icon: meta.icon,
      label: meta.label,
    };
  });

  return {
    location: cfg.location,
    lat: cfg.lat,
    lon: cfg.lon,
    timezone: cfg.timezone,
    source: 'fallback',
    updatedAt: Date.now(),
    current: {
      temp: 18,
      humidity: 54,
      windSpeed: 12,
      icon: 'weatherPartly',
      label: 'Parçalı Bulutlu',
      high: 21,
      low: 10,
    },
    daily,
  };
}

export async function getWeatherSnapshot(forceRefresh = false, overrideConfig = null) {
  const cfg = resolveWeatherConfig(overrideConfig);
  const cfgKey = `${cfg.location}|${cfg.lat.toFixed(4)}|${cfg.lon.toFixed(4)}|${cfg.timezone}`;
  const now = Date.now();

  if (!forceRefresh && cachedWeather && cachedKey === cfgKey && now - cachedAt < cfg.ttlMs) {
    return cachedWeather;
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(cfg.lat));
  url.searchParams.set('longitude', String(cfg.lon));
  url.searchParams.set('current', 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m');
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  url.searchParams.set('timezone', cfg.timezone);
  url.searchParams.set('forecast_days', '7');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const cur = data.current || {};
    const dailyRaw = data.daily || {};
    const dates = Array.isArray(dailyRaw.time) ? dailyRaw.time : [];
    const maxArr = Array.isArray(dailyRaw.temperature_2m_max) ? dailyRaw.temperature_2m_max : [];
    const minArr = Array.isArray(dailyRaw.temperature_2m_min) ? dailyRaw.temperature_2m_min : [];
    const codeArr = Array.isArray(dailyRaw.weather_code) ? dailyRaw.weather_code : [];

    const daily = dates.slice(0, 7).map((dateStr, idx) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      const meta = mapWmoCode(codeArr[idx]);
      return {
        date: dateStr,
        dayLabel: idx === 0 ? 'Bugün' : DAYS_SHORT_TR[dt.getDay()],
        isToday: idx === 0,
        max: Math.round(Number(maxArr[idx]) || 0),
        min: Math.round(Number(minArr[idx]) || 0),
        icon: meta.icon,
        label: meta.label,
      };
    });

    const curMeta = mapWmoCode(cur.weather_code);
    const snapshot = {
      location: cfg.location,
      lat: cfg.lat,
      lon: cfg.lon,
      timezone: cfg.timezone,
      source: 'open-meteo',
      updatedAt: Date.now(),
      current: {
        temp: Math.round(Number(cur.temperature_2m) || 0),
        humidity: Math.round(Number(cur.relative_humidity_2m) || 0),
        windSpeed: Math.round(Number(cur.wind_speed_10m) || 0),
        icon: curMeta.icon,
        label: curMeta.label,
        high: daily[0]?.max ?? Math.round(Number(cur.temperature_2m) || 0),
        low: daily[0]?.min ?? Math.round(Number(cur.temperature_2m) || 0),
      },
      daily,
    };

    cachedWeather = snapshot;
    cachedAt = Date.now();
    cachedKey = cfgKey;
    return snapshot;
  } catch (err) {
    console.warn(`[Weather] Open-Meteo alınamadı (${err?.message || 'hata'}), yedek veri kullanılıyor.`);
    if (cachedWeather && cachedKey === cfgKey) return cachedWeather;
    return buildFallbackWeather(cfg);
  } finally {
    clearTimeout(timer);
  }
}

function buildTurkishLocationLabel(item, fallbackName) {
  const addr = item.address || {};
  const province = addr.province || addr.state || addr.city || '';
  const district = addr.town || addr.county || addr.city_district || addr.municipality || addr.suburb || '';
  const rawName = item.name || fallbackName;

  const parts = [];
  if (province) parts.push(province);
  if (district && district.toLowerCase() !== province.toLowerCase()) {
    parts.push(district);
  }
  if (
    rawName &&
    !parts.some((p) => p.toLowerCase() === rawName.toLowerCase()) &&
    parts.length < 2
  ) {
    parts.push(rawName);
  }
  return parts.join(', ') || rawName;
}

/**
 * Şehir / ilçe / mahalle adından koordinat ve saat dilimi arar.
 * Öncelik: OpenStreetMap Nominatim (Türkiye'deki tüm il/ilçe/mahalle desteği)
 * Yedek: Open-Meteo Geocoding API
 */
export async function searchWeatherLocations(query) {
  const q = String(query || '').trim().slice(0, 60);
  if (q.length < 2) return [];

  // 1) OpenStreetMap Nominatim (İl + İlçe aramalarında çok yüksek doğruluk)
  const nomUrl = new URL('https://nominatim.openstreetmap.org/search');
  nomUrl.searchParams.set('q', q);
  nomUrl.searchParams.set('format', 'jsonv2');
  nomUrl.searchParams.set('addressdetails', '1');
  nomUrl.searchParams.set('accept-language', 'tr');
  nomUrl.searchParams.set('limit', '8');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(nomUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'tfr-iot-dashboard/1.0' },
    });
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0) {
        const seen = new Set();
        const mapped = [];
        for (const item of list) {
          const lat = Math.round(Number(item.lat) * 10000) / 10000;
          const lon = Math.round(Number(item.lon) * 10000) / 10000;
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const addr = item.address || {};
          const label = buildTurkishLocationLabel(item, q);
          const country = addr.country || '';
          const dedupKey = `${label.toLowerCase()}|${country.toLowerCase()}`;
          if (seen.has(dedupKey)) continue;
          seen.add(dedupKey);
          mapped.push({
            name: item.name || label,
            admin1: addr.province || addr.state || '',
            country,
            label,
            lat,
            lon,
            timezone: String(addr.country_code || '').toLowerCase() === 'tr' ? 'Europe/Istanbul' : 'auto',
          });
          if (mapped.length >= 6) break;
        }
        if (mapped.length > 0) return mapped;
      }
    }
  } catch {
    // Nominatim erişilemezse Open-Meteo yedeğine düş
  } finally {
    clearTimeout(timer);
  }

  // 2) Yedek: Open-Meteo Geocoding API
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', q);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'tr');
  url.searchParams.set('format', 'json');

  const fallbackController = new AbortController();
  const fallbackTimer = setTimeout(() => fallbackController.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: fallbackController.signal });
    if (!res.ok) return [];
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];
    return results.map((item) => ({
      name: item.name || q,
      admin1: item.admin1 || '',
      country: item.country || '',
      label: [item.admin1, item.name].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') || item.name,
      lat: Math.round(Number(item.latitude) * 10000) / 10000,
      lon: Math.round(Number(item.longitude) * 10000) / 10000,
      timezone: item.timezone || 'Europe/Istanbul',
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(fallbackTimer);
  }
}
