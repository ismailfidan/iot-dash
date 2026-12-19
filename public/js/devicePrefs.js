/**
 * Cihaza Özgü Izgara (Grid) & Kart Düzeni Tercihleri (localStorage)
 * - Dikey (portrait) ve Yatay (landscape) ekran yönü için ayrı sütun sayısı (Otomatik | 1..6)
 * - Oda bazlı kart sıralaması, S/M/L boyutları ve sağ kontrol stili
 * - Sunucu varsayılanı (/admin + data/layout.json) ile güvenli birleştirme
 */

const STORAGE_KEY = 'tfr_device_grid_prefs_v1';
const MODULE_ORDER_STORAGE_KEY = 'tfr_device_module_order_v1';
export const DEFAULT_MODULE_ORDER = ['spaces', 'cameras', 'server', 'deck'];
const ALLOWED_SIZES = new Set(['s', 'm', 'l', 'xl']);
const ALLOWED_RIGHT_CONTROLS = new Set(['power', 'metric']);

function sanitizeModuleOrder(rawOrder) {
  const result = [];
  if (Array.isArray(rawOrder)) {
    for (const id of rawOrder) {
      if (typeof id === 'string' && DEFAULT_MODULE_ORDER.includes(id) && !result.includes(id)) {
        result.push(id);
      }
    }
  }
  for (const id of DEFAULT_MODULE_ORDER) {
    if (!result.includes(id)) result.push(id);
  }
  return result;
}

export function getDeviceModuleOrder() {
  try {
    const raw = localStorage.getItem(MODULE_ORDER_STORAGE_KEY);
    if (!raw) return [...DEFAULT_MODULE_ORDER];
    return sanitizeModuleOrder(JSON.parse(raw));
  } catch {
    return [...DEFAULT_MODULE_ORDER];
  }
}

export function hasCustomModuleOrder() {
  const cur = getDeviceModuleOrder();
  return cur.some((id, idx) => id !== DEFAULT_MODULE_ORDER[idx]);
}

export function setDeviceModuleOrder(order) {
  const clean = sanitizeModuleOrder(order);
  const isDefault = clean.every((id, idx) => id === DEFAULT_MODULE_ORDER[idx]);
  try {
    if (isDefault) {
      localStorage.removeItem(MODULE_ORDER_STORAGE_KEY);
    } else {
      localStorage.setItem(MODULE_ORDER_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Depolama erişim kısıtı
  }
  return clean;
}

export function moveDeviceModule(moduleId, delta) {
  const order = getDeviceModuleOrder();
  const idx = order.indexOf(moduleId);
  const targetIdx = idx + (delta < 0 ? -1 : 1);
  if (idx === -1 || targetIdx < 0 || targetIdx >= order.length) return order;
  const next = [...order];
  [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
  return setDeviceModuleOrder(next);
}

export function resetDeviceModuleOrder() {
  try {
    localStorage.removeItem(MODULE_ORDER_STORAGE_KEY);
  } catch {}
  return [...DEFAULT_MODULE_ORDER];
}

function createEmptyPrefs() {
  return {
    cols: {
      portrait: null,
      landscape: null,
    },
    layouts: {},
  };
}

function sanitizeCols(value) {
  if (value === null || value === undefined || value === '' || value === 'auto') {
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 6) return null;
  return n;
}

function sanitizeLayoutItems(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    clean.push({
      id: item.id,
      size: ALLOWED_SIZES.has(item.size) ? item.size : 'm',
      rightControl: ALLOWED_RIGHT_CONTROLS.has(item.rightControl) ? item.rightControl : 'metric',
    });
  }
  return clean;
}

export function getCurrentOrientation() {
  return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
}

export function getDevicePrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyPrefs();
    const parsed = JSON.parse(raw);
    const prefs = createEmptyPrefs();
    if (parsed && typeof parsed === 'object') {
      if (parsed.cols && typeof parsed.cols === 'object') {
        prefs.cols.portrait = sanitizeCols(parsed.cols.portrait);
        prefs.cols.landscape = sanitizeCols(parsed.cols.landscape);
      }
      if (parsed.layouts && typeof parsed.layouts === 'object') {
        for (const [spaceId, items] of Object.entries(parsed.layouts)) {
          const clean = sanitizeLayoutItems(items);
          if (clean.length > 0) {
            prefs.layouts[spaceId] = clean;
          }
        }
      }
    }
    return prefs;
  } catch {
    return createEmptyPrefs();
  }
}

