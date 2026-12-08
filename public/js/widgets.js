/**
 * Master Oda Bento Widget Modülü
 * - Saat & Tarih + Dahili Kronometre & Zaman Sayacı (M / L)
 * - Yuvarlak Oda Sıcaklık & Nem Halkası (10–35°C soğuk→sıcak gradient, M / L)
 * - Canlı 7 Günlük Hava Durumu (/api/weather — Aydın, Efeler, S / M / L)
 */
import { getIcon } from './icons.js';

export const MASTER_SPACE_ID = 'hub-main';

export const MASTER_WIDGETS = [
  {
    id: 'widget-clock',
    kind: 'clock',
    name: 'Saat & Tarih',
    defaultSize: 'l',
    allowedSizes: ['m', 'l'],
  },
  {
    id: 'widget-climate-gauge',
    kind: 'climate-gauge',
    name: 'Oda Sıcaklık & Nem',
    defaultSize: 'l',
    allowedSizes: ['m', 'l'],
  },
  {
    id: 'widget-weather',
    kind: 'weather',
    name: 'Haftalık Hava Durumu',
    defaultSize: 'l',
    allowedSizes: ['s', 'm', 'l'],
  },
];

const WIDGET_MAP = new Map(MASTER_WIDGETS.map((w) => [w.id, w]));

const DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

// Yuvarlak Sıcaklık Halkası Geometri Sabitleri (250° açık at nalı yay)
const GAUGE_CX = 90;
const GAUGE_CY = 94;
const GAUGE_R = 77;
const START_DEG = 145;
const SWEEP_DEG = 250;

let widgetPrefs = {
  weather: {
    location: 'Aydın, Efeler',
    lat: 37.8444,
    lon: 27.8458,
    timezone: 'Europe/Istanbul',
    refreshMinutes: 15,
  },
  clock: {
    syncSource: 'server',
    timezone: 'Europe/Istanbul',
    hourFormat: '24',
    showSeconds: true,
    offsetMinutes: 0,
    timerPresetsMin: [1, 5, 10, 15, 30],
    soundEnabled: true,
  },
  climate: {
    minTemp: 10,
    maxTemp: 35,
    coolBelow: 19,
    warmAbove: 24,
  },
};

let serverTimeOffsetMs = 0;
let lastWeatherCfgSig = '';

export function getCalibratedSpaceSensors(space) {
  const rawTemp = Number(space?.sensors?.temperature);
  const rawHum = Number(space?.sensors?.humidity);
  const tempOffset = Number(space?.sensorCalibration?.tempOffset) || 0;
  const humOffset = Number(space?.sensorCalibration?.humidityOffset) || 0;
  const temperature = Math.round(((Number.isFinite(rawTemp) ? rawTemp : 23.4) + tempOffset) * 10) / 10;
  const humidity = Math.max(0, Math.min(100, Math.round((Number.isFinite(rawHum) ? rawHum : 46) + humOffset)));
  return {
    temperature,
    humidity,
    tempOffset,
    humidityOffset: humOffset,
  };
}

export function applyWidgetSettings(nextWidgets, serverTimeMs = null) {
  if (Number.isFinite(Number(serverTimeMs))) {
    serverTimeOffsetMs = Number(serverTimeMs) - Date.now();
  }
  if (!nextWidgets || typeof nextWidgets !== 'object') return;

  const prevRefreshMin = widgetPrefs.weather.refreshMinutes;
  if (nextWidgets.weather) {
    widgetPrefs.weather = { ...widgetPrefs.weather, ...nextWidgets.weather };
  }
  if (nextWidgets.clock) {
    widgetPrefs.clock = { ...widgetPrefs.clock, ...nextWidgets.clock };
  }
  if (nextWidgets.climate) {
    widgetPrefs.climate = { ...widgetPrefs.climate, ...nextWidgets.climate };
  }

  const nextWeatherSig = `${widgetPrefs.weather.location}|${widgetPrefs.weather.lat}|${widgetPrefs.weather.lon}|${widgetPrefs.weather.timezone}`;
  if (lastWeatherCfgSig && nextWeatherSig !== lastWeatherCfgSig) {
    loadWeatherData(true);
  }
  lastWeatherCfgSig = nextWeatherSig;

  if (weatherRefreshTimer && prevRefreshMin !== widgetPrefs.weather.refreshMinutes) {
    clearInterval(weatherRefreshTimer);
    weatherRefreshTimer = null;
    startWeatherAutoRefresh();
  }

  rerenderClockCards();
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startDeg, endDeg) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

