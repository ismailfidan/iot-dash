/**
 * Open-Meteo Tabanlı Canlı 7 Günlük Hava Durumu Servisi (Harici API anahtarı gerektirmez)
 * - 15 dakikalık sunucu içi önbellek
 * - Çevrimdışı / zaman aşımı durumunda güvenli yedek veri
 */

const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6000;

const DAYS_SHORT_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

let cachedWeather = null;
let cachedAt = 0;

function getWeatherConfig() {
  const location = (process.env.WEATHER_LOCATION || 'Aydın, Efeler').trim();
  const lat = Number(process.env.WEATHER_LAT) || 37.8444;
  const lon = Number(process.env.WEATHER_LON) || 27.8458;
  const timezone = (process.env.WEATHER_TIMEZONE || 'Europe/Istanbul').trim();
  return { location, lat, lon, timezone };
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

export async function getWeatherSnapshot(forceRefresh = false) {
  const cfg = getWeatherConfig();
  const now = Date.now();

  if (!forceRefresh && cachedWeather && now - cachedAt < CACHE_TTL_MS) {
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
    return snapshot;
  } catch (err) {
    console.warn(`[Weather] Open-Meteo alınamadı (${err?.message || 'hata'}), yedek veri kullanılıyor.`);
    if (cachedWeather) return cachedWeather;
    return buildFallbackWeather(cfg);
  } finally {
    clearTimeout(timer);
  }
}