function persistPrefs(prefs) {
  try {
    const hasCols = prefs.cols.portrait !== null || prefs.cols.landscape !== null;
    const hasLayouts = Object.keys(prefs.layouts).length > 0;
    if (!hasCols && !hasLayouts) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch {
    // Gizli mod veya depolama kotası aşımı durumunda sessizce devam et
  }
}

export function hasCustomCols() {
  const prefs = getDevicePrefs();
  return prefs.cols.portrait !== null || prefs.cols.landscape !== null;
}

export function hasCustomLayouts() {
  const prefs = getDevicePrefs();
  return Object.keys(prefs.layouts).length > 0;
}

export function getCustomLayoutSpaceCount() {
  const prefs = getDevicePrefs();
  return Object.keys(prefs.layouts).length;
}

/**
 * Aktif ekran yönüne göre CSS grid değişkenlerini uygular.
 * Dar sütunlarda S (yarım genişlik) kartların ezilmemesi için collapseSmall bayrağını hesaplar.
 */
export function applyDeviceGridVars() {
  const prefs = getDevicePrefs();
  const orientation = getCurrentOrientation();
  const activeCols = prefs.cols[orientation];
  const root = document.documentElement;

  if (activeCols !== null) {
    const tracks = activeCols * 2;
    root.dataset.customGrid = 'true';
    root.style.setProperty('--user-cols', String(activeCols));
    root.style.setProperty('--user-grid-tracks', String(tracks));

    const gridEl = document.querySelector('.devices-grid');
    const sidebarEl = document.querySelector('.sidebar');
    const sidebarW = sidebarEl ? sidebarEl.getBoundingClientRect().width : window.innerWidth <= 900 ? 56 : 220;
    const availW = gridEl?.clientWidth || Math.max(240, window.innerWidth - sidebarW - 28);
    const singleTrackW = availW / tracks;

    if (singleTrackW < 115) {
      root.dataset.collapseSmall = 'true';
    } else {
      delete root.dataset.collapseSmall;
    }
  } else {
    delete root.dataset.customGrid;
    delete root.dataset.collapseSmall;
    root.style.removeProperty('--user-cols');
    root.style.removeProperty('--user-grid-tracks');
  }

  return {
    orientation,
    activeCols,
    portraitCols: prefs.cols.portrait,
    landscapeCols: prefs.cols.landscape,
  };
}

export function setDeviceCols(orientation, cols) {
  if (orientation !== 'portrait' && orientation !== 'landscape') return applyDeviceGridVars();
  const prefs = getDevicePrefs();
  prefs.cols[orientation] = sanitizeCols(cols);
  persistPrefs(prefs);
  return applyDeviceGridVars();
}

export function resetDeviceCols() {
  const prefs = getDevicePrefs();
  prefs.cols.portrait = null;
  prefs.cols.landscape = null;
  persistPrefs(prefs);
  return applyDeviceGridVars();
}

export function saveDeviceSpaceLayout(spaceId, items) {
  if (typeof spaceId !== 'string' || !spaceId) return;
  const clean = sanitizeLayoutItems(items);
  const prefs = getDevicePrefs();
  if (clean.length > 0) {
    prefs.layouts[spaceId] = clean;
  } else {
    delete prefs.layouts[spaceId];
  }
  persistPrefs(prefs);
}

export function clearDeviceLayoutsOnly() {
  const prefs = getDevicePrefs();
  prefs.layouts = {};
  persistPrefs(prefs);
}

export function resetAllDevicePrefs() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sessizce geç
  }
  return applyDeviceGridVars();
}

/**
 * Sunucu snapshot'ındaki oda cihazlarını bu cihaza kayıtlı yerel düzenle (varsa) güvenli şekilde birleştirir.
 * Sunucu snapshot nesnesini asla mutasyona uğratmaz; /admin'den yeni eklenen cihazları sona ekler, silinenleri düşer.
 */