const FULL_ARC_D = describeArc(GAUGE_CX, GAUGE_CY, GAUGE_R, START_DEG, START_DEG + SWEEP_DEG);
const APPROX_ARC_LEN = (2 * Math.PI * GAUGE_R * SWEEP_DEG) / 360;

// --- Saat / Kronometre / Zaman Sayacı Kalıcı Bellek Durumu ---
const TIMER_PRESETS_MIN = [1, 5, 10, 15, 30];

const clockState = {
  mode: 'clock', // 'clock' | 'stopwatch' | 'timer'
  swRunning: false,
  swStartAt: 0,
  swAccumMs: 0,
  tmRunning: false,
  tmEndAt: 0,
  tmDurationMs: 5 * 60 * 1000,
  tmRemainingMs: 5 * 60 * 1000,
  tmFinished: false,
};

let weatherCache = null;
let clockTimer = null;
let weatherRefreshTimer = null;

export function isWidgetId(id) {
  return WIDGET_MAP.has(id);
}

export function getWidgetMeta(id) {
  return WIDGET_MAP.get(id) || null;
}

export function getWidgetsForSpace(space) {
  if (!space) return [];
  if (Array.isArray(space.widgets)) {
    return space.widgets.map((id) => WIDGET_MAP.get(id)).filter(Boolean);
  }
  return space.id === MASTER_SPACE_ID ? MASTER_WIDGETS : [];
}

export function getMasterWidgetsForSpace(spaceId) {
  return spaceId === MASTER_SPACE_ID ? MASTER_WIDGETS : [];
}

function playTimerChime() {
  if (widgetPrefs.clock.soundEnabled === false) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.22;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1000);
  } catch {
    // Ses izni yoksa sessiz geç
  }
}

function showInlineToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

function getClockParts() {
  const clkCfg = widgetPrefs.clock || {};
  const baseNowMs = clkCfg.syncSource === 'server' ? Date.now() + serverTimeOffsetMs : Date.now();
  const offsetMs = (Number(clkCfg.offsetMinutes) || 0) * 60 * 1000;
  const now = new Date(baseNowMs + offsetMs);
  const hour12 = clkCfg.hourFormat === '12';

  try {
    const fmt = new Intl.DateTimeFormat('tr-TR', {
      timeZone: clkCfg.timezone || 'Europe/Istanbul',
      year: 'numeric',
      month: 'long',
      day: '2-digit',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12,
    });
    const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
    const period = hour12 && parts.dayPeriod ? ` ${parts.dayPeriod}` : '';
    return {
      hm: `${parts.hour || '00'}:${parts.minute || '00'}`,
      sec: `${parts.second || '00'}${period}`,
      showSeconds: clkCfg.showSeconds !== false,
      dateText: `${parts.day || ''} ${parts.month || ''} ${parts.year || ''} ${parts.weekday || ''}`.trim(),
    };
  } catch {
    const rawH = now.getHours();
    const displayH = hour12 ? rawH % 12 || 12 : rawH;
    const hh = String(displayH).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return {
      hm: `${hh}:${mm}`,
      sec: ss,
      showSeconds: clkCfg.showSeconds !== false,
      dateText: `${dd} ${MONTHS_TR[now.getMonth()]} ${now.getFullYear()} ${DAYS_TR[now.getDay()]}`,
    };
  }
}

function getStopwatchElapsedMs() {
  if (!clockState.swRunning) return clockState.swAccumMs;
  return clockState.swAccumMs + Math.max(0, Date.now() - clockState.swStartAt);
}

function formatStopwatch(ms) {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return {
    main: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    sub: `.${tenths}`,
  };
}

function getTimerRemainingMs() {
  if (!clockState.tmRunning) return clockState.tmRemainingMs;
  return Math.max(0, clockState.tmEndAt - Date.now());
}

function formatTimer(ms) {
  const totalSec = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return {
      main: `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
      sub: String(secs).padStart(2, '0'),
      hasColon: true,
    };
  }
  return {
    main: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    sub: '',
    hasColon: false,
  };
}

function buildClockInnerHTML() {
  const mode = clockState.mode;
  const swActiveDot = clockState.swRunning ? '<span class="clock-tab-dot is-emerald"></span>' : '';
  const tmActiveDot = clockState.tmRunning
    ? '<span class="clock-tab-dot is-amber"></span>'
    : clockState.tmFinished
      ? '<span class="clock-tab-dot is-danger"></span>'
      : '';

  const tabsHTML = `
    <div class="clock-mode-tabs" role="tablist" aria-label="Saat Modları">
      <button type="button" class="clock-mode-tab ${mode === 'clock' ? 'is-active' : ''}" data-clock-mode="clock" title="Saat">
        ${getIcon('clock')}
        <span>Saat</span>
      </button>
      <button type="button" class="clock-mode-tab ${mode === 'stopwatch' ? 'is-active' : ''}" data-clock-mode="stopwatch" title="Kronometre">
        ${getIcon('stopwatch')}
        <span>Kronometre</span>
        ${swActiveDot}
      </button>
      <button type="button" class="clock-mode-tab ${mode === 'timer' ? 'is-active' : ''}" data-clock-mode="timer" title="Zaman Sayacı">
        ${getIcon('timer')}
        <span>Sayaç</span>
        ${tmActiveDot}
      </button>
    </div>
  `;

  if (mode === 'stopwatch') {
    const elapsed = getStopwatchElapsedMs();
    const sw = formatStopwatch(elapsed);
    const canReset = elapsed > 0 || clockState.swRunning;
    return `
      ${tabsHTML}
      <div class="clock-center clock-tool-body">
        <div class="clock-hm clock-tool-digits">
          <span data-sw-main>${sw.main}</span><span class="clock-sec-wrap"><span data-sw-sub class="clock-sec-inline">${sw.sub}</span></span>
        </div>
        <div class="clock-tool-actions">
          <button type="button" class="clock-tool-btn ${clockState.swRunning ? 'is-pause' : 'is-start'}" data-clock-action="sw-toggle">
            ${getIcon(clockState.swRunning ? 'pause' : 'play')}
            <span>${clockState.swRunning ? 'Duraklat' : elapsed > 0 ? 'Devam' : 'Başlat'}</span>
          </button>
          <button type="button" class="clock-tool-btn" data-clock-action="sw-reset" ${canReset ? '' : 'disabled'}>
            ${getIcon('rotateCcw')}
            <span>Sıfırla</span>
          </button>
        </div>
      </div>
    `;
  }

  if (mode === 'timer') {
    const rem = getTimerRemainingMs();
    const tm = formatTimer(rem);
    const pct =
      clockState.tmDurationMs > 0 ? Math.max(0, Math.min(100, (rem / clockState.tmDurationMs) * 100)) : 0;
    const isModified = rem !== clockState.tmDurationMs || clockState.tmRunning || clockState.tmFinished;

    const activePresets =
      Array.isArray(widgetPrefs.clock.timerPresetsMin) && widgetPrefs.clock.timerPresetsMin.length > 0
        ? widgetPrefs.clock.timerPresetsMin
        : TIMER_PRESETS_MIN;

    const presetsHTML = !clockState.tmRunning
      ? `
        <div class="clock-presets" role="group" aria-label="Hızlı Süreler">
          ${activePresets.map((m) => {
            const active = !isModified && clockState.tmDurationMs === m * 60 * 1000;
            return `<button type="button" class="clock-preset-btn ${active ? 'is-active' : ''}" data-timer-preset="${m}">${m}dk</button>`;
          }).join('')}
        </div>
      `
      : `
        <div class="clock-timer-bar">
          <div class="clock-timer-bar-fill" data-tm-bar style="width:${pct.toFixed(1)}%"></div>
        </div>
      `;

    return `
      ${tabsHTML}
      <div class="clock-center clock-tool-body ${clockState.tmFinished ? 'is-timer-done' : ''}">
        <div class="clock-hm clock-tool-digits">
          <span data-tm-main>${tm.main}</span>${tm.hasColon ? `<span class="clock-sec-wrap"><span class="clock-sec-colon">:</span><span data-tm-sub class="clock-sec-inline">${tm.sub}</span></span>` : ''}
        </div>
        ${presetsHTML}
        <div class="clock-tool-actions">
          <button type="button" class="clock-tool-btn ${clockState.tmRunning ? 'is-pause' : 'is-start'}" data-clock-action="tm-toggle" ${rem <= 0 && !clockState.tmRunning ? 'disabled' : ''}>
            ${getIcon(clockState.tmRunning ? 'pause' : 'play')}
            <span>${clockState.tmRunning ? 'Duraklat' : isModified && rem > 0 ? 'Devam' : 'Başlat'}</span>
          </button>
          <button type="button" class="clock-tool-btn" data-clock-action="tm-reset" ${isModified ? '' : 'disabled'}>
            ${getIcon('rotateCcw')}
            <span>Sıfırla</span>
          </button>
        </div>
      </div>
    `;
  }

  const clk = getClockParts();
  return `
    ${tabsHTML}
    <div class="clock-center">
      <div class="clock-hm"><span data-widget-clock-hm>${clk.hm}</span>${
        clk.showSeconds
          ? `<span class="clock-sec-wrap"><span class="clock-sec-colon">:</span><span data-widget-clock-sec class="clock-sec-inline">${clk.sec}</span></span>`
          : ''
      }</div>
      <div data-widget-clock-date class="clock-date">${clk.dateText}</div>
    </div>
  `;
}

function rerenderClockCards() {
  document.querySelectorAll('[data-widget="clock"]').forEach((card) => {
    const inner = card.querySelector('[data-clock-inner]');
    if (inner) {
      inner.innerHTML = buildClockInnerHTML();
    }
    card.classList.toggle('is-timer-finished', clockState.tmFinished);
  });
}

export function handleClockWidgetClick(e, card) {
  const modeBtn = e.target.closest('[data-clock-mode]');
  if (modeBtn) {
    const nextMode = modeBtn.dataset.clockMode;
    if (nextMode && nextMode !== clockState.mode) {
      clockState.mode = nextMode;
      if (nextMode !== 'timer' && clockState.tmFinished) {
        clockState.tmFinished = false;
      }
      rerenderClockCards();
    }
    return;
  }

  const presetBtn = e.target.closest('[data-timer-preset]');
  if (presetBtn) {
    const mins = Number(presetBtn.dataset.timerPreset);
    if (Number.isFinite(mins) && mins > 0) {
      clockState.tmRunning = false;
      clockState.tmFinished = false;
      clockState.tmDurationMs = mins * 60 * 1000;
      clockState.tmRemainingMs = clockState.tmDurationMs;
      rerenderClockCards();
    }
    return;
  }

  const actionBtn = e.target.closest('[data-clock-action]');
  if (!actionBtn) return;
  const action = actionBtn.dataset.clockAction;

  if (action === 'sw-toggle') {
    if (clockState.swRunning) {
      clockState.swAccumMs = getStopwatchElapsedMs();
      clockState.swRunning = false;
    } else {
      clockState.swStartAt = Date.now();
      clockState.swRunning = true;
    }
    rerenderClockCards();
    return;
  }

  if (action === 'sw-reset') {
    clockState.swRunning = false;
    clockState.swAccumMs = 0;
    clockState.swStartAt = 0;
    rerenderClockCards();
    return;
  }

  if (action === 'tm-toggle') {
    if (clockState.tmRunning) {
      clockState.tmRemainingMs = getTimerRemainingMs();
      clockState.tmRunning = false;
    } else {
      if (clockState.tmRemainingMs <= 0) {
        clockState.tmRemainingMs = clockState.tmDurationMs;
      }
      clockState.tmFinished = false;
      clockState.tmEndAt = Date.now() + clockState.tmRemainingMs;
      clockState.tmRunning = true;
    }
    rerenderClockCards();
    return;
  }

  if (action === 'tm-reset') {
    clockState.tmRunning = false;
    clockState.tmFinished = false;
    clockState.tmRemainingMs = clockState.tmDurationMs;
    rerenderClockCards();
  }
}

function getGaugeMetrics(tempC) {
  const clCfg = widgetPrefs.climate || {};
  const minTemp = Number.isFinite(Number(clCfg.minTemp)) ? Number(clCfg.minTemp) : 10;
  const maxTemp = Number.isFinite(Number(clCfg.maxTemp)) ? Number(clCfg.maxTemp) : 35;
  const coolBelow = Number.isFinite(Number(clCfg.coolBelow)) ? Number(clCfg.coolBelow) : 19;
  const warmAbove = Number.isFinite(Number(clCfg.warmAbove)) ? Number(clCfg.warmAbove) : 24;

  const numeric = Number(tempC);
  const safeTemp = Number.isFinite(numeric) ? numeric : 23.4;
  const clamped = Math.max(minTemp, Math.min(maxTemp, safeTemp));
  const span = Math.max(1, maxTemp - minTemp);
  const ratio = (clamped - minTemp) / span;
  const angleDeg = START_DEG + ratio * SWEEP_DEG;
  const pt = polarToCartesian(GAUGE_CX, GAUGE_CY, GAUGE_R, angleDeg);

  let color = '#14b8a6';
  let status = 'İdeal';
  if (safeTemp < coolBelow) {
    color = '#38bdf8';
    status = 'Serin';
  } else if (safeTemp > warmAbove) {
    color = '#fb923c';
    status = 'Sıcak';
  }

  const [intPart, decPart] = safeTemp.toFixed(1).split('.');
  const dashOffset = APPROX_ARC_LEN * (1 - ratio);

  return {
    color,
    status,
    intPart,
    decPart: `.${decPart}`,
    dashArray: APPROX_ARC_LEN.toFixed(2),
    dashOffset: dashOffset.toFixed(2),
    dotX: pt.x.toFixed(2),
    dotY: pt.y.toFixed(2),
  };
}

function getWeatherIconTone(iconKey) {
  if (iconKey === 'weatherSun') return '#fcd34d';
  if (iconKey === 'weatherRain' || iconKey === 'weatherStorm') return '#7dd3fc';
  if (iconKey === 'weatherCloud' || iconKey === 'weatherFog') return '#cbd5e1';
  if (iconKey === 'weatherSnow') return '#e0f2fe';
  return '#7dd3fc';
}

function buildEditToolbarHTML(widgetMeta, activeSize) {
  const sizeLabels = { s: 'S', m: 'M', l: 'L' };
  const isWeather = widgetMeta.kind === 'weather';
  const sizeTitles = isWeather
    ? { s: 'Küçük (2×2)', m: 'Orta (3×2)', l: 'Büyük (4×2)' }
    : { s: 'Küçük', m: 'Orta (2×1)', l: 'Büyük (2×2)' };
  return `
    <div class="card-edit-toolbar" data-edit-toolbar>
      <div class="edit-size-group" role="group" aria-label="Widget Boyutu">
        ${widgetMeta.allowedSizes
          .map(
            (sz) =>
              `<button type="button" class="edit-pill-btn ${activeSize === sz ? 'active' : ''}" data-edit-size="${sz}" title="${sizeTitles[sz]}">${sizeLabels[sz]}</button>`
          )
          .join('')}
      </div>
      <span class="card-drag-handle" data-drag-handle title="Sürükle ve Sırala">
        ${getIcon('grip')}
      </span>
    </div>
  `;
}

function buildWeatherInnerHTML(weather) {
  if (!weather) {
    return `
      <div class="weather-hero">
        <div class="weather-hero-main">
          <div class="weather-hero-icon">${getIcon('weatherPartly')}</div>
          <div class="weather-hero-reading">
            <div class="weather-hero-temp">--°</div>
            <div class="weather-hero-hum">${getIcon('droplet')}<span>--%</span></div>
          </div>
        </div>
        <div class="weather-hero-meta">
          <div class="weather-hero-cond">Yükleniyor...</div>
          <div class="weather-hero-loc"><strong>${widgetPrefs.weather.location || 'Aydın, Efeler'}</strong></div>
        </div>
      </div>
      <div class="weather-divider"></div>
      <div class="forecast-strip">
        ${Array.from({ length: 7 })
          .map(
            (_, idx) => `
          <div class="forecast-day ${idx === 0 ? 'is-today' : ''}">
            <span class="f-day-name">--</span>
            <span class="f-day-icon" style="color:#7dd3fc">${getIcon('weatherPartly')}</span>
            <div class="f-day-temps">--° <span class="f-day-low">--°</span></div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  const cur = weather.current || {};
  const days = Array.isArray(weather.daily) ? weather.daily.slice(0, 7) : [];
  const heroTone = getWeatherIconTone(cur.icon);

  return `
    <div class="weather-hero">
      <div class="weather-hero-main">
        <div class="weather-hero-icon" style="color:${heroTone}">${getIcon(cur.icon || 'weatherPartly')}</div>
        <div class="weather-hero-reading">
          <div class="weather-hero-temp">${cur.temp ?? '--'}°</div>
          <div class="weather-hero-hum" title="Dış Ortam Nem Oranı">
            ${getIcon('droplet')}
            <span>%${cur.humidity ?? '--'}</span>
          </div>
        </div>
      </div>
      <div class="weather-hero-meta">
        <div class="weather-hero-cond">${cur.label || 'Parçalı Bulutlu'}</div>
        <div class="weather-hero-loc"><strong>${weather.location || 'Aydın, Efeler'}</strong><span class="weather-hero-hl"> • Y: ${cur.high ?? '--'}° D: ${cur.low ?? '--'}°</span></div>
      </div>
    </div>
    <div class="weather-divider"></div>
    <div class="forecast-strip">
      ${days
        .map(
          (day) => `
        <div class="forecast-day ${day.isToday ? 'is-today' : ''}" title="${day.label || ''}">
          <span class="f-day-name">${day.dayLabel}</span>
          <span class="f-day-icon" style="color:${getWeatherIconTone(day.icon)}">${getIcon(day.icon || 'weatherPartly')}</span>
          <div class="f-day-temps">${day.max}° <span class="f-day-low">${day.min}°</span></div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

export function buildWidgetCardHTML(space, widgetMeta, sizeOverride = null) {
  const normalizedOverride =
    widgetMeta.kind === 'weather' && sizeOverride === 'xl' ? 'l' : sizeOverride;
  const size = widgetMeta.allowedSizes.includes(normalizedOverride)
    ? normalizedOverride
    : widgetMeta.defaultSize;
  const toolbarHTML = buildEditToolbarHTML(widgetMeta, size);

  if (widgetMeta.kind === 'clock') {
    return `
      <article
        class="device-card widget-card widget-clock-card ${clockState.tmFinished ? 'is-timer-finished' : ''}"
        data-device-card="${widgetMeta.id}"
        data-space-id="${space.id}"
        data-type="widget"
        data-widget="clock"
        data-size="${size}"
      >
        ${toolbarHTML}
        <div class="clock-inner" data-clock-inner>
          ${buildClockInnerHTML()}
        </div>
      </article>
    `;
  }

  if (widgetMeta.kind === 'climate-gauge') {
    const cal = getCalibratedSpaceSensors(space);
    const temp = cal.temperature;
    const hum = cal.humidity;
    const g = getGaugeMetrics(temp);
    return `
      <article
        class="device-card widget-card widget-gauge-card"
        data-device-card="${widgetMeta.id}"
        data-space-id="${space.id}"
        data-type="widget"
        data-widget="climate-gauge"
        data-size="${size}"
        style="--gauge-color:${g.color}"
      >
        ${toolbarHTML}
        <div class="gauge-wrap">
          <svg class="gauge-svg" viewBox="0 8 180 154" aria-hidden="true">
            <defs>
              <linearGradient id="tempArcGrad-${space.id}" gradientUnits="userSpaceOnUse" x1="14" y1="138" x2="166" y2="138">
                <stop offset="0%" stop-color="#38bdf8" />
                <stop offset="30%" stop-color="#14b8a6" />
                <stop offset="56%" stop-color="#22c55e" />
                <stop offset="80%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#ef4444" />
              </linearGradient>
              <radialGradient id="dialCore-${space.id}" cx="50%" cy="35%" r="65%">
                <stop offset="0%" stop-color="#162a56" stop-opacity="0.72" />
                <stop offset="100%" stop-color="#060d20" stop-opacity="0.88" />
              </radialGradient>
              <linearGradient id="dialRim-${space.id}" x1="15%" y1="5%" x2="85%" y2="95%">
                <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.38" />
                <stop offset="45%" stop-color="#5eead4" stop-opacity="0.22" />
                <stop offset="100%" stop-color="#ffffff" stop-opacity="0.05" />
              </linearGradient>
              <filter id="arcGlow-${space.id}" x="-35%" y="-35%" width="170%" height="170%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
              </filter>
            </defs>
            <circle
              class="gauge-core-bg"
              cx="${GAUGE_CX}"
              cy="${GAUGE_CY}"
              r="60"
              fill="url(#dialCore-${space.id})"
              stroke="url(#dialRim-${space.id})"
            />
            <path class="gauge-track" d="${FULL_ARC_D}" />
            <path class="gauge-track-tint" d="${FULL_ARC_D}" stroke="url(#tempArcGrad-${space.id})" />
            <path
              class="gauge-glow"
              data-gauge-glow
              d="${FULL_ARC_D}"
              stroke="url(#tempArcGrad-${space.id})"
              filter="url(#arcGlow-${space.id})"
              style="stroke-dasharray:${g.dashArray};stroke-dashoffset:${g.dashOffset}"
            />
            <path
              class="gauge-progress"
              data-gauge-progress
              d="${FULL_ARC_D}"
              stroke="url(#tempArcGrad-${space.id})"
              style="stroke-dasharray:${g.dashArray};stroke-dashoffset:${g.dashOffset}"
            />
            <path
              class="gauge-sheen"
              data-gauge-sheen
              d="${FULL_ARC_D}"
              style="stroke-dasharray:${g.dashArray};stroke-dashoffset:${g.dashOffset}"
            />
            <circle class="gauge-dot-halo" data-gauge-halo r="10" cx="${g.dotX}" cy="${g.dotY}" filter="url(#arcGlow-${space.id})" />
            <circle class="gauge-dot" data-gauge-dot r="5.6" cx="${g.dotX}" cy="${g.dotY}" />
          </svg>
          <div class="gauge-center">
            <div class="gauge-status" data-gauge-status>${g.status}</div>
            <div class="gauge-temp-row">
              <span class="gauge-temp-int" data-gauge-int>${g.intPart}</span>
              <span class="gauge-temp-stack">
                <span class="gauge-temp-unit">°C</span>
                <span class="gauge-temp-dec" data-gauge-dec>${g.decPart}</span>
              </span>
            </div>
            <div class="gauge-humidity">
              ${getIcon('droplet')}
              <span data-gauge-hum>%${hum}</span>
            </div>
          </div>
        </div>
        <div class="gauge-m-side">
          <div class="gauge-m-title">Oda İklimi</div>
          <div class="gauge-m-meta">
            <span class="gauge-m-status" data-gauge-m-status>${g.status}</span>
            <span>•</span>
            <span data-gauge-m-hum>Nem %${hum}</span>
          </div>
        </div>
      </article>
    `;
  }

  if (widgetMeta.kind === 'weather') {
    return `
      <article
        class="device-card widget-card widget-weather-card"
        data-device-card="${widgetMeta.id}"
        data-space-id="${space.id}"
        data-type="widget"
        data-widget="weather"
        data-size="${size}"
      >
        ${toolbarHTML}
        <div class="widget-weather-body" data-widget-weather-body>
          ${buildWeatherInnerHTML(weatherCache)}
        </div>
      </article>
    `;
  }

  return '';
}

export function updateMountedClockWidgets() {
  // Zaman sayacı arka planda bittiyse yakala
  if (clockState.tmRunning) {
    const rem = getTimerRemainingMs();
    if (rem <= 0) {
      clockState.tmRunning = false;
      clockState.tmRemainingMs = 0;
      clockState.tmFinished = true;
      playTimerChime();
      showInlineToast('Zaman sayacı tamamlandı!');
      rerenderClockCards();
      return;
    }
  }

  const cards = document.querySelectorAll('[data-widget="clock"]');
  if (cards.length === 0) return;

  if (clockState.mode === 'clock') {
    const clk = getClockParts();
    cards.forEach((card) => {
      const hm = card.querySelector('[data-widget-clock-hm]');
      const sec = card.querySelector('[data-widget-clock-sec]');
      const dt = card.querySelector('[data-widget-clock-date]');
      if (hm) hm.textContent = clk.hm;
      if (sec) sec.textContent = clk.sec;
      if (dt) dt.textContent = clk.dateText;
    });
  } else if (clockState.mode === 'stopwatch' && clockState.swRunning) {
    const sw = formatStopwatch(getStopwatchElapsedMs());
    cards.forEach((card) => {
      const main = card.querySelector('[data-sw-main]');
      const sub = card.querySelector('[data-sw-sub]');
      if (main) main.textContent = sw.main;
      if (sub) sub.textContent = sw.sub;
    });
  } else if (clockState.mode === 'timer' && clockState.tmRunning) {
    const rem = getTimerRemainingMs();
    const tm = formatTimer(rem);
    const pct =
      clockState.tmDurationMs > 0 ? Math.max(0, Math.min(100, (rem / clockState.tmDurationMs) * 100)) : 0;
    cards.forEach((card) => {
      const main = card.querySelector('[data-tm-main]');
      const sub = card.querySelector('[data-tm-sub]');
      const bar = card.querySelector('[data-tm-bar]');
      if (main) main.textContent = tm.main;
      if (sub) sub.textContent = tm.sub;
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;
    });
  }
}

export function startWidgetClockTicker() {
  if (clockTimer) return;
  updateMountedClockWidgets();
  // Kronometre çalışırken akıcı 100ms, aksi halde hafif 250ms tick
  clockTimer = setInterval(updateMountedClockWidgets, 120);
}

export function patchMountedClimateGauge(space) {
  if (!space) return;
  const card = document.querySelector(
    `[data-space-section="${space.id}"] [data-widget="climate-gauge"]`
  );
  if (!card) return;
  const cal = getCalibratedSpaceSensors(space);
  const temp = cal.temperature;
  const hum = cal.humidity;
  const g = getGaugeMetrics(temp);
  card.style.setProperty('--gauge-color', g.color);
  const prog = card.querySelector('[data-gauge-progress]');
  const glow = card.querySelector('[data-gauge-glow]');
  const sheen = card.querySelector('[data-gauge-sheen]');
  for (const arc of [prog, glow, sheen]) {
    if (arc) {
      arc.style.strokeDasharray = g.dashArray;
      arc.style.strokeDashoffset = g.dashOffset;
    }
  }
  const dot = card.querySelector('[data-gauge-dot]');
  if (dot) {
    dot.setAttribute('cx', g.dotX);
    dot.setAttribute('cy', g.dotY);
  }
  const halo = card.querySelector('[data-gauge-halo]');
  if (halo) {
    halo.setAttribute('cx', g.dotX);
    halo.setAttribute('cy', g.dotY);
  }
  const st = card.querySelector('[data-gauge-status]');
  if (st) st.textContent = g.status;
  const mSt = card.querySelector('[data-gauge-m-status]');
  if (mSt) mSt.textContent = g.status;
  const intEl = card.querySelector('[data-gauge-int]');
  if (intEl) intEl.textContent = g.intPart;
  const decEl = card.querySelector('[data-gauge-dec]');
  if (decEl) decEl.textContent = g.decPart;
  const humEl = card.querySelector('[data-gauge-hum]');
  if (humEl) humEl.textContent = `%${hum}`;
  const mHumEl = card.querySelector('[data-gauge-m-hum]');
  if (mHumEl) mHumEl.textContent = `Nem %${hum}`;
}

export function patchMountedWeatherWidget() {
  const bodies = document.querySelectorAll('[data-widget-weather-body]');
  if (bodies.length === 0) return;
  const html = buildWeatherInnerHTML(weatherCache);
  bodies.forEach((bodyEl) => {
    bodyEl.innerHTML = html;
  });
}

export async function loadWeatherData(forceRefresh = false) {
  try {
    const url = forceRefresh ? '/api/weather?refresh=1' : '/api/weather';
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) return null;
    weatherCache = await res.json();
    patchMountedWeatherWidget();
    return weatherCache;
  } catch {
    return null;
  }
}

export function startWeatherAutoRefresh() {
  loadWeatherData(false);
  if (weatherRefreshTimer) return;
  const refreshMs = Math.max(5, Number(widgetPrefs.weather.refreshMinutes) || 15) * 60 * 1000;
  weatherRefreshTimer = setInterval(() => {
    if (document.visibilityState !== 'hidden') {
      loadWeatherData(false);
    }
  }, refreshMs);
}