export function resolveSpaceDevices(spaceId, serverDevices) {
  if (!Array.isArray(serverDevices)) return [];
  const prefs = getDevicePrefs();
  const savedItems = prefs.layouts[spaceId];
  if (!Array.isArray(savedItems) || savedItems.length === 0) {
    return serverDevices;
  }

  const map = new Map(serverDevices.map((d) => [d.id, d]));
  const merged = [];

  for (const item of savedItems) {
    const dev = map.get(item.id);
    if (!dev) continue;
    const nextSize = ALLOWED_SIZES.has(item.size) ? item.size : dev.size || 'm';
    const nextRight =
      dev.type === 'switch' || dev.type === 'wol' || dev.type === 'radar'
        ? 'power'
        : ALLOWED_RIGHT_CONTROLS.has(item.rightControl)
          ? item.rightControl
          : dev.rightControl || 'metric';
    const clone = {
      ...dev,
      size: nextSize,
      rightControl: nextRight,
    };
    if (dev.type === 'dimmer' || dev.type === 'slider' || dev.type === 'fan') {
      clone.sliderStyle = nextSize === 'l' ? 'bar' : 'surface';
    }
    merged.push(clone);
    map.delete(item.id);
  }

  for (const leftover of map.values()) {
    merged.push(leftover);
  }

  return merged;
}

/**
 * Oda içindeki widget + cihaz kartlarını bu cihaza özel sıralama ve boyutlarla birleştirir.
 * Kullanıcı daha önce cihaz sıralaması kaydetmiş olsa bile yeni eklenen widget'ları üstte görünür kılar.
 */
export function resolveSpaceGridEntries(spaceId, serverDevices, widgets = []) {
  const safeDevices = Array.isArray(serverDevices) ? serverDevices : [];
  const safeWidgets = Array.isArray(widgets) ? widgets : [];

  if (safeWidgets.length === 0) {
    return resolveSpaceDevices(spaceId, safeDevices).map((device) => ({
      isWidget: false,
      device,
    }));
  }

  const prefs = getDevicePrefs();
  const savedItems = prefs.layouts[spaceId];
  if (!Array.isArray(savedItems) || savedItems.length === 0) {
    return [
      ...safeWidgets.map((widgetMeta) => ({
        isWidget: true,
        widgetMeta,
        size: widgetMeta.defaultSize,
      })),
      ...safeDevices.map((device) => ({
        isWidget: false,
        device,
      })),
    ];
  }

  const widgetMap = new Map(safeWidgets.map((w) => [w.id, w]));
  const deviceMap = new Map(safeDevices.map((d) => [d.id, d]));
  const entries = [];

  for (const item of savedItems) {
    if (widgetMap.has(item.id)) {
      const widgetMeta = widgetMap.get(item.id);
      const mappedSize = widgetMeta.kind === 'weather' && item.size === 'xl' ? 'l' : item.size;
      const size = widgetMeta.allowedSizes.includes(mappedSize) ? mappedSize : widgetMeta.defaultSize;
      entries.push({ isWidget: true, widgetMeta, size });
      widgetMap.delete(item.id);
      continue;
    }

    const dev = deviceMap.get(item.id);
    if (!dev) continue;
    const nextSize = ALLOWED_SIZES.has(item.size) && item.size !== 'xl' ? item.size : dev.size || 'm';
    const nextRight =
      dev.type === 'switch' || dev.type === 'wol' || dev.type === 'radar'
        ? 'power'
        : ALLOWED_RIGHT_CONTROLS.has(item.rightControl)
          ? item.rightControl
          : dev.rightControl || 'metric';
    const clone = {
      ...dev,
      size: nextSize,
      rightControl: nextRight,
    };
    if (dev.type === 'dimmer' || dev.type === 'slider' || dev.type === 'fan') {
      clone.sliderStyle = nextSize === 'l' ? 'bar' : 'surface';
    }
    entries.push({ isWidget: false, device: clone });
    deviceMap.delete(item.id);
  }

  // Daha önce kaydedilmiş düzende henüz bulunmayan yeni widget'ları en üste yerleştir
  const missingWidgets = [...widgetMap.values()].map((widgetMeta) => ({
    isWidget: true,
    widgetMeta,
    size: widgetMeta.defaultSize,
  }));

  const leftoverDevices = [...deviceMap.values()].map((device) => ({
    isWidget: false,
    device,
  }));

  return [...missingWidgets, ...entries, ...leftoverDevices];
}

// ============================================================================
// STREAM DECK — CİHAZA ÖZGÜ IZGARA & KAYDIRMA TERCİHLERİ (localStorage)
// ============================================================================
const DECK_STORAGE_KEY = 'tfr_deck_device_prefs_v1';
const ALLOWED_DECK_LAYOUT_MODES = new Set(['grid', 'row', 'column']);

function createEmptyDeckPrefs() {
  return {
    portraitCols: null,
    landscapeCols: null,
    layoutMode: null, // null (Sunucu) | 'grid' | 'row' | 'column'
    scrollEnabled: null, // null (Sunucu) | true | false
  };
}

function sanitizeDeckCols(value) {
  if (value === null || value === undefined || value === '' || value === 'auto') {
    return null;
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 10) return null;
  return n;
}

function sanitizeDeckLayoutMode(value) {
  if (value === null || value === undefined || value === '' || value === 'auto') {
    return null;
  }
  return ALLOWED_DECK_LAYOUT_MODES.has(value) ? value : null;
}

function sanitizeDeckScroll(value) {
  if (value === null || value === undefined || value === '' || value === 'auto') {
    return null;
  }
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 'on' || value === '1') return true;
  if (value === 'false' || value === 'off' || value === '0') return false;
  return null;
}

export function getDeckDevicePrefs() {
  try {
    const raw = localStorage.getItem(DECK_STORAGE_KEY);
    if (!raw) return createEmptyDeckPrefs();
    const parsed = JSON.parse(raw);
    const prefs = createEmptyDeckPrefs();
    if (parsed && typeof parsed === 'object') {
      prefs.portraitCols = sanitizeDeckCols(parsed.portraitCols);
      prefs.landscapeCols = sanitizeDeckCols(parsed.landscapeCols);
      prefs.layoutMode = sanitizeDeckLayoutMode(parsed.layoutMode);
      prefs.scrollEnabled = sanitizeDeckScroll(parsed.scrollEnabled);
    }
    return prefs;
  } catch {
    return createEmptyDeckPrefs();
  }
}

function persistDeckPrefs(prefs) {
  try {
    const hasAny =
      prefs.portraitCols !== null ||
      prefs.landscapeCols !== null ||
      prefs.layoutMode !== null ||
      prefs.scrollEnabled !== null;
    if (!hasAny) {
      localStorage.removeItem(DECK_STORAGE_KEY);
    } else {
      localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(prefs));
    }
  } catch {
    // Gizli mod veya depolama kotası aşımı durumunda sessizce devam et
  }
}

export function hasCustomDeckPrefs() {
  const p = getDeckDevicePrefs();
  return (
    p.portraitCols !== null ||
    p.landscapeCols !== null ||
    p.layoutMode !== null ||
    p.scrollEnabled !== null
  );
}

export function setDeckDeviceCols(orientation, cols) {
  if (orientation !== 'portrait' && orientation !== 'landscape') return getDeckDevicePrefs();
  const prefs = getDeckDevicePrefs();
  if (orientation === 'portrait') {
    prefs.portraitCols = sanitizeDeckCols(cols);
  } else {
    prefs.landscapeCols = sanitizeDeckCols(cols);
  }
  persistDeckPrefs(prefs);
  return prefs;
}

export function setDeckDeviceLayoutMode(mode) {
  const prefs = getDeckDevicePrefs();
  prefs.layoutMode = sanitizeDeckLayoutMode(mode);
  persistDeckPrefs(prefs);
  return prefs;
}

export function setDeckDeviceScroll(enabled) {
  const prefs = getDeckDevicePrefs();
  prefs.scrollEnabled = sanitizeDeckScroll(enabled);
  persistDeckPrefs(prefs);
  return prefs;
}

export function resetDeckDevicePrefs() {
  try {
    localStorage.removeItem(DECK_STORAGE_KEY);
  } catch {
    // Sessizce geç
  }
  return createEmptyDeckPrefs();
}

/**
 * Sunucu (/admin) Stream Deck ızgara ayarlarını bu cihazın yerel tercihleriyle birleştirir.
 */
export function resolveEffectiveDeckGrid(serverGrid) {
  const base = serverGrid && typeof serverGrid === 'object' ? serverGrid : {};
  const local = getDeckDevicePrefs();
  return {
    ...base,
    landscapeCols: local.landscapeCols !== null ? local.landscapeCols : base.landscapeCols,
    portraitCols: local.portraitCols !== null ? local.portraitCols : base.portraitCols,
    layoutMode: local.layoutMode !== null ? local.layoutMode : base.layoutMode,
    scrollEnabled: local.scrollEnabled !== null ? local.scrollEnabled : base.scrollEnabled,
  };
}
