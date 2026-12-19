import { getIcon, ICON_CATALOG, ICON_CATEGORIES } from './icons.js';

const DEVICE_TYPES = [
  { id: 'switch', label: 'Anahtar / Priz (Aç-Kapa)' },
  { id: 'radar', label: 'Radar Sensörlü Aydınlatma (Oto / Manuel)' },
  { id: 'wol', label: 'Bilgisayar / Sunucu (WOL)' },
  { id: 'dimmer', label: 'Dimmer / LED Parlaklık' },
  { id: 'fan', label: 'Fan / PWM Hız Kontrolü' },
  { id: 'slider', label: 'Stor / Perde / Seviye' },
  { id: 'climate', label: 'Klima Ünitesi' },
];

const SIZE_OPTIONS = [
  { id: 's', label: 'S (1×1 Kompakt)' },
  { id: 'm', label: 'M (2×1 Standart)' },
  { id: 'l', label: 'L (2×2 Geniş Barlı)' },
];

const RIGHT_CONTROL_OPTIONS = [
  { id: 'power', label: '⏻ Güç Butonu' },
  { id: 'metric', label: '% / °C Gösterge' },
];

const RADAR_MODE_OPTIONS = [
  { id: 'auto', label: 'Otomatik (Radar Sensör Aktif)' },
  { id: 'manual', label: 'Manuel (Sabit / Vavien Kontrol)' },
];

const CAMERA_STREAM_MODES = [
  { id: 'tas-tech-dual', label: 'Canlı • iCam365 / TAS-Tech 2 Lens (554 + 8001 + ONVIF)' },
  { id: 'custom-rtsp', label: 'Canlı • Özel RTSP Akış Adresi' },
  { id: 'placeholder', label: 'Temsili / Beklemede (FFmpeg Çalıştırmaz)' },
];

const DECK_ACTION_TYPES = [
  { id: 'launch_app', label: 'Uygulama / PWA Aç & Öne Getir (.exe / .lnk)' },
  { id: 'open_folder', label: 'Klasör Aç (Windows Gezgini)' },
  { id: 'open_url', label: 'Web Sitesi Aç (Chrome --app)' },
  { id: 'media_key', label: 'Medya / Sistem Sesi Kontrolü' },
  { id: 'hotkey', label: 'Klavye Kısayolu / Metin Yazdır' },
  { id: 'text_snippet', label: 'Metin / Komut Yapıştır (Şablon)' },
  { id: 'system_control', label: 'PC Cihaz Kontrolü (Ekran / Güç / Sistem)' },
  { id: 'folder', label: 'Klasör Tuşu (Alt Tuş Grubu — Elgato Tarzı)' },
  { id: 'iot_scene', label: 'IoT Senaryosu Çalıştır' },
  { id: 'iot_device', label: 'IoT Cihaz Kontrolü (Aç / Kapa)' },
  { id: 'iot_space', label: 'IoT Oda Toplu Kontrol (Oda Aç / Kapa)' },
  { id: 'macro', label: 'Gelişmiş Makro (PC + IoT + Bekleme + Metin)' },
  { id: 'clock', label: 'Tarih & Saat Widget (Canlı • 2 Sütun)' },
  { id: 'multi_launch', label: 'Çoklu Aksiyon (Eski — Birden Fazla Tuş)' },
  { id: 'lock_screen', label: 'Ekranı Kilitle (Win + L — Eski)' },
];

const DECK_MACRO_STEP_TYPES = [
  { id: 'launch_app', label: 'PC: Uygulama Aç' },
  { id: 'open_url', label: 'PC: Web URL Aç' },
  { id: 'open_folder', label: 'PC: Klasör Aç' },
  { id: 'media_key', label: 'PC: Medya / Ses' },
  { id: 'hotkey', label: 'PC: Klavye Kısayolu' },
  { id: 'text_snippet', label: 'PC: Metin Yapıştır' },
  { id: 'system_control', label: 'PC: Sistem Kontrolü' },
  { id: 'delay', label: 'Bekleme (Delay)' },
  { id: 'iot_scene', label: 'IoT: Senaryo Çalıştır' },
  { id: 'iot_device', label: 'IoT: Cihaz Aç/Kapa' },
  { id: 'iot_space', label: 'IoT: Oda Toplu Aç/Kapa' },
];

const DECK_SYSTEM_CONTROLS = [
  { id: 'lock_screen', label: 'Ekranı Kilitle (Win + L)' },
  { id: 'display_off', label: 'Monitörü Kapat / Karart' },
  { id: 'sleep', label: 'Uyku Modu (Sleep)' },
  { id: 'screenshot', label: 'Ekran Görüntüsü Al (Win + Shift + S)' },
  { id: 'print_screen', label: 'Ekran Görüntüsü (PrintScreen / PrtSc)' },
  { id: 'show_desktop', label: 'Masaüstünü Göster (Win + D)' },
  { id: 'sign_out', label: 'Oturumu Kapat (Onaylı)' },
  { id: 'restart', label: 'Bilgisayarı Yeniden Başlat (Onaylı)' },
  { id: 'shutdown', label: 'Bilgisayarı Kapat (Onaylı)' },
];

const DECK_HOTKEY_PRESETS = [
  { combo: 'Ctrl+C', label: 'Kopyala' },
  { combo: 'Ctrl+V', label: 'Yapıştır' },
  { combo: 'Ctrl+Z', label: 'Geri Al' },
  { combo: 'Alt+Tab', label: 'Pencere Değiştir' },
  { combo: 'Alt+F4', label: 'Pencere Kapat' },
  { combo: 'Win+D', label: 'Masaüstü' },
  { combo: 'Win+Shift+S', label: 'Ekran Alıntısı' },
  { combo: 'PrintScreen', label: 'PrintScreen' },
  { combo: 'F5', label: 'Yenile (F5)' },
  { combo: 'Ctrl+Shift+M', label: 'Mikrofon Sustur' },
  { combo: 'Ctrl+W', label: 'Sekme Kapat' },
  { combo: 'Ctrl+T', label: 'Yeni Sekme' },
];

const DECK_CATEGORIES = [
  { id: 'app', label: 'Uygulamalar' },
  { id: 'media', label: 'Medya & Ses' },
  { id: 'shortcut', label: 'Kısayol & Sistem' },
  { id: 'iot', label: 'IoT Kontrol' },
  { id: 'folder', label: 'Klasör' },
  { id: 'macro', label: 'Makro' },
  { id: 'widget', label: 'Widget' },
];

const DECK_MEDIA_KEYS = [
  { id: 'play_pause', label: 'Oynat / Duraklat' },
  { id: 'next', label: 'Sonraki Parça' },
  { id: 'prev', label: 'Önceki Parça' },
  { id: 'vol_up', label: 'Ses Artır (+)' },
  { id: 'vol_down', label: 'Ses Azalt (-)' },
  { id: 'mute', label: 'Sessize Al / Aç' },
];

const DECK_WINDOW_STYLE_LABELS = {
  normal: 'Normal',
  maximized: 'Tam Ekran',
  minimized: 'Simge Durumu',
};

const DECK_QUICK_PRESETS = [
  {
    id: 'preset-play-pause',
    group: 'media',
    title: 'Oynat / Duraklat',
    sub: 'Medya Kontrol',
    kind: 'media',
    actionType: 'media_key',
    target: 'play_pause',
    windowStyle: 'normal',
    icon: 'playPause',
    accent: '#22c55e',
  },
  {
    id: 'preset-prev',
    group: 'media',
    title: 'Önceki Parça',
    sub: 'Medya Geri',
    kind: 'media',
    actionType: 'media_key',
    target: 'prev',
    windowStyle: 'normal',
    icon: 'skipBack',
    accent: '#38bdf8',
  },
  {
    id: 'preset-next',
    group: 'media',
    title: 'Sonraki Parça',
    sub: 'Medya İleri',
    kind: 'media',
    actionType: 'media_key',
    target: 'next',
    windowStyle: 'normal',
    icon: 'skipForward',
    accent: '#38bdf8',
  },
  {
    id: 'preset-vol-up',
    group: 'media',
    title: 'Ses Aç (+)',
    sub: 'Sistem Sesi +',
    kind: 'media',
    actionType: 'media_key',
    target: 'vol_up',
    windowStyle: 'normal',
    icon: 'volumeUp',
    accent: '#14b8a6',
  },
  {
    id: 'preset-vol-down',
    group: 'media',
    title: 'Ses Kıs (-)',
    sub: 'Sistem Sesi -',
    kind: 'media',
    actionType: 'media_key',
    target: 'vol_down',
    windowStyle: 'normal',
    icon: 'volumeDown',
    accent: '#14b8a6',
  },
  {
    id: 'preset-mute',
    group: 'media',
    title: 'Sessize Al',
    sub: 'Sesi Kapat / Aç',
    kind: 'media',
    actionType: 'media_key',
    target: 'mute',
    windowStyle: 'normal',
    icon: 'volumeMute',
    accent: '#fb7185',
  },
  {
    id: 'preset-lock',
    group: 'system',
    title: 'Ekranı Kilitle',
    sub: 'Win + L Güvenlik',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'lock_screen',
    windowStyle: 'normal',
    icon: 'lock',
    accent: '#f97316',
  },
  {
    id: 'preset-display-off',
    group: 'system',
    title: 'Monitörü Kapat',
    sub: 'Ekranı Karart',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'display_off',
    windowStyle: 'normal',
    icon: 'monitor',
    accent: '#6366f1',
  },
  {
    id: 'preset-sleep',
    group: 'system',
    title: 'Uyku Modu',
    sub: 'PC Uyut',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'sleep',
    windowStyle: 'normal',
    icon: 'moon',
    accent: '#8b5cf6',
  },
  {
    id: 'preset-screenshot',
    group: 'system',
    title: 'Ekran Görüntüsü',
    sub: 'Win + Shift + S',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'screenshot',
    windowStyle: 'normal',
    icon: 'camera',
    accent: '#38bdf8',
  },
  {
    id: 'preset-print-screen',
    group: 'system',
    title: 'PrintScreen',
    sub: 'PrtSc Ekran Görüntüsü',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'print_screen',
    windowStyle: 'normal',
    icon: 'camera',
    accent: '#06b6d4',
  },
  {
    id: 'preset-desktop',
    group: 'system',
    title: 'Masaüstü',
    sub: 'Win + D',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'show_desktop',
    windowStyle: 'normal',
    icon: 'layers',
    accent: '#22c55e',
  },
  {
    id: 'preset-restart',
    group: 'system',
    title: 'Yeniden Başlat',
    sub: 'Onaylı PC Yeniden Başlat',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'restart',
    windowStyle: 'normal',
    icon: 'refresh',
    accent: '#f59e0b',
  },
  {
    id: 'preset-shutdown',
    group: 'system',
    title: 'PC Kapat',
    sub: 'Onaylı Bilgisayarı Kapat',
    kind: 'shortcut',
    actionType: 'system_control',
    target: 'shutdown',
    windowStyle: 'normal',
    icon: 'power',
    accent: '#ef4444',
  },
  {
    id: 'preset-taskmgr',
    group: 'system',
    title: 'Görev Yöneticisi',
    sub: 'Sistem Performansı',
    kind: 'app',
    actionType: 'launch_app',
    target: 'C:\\Windows\\System32\\taskmgr.exe',
    windowStyle: 'normal',
    icon: 'activity',
    accent: '#a78bfa',
  },
  {
    id: 'preset-calc',
    group: 'system',
    title: 'Hesap Makinesi',
    sub: 'Windows Hesaplayıcı',
    kind: 'app',
    actionType: 'launch_app',
    target: 'C:\\Windows\\System32\\calc.exe',
    windowStyle: 'normal',
    icon: 'grid',
    accent: '#60a5fa',
  },
  {
    id: 'preset-notepad',
    group: 'system',
    title: 'Not Defteri',
    sub: 'Hızlı Metin Notu',
    kind: 'app',
    actionType: 'launch_app',
    target: 'C:\\Windows\\System32\\notepad.exe',
    windowStyle: 'normal',
    icon: 'edit',
    accent: '#f59e0b',
  },
  {
    id: 'preset-clock',
    group: 'widget',
    title: 'Tarih & Saat',
    sub: 'Canlı Saat ve Tarih (2 Sütun)',
    kind: 'widget',
    actionType: 'clock',
    target: '',
    colSpan: 2,
    windowStyle: 'normal',
    icon: 'clock',
    accent: '#38bdf8',
  },
];

function getDeckPresetSignature(item) {
  return `${item.actionType}::${String(item.target || '').trim().toLowerCase()}`;
}

function toDeckKeyPayload(preset) {
  return {
    title: preset.title,
    sub: preset.sub,
    kind: preset.kind,
    actionType: preset.actionType,
    target: preset.target,
    colSpan: preset.colSpan || (preset.actionType === 'clock' ? 2 : 1),
    windowStyle: preset.windowStyle || 'normal',
    icon: preset.icon,
    accent: preset.accent,
  };
}

const SCENE_SCOPE_OPTIONS = [
  { id: 'selected-only', label: 'Sadece seçilen cihazları uygula' },
  { id: 'close-others', label: 'Seçilmeyen diğerlerini kapat (WOL korunur, Radar Oto)' },
];

const SCENE_CLIMATE_MODES = [
  { id: 'cool', label: 'Soğut' },
  { id: 'heat', label: 'Isıt' },
  { id: 'dry', label: 'Nem' },
  { id: 'auto', label: 'Oto' },
];

const ACCENT_PRESETS = [
  '#38bdf8',
  '#f59e0b',
  '#22c55e',
  '#14b8a6',
  '#a78bfa',
  '#fb7185',
  '#f97316',
  '#60a5fa',
];

const WIDGET_CATALOG = [
  {
    id: 'widget-clock',
    name: 'Saat & Tarih',
    desc: 'Saat, Kronometre & Zaman Sayacı',
    icon: 'clock',
  },
  {
    id: 'widget-climate-gauge',
    name: 'Sıcaklık & Nem',
    desc: 'Optik Oda İklim Kadranı',
    icon: 'thermometer',
  },
  {
    id: 'widget-weather',
    name: 'Hava Durumu',
    desc: 'Canlı 7 Günlük Tahmin',
    icon: 'weatherPartly',
  },
];

const authOverlay = document.getElementById('admin-auth-overlay');
const adminShell = document.getElementById('admin-shell');
const loginForm = document.getElementById('admin-login-form');
const authError = document.getElementById('admin-auth-error');
const spaceNavEl = document.getElementById('admin-space-nav');
const mainEl = document.getElementById('admin-main');
const toastContainer = document.getElementById('toast-container');
const navSafetyBtn = document.getElementById('nav-safety-btn');
const navSafetyBadge = document.getElementById('nav-safety-badge');
const navScenesBtn = document.getElementById('nav-scenes-btn');
const navScenesBadge = document.getElementById('nav-scenes-badge');
const navEsp32Btn = document.getElementById('nav-esp32-btn');
const navEsp32Badge = document.getElementById('nav-esp32-badge');
const navWidgetsBtn = document.getElementById('nav-widgets-btn');
const navWidgetsBadge = document.getElementById('nav-widgets-badge');
const navCamerasBtn = document.getElementById('nav-cameras-btn');
const navCamerasBadge = document.getElementById('nav-cameras-badge');
const navDeckBtn = document.getElementById('nav-deck-btn');
const navDeckBadge = document.getElementById('nav-deck-badge');
const navBackupBtn = document.getElementById('nav-backup-btn');
const navBackupBadge = document.getElementById('nav-backup-badge');
const dockEsp32Btn = document.getElementById('dock-esp32-btn');
const dockWidgetsBtn = document.getElementById('dock-widgets-btn');

document.getElementById('admin-auth-icon').innerHTML = getIcon('shield');
document.getElementById('dock-home-icon').innerHTML = getIcon('home');
document.getElementById('dock-esp32-icon').innerHTML = getIcon('cpu');
document.getElementById('dock-widgets-icon').innerHTML = getIcon('sliders');
document.getElementById('admin-logout-icon').innerHTML = getIcon('logout');
document.getElementById('nav-safety-icon').innerHTML = getIcon('shield');
document.getElementById('nav-scenes-icon').innerHTML = getIcon('sparkle');
document.getElementById('nav-esp32-icon').innerHTML = getIcon('cpu');
document.getElementById('nav-widgets-icon').innerHTML = getIcon('sliders');
document.getElementById('nav-cameras-icon').innerHTML = getIcon('camera');
document.getElementById('nav-deck-icon').innerHTML = getIcon('streamDeck');
const navBackupIconEl = document.getElementById('nav-backup-icon');
if (navBackupIconEl) navBackupIconEl.innerHTML = getIcon('hardDrive');

let configState = null;
let esp32Status = null;
let esp32PollTimer = null;
let activeView = 'safety'; // 'safety' | 'scenes' | 'esp32' | 'widgets' | 'cameras' | 'deck' | spaceId
let activeSpaceTab = 'devices'; // 'devices' | 'hardware' | 'settings'
let activeDeckTab = 'keys'; // 'keys' | 'layout' | 'agent'
let deckPaletteExpanded = false;
let deckKeySearchQuery = '';
let selectedDeckPcId = null;
let selectedDeckFolderId = null;
let deckKeyCategoryFilter = 'all';
let deckAppsCache = new Map(); // pcId -> apps[]
let highlightedDeviceId = null;
let subView = null; // null | { type: 'new-space' | 'device-form' | 'scene-form' | 'camera-form' | 'deck-pc-form' | 'deck-key-form', ... }
let previewTimer = null;

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDeviceTypeLabel(type) {
  return DEVICE_TYPES.find((t) => t.id === type)?.label.split(' ')[0] || type;
}

function formatDelayLabel(sec) {
  if (sec === 0) return 'Kapalı (0 sn)';
  return `${sec} sn`;
}

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'İşlem başarısız oldu.');
  }
  return data;
}

async function loadConfig() {
  const [cfg, esp] = await Promise.all([
    apiRequest('/api/admin/config'),
    apiRequest('/api/admin/esp32/status').catch(() => null),
  ]);
  configState = cfg;
  if (esp) esp32Status = esp;
  if (
    activeView !== 'safety' &&
    activeView !== 'scenes' &&
    activeView !== 'esp32' &&
    activeView !== 'widgets' &&
    activeView !== 'cameras' &&
    activeView !== 'deck' &&
    activeView !== 'backup' &&
    !configState.spaces.some((s) => s.id === activeView)
  ) {
    activeView = 'safety';
  }
  renderAll();
}

async function refreshEsp32Only(reRender = true) {
  try {
    const nextStatus = await apiRequest('/api/admin/esp32/status');
    const prevOtaDone = Object.values(esp32Status?.otaJobs || {}).filter((j) => j.state === 'done').length;
    const nextOtaDone = Object.values(nextStatus?.otaJobs || {}).filter((j) => j.state === 'done').length;
    esp32Status = nextStatus;
    if (nextOtaDone > prevOtaDone) {
      configState = await apiRequest('/api/admin/config');
    }
    if (reRender && activeView === 'esp32' && !subView) {
      // Kullanıcı açık bir select menüsündeyken DOM'u bozmamak için kontrol et
      if (!document.querySelector('.custom-select.is-open')) {
        renderSidebar();
        renderEsp32View();
      }
    } else {
      renderSidebar();
    }
    syncEsp32Polling();
  } catch {
    // Sessizce sonraki döngüyü bekle
  }
}

function stopEsp32Polling() {
  if (esp32PollTimer) {
    clearInterval(esp32PollTimer);
    esp32PollTimer = null;
  }
}

function syncEsp32Polling() {
  const hasActiveOta = Object.values(esp32Status?.otaJobs || {}).some(
    (j) => j.state === 'downloading' || j.state === 'flashing'
  );
  const shouldPoll = activeView === 'esp32' && !subView && (Boolean(esp32Status?.scan?.active) || hasActiveOta);
  if (shouldPoll && !esp32PollTimer) {
    esp32PollTimer = setInterval(() => {
      refreshEsp32Only(true);
    }, 1500);
  } else if (!shouldPoll && esp32PollTimer) {
    stopEsp32Polling();
  }
}

function renderAll() {
  renderSidebar();
  if (subView?.type === 'new-space') {
    renderNewSpacePage();
  } else if (subView?.type === 'device-form') {
    renderDeviceFormPage(subView.spaceId, subView.deviceId);
  } else if (subView?.type === 'scene-form') {
    renderSceneFormPage(subView.sceneId);
  } else if (subView?.type === 'camera-form') {
    renderCameraFormPage(subView.cameraId);
  } else if (subView?.type === 'deck-pc-form') {
    renderDeckPcFormPage(subView.pcId);
  } else if (subView?.type === 'deck-key-form') {
    renderDeckKeyFormPage(subView.pcId, subView.keyId, subView.parentFolderId || null);
  } else if (activeView === 'safety') {
    renderSafetyView();
  } else if (activeView === 'scenes') {
    renderScenesView();
  } else if (activeView === 'esp32') {
    renderEsp32View();
  } else if (activeView === 'widgets') {
    renderWidgetsView();
  } else if (activeView === 'cameras') {
    renderCamerasView();
  } else if (activeView === 'deck') {
    renderDeckView();
  } else if (activeView === 'backup') {
    renderBackupView();
  } else {
    renderSpaceView(activeView);
  }
  enhanceNumberInputs(mainEl);
  syncEsp32Polling();
  if (highlightedDeviceId) {
    const targetRow = mainEl.querySelector(`[data-device-row-id="${CSS.escape(highlightedDeviceId)}"]`);
    if (targetRow) {
      targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const clearId = highlightedDeviceId;
    setTimeout(() => {
      if (highlightedDeviceId === clearId) highlightedDeviceId = null;
      targetRow?.classList.remove('is-highlight-pulse');
    }, 3100);
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function renderSidebar() {
  if (!configState) return;
  const globalSec = configState.settings?.safetyDelaySec ?? 3;
  navSafetyBadge.textContent = globalSec === 0 ? 'Kapalı' : `${globalSec} sn`;
  navSafetyBtn.classList.toggle('active', activeView === 'safety');
  navScenesBadge.textContent = String((configState.scenes || []).length);
  navScenesBtn.classList.toggle('active', activeView === 'scenes');

  const discoveredCount = (esp32Status?.discovered || []).length;
  const pendingSyncCount = configState.spaces.filter((s) => s.node?.syncStatus === 'pending').length;
  if (discoveredCount > 0) {
    navEsp32Badge.textContent = `+${discoveredCount} Yeni`;
  } else if (pendingSyncCount > 0) {
    navEsp32Badge.textContent = `${pendingSyncCount} Bekl.`;
  } else {
    navEsp32Badge.textContent = String(configState.spaces.length);
  }
  navEsp32Btn.classList.toggle('active', activeView === 'esp32');
  dockEsp32Btn?.classList.toggle('active', activeView === 'esp32');
  const activeCalCount = configState.spaces.filter(
    (s) =>
      (Number(s.sensorCalibration?.tempOffset) || 0) !== 0 ||
      (Number(s.sensorCalibration?.humidityOffset) || 0) !== 0
  ).length;
  if (navWidgetsBadge) {
    navWidgetsBadge.textContent = activeCalCount > 0 ? `3 • ${activeCalCount}` : '3';
  }
  navWidgetsBtn?.classList.toggle('active', activeView === 'widgets');
  dockWidgetsBtn?.classList.toggle('active', activeView === 'widgets');

  const cameras = Array.isArray(configState.cameras) ? configState.cameras : [];
  if (navCamerasBadge) {
    navCamerasBadge.textContent = String(cameras.length);
  }
  navCamerasBtn?.classList.toggle('active', activeView === 'cameras');

  const deckPcs = Array.isArray(configState.deckPcs) ? configState.deckPcs : [];
  if (navDeckBadge) {
    const onlineCount = deckPcs.filter((p) => p.online).length;
    navDeckBadge.textContent = onlineCount > 0 ? `${onlineCount}/${deckPcs.length}` : String(deckPcs.length);
  }
  navDeckBtn?.classList.toggle('active', activeView === 'deck');
  navBackupBtn?.classList.toggle('active', activeView === 'backup');

  spaceNavEl.innerHTML = configState.spaces
    .map((space) => {
      const accent = space.theme?.accent || '#38bdf8';
      const isActive = activeView === space.id;
      return `
        <button
          type="button"
          class="admin-menu-item ${isActive ? 'active' : ''}"
          data-admin-view="${escapeHtml(space.id)}"
          style="--space-accent:${escapeHtml(accent)}"
        >
          <span class="admin-menu-left">
            <span class="admin-menu-icon">${getIcon(space.icon)}</span>
            <span class="admin-menu-label">${escapeHtml(space.name)}</span>
          </span>
          <span class="admin-pill-mini">${space.devices.length}</span>
        </button>
      `;
    })
    .join('');
}

function buildIconPickerHTML(inputName, selectedIcon) {
  return `
    <div class="icon-picker-wrap" data-icon-picker-wrap="${escapeHtml(inputName)}">
      <div class="icon-picker-toolbar">
        <input
          type="search"
          class="icon-search-input"
          data-icon-search
          placeholder="İkon ara... (ör: lazer, priz, fan, duman, kamera)"
          autocomplete="off"
        />
      </div>
      <div class="icon-cat-row" data-icon-cats>
        ${ICON_CATEGORIES.map(
          (cat) => `
          <button type="button" class="icon-cat-btn ${cat.id === 'all' ? 'active' : ''}" data-icon-cat="${escapeHtml(cat.id)}">
            ${escapeHtml(cat.label)}${cat.id === 'all' ? ` (${ICON_CATALOG.length})` : ''}
          </button>
        `
        ).join('')}
      </div>
      <div class="icon-picker-grid" data-icon-picker="${escapeHtml(inputName)}">
        ${ICON_CATALOG.map(
          (ic) => `
          <button
            type="button"
            class="icon-pick-btn ${ic.id === selectedIcon ? 'active' : ''}"
            data-pick-icon="${escapeHtml(ic.id)}"
            data-icon-cat-val="${escapeHtml(ic.cat || 'rooms')}"
            data-icon-search-text="${escapeHtml(`${ic.label} ${ic.id}`.toLocaleLowerCase('tr-TR'))}"
            title="${escapeHtml(ic.label)}"
            aria-label="${escapeHtml(ic.label)}"
          >
            ${getIcon(ic.id)}
          </button>
        `
        ).join('')}
      </div>
      <input type="hidden" name="${escapeHtml(inputName)}" value="${escapeHtml(selectedIcon || 'bulb')}" />
    </div>
  `;
}

function bindIconPickers(root) {
  root.querySelectorAll('[data-icon-picker-wrap]').forEach((wrap) => {
    const grid = wrap.querySelector('[data-icon-picker]');
    const inputName = grid?.dataset.iconPicker;
    const hidden = wrap.querySelector(`input[name="${inputName}"]`);
    const searchInput = wrap.querySelector('[data-icon-search]');
    const catBtns = wrap.querySelectorAll('[data-icon-cat]');
    const iconBtns = [...wrap.querySelectorAll('[data-pick-icon]')];
    let activeCat = 'all';

    const applyFilter = () => {
      const q = (searchInput?.value || '').trim().toLocaleLowerCase('tr-TR');
      for (const btn of iconBtns) {
        const matchesCat = activeCat === 'all' || btn.dataset.iconCatVal === activeCat;
        const matchesQuery = !q || (btn.dataset.iconSearchText || '').includes(q);
        btn.classList.toggle('hidden', !(matchesCat && matchesQuery));
      }
    };

    searchInput?.addEventListener('input', applyFilter);

    catBtns.forEach((catBtn) => {
      catBtn.addEventListener('click', () => {
        activeCat = catBtn.dataset.iconCat || 'all';
        catBtns.forEach((b) => b.classList.toggle('active', b === catBtn));
        applyFilter();
      });
    });

    grid?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-icon]');
      if (!btn) return;
      iconBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (hidden) hidden.value = btn.dataset.pickIcon;
    });
  });
}

function getStepPrecision(step) {
  const s = String(step);
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : s.length - dot - 1;
}

function adjustNumberInput(input, direction) {
  const rawStep = Number(input.step);
  const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1;
  const min = input.min !== '' ? Number(input.min) : -Infinity;
  const max = input.max !== '' ? Number(input.max) : Infinity;
  const current = input.value === '' ? 0 : Number(input.value);
  const base = Number.isFinite(current) ? current : 0;
  const precision = getStepPrecision(step);
  let next = base + direction * step;
  if (Number.isFinite(min)) next = Math.max(min, next);
  if (Number.isFinite(max)) next = Math.min(max, next);
  const rounded = precision > 0 ? Number(next.toFixed(precision)) : Math.round(next);
  input.value = String(rounded);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function enhanceNumberInputs(root) {
  if (!root) return;
  const downSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;
  const upSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>`;

  root.querySelectorAll('input[type="number"].admin-input').forEach((input) => {
    if (input.closest('.num-stepper')) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'num-stepper';

    const btns = document.createElement('div');
    btns.className = 'num-stepper-btns';

    const decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'num-stepper-btn';
    decBtn.title = 'Azalt';
    decBtn.setAttribute('aria-label', 'Azalt');
    decBtn.innerHTML = downSvg;

    const incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'num-stepper-btn';
    incBtn.title = 'Arttır';
    incBtn.setAttribute('aria-label', 'Arttır');
    incBtn.innerHTML = upSvg;

    btns.appendChild(decBtn);
    btns.appendChild(incBtn);

    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);
    wrapper.appendChild(btns);

    decBtn.addEventListener('click', () => adjustNumberInput(input, -1));
    incBtn.addEventListener('click', () => adjustNumberInput(input, 1));

    wrapper.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        adjustNumberInput(input, e.deltaY < 0 ? 1 : -1);
      },
      { passive: false }
    );
  });
}

function bindColorPickers(root) {
  const native = root.querySelector('[data-color-native]');
  const swatches = root.querySelectorAll('[data-color-swatch]');
  if (!native) return;

  swatches.forEach((btn) => {
    btn.addEventListener('click', () => {
      native.value = btn.dataset.colorSwatch;
      swatches.forEach((s) => s.classList.toggle('active', s === btn));
    });
  });

  native.addEventListener('input', () => {
    swatches.forEach((s) =>
      s.classList.toggle('active', s.dataset.colorSwatch.toLowerCase() === native.value.toLowerCase())
    );
  });
}

function buildWidgetPickerHTML(selectedWidgets = []) {
  const selected = new Set(Array.isArray(selectedWidgets) ? selectedWidgets : []);
  return `
    <div class="widget-picker-grid" data-widget-picker>
      ${WIDGET_CATALOG.map((w) => {
        const isActive = selected.has(w.id);
        return `
          <button
            type="button"
            class="widget-toggle-card ${isActive ? 'active' : ''}"
            data-toggle-widget="${w.id}"
            aria-pressed="${isActive ? 'true' : 'false'}"
          >
            <span class="widget-toggle-icon">${getIcon(w.icon)}</span>
            <span class="widget-toggle-meta">
              <span class="widget-toggle-name">${escapeHtml(w.name)}</span>
              <span class="widget-toggle-desc">${escapeHtml(w.desc)}</span>
            </span>
            <span class="widget-toggle-check">${getIcon('check')}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function bindWidgetPickers(root) {
  root.querySelectorAll('[data-widget-picker]').forEach((grid) => {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toggle-widget]');
      if (!btn) return;
      const next = !btn.classList.contains('active');
      btn.classList.toggle('active', next);
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    });
  });
}

function getSelectedWidgets(root) {
  return [...root.querySelectorAll('[data-toggle-widget].active')].map(
    (btn) => btn.dataset.toggleWidget
  );
}

function closeAllCustomSelects(exceptEl = null) {
  document.querySelectorAll('.custom-select.is-open').forEach((sel) => {
    if (sel === exceptEl) return;
    sel.classList.remove('is-open');
    sel.querySelector('.custom-select-trigger')?.setAttribute('aria-expanded', 'false');
  });
}

function buildCustomSelectHTML(id, name, options, selectedValue) {
  const activeOpt =
    options.find((o) => String(o.id) === String(selectedValue) && !o.disabled) ||
    options.find((o) => !o.disabled) ||
    options[0];
  return `
    <div class="custom-select" data-custom-select="${escapeHtml(id)}">
      <input type="hidden" id="${escapeHtml(id)}" name="${escapeHtml(name)}" value="${escapeHtml(activeOpt?.id ?? '')}" />
      <button
        type="button"
        class="custom-select-trigger"
        data-select-trigger
        aria-haspopup="listbox"
        aria-expanded="false"
      >
        <span class="custom-select-value" data-select-label>${escapeHtml(activeOpt?.label ?? '')}</span>
        <span class="custom-select-chevron">${getIcon('chevronDown')}</span>
      </button>
      <div class="custom-select-menu" role="listbox">
        ${options
          .map((opt) => {
            const isSelected = String(opt.id) === String(activeOpt?.id);
            const isOccupied = Boolean(opt.disabled);
            return `
              <button
                type="button"
                class="custom-select-option ${isSelected ? 'active' : ''} ${isOccupied ? 'is-occupied' : ''}"
                role="option"
                aria-selected="${isSelected ? 'true' : 'false'}"
                data-select-option="${escapeHtml(opt.id)}"
                ${isOccupied ? 'disabled' : ''}
              >
                <span class="custom-select-option-label">${escapeHtml(opt.label)}</span>
                <span class="custom-select-option-check">${getIcon('check')}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function setCustomSelectValue(selectRoot, nextVal, emitChange = false) {
  if (!selectRoot) return;
  const input = selectRoot.querySelector('input[type="hidden"]');
  const labelEl = selectRoot.querySelector('[data-select-label]');
  const optionBtn = selectRoot.querySelector(`[data-select-option="${CSS.escape(String(nextVal))}"]`);
  if (!input || !optionBtn) return;

  const changed = input.value !== String(nextVal);
  input.value = String(nextVal);
  if (labelEl) {
    labelEl.textContent = optionBtn.querySelector('.custom-select-option-label')?.textContent || '';
  }
  selectRoot.querySelectorAll('[data-select-option]').forEach((btn) => {
    const active = btn === optionBtn;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  if (emitChange && changed) {
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function setCustomSelectDisabled(selectRoot, disabled) {
  if (!selectRoot) return;
  selectRoot.classList.toggle('is-disabled', Boolean(disabled));
  const trigger = selectRoot.querySelector('[data-select-trigger]');
  if (trigger) trigger.disabled = Boolean(disabled);
  if (disabled) {
    selectRoot.classList.remove('is-open');
    trigger?.setAttribute('aria-expanded', 'false');
  }
}

function bindCustomSelects(root) {
  root.querySelectorAll('[data-custom-select]').forEach((selectRoot) => {
    const trigger = selectRoot.querySelector('[data-select-trigger]');
    trigger?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (selectRoot.classList.contains('is-disabled')) return;
      const willOpen = !selectRoot.classList.contains('is-open');
      closeAllCustomSelects(selectRoot);
      selectRoot.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    selectRoot.addEventListener('click', (e) => {
      const optBtn = e.target.closest('[data-select-option]');
      if (!optBtn || optBtn.disabled) return;
      e.preventDefault();
      e.stopPropagation();
      setCustomSelectValue(selectRoot, optBtn.dataset.selectOption, true);
      selectRoot.classList.remove('is-open');
      trigger?.setAttribute('aria-expanded', 'false');
    });
  });
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-custom-select]')) {
    closeAllCustomSelects();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllCustomSelects();
  }
});

function renderWidgetsView() {
  const wCfg = configState.settings?.widgets || {};
  const weather = {
    location: 'Aydın, Efeler',
    lat: 37.8444,
    lon: 27.8458,
    timezone: 'Europe/Istanbul',
    refreshMinutes: 15,
    ...(wCfg.weather || {}),
  };
  const clock = {
    syncSource: 'server',
    timezone: 'Europe/Istanbul',
    hourFormat: '24',
    showSeconds: true,
    offsetMinutes: 0,
    timerPresetsMin: [1, 5, 10, 15, 30],
    soundEnabled: true,
    ...(wCfg.clock || {}),
  };
  const climate = {
    minTemp: 10,
    maxTemp: 35,
    coolBelow: 19,
    warmAbove: 24,
    ...(wCfg.climate || {}),
  };

  const refreshOptions = [
    { id: '10', label: '10 dakikada bir' },
    { id: '15', label: '15 dakikada bir (Önerilen)' },
    { id: '30', label: '30 dakikada bir' },
    { id: '60', label: '60 dakikada bir' },
  ];
  const clockSourceOptions = [
    { id: 'server', label: 'Sunucu Saati (Önerilen — NTP Senkron)' },
    { id: 'browser', label: 'Cihaz / Tablet Tarayıcı Saati' },
  ];
  const hourFormatOptions = [
    { id: '24', label: '24 Saat (14:30)' },
    { id: '12', label: '12 Saat (02:30 ÖS)' },
  ];
  const boolOptions = [
    { id: 'true', label: 'Açık' },
    { id: 'false', label: 'Kapalı' },
  ];
  const tzOptions = [
    { id: 'Europe/Istanbul', label: 'Europe/Istanbul (UTC+3)' },
    { id: 'UTC', label: 'UTC (Evrensel Saat)' },
    { id: 'Europe/Berlin', label: 'Europe/Berlin (CET)' },
    { id: 'Europe/London', label: 'Europe/London (GMT/BST)' },
    { id: 'Asia/Dubai', label: 'Asia/Dubai (UTC+4)' },
  ];
  if (!tzOptions.some((o) => o.id === weather.timezone)) {
    tzOptions.unshift({ id: weather.timezone, label: weather.timezone });
  }
  const clockTzOptions = tzOptions.some((o) => o.id === clock.timezone)
    ? tzOptions
    : [{ id: clock.timezone, label: clock.timezone }, ...tzOptions];

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#38bdf8">${getIcon('sliders')}</div>
        <div>
          <h2>Widget Yönetimi &amp; Sensör Kalibrasyonu</h2>
          <p>Hava durumu konumu/koordinatları, saat senkronizasyonu ve odalardaki sıcaklık/nem kalibrasyonlarını tek yerden yönetin</p>
        </div>
      </div>
    </div>

    <div class="admin-guide-bar">
      <span><strong>Nasıl Çalışır?</strong> Buradaki ayarlar tüm odalardaki <strong>Hava Durumu</strong>, <strong>Saat</strong> ve <strong>Oda Sıcaklık &amp; Nem</strong> kartlarına anında uygulanır. Hangi odada hangi widget'ın görüneceğini ilgili odanın <em>Oda Ayarları</em> sekmesinden seçebilirsiniz.</span>
    </div>

    <form id="admin-widgets-form" class="admin-steps-form">
      <div class="admin-steps-grid">
        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">1</span>
                <div>
                  <div class="admin-step-title">Hava Durumu Widget'ı (Konum &amp; Koordinat)</div>
                  <div class="admin-step-desc">Şehir arayarak koordinatları otomatik doldurun veya doğrudan Enlem / Boylam girin</div>
                </div>
              </div>
              <button type="button" id="btn-weather-test" class="admin-icon-action">Canlı Test Et</button>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field is-full">
                <label for="w-geo-query">Şehir / İlçe Ara (Koordinat Bulucu)</label>
                <div class="weather-geo-row">
                  <input id="w-geo-query" type="text" class="admin-input" placeholder="Örn: Aydın Efeler, İzmir Bornova, Ankara..." autocomplete="off" />
                  <button type="button" id="btn-weather-geo-search" class="admin-btn admin-btn-accent" style="height:40px;flex-shrink:0">Konum Bul</button>
                </div>
                <div id="w-geo-results" class="weather-geo-results hidden"></div>
              </div>

              <div class="admin-field">
                <label for="w-location">Kartta Görünecek Konum Adı</label>
                <input id="w-location" name="weatherLocation" type="text" class="admin-input" value="${escapeHtml(weather.location)}" required maxlength="60" />
              </div>

              <div class="admin-field">
                <label>Saat Dilimi</label>
                ${buildCustomSelectHTML('w-tz', 'weatherTimezone', tzOptions, weather.timezone)}
              </div>

              <div class="admin-field is-full">
                <div class="admin-form-grid-3">
                  <div class="admin-field">
                    <label for="w-lat">Enlem (Lat)</label>
                    <input id="w-lat" name="weatherLat" type="number" step="0.0001" min="-90" max="90" class="admin-input" value="${weather.lat}" required />
                  </div>
                  <div class="admin-field">
                    <label for="w-lon">Boylam (Lon)</label>
                    <input id="w-lon" name="weatherLon" type="number" step="0.0001" min="-180" max="180" class="admin-input" value="${weather.lon}" required />
                  </div>
                  <div class="admin-field">
                    <label>Yenileme</label>
                    ${buildCustomSelectHTML('w-refresh', 'weatherRefresh', refreshOptions, String(weather.refreshMinutes))}
                  </div>
                </div>
              </div>

              <div class="admin-field is-full hidden" id="w-preview-box"></div>
            </div>
          </section>

          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">2</span>
                <div>
                  <div class="admin-step-title">Saat, Kronometre &amp; Zaman Sayacı</div>
                  <div class="admin-step-desc">Sunucu saatiyle otomatik senkronizasyon, saat biçimi ve hızlı sayaç süreleri</div>
                </div>
              </div>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Saat Senkronizasyon Kaynağı</label>
                ${buildCustomSelectHTML('clk-source', 'clockSource', clockSourceOptions, clock.syncSource)}
              </div>

              <div class="admin-field">
                <label>Saat Dilimi</label>
                ${buildCustomSelectHTML('clk-tz', 'clockTimezone', clockTzOptions, clock.timezone)}
              </div>

              <div class="admin-field is-full">
                <div class="admin-form-grid-3">
                  <div class="admin-field">
                    <label>Saat Biçimi</label>
                    ${buildCustomSelectHTML('clk-fmt', 'clockHourFormat', hourFormatOptions, String(clock.hourFormat))}
                  </div>
                  <div class="admin-field">
                    <label>Saniye Gösterimi</label>
                    ${buildCustomSelectHTML('clk-sec', 'clockShowSeconds', boolOptions, String(clock.showSeconds !== false))}
                  </div>
                  <div class="admin-field">
                    <label>Sayaç Bitiş Sesi</label>
                    ${buildCustomSelectHTML('clk-sound', 'clockSoundEnabled', boolOptions, String(clock.soundEnabled !== false))}
                  </div>
                </div>
              </div>

              <div class="admin-field">
                <label for="clk-offset">İnce Saat Ofseti (dk)</label>
                <input id="clk-offset" name="clockOffset" type="number" min="-720" max="720" step="1" class="admin-input" value="${clock.offsetMinutes ?? 0}" />
              </div>
              <div class="admin-field">
                <label for="clk-presets">Hızlı Sayaç Süreleri (dk)</label>
                <input id="clk-presets" name="clockPresets" type="text" class="admin-input" value="${escapeHtml((clock.timerPresetsMin || [1, 5, 10, 15, 30]).join(', '))}" placeholder="1, 5, 10, 15, 30" />
              </div>
              <span class="admin-field-hint is-full">Sunucu Saati seçiliyken tablet saati kaymış olsa bile tüm ekranlar doğru saati gösterir.</span>
            </div>
          </section>
        </div>

        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">3</span>
                <div>
                  <div class="admin-step-title">Sıcaklık Kadranı Ölçeği &amp; Konfor Eşikleri</div>
                  <div class="admin-step-desc">Oda İklim Kadranı skala aralığını ve Serin / İdeal / Sıcak eşiklerini belirleyin</div>
                </div>
              </div>
            </div>

            <div class="admin-form-grid-4">
              <div class="admin-field">
                <label for="cl-min">Alt Sınır (°C)</label>
                <input id="cl-min" name="climateMin" type="number" min="-10" max="25" step="1" class="admin-input" value="${climate.minTemp}" />
              </div>
              <div class="admin-field">
                <label for="cl-max">Üst Sınır (°C)</label>
                <input id="cl-max" name="climateMax" type="number" min="20" max="60" step="1" class="admin-input" value="${climate.maxTemp}" />
              </div>
              <div class="admin-field">
                <label for="cl-cool">Serin (&lt; °C)</label>
                <input id="cl-cool" name="climateCoolBelow" type="number" min="5" max="30" step="0.5" class="admin-input" value="${climate.coolBelow}" />
              </div>
              <div class="admin-field">
                <label for="cl-warm">Sıcak (&gt; °C)</label>
                <input id="cl-warm" name="climateWarmAbove" type="number" min="15" max="45" step="0.5" class="admin-input" value="${climate.warmAbove}" />
              </div>
            </div>
            <span class="admin-field-hint">Serin ile Sıcak arasında kalan aralık kadranda otomatik olarak <strong>İdeal (Yeşil/Teal)</strong> gösterilir.</span>
          </section>

          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">4</span>
                <div>
                  <div class="admin-step-title">Oda Sıcaklık &amp; Nem Sensör Kalibrasyonu (± Ofset)</div>
                  <div class="admin-step-desc">Sensör gerçek termometreye göre farklı ölçüyorsa ofset girin (ör: 1.2°C fazla ölçüyorsa -1.2 yazın)</div>
                </div>
              </div>
            </div>

            <div class="cal-list" id="cal-list">
              ${configState.spaces
                .map((sp) => {
                  const rawT = Number(sp.sensors?.temperature ?? 23.0);
                  const rawH = Number(sp.sensors?.humidity ?? 45);
                  const offT = Number(sp.sensorCalibration?.tempOffset) || 0;
                  const offH = Number(sp.sensorCalibration?.humidityOffset) || 0;
                  const finalT = (rawT + offT).toFixed(1);
                  const finalH = Math.max(0, Math.min(100, Math.round(rawH + offH)));
                  return `
                    <div class="cal-row" data-cal-space="${escapeHtml(sp.id)}" data-raw-temp="${rawT}" data-raw-hum="${rawH}">
                      <div class="cal-room-info">
                        <div class="cal-room-name">${escapeHtml(sp.name)}</div>
                        <div class="cal-room-raw">Ham: ${rawT.toFixed(1)}°C • %${rawH}</div>
                      </div>
                      <div class="cal-input-group">
                        <label>Sıcaklık (±°C)</label>
                        <input type="number" class="admin-input" data-cal-temp step="0.1" min="-10" max="10" value="${offT}" />
                      </div>
                      <div class="cal-input-group">
                        <label>Nem (±%)</label>
                        <input type="number" class="admin-input" data-cal-hum step="1" min="-25" max="25" value="${offH}" />
                      </div>
                      <div class="cal-result-box" data-cal-result>
                        <span>${finalT}°C • %${finalH}</span>
                        <span class="cal-result-sub">Kalibreli</span>
                      </div>
                      <button type="button" class="admin-icon-action cal-reset-btn" data-cal-reset title="Ofseti 0 yap">0</button>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        </div>
      </div>

      <div class="admin-form-footer">
        <span class="admin-field-hint">Kaydedildiğinde hava durumu yeni koordinatla güncellenir; saat ve kalibreli oda dereceleri tüm ekranlara anında yansır.</span>
        <button type="submit" class="admin-btn admin-btn-primary">
          ${getIcon('check')}
          <span>Widget &amp; Kalibrasyon Ayarlarını Kaydet</span>
        </button>
      </div>
    </form>
  `;

  const form = document.getElementById('admin-widgets-form');
  bindCustomSelects(form);

  // Şehir / İlçe arama (Open-Meteo Geocoding)
  const geoInput = document.getElementById('w-geo-query');
  const geoResultsEl = document.getElementById('w-geo-results');
  const runGeoSearch = async () => {
    const q = (geoInput?.value || '').trim();
    if (q.length < 2) {
      showToast('Aramak için en az 2 harf yazın.');
      return;
    }
    try {
      const data = await apiRequest(`/api/admin/weather/geocode?q=${encodeURIComponent(q)}`);
      const results = data.results || [];
      if (results.length === 0) {
        geoResultsEl.innerHTML = `<div class="admin-empty-state" style="padding:10px">Sonuç bulunamadı. Doğrudan Enlem ve Boylam girebilirsiniz.</div>`;
        geoResultsEl.classList.remove('hidden');
        return;
      }
      geoResultsEl.innerHTML = results
        .map(
          (item, i) => `
          <button type="button" class="weather-geo-item" data-geo-idx="${i}">
            <span><strong>${escapeHtml(item.label)}</strong>${item.country ? ` • ${escapeHtml(item.country)}` : ''}</span>
            <span class="weather-geo-coords">${item.lat}, ${item.lon}</span>
          </button>
        `
        )
        .join('');
      geoResultsEl.classList.remove('hidden');
      geoResultsEl.querySelectorAll('[data-geo-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = results[Number(btn.dataset.geoIdx)];
          if (!picked) return;
          document.getElementById('w-location').value = picked.label;
          document.getElementById('w-lat').value = picked.lat;
          document.getElementById('w-lon').value = picked.lon;
          const tzSel = form.querySelector('[data-custom-select="w-tz"]');
          setCustomSelectValue(tzSel, picked.timezone, false);
          geoResultsEl.classList.add('hidden');
          showToast(`Konum dolduruldu: ${picked.label} (${picked.lat}, ${picked.lon})`);
        });
      });
    } catch (err) {
      showToast(err.message);
    }
  };

  document.getElementById('btn-weather-geo-search')?.addEventListener('click', runGeoSearch);
  geoInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runGeoSearch();
    }
  });

  // Canlı hava durumu testi
  document.getElementById('btn-weather-test')?.addEventListener('click', async () => {
    const loc = document.getElementById('w-location')?.value || '';
    const lat = document.getElementById('w-lat')?.value || '';
    const lon = document.getElementById('w-lon')?.value || '';
    const tz = document.getElementById('w-tz')?.value || 'Europe/Istanbul';
    const previewBox = document.getElementById('w-preview-box');
    try {
      const data = await apiRequest(
        `/api/admin/weather/preview?location=${encodeURIComponent(loc)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&timezone=${encodeURIComponent(tz)}`
      );
      const cur = data.current || {};
      previewBox.innerHTML = `
        <div class="weather-preview-pill">
          <span><strong>${escapeHtml(data.location)}</strong> • ${cur.temp ?? '--'}°C • Nem %${cur.humidity ?? '--'} • ${escapeHtml(cur.label || '')}</span>
          <span class="esp-badge ${data.source === 'open-meteo' ? 'is-live' : 'is-pending'}">${data.source === 'open-meteo' ? 'Canlı Open-Meteo' : 'Yedek Veri'}</span>
        </div>
      `;
      previewBox.classList.remove('hidden');
    } catch (err) {
      showToast(err.message);
    }
  });

  // Kalibrasyon canlı önizleme & sıfırlama
  const updateCalRow = (row) => {
    const rawT = Number(row.dataset.rawTemp) || 0;
    const rawH = Number(row.dataset.rawHum) || 0;
    const offT = Number(row.querySelector('[data-cal-temp]')?.value) || 0;
    const offH = Number(row.querySelector('[data-cal-hum]')?.value) || 0;
    const finalT = (rawT + offT).toFixed(1);
    const finalH = Math.max(0, Math.min(100, Math.round(rawH + offH)));
    const resBox = row.querySelector('[data-cal-result] span:first-child');
    if (resBox) resBox.textContent = `${finalT}°C • %${finalH}`;
  };

  form.querySelectorAll('[data-cal-space]').forEach((row) => {
    row.querySelector('[data-cal-temp]')?.addEventListener('input', () => updateCalRow(row));
    row.querySelector('[data-cal-hum]')?.addEventListener('input', () => updateCalRow(row));
    row.querySelector('[data-cal-reset]')?.addEventListener('click', () => {
      const tIn = row.querySelector('[data-cal-temp]');
      const hIn = row.querySelector('[data-cal-hum]');
      if (tIn) tIn.value = '0';
      if (hIn) hIn.value = '0';
      updateCalRow(row);
    });
  });

  // Tüm widget ve kalibrasyon ayarlarını kaydet
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const presetsList = String(fd.get('clockPresets') || '')
      .split(/[,;\s]+/)
      .map((s) => Math.round(Number(s)))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 180);

    const calibrations = {};
    form.querySelectorAll('[data-cal-space]').forEach((row) => {
      const sid = row.dataset.calSpace;
      calibrations[sid] = {
        tempOffset: Number(row.querySelector('[data-cal-temp]')?.value) || 0,
        humidityOffset: Number(row.querySelector('[data-cal-hum]')?.value) || 0,
      };
    });

    const payload = {
      weather: {
        location: String(fd.get('weatherLocation') || '').trim(),
        lat: Number(fd.get('weatherLat')),
        lon: Number(fd.get('weatherLon')),
        timezone: String(fd.get('weatherTimezone') || 'Europe/Istanbul'),
        refreshMinutes: Number(fd.get('weatherRefresh')) || 15,
      },
      clock: {
        syncSource: String(fd.get('clockSource') || 'server'),
        timezone: String(fd.get('clockTimezone') || 'Europe/Istanbul'),
        hourFormat: String(fd.get('clockHourFormat') || '24'),
        showSeconds: fd.get('clockShowSeconds') !== 'false',
        offsetMinutes: Number(fd.get('clockOffset')) || 0,
        timerPresetsMin: presetsList.length > 0 ? presetsList : [1, 5, 10, 15, 30],
        soundEnabled: fd.get('clockSoundEnabled') !== 'false',
      },
      climate: {
        minTemp: Number(fd.get('climateMin')),
        maxTemp: Number(fd.get('climateMax')),
        coolBelow: Number(fd.get('climateCoolBelow')),
        warmAbove: Number(fd.get('climateWarmAbove')),
      },
      calibrations,
    };

    try {
      const updated = await apiRequest('/api/admin/widgets', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      configState = updated;
      renderAll();
      showToast('Widget ve sensör kalibrasyon ayarları kaydedildi; tüm ekranlar güncellendi.');
    } catch (err) {
      showToast(err.message);
    }
  });
}

function renderSafetyView() {
  const globalSec = configState.settings?.safetyDelaySec ?? 3;
  const presets = [0, 1, 1.5, 2, 3, 5];

  const customDevices = [];
  for (const space of configState.spaces) {
    for (const dev of space.devices) {
      if (dev.safetyDelaySec !== null && dev.safetyDelaySec !== undefined) {
        customDevices.push({ space, dev });
      }
    }
  }

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#38bdf8">${getIcon('shield')}</div>
        <div>
          <h2>Güvenlik Süresi &amp; Yanlış Dokunma Koruması</h2>
          <p>Cihaz kartlarına tıklandığında sağdaki güç butonunda 0→100 dönen onay sayacı süresi</p>
        </div>
      </div>
    </div>

    <div class="admin-guide-bar">
      <span><strong>Nedir?</strong> Dashboard ekranında bir cihaza yanlışlıkla dokunulduğunda hemen tetiklenmesini önleyen onay geri sayımıdır. Özel süre vermek isterseniz soldan ilgili odaya girip cihazı düzenleyebilirsiniz.</span>
    </div>

    <div class="safety-split-layout">
      <section class="admin-card">
        <div class="admin-card-head">
          <div>
            <div class="admin-card-title">Genel Sistem Güvenlik Süresi</div>
            <div class="admin-card-sub">Tüm cihazlar ve "Tümünü Aç / Kapat" işlemleri için varsayılan bekleme süresi. 0 sn seçilirse anında çalışır.</div>
          </div>
        </div>

      <div class="safety-control-grid">
        <div class="safety-slider-box">
          <div class="safety-value-row">
            <span style="font-size:0.8rem;color:var(--text-secondary)">Aktif Gecikme Süresi</span>
            <span class="safety-value-big" id="safety-val-display">${formatDelayLabel(globalSec)}</span>
          </div>

          <input
            type="range"
            class="safety-range"
            id="safety-delay-range"
            min="0"
            max="10"
            step="0.5"
            value="${globalSec}"
          />

          <div class="safety-presets">
            ${presets
              .map(
                (p) => `
              <button
                type="button"
                class="safety-preset-btn ${Number(globalSec) === p ? 'active' : ''}"
                data-safety-preset="${p}"
              >${p === 0 ? 'Kapalı (0 sn)' : `${p} sn`}</button>
            `
              )
              .join('')}
          </div>

          <div class="admin-actions-row" style="justify-content:flex-start;margin-top:4px">
            <button type="button" id="btn-save-safety" class="admin-btn admin-btn-primary">
              ${getIcon('check')}
              <span>Güvenlik Süresini Kaydet</span>
            </button>
          </div>
        </div>

        <div class="safety-preview-wrap">
          <div style="font-size:0.74rem;color:var(--text-secondary)">Canlı Animasyon Önizlemesi (Test için tıklayın)</div>
          <article class="device-card" id="safety-preview-card" data-type="switch" data-size="m" data-right-control="power">
            <div class="device-top">
              <div class="device-identity">
                <div class="device-icon">
                  ${getIcon('lamp')}
                </div>
                <div class="device-info">
                  <span class="device-name">Örnek Cihaz</span>
                  <span class="device-state-text" id="safety-preview-status">KAPALI</span>
                </div>
              </div>
              <button type="button" class="card-power-btn" aria-label="Örnek Cihaz Aç / Kapat">
                ${getIcon('power')}
              </button>
              <span class="card-pending-ring-btn" aria-label="İşlemi İptal Et" title="İptal etmek için dokun">
                ${getIcon('x')}
                <svg class="pending-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
                  <circle cx="24" cy="24" r="22.5"></circle>
                </svg>
              </span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Özel Güvenlik Süresi Tanımlı Cihazlar</div>
          <div class="admin-card-sub">Genel süreyi geçersiz kılan (cihaz bazında özel süre veya 0 sn muafiyet tanımlı) cihazlar</div>
        </div>
      </div>

      ${
        customDevices.length === 0
          ? `<div class="admin-empty-state">Şu an tüm cihazlar genel varsayılan süreyi (${formatDelayLabel(globalSec)}) kullanıyor. Sol menüden bir odaya girip istediğiniz cihaz için özel süre tanımlayabilirsiniz.</div>`
          : `<div class="admin-devices-list">
              ${customDevices
                .map(
                  ({ space, dev }) => `
                <div class="admin-device-row">
                  <div class="admin-device-left">
                    <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(space.theme?.accent || '#38bdf8')}">
                      ${getIcon(dev.icon)}
                    </div>
                    <div class="admin-device-meta">
                      <span class="admin-device-name">${escapeHtml(dev.name)}</span>
                      <div class="admin-device-tags">
                        <span class="admin-tag">${escapeHtml(space.name)}</span>
                        <span class="admin-tag ${dev.safetyDelaySec === 0 ? 'is-delay-instant' : 'is-delay-custom'}">
                          ${dev.safetyDelaySec === 0 ? 'Anlık (0 sn)' : `Özel: ${dev.safetyDelaySec} sn`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div class="admin-row-actions">
                    <button type="button" class="admin-icon-action" data-jump-space="${escapeHtml(space.id)}" data-jump-device="${escapeHtml(dev.id)}">Odaya Git</button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
      }
      </section>
    </div>
  `;

  const rangeEl = document.getElementById('safety-delay-range');
  const displayEl = document.getElementById('safety-val-display');
  const presetBtns = mainEl.querySelectorAll('[data-safety-preset]');
  const previewCard = document.getElementById('safety-preview-card');
  const previewStatus = document.getElementById('safety-preview-status');

  function syncVal(v) {
    const num = Number(v);
    rangeEl.value = num;
    displayEl.textContent = formatDelayLabel(num);
    presetBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.safetyPreset) === num));
  }

  rangeEl.addEventListener('input', () => syncVal(rangeEl.value));
  presetBtns.forEach((btn) => btn.addEventListener('click', () => syncVal(btn.dataset.safetyPreset)));

  document.getElementById('btn-save-safety').addEventListener('click', async () => {
    try {
      const sec = Number(rangeEl.value);
      const updated = await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ safetyDelaySec: sec }),
      });
      configState = updated;
      renderAll();
      showToast(`Genel güvenlik süresi ${formatDelayLabel(sec)} olarak kaydedildi.`);
    } catch (err) {
      showToast(err.message);
    }
  });

  function stopPreview(toggleResult = null) {
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
    previewCard.classList.remove('is-pending', 'is-pending-on');
    previewCard.style.removeProperty('--safety-duration');
    if (typeof toggleResult === 'boolean') {
      previewCard.classList.toggle('is-on', toggleResult);
    }
    previewStatus.textContent = previewCard.classList.contains('is-on') ? 'AÇIK' : 'KAPALI';
  }

  previewCard.addEventListener('click', () => {
    if (previewCard.classList.contains('is-pending')) {
      stopPreview(null);
      return;
    }
    const nextOn = !previewCard.classList.contains('is-on');
    const sec = Number(rangeEl.value);
    if (sec <= 0) {
      stopPreview(nextOn);
      return;
    }
    previewCard.style.setProperty('--safety-duration', `${Math.round(sec * 1000)}ms`);
    previewCard.classList.remove('is-pending', 'is-pending-on');
    void previewCard.offsetWidth;
    previewCard.classList.add('is-pending');
    if (nextOn) previewCard.classList.add('is-pending-on');

    previewTimer = setTimeout(() => {
      stopPreview(nextOn);
    }, Math.round(sec * 1000));
  });

  mainEl.querySelectorAll('[data-jump-space]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.jumpSpace;
      activeSpaceTab = 'devices';
      highlightedDeviceId = btn.dataset.jumpDevice || null;
      renderAll();
    });
  });
}

function getBoardProfileForModel(model) {
  const boards = esp32Status?.catalog?.boards || {};
  const key = String(model || '').toUpperCase();
  if (key.includes('WROOM') || key.includes('32D')) {
    return boards['ESP32 WROOM 32D'] || {
      id: 'ESP32 WROOM 32D',
      safeGpios: [4, 13, 14, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33],
      inputOnlyGpios: [34, 35, 36, 39],
      onboardLedPin: 2,
    };
  }
  if (key.includes('S3')) {
    return boards['ESP32-S3 MINI'] || {
      id: 'ESP32-S3 MINI',
      safeGpios: [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
      inputOnlyGpios: [],
      onboardLedPin: 21,
    };
  }
  return boards['ESP32 C3 MINI'] || {
    id: 'ESP32 C3 MINI',
    safeGpios: [0, 1, 3, 4, 5, 6, 7, 10, 20, 21],
    inputOnlyGpios: [],
    onboardLedPin: 8,
  };
}

function formatHardwareBadge(hw) {
  if (!hw) return null;
  if (hw.driver === 'gpio') return `GPIO ${hw.gpio}`;
  return `${String(hw.driver || '').toUpperCase()} ${hw.busAddress || '0x20'} • CH${hw.channel ?? 0}`;
}

function formatTimeShort(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

function getSpacePinUsageClient(space, excludeDeviceId = null) {
  const usage = {};
  if (!space) return usage;
  for (const dev of space.devices || []) {
    if (excludeDeviceId && dev.id === excludeDeviceId) continue;
    const hw = dev.hardware;
    if (!hw) continue;
    const outKey = hw.driver === 'gpio' ? `gpio:${hw.gpio}` : `${hw.driver}:${hw.busAddress}:ch${hw.channel}`;
    usage[outKey] = dev.name;
    if (hw.wallSwitch?.enabled) {
      const ws = hw.wallSwitch;
      const wsKey = ws.driver === 'gpio' ? `gpio:${ws.gpio}` : `${ws.driver}:${ws.busAddress}:ch${ws.channel}`;
      usage[wsKey] = `${dev.name} (Anahtar)`;
    }
  }
  for (const sens of space.node?.sensorsConfig || []) {
    if (sens.driver === 'gpio') {
      usage[`gpio:${sens.gpio}`] = `${sens.name} (Sensör)`;
    } else if (sens.driver === 'ads1115') {
      usage[`ads1115:${sens.busAddress}:ch${sens.channel}`] = `${sens.name} (Sensör)`;
    }
  }
  return usage;
}

function renderEsp32View() {
  const status = esp32Status || {
    udp: { ready: false, port: 3005 },
    network: { serverPort: 3004, lanIps: [] },
    hubConnected: false,
    liveNodeCount: 0,
    liveMacs: [],
    scan: { active: false, remainingSec: 0 },
    discovered: [],
    otaJobs: {},
    recentEvents: [],
    spacesPinUsage: {},
  };

  const liveMacSet = new Set(status.liveMacs || []);
  const isScanActive = Boolean(status.scan?.active);
  const discovered = status.discovered || [];
  const lanIpList = (status.network?.lanIps || []).filter((n) => !n.isTailscale);
  const primaryLanIp = lanIpList[0]?.ip || 'Yerel IP bekleniyor';
  const liveCount = (status.liveNodeCount || 0) + (status.hubConnected ? 1 : 0);
  const pendingCount = configState.spaces.filter((s) => s.node?.syncStatus === 'pending').length;

  const roomAssignOptions = configState.spaces.map((s) => ({
    id: s.id,
    label: `${s.name} (${s.node?.nodeId || 'Modül'})`,
  }));

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#38bdf8">${getIcon('cpu')}</div>
        <div>
          <h2>ESP32 Modülleri &amp; Kurulum Merkezi</h2>
          <p>Kartları tek tıkla tarayın, odaya bağlayın, LED/röle testi yapın ve uzaktan güncelleyin</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" id="btn-esp-sim-add" class="admin-btn admin-btn-secondary" title="Gerçek kart olmadan tarama ve bağlama akışını test edin">
          <span>+ Sanal Kart Simüle Et</span>
        </button>
        ${
          isScanActive
            ? `<button type="button" id="btn-esp-scan-stop" class="admin-btn admin-btn-danger">
                <span>Taramayı Durdur (${status.scan.remainingSec} sn)</span>
              </button>`
            : `<button type="button" id="btn-esp-scan-start" class="admin-btn admin-btn-primary">
                ${getIcon('wifi')}
                <span>+ Yeni ESP32 Tara (60 sn)</span>
              </button>`
        }
      </div>
    </div>

    <div class="admin-guide-bar">
      <div class="admin-guide-steps">
        <span class="admin-guide-step"><span class="admin-guide-num">1</span> Yeni ESP32 kartına enerji verin</span>
        <span class="admin-guide-arrow">→</span>
        <span class="admin-guide-step"><span class="admin-guide-num">2</span> <strong>+ Yeni ESP32 Tara</strong> butonuna basın</span>
        <span class="admin-guide-arrow">→</span>
        <span class="admin-guide-step"><span class="admin-guide-num">3</span> <strong>LED Yak</strong> ile kartı bulup odasına bağlayın</span>
      </div>
    </div>

    <div class="esp-status-strip">
      <div class="esp-stat-tile">
        <span class="esp-stat-label">Sistem Durumu</span>
        <span class="esp-stat-val">
          <span class="esp-dot ${liveCount > 0 ? 'is-live' : 'is-sim'}"></span>
          ${liveCount > 0 ? 'Canlı Donanım Aktif' : 'Temsili / Hazır Mod'}
        </span>
        <span class="esp-stat-sub">${liveCount > 0 ? `${liveCount} gerçek ESP32 bağlı` : 'Gerçek kart takılınca otomatik canlıya geçer'}</span>
      </div>
      <div class="esp-stat-tile">
        <span class="esp-stat-label">Tarama Alıcısı</span>
        <span class="esp-stat-val">
          <span class="esp-dot ${status.udp?.ready ? 'is-live' : 'is-warn'}"></span>
          ${status.udp?.ready ? 'Dinlemede (Hazır)' : 'Kapalı'}
        </span>
        <span class="esp-stat-sub">${status.udp?.ready ? `Yerel ağ keşif portu: ${status.udp?.port || 3005}` : escapeHtml(status.udp?.error || 'Başlatılamadı')}</span>
      </div>
      <div class="esp-stat-tile">
        <span class="esp-stat-label">Sunucu Adresi</span>
        <span class="esp-stat-val">${escapeHtml(primaryLanIp)}:${status.network?.serverPort || 3004}</span>
        <span class="esp-stat-sub">Aynı Wi-Fi'daki kartlar otomatik bulur</span>
      </div>
      <div class="esp-stat-tile">
        <span class="esp-stat-label">Ayar Senkronu</span>
        <span class="esp-stat-val">
          <span class="esp-dot ${pendingCount > 0 ? 'is-warn' : 'is-live'}"></span>
          ${pendingCount > 0 ? `${pendingCount} Kart Bekliyor` : 'Tüm Kartlar Güncel'}
        </span>
        <span class="esp-stat-sub">Toplam ${configState.spaces.length} oda modülü</span>
      </div>
    </div>

    ${
      isScanActive
        ? `
      <div class="esp-scan-banner">
        <div class="esp-scan-banner-left">
          <span class="esp-scan-pulse"></span>
          <div>
            <div class="esp-scan-title">ESP32 Tarama &amp; Eşleştirme Penceresi Açık (${status.scan.remainingSec} sn kaldı)</div>
            <div class="esp-scan-sub">Elindeki ESP32-C3 Mini karta enerji verdiğinde aynı Wi-Fi ağındaysa birkaç saniye içinde aşağıda listelenir.</div>
          </div>
        </div>
        <button type="button" class="admin-icon-action" id="btn-esp-refresh-now">Şimdi Yenile</button>
      </div>
    `
        : ''
    }

    ${
      discovered.length > 0
        ? `
      <section class="admin-card">
        <div class="admin-card-head">
          <div>
            <div class="admin-card-title">Keşfedilen Yeni ESP32 Modülleri (${discovered.length})</div>
            <div class="admin-card-sub">Önce "LED Yak" ile hangi kart olduğunu doğrulayın, sonra bağlamak istediğiniz odayı seçip onaylayın</div>
          </div>
        </div>
        <div class="esp-discovered-list">
          ${discovered
            .map((node, idx) => {
              const isReal = node.source === 'live';
              const selId = `esp-assign-room-${idx}`;
              return `
                <div class="esp-discovered-row ${isReal ? 'is-real' : ''}" data-discovered-mac="${escapeHtml(node.macAddress)}">
                  <div class="admin-device-left">
                    <div class="admin-device-icon-box" style="--space-accent:${isReal ? '#22c55e' : '#38bdf8'}">
                      ${getIcon('cpu')}
                    </div>
                    <div class="admin-device-meta">
                      <span class="admin-device-name">${escapeHtml(node.model)} • ${escapeHtml(node.macAddress)}</span>
                      <div class="admin-device-tags">
                        <span class="esp-badge ${isReal ? 'is-live' : 'is-sim'}">${isReal ? 'CANLI WI-FI KART' : 'SİMÜLASYON'}</span>
                        <span class="admin-tag">${node.rssi} dBm</span>
                        ${node.ip ? `<span class="admin-tag">IP: ${escapeHtml(node.ip)}</span>` : ''}
                        <span class="admin-tag">FW: ${escapeHtml(node.firmware)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="esp-discovered-assign">
                    <button type="button" class="admin-icon-action" data-esp-test-mac="${escapeHtml(node.macAddress)}" title="Kart üzerindeki LED'i 2 saniye yakıp söndürür">LED Yak (Bul)</button>
                    ${buildCustomSelectHTML(selId, selId, roomAssignOptions, roomAssignOptions[0]?.id)}
                    <button type="button" class="admin-btn admin-btn-primary" style="height:36px;padding:0 12px" data-esp-assign-btn="${escapeHtml(node.macAddress)}" data-select-id="${selId}">
                      ${getIcon('check')}
                      <span>Odaya Bağla</span>
                    </button>
                    <button type="button" class="admin-icon-action is-delete" data-esp-dismiss-mac="${escapeHtml(node.macAddress)}">Kaldır</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `
        : ''
    }

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Odalara Bağlı ESP32 Modülleri (${configState.spaces.length})</div>
          <div class="admin-card-sub">Her odanın modülü, pin doluluğu ve güncelleme durumu. Değişiklik yaptığınızda "Karta Gönder" butonuna basın.</div>
        </div>
      </div>

      <div class="esp-nodes-grid">
        ${configState.spaces
          .map((space) => {
            const node = space.node || {};
            const accent = space.theme?.accent || '#38bdf8';
            const isRealLive = liveMacSet.has(String(node.macAddress || '').toUpperCase());
            const isPending = node.syncStatus === 'pending';
            const usageObj = status.spacesPinUsage?.[space.id] || getSpacePinUsageClient(space);
            const usedPins = Object.keys(usageObj).length;
            const sensorCount = (node.sensorsConfig || []).length;
            const mappedDevices = space.devices.filter((d) => d.hardware).length;
            const ota = status.otaJobs?.[space.id];
            const showOta = ota && (ota.state === 'downloading' || ota.state === 'flashing');

            return `
              <article class="esp-node-card ${isRealLive ? 'is-real' : ''} ${isPending ? 'is-pending' : ''}">
                <div class="esp-node-head">
                  <div class="esp-node-id-group">
                    <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(accent)}">
                      ${getIcon(space.icon)}
                    </div>
                    <div>
                      <div class="esp-node-title">${escapeHtml(space.name)} <span style="font-weight:500;color:var(--text-secondary);font-size:0.78rem">(${escapeHtml(node.nodeId || 'ESP32')})</span></div>
                      <div class="esp-node-sub">${escapeHtml(node.model || 'ESP32 C3 MINI')} • ${escapeHtml(node.macAddress || '-')}</div>
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                    <span class="esp-badge ${isRealLive ? 'is-live' : 'is-sim'}">${isRealLive ? 'CANLI' : 'TEMSİLİ'}</span>
                    <span class="esp-badge ${isPending ? 'is-pending' : 'is-live'}">${isPending ? 'Gönder Bekliyor' : 'Güncel'}</span>
                  </div>
                </div>

                <div class="esp-node-meta-row">
                  <span class="admin-tag">${node.rssi ?? -55} dBm</span>
                  <span class="admin-tag">FW: ${escapeHtml(node.firmware || 'v0.1-design')}</span>
                  ${node.ip ? `<span class="admin-tag">IP: ${escapeHtml(node.ip)}</span>` : ''}
                  <span class="admin-tag is-pin">${mappedDevices}/${space.devices.length} Cihaz Pinli (${usedPins} Pin)</span>
                  <span class="admin-tag">${sensorCount} Sensör</span>
                </div>

                ${
                  showOta
                    ? `
                  <div class="esp-ota-bar-wrap">
                    <div class="esp-ota-bar-head">
                      <span>${escapeHtml(ota.message || 'Güncelleniyor...')}</span>
                      <span>%${ota.progress || 0}</span>
                    </div>
                    <div class="esp-ota-track">
                      <div class="esp-ota-fill" style="width:${ota.progress || 0}%"></div>
                    </div>
                  </div>
                `
                    : ''
                }

                <div class="esp-node-actions">
                  <button type="button" class="admin-icon-action" data-esp-test-space="${escapeHtml(space.id)}" title="Kart üzerindeki LED'i 2 saniye yakıp söndürür">LED Test</button>
                  <button type="button" class="admin-icon-action ${isPending ? 'esp-btn-warn' : ''}" data-esp-push="${escapeHtml(space.id)}">
                    ${isPending ? 'Karta Gönder *' : 'Karta Gönder'}
                  </button>
                  <button type="button" class="admin-icon-action" data-esp-ota="${escapeHtml(space.id)}" ${showOta ? 'disabled' : ''}>
                    ${showOta ? 'Güncelleniyor...' : 'OTA Güncelle'}
                  </button>
                  <button type="button" class="admin-icon-action" data-jump-space="${escapeHtml(space.id)}">Cihaz &amp; Pinler →</button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>

    <details class="esp-log-accordion">
      <summary>
        <span>Son Donanım Hareketleri (${(status.recentEvents || []).length})</span>
        <span class="admin-field-hint">Tarama, LED testi, gönderim ve OTA geçmişi</span>
      </summary>
      ${
        (status.recentEvents || []).length === 0
          ? `<div class="admin-empty-state">Henüz donanım hareketi yok. Yukarıdaki <strong>+ Yeni ESP32 Tara</strong> veya <strong>+ Sanal Kart Simüle Et</strong> butonlarıyla hemen test edebilirsiniz.</div>`
          : `<div class="esp-log-list">
              ${status.recentEvents
                .map(
                  (ev) => `
                <div class="esp-log-item">
                  <span class="esp-log-time">${formatTimeShort(ev.ts)}</span>
                  <span>${escapeHtml(ev.text)}</span>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    </details>
  `;

  bindCustomSelects(mainEl);

  document.getElementById('btn-esp-scan-start')?.addEventListener('click', async () => {
    try {
      const res = await apiRequest('/api/admin/esp32/scan/start', {
        method: 'POST',
        body: JSON.stringify({ durationSec: 60 }),
      });
      esp32Status = res.status;
      renderAll();
      showToast('60 saniyelik ESP32 taraması başlatıldı (UDP :3005).');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('btn-esp-scan-stop')?.addEventListener('click', async () => {
    try {
      const res = await apiRequest('/api/admin/esp32/scan/stop', { method: 'POST' });
      esp32Status = res.status;
      renderAll();
      showToast('Tarama durduruldu.');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('btn-esp-refresh-now')?.addEventListener('click', () => {
    refreshEsp32Only(true);
  });

  document.getElementById('btn-esp-sim-add')?.addEventListener('click', async () => {
    try {
      const res = await apiRequest('/api/admin/esp32/scan/simulate', {
        method: 'POST',
        body: JSON.stringify({ model: 'ESP32 C3 MINI' }),
      });
      esp32Status = res.status;
      renderAll();
      showToast(`Temsili ESP32-C3 Mini keşfedildi (${res.node.macAddress}).`);
    } catch (err) {
      showToast(err.message);
    }
  });

  mainEl.querySelectorAll('[data-esp-test-mac]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiRequest('/api/admin/esp32/test-pin', {
          method: 'POST',
          body: JSON.stringify({ macAddress: btn.dataset.espTestMac, durationMs: 2000 }),
        });
        esp32Status = res.esp32;
        showToast(res.message);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-esp-assign-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mac = btn.dataset.espAssignBtn;
      const selEl = document.getElementById(btn.dataset.selectId);
      const spaceId = selEl?.value;
      if (!spaceId) return;
      try {
        const res = await apiRequest('/api/admin/esp32/assign', {
          method: 'POST',
          body: JSON.stringify({ spaceId, macAddress: mac }),
        });
        configState = res.snapshot;
        esp32Status = res.esp32;
        renderAll();
        showToast(`ESP32 (${mac}) → "${res.space.name}" odasına bağlandı! Pin ayarlarını aktarmak için "Karta Gönder" diyebilirsiniz.`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-esp-dismiss-mac]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiRequest(
          `/api/admin/esp32/discovered/${encodeURIComponent(btn.dataset.espDismissMac)}`,
          { method: 'DELETE' }
        );
        esp32Status = res.status;
        renderAll();
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-esp-test-space]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiRequest('/api/admin/esp32/test-pin', {
          method: 'POST',
          body: JSON.stringify({ spaceId: btn.dataset.espTestSpace, durationMs: 2000 }),
        });
        esp32Status = res.esp32;
        showToast(res.message);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-esp-push]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiRequest(`/api/admin/esp32/push/${encodeURIComponent(btn.dataset.espPush)}`, {
          method: 'POST',
        });
        configState = res.snapshot;
        esp32Status = res.esp32;
        renderAll();
        showToast(res.message);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-esp-ota]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const res = await apiRequest(`/api/admin/esp32/ota/${encodeURIComponent(btn.dataset.espOta)}`, {
          method: 'POST',
        });
        esp32Status = res.esp32;
        renderAll();
        showToast('OTA güncellemesi başlatıldı...');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-jump-space]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.jumpSpace;
      activeSpaceTab = 'devices';
      highlightedDeviceId = btn.dataset.jumpDevice || null;
      renderAll();
    });
  });
}

function renderSpaceView(spaceId) {
  const space = configState.spaces.find((s) => s.id === spaceId);
  if (!space) return;
  const accent = space.theme?.accent || '#38bdf8';
  const globalSec = configState.settings?.safetyDelaySec ?? 3;
  const activeWidgets = Array.isArray(space.widgets) ? space.widgets : [];
  const sensors = Array.isArray(space.node?.sensorsConfig) ? space.node.sensorsConfig : [];
  const isPendingSync = space.node?.syncStatus === 'pending';
  const liveMacSet = new Set(esp32Status?.liveMacs || []);
  const isRealLive = liveMacSet.has(String(space.node?.macAddress || '').toUpperCase());

  const devicesTabHTML = `
    <div class="admin-guide-bar">
      <span>Bu odadaki ışık, priz, fan veya sensörlü cihazları buradan yönetebilirsiniz. Bir cihazı gerçek ESP32 pinine bağlamak için satırdaki <strong>Düzenle</strong> butonuna basın.</span>
      ${
        isPendingSync
          ? `<button type="button" id="btn-space-quick-push" class="admin-icon-action esp-btn-warn">Değişiklikleri Karta Gönder *</button>`
          : ''
      }
    </div>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Odadaki Cihazlar (${space.devices.length})</div>
          <div class="admin-card-sub">Her cihazın türü, bağlı ESP32 pini ve hızlı test butonu tek satırda görünür</div>
        </div>
      </div>

      ${
        space.devices.length === 0
          ? `<div class="admin-empty-state">Bu odada henüz cihaz yok. Sağ üstteki <strong>+ Yeni Cihaz Ekle</strong> butonuna basarak ilk cihazınızı ekleyebilirsiniz.</div>`
          : `<div class="admin-devices-grid">
              ${space.devices
                .map((dev) => {
                  let delayTag = '';
                  if (dev.safetyDelaySec === 0) {
                    delayTag = `<span class="admin-tag is-delay-instant">Anlık (0 sn)</span>`;
                  } else if (typeof dev.safetyDelaySec === 'number') {
                    delayTag = `<span class="admin-tag is-delay-custom">Özel: ${dev.safetyDelaySec} sn</span>`;
                  }
                  const radarModeTag =
                    dev.type === 'radar'
                      ? `<span class="admin-tag">${dev.sensorMode === 'manual' ? 'Manuel' : `Oto (${dev.holdTimeSec ?? 60} sn)`}</span>`
                      : '';
                  const pinBadgeLabel = formatHardwareBadge(dev.hardware);
                  const pinTag =
                    dev.type === 'wol'
                      ? `<span class="admin-tag">Ağ / WOL</span>`
                      : pinBadgeLabel
                        ? `<span class="admin-tag is-pin">${escapeHtml(pinBadgeLabel)}</span>`
                        : `<span class="admin-tag is-pin-none">Temsili (Pin Yok)</span>`;

                  return `
                  <div class="admin-device-row ${highlightedDeviceId === dev.id ? 'is-highlight-pulse' : ''}" data-device-row-id="${escapeHtml(dev.id)}">
                    <div class="admin-device-left">
                      <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(accent)}">
                        ${getIcon(dev.icon)}
                      </div>
                      <div class="admin-device-meta">
                        <span class="admin-device-name">${escapeHtml(dev.name)}</span>
                        <div class="admin-device-tags">
                          <span class="admin-tag is-type">${escapeHtml(getDeviceTypeLabel(dev.type))}</span>
                          ${pinTag}
                          ${radarModeTag}
                          ${delayTag}
                        </div>
                      </div>
                    </div>
                    <div class="admin-row-actions">
                      ${
                        dev.hardware
                          ? `<button type="button" class="admin-icon-action" data-test-device="${escapeHtml(dev.id)}" title="Bu çıkışı 2 saniye açıp kapatarak test eder">Test</button>`
                          : ''
                      }
                      <button type="button" class="admin-icon-action" data-edit-device="${escapeHtml(dev.id)}">Düzenle</button>
                      <button type="button" class="admin-icon-action is-delete" data-delete-device="${escapeHtml(dev.id)}">Sil</button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>`
      }
    </section>
  `;

  const hardwareTabHTML = `
    <div class="admin-guide-bar">
      <div class="admin-guide-steps">
        <span class="admin-guide-step"><span class="admin-guide-num">1</span> Odanın bağlı ESP32 kartını kontrol edin</span>
        <span class="admin-guide-arrow">→</span>
        <span class="admin-guide-step"><span class="admin-guide-num">2</span> Varsa oda sensörlerini (sıcaklık, duman, akım) ekleyin</span>
        <span class="admin-guide-arrow">→</span>
        <span class="admin-guide-step"><span class="admin-guide-num">3</span> <strong>Karta Gönder</strong> ile ayarları kaydedin</span>
      </div>
    </div>

    <div class="admin-hw-split">
    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Bu Odaya Bağlı ESP32 Kartı</div>
          <div class="admin-card-sub">${escapeHtml(space.node?.model || 'ESP32 C3 MINI')} • MAC: ${escapeHtml(space.node?.macAddress || '-')} • Firmware: ${escapeHtml(space.node?.firmware || 'v0.1-design')}</div>
        </div>
        <div class="admin-actions-row">
          <span class="esp-badge ${isRealLive ? 'is-live' : 'is-sim'}">${isRealLive ? 'CANLI KART' : 'TEMSİLİ'}</span>
          <span class="esp-badge ${isPendingSync ? 'is-pending' : 'is-live'}">${isPendingSync ? 'Gönder Bekliyor' : 'Kartla Güncel'}</span>
        </div>
      </div>

      <div class="admin-actions-row" style="justify-content:flex-start">
        <button type="button" id="btn-space-test-led" class="admin-icon-action">LED Yak (Kartı Bul)</button>
        <button type="button" id="btn-space-push-node" class="admin-btn ${isPendingSync ? 'admin-btn-primary' : 'admin-btn-secondary'}" style="height:34px">
          ${getIcon('check')}
          <span>${isPendingSync ? 'Ayarları Karta Gönder *' : 'Ayarları Karta Gönder'}</span>
        </button>
        <button type="button" id="btn-space-open-esp32" class="admin-icon-action">Başka Kart Tara / Değiştir →</button>
      </div>
    </section>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Oda Sensörleri (${sensors.length})</div>
          <div class="admin-card-sub">Sıcaklık/nem, MQ-2 duman veya ACS712 akım sensörlerini ekleyin; boş güvenli pin veya ADS1115 kanalı otomatik seçilir</div>
        </div>
      </div>

      ${
        sensors.length === 0
          ? `<div class="admin-empty-state">Bu odada henüz sensör tanımlı değil. Aşağıdan sensör türünü seçip <strong>+ Sensör Ekle</strong> demeniz yeterli.</div>`
          : `<div class="admin-devices-list">
              ${sensors
                .map((s) => {
                  const pinInfo =
                    s.driver === 'gpio'
                      ? `GPIO ${s.gpio}`
                      : s.driver === 'ads1115'
                        ? `ADS1115 ${s.busAddress || '0x48'} • A${s.channel ?? 0}`
                        : `I2C (${s.busAddress || '0x44'})`;
                  return `
                    <div class="admin-device-row">
                      <div class="admin-device-left">
                        <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(accent)}">
                          ${getIcon(s.kind === 'mq2' ? 'flame' : s.kind === 'acs712' ? 'zap' : s.kind === 'radar_presence' ? 'radar' : 'thermometer')}
                        </div>
                        <div class="admin-device-meta">
                          <span class="admin-device-name">${escapeHtml(s.name)}</span>
                          <div class="admin-device-tags">
                            <span class="admin-tag is-type">${escapeHtml(s.kind.toUpperCase())}</span>
                            <span class="admin-tag is-pin">${escapeHtml(pinInfo)}</span>
                            ${s.threshold !== undefined ? `<span class="admin-tag is-delay-custom">Eşik: ${s.threshold}</span>` : ''}
                          </div>
                        </div>
                      </div>
                      <div class="admin-row-actions">
                        <button type="button" class="admin-icon-action is-delete" data-delete-sensor="${escapeHtml(s.id)}">Kaldır</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }

      <form id="admin-add-sensor-form" class="admin-sensor-mini-form">
        <div class="admin-field">
          <label>Sensör Türü</label>
          ${buildCustomSelectHTML(
            'space-sensor-kind',
            'kind',
            [
              { id: 'sht31', label: 'SHT31 / BME280 (Sıcaklık & Nem • I2C)' },
              { id: 'mq2', label: 'MQ-2 Duman Sensörü (ADS1115)' },
              { id: 'acs712', label: 'ACS712 Akım Sensörü (ADS1115)' },
              { id: 'dht22', label: 'DHT22 Sıcaklık & Nem (GPIO)' },
              { id: 'radar_presence', label: 'LD2410 / LD2420 Radar (GPIO)' },
            ],
            'sht31'
          )}
        </div>
        <div class="admin-field">
          <label for="space-sensor-name">Sensör Adı (İsteğe Bağlı)</label>
          <input id="space-sensor-name" name="name" type="text" class="admin-input" placeholder="Boş bırakırsanız otomatik ad verilir" maxlength="40" />
        </div>
        <div class="admin-field">
          <label for="space-sensor-threshold">Alarm Eşiği (Varsa)</label>
          <input id="space-sensor-threshold" name="threshold" type="number" class="admin-input" step="0.5" min="0" placeholder="Örn: 650" />
        </div>
        <button type="submit" class="admin-btn admin-btn-accent" style="height:40px">
          <span>+ Sensör Ekle</span>
        </button>
      </form>
    </section>
    </div>
  `;

  const settingsTabHTML = `
    <form id="admin-space-form" class="admin-steps-form">
      <div class="admin-steps-grid">
        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">1</span>
                <div>
                  <div class="admin-step-title">Oda Kimliği ve Görünümü</div>
                  <div class="admin-step-desc">Sol menüde ve dashboard başlığında görünecek ad, tema rengi ve ikon</div>
                </div>
              </div>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field">
                <label for="space-name">Oda Adı</label>
                <input id="space-name" name="name" type="text" class="admin-input" value="${escapeHtml(space.name)}" required maxlength="40" />
              </div>
              <div class="admin-field">
                <label for="space-subtitle">Kısa Açıklama</label>
                <input id="space-subtitle" name="subtitle" type="text" class="admin-input" value="${escapeHtml(space.subtitle || '')}" maxlength="80" />
              </div>
              <div class="admin-field is-full">
                <label>Oda Renk Tonu</label>
                <div class="color-picker-row">
                  ${ACCENT_PRESETS.map(
                    (hex) => `
                    <button
                      type="button"
                      class="color-swatch ${hex.toLowerCase() === accent.toLowerCase() ? 'active' : ''}"
                      data-color-swatch="${hex}"
                      style="background:${hex}"
                      title="${hex}"
                    ></button>
                  `
                  ).join('')}
                  <input type="color" name="accent" class="color-native-input" data-color-native value="${escapeHtml(accent)}" title="Özel Renk Seç" />
                </div>
              </div>
              <div class="admin-field is-full">
                <label>Oda İkonu</label>
                ${buildIconPickerHTML('icon', space.icon)}
              </div>
            </div>
          </section>
        </div>

        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">2</span>
                <div>
                  <div class="admin-step-title">Oda Widget Kartları (İsteğe Bağlı)</div>
                  <div class="admin-step-desc">Bu odanın dashboard ekranında görünmesini istediğiniz bilgi kartlarını seçin</div>
                </div>
              </div>
            </div>
            ${buildWidgetPickerHTML(activeWidgets)}
          </section>

          <div class="admin-danger-zone">
            <div>
              <div class="admin-danger-title">Tehlikeli Bölge — Odayı Sil</div>
              <div class="admin-danger-desc">"${escapeHtml(space.name)}" odasını ve içindeki ${space.devices.length} cihazı kalıcı olarak kaldırır.</div>
            </div>
            <button type="button" id="btn-delete-space" class="admin-btn admin-btn-danger">
              <span>Odayı Sil</span>
            </button>
          </div>
        </div>
      </div>

      <div class="admin-form-footer">
        <span class="admin-field-hint">Kaydedilen oda ayarları tüm açık dashboard ekranlarına anında yansır.</span>
        <button type="submit" class="admin-btn admin-btn-primary">
          ${getIcon('check')}
          <span>Oda Ayarlarını Kaydet</span>
        </button>
      </div>
    </form>
  `;

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(accent)}">${getIcon(space.icon)}</div>
        <div>
          <h2>${escapeHtml(space.name)}</h2>
          <p>${escapeHtml(space.subtitle || 'Oda yönetimi')} • ${space.devices.length} Cihaz • ${sensors.length} Sensör</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" id="btn-add-device" class="admin-btn admin-btn-accent">
          <span>+ Yeni Cihaz Ekle</span>
        </button>
      </div>
    </div>

    <div class="admin-tabs-bar" role="tablist">
      <button type="button" class="admin-tab-btn ${activeSpaceTab === 'devices' ? 'active' : ''}" data-space-tab="devices">
        ${getIcon('bulb')}
        <span>Cihazlar</span>
        <span class="admin-tab-count">${space.devices.length}</span>
      </button>
      <button type="button" class="admin-tab-btn ${activeSpaceTab === 'hardware' ? 'active' : ''}" data-space-tab="hardware">
        ${getIcon('cpu')}
        <span>ESP32 &amp; Sensörler</span>
        <span class="admin-tab-count">${sensors.length}</span>
      </button>
      <button type="button" class="admin-tab-btn ${activeSpaceTab === 'settings' ? 'active' : ''}" data-space-tab="settings">
        ${getIcon('settings')}
        <span>Oda Ayarları</span>
      </button>
    </div>

    ${activeSpaceTab === 'devices' ? devicesTabHTML : activeSpaceTab === 'hardware' ? hardwareTabHTML : settingsTabHTML}
  `;

  mainEl.querySelectorAll('[data-space-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSpaceTab = btn.dataset.spaceTab;
      renderAll();
    });
  });

  document.getElementById('btn-add-device')?.addEventListener('click', () => {
    subView = { type: 'device-form', spaceId: space.id, deviceId: null };
    renderAll();
  });

  const spaceForm = document.getElementById('admin-space-form');
  if (spaceForm) {
    bindIconPickers(spaceForm);
    bindColorPickers(spaceForm);
    bindWidgetPickers(spaceForm);

    spaceForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(spaceForm);
      try {
        const res = await apiRequest(`/api/admin/spaces/${encodeURIComponent(space.id)}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: fd.get('name'),
            subtitle: fd.get('subtitle'),
            icon: fd.get('icon'),
            accent: fd.get('accent'),
            widgets: getSelectedWidgets(spaceForm),
          }),
        });
        configState = res.snapshot;
        renderAll();
        showToast('Oda bilgileri kaydedildi ve dashboard güncellendi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  document.getElementById('btn-delete-space')?.addEventListener('click', async () => {
    if (!confirm(`"${space.name}" odasını ve içindeki ${space.devices.length} cihazı silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      const res = await apiRequest(`/api/admin/spaces/${encodeURIComponent(space.id)}`, {
        method: 'DELETE',
      });
      configState = res.snapshot;
      activeView = configState.spaces[0]?.id || 'safety';
      activeSpaceTab = 'devices';
      renderAll();
      showToast('Oda silindi.');
    } catch (err) {
      showToast(err.message);
    }
  });

  bindCustomSelects(mainEl);

  mainEl.querySelectorAll('[data-edit-device]').forEach((btn) => {
    btn.addEventListener('click', () => {
      subView = { type: 'device-form', spaceId: space.id, deviceId: btn.dataset.editDevice };
      renderAll();
    });
  });

  mainEl.querySelectorAll('[data-test-device]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const dev = space.devices.find((d) => d.id === btn.dataset.testDevice);
      if (!dev?.hardware) return;
      try {
        const res = await apiRequest('/api/admin/esp32/test-pin', {
          method: 'POST',
          body: JSON.stringify({
            spaceId: space.id,
            driver: dev.hardware.driver,
            gpio: dev.hardware.gpio,
            busAddress: dev.hardware.busAddress,
            channel: dev.hardware.channel,
            activeLow: dev.hardware.activeLow,
            durationMs: 2000,
          }),
        });
        esp32Status = res.esp32;
        showToast(res.message);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  const handlePushNode = async () => {
    try {
      const res = await apiRequest(`/api/admin/esp32/push/${encodeURIComponent(space.id)}`, { method: 'POST' });
      configState = res.snapshot;
      esp32Status = res.esp32;
      renderAll();
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  };
  document.getElementById('btn-space-push-node')?.addEventListener('click', handlePushNode);
  document.getElementById('btn-space-quick-push')?.addEventListener('click', handlePushNode);

  document.getElementById('btn-space-test-led')?.addEventListener('click', async () => {
    try {
      const res = await apiRequest('/api/admin/esp32/test-pin', {
        method: 'POST',
        body: JSON.stringify({ spaceId: space.id, durationMs: 2000 }),
      });
      esp32Status = res.esp32;
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('btn-space-open-esp32')?.addEventListener('click', () => {
    activeView = 'esp32';
    renderAll();
  });

  const sensorForm = document.getElementById('admin-add-sensor-form');
  sensorForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(sensorForm);
    const kind = fd.get('kind');
    const customName = String(fd.get('name') || '').trim();
    const thresholdRaw = String(fd.get('threshold') || '').trim();
    const existing = Array.isArray(space.node?.sensorsConfig) ? [...space.node.sensorsConfig] : [];
    const profile = getBoardProfileForModel(space.node?.model);
    const usage = getSpacePinUsageClient(space);

    const nextSensor = {
      id: `sens-${kind}-${Date.now().toString(36)}`,
      name:
        customName ||
        (kind === 'mq2'
          ? 'MQ-2 Duman Sensörü'
          : kind === 'acs712'
            ? 'ACS712 Akım Sensörü'
            : kind === 'dht22'
              ? 'DHT22 Sıcaklık & Nem'
              : kind === 'radar_presence'
                ? 'Varlık Radar Sensörü'
                : 'SHT31 Sıcaklık & Nem'),
      kind,
    };

    if (kind === 'sht31') {
      nextSensor.driver = 'i2c';
      nextSensor.busAddress = '0x44';
    } else if (kind === 'mq2' || kind === 'acs712') {
      nextSensor.driver = 'ads1115';
      nextSensor.busAddress = '0x48';
      const freeCh = [0, 1, 2, 3].find((ch) => !usage[`ads1115:0x48:ch${ch}`]);
      if (freeCh === undefined) {
        showToast('ADS1115 (0x48) üzerinde boş analog kanal kalmadı.');
        return;
      }
      nextSensor.channel = freeCh;
      nextSensor.threshold = thresholdRaw ? Number(thresholdRaw) : kind === 'mq2' ? 650 : 12;
    } else {
      nextSensor.driver = 'gpio';
      const allInputs = [...profile.safeGpios, ...(profile.inputOnlyGpios || [])];
      const freeGpio = allInputs.find((g) => !usage[`gpio:${g}`]);
      if (freeGpio === undefined) {
        showToast('Bu ESP32 üzerinde boş güvenli GPIO pini kalmadı.');
        return;
      }
      nextSensor.gpio = freeGpio;
      if (thresholdRaw) nextSensor.threshold = Number(thresholdRaw);
    }

    try {
      const res = await apiRequest(`/api/admin/spaces/${encodeURIComponent(space.id)}/sensors`, {
        method: 'PUT',
        body: JSON.stringify({ sensors: [...existing, nextSensor] }),
      });
      configState = res.snapshot;
      esp32Status = res.esp32;
      renderAll();
      showToast(`"${nextSensor.name}" sensörü eklendi.`);
    } catch (err) {
      showToast(err.message);
    }
  });

  mainEl.querySelectorAll('[data-delete-sensor]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const next = (space.node?.sensorsConfig || []).filter((s) => s.id !== btn.dataset.deleteSensor);
      try {
        const res = await apiRequest(`/api/admin/spaces/${encodeURIComponent(space.id)}/sensors`, {
          method: 'PUT',
          body: JSON.stringify({ sensors: next }),
        });
        configState = res.snapshot;
        esp32Status = res.esp32;
        renderAll();
        showToast('Sensör kaldırıldı.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-delete-device]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const dev = space.devices.find((d) => d.id === btn.dataset.deleteDevice);
      if (!dev) return;
      if (!confirm(`"${dev.name}" cihazını silmek istediğinize emin misiniz?`)) return;
      try {
        const res = await apiRequest(
          `/api/admin/spaces/${encodeURIComponent(space.id)}/devices/${encodeURIComponent(dev.id)}`,
          { method: 'DELETE' }
        );
        configState = res.snapshot;
        renderAll();
        showToast('Cihaz silindi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function renderNewSpacePage() {
  const goBack = () => {
    subView = null;
    renderAll();
  };

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${ACCENT_PRESETS[0]}">${getIcon('home')}</div>
        <div>
          <h2>Yeni Oda Ekle</h2>
          <p>2 kolay adımda yeni bir yaşam alanı veya atölye bölümü oluşturun</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" class="admin-back-btn" data-page-back>
          ${getIcon('chevronLeft')}
          <span>Geri Dön</span>
        </button>
      </div>
    </div>

    <form id="page-new-space-form" class="admin-steps-form">
      <div class="admin-steps-grid">
        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">1</span>
                <div>
                  <div class="admin-step-title">Oda Adı, Rengi ve İkonu</div>
                  <div class="admin-step-desc">Sol menüde görünecek temel oda bilgilerini girin</div>
                </div>
              </div>
            </div>
            <div class="admin-form-grid">
              <div class="admin-field">
                <label for="new-space-name">Oda Adı</label>
                <input id="new-space-name" name="name" type="text" class="admin-input" placeholder="Örn: Toplantı Odası" required maxlength="40" />
              </div>
              <div class="admin-field">
                <label for="new-space-sub">Kısa Açıklama (İsteğe Bağlı)</label>
                <input id="new-space-sub" name="subtitle" type="text" class="admin-input" placeholder="Örn: Mini Merkez #6" maxlength="80" />
              </div>
              <div class="admin-field is-full">
                <label>Oda Renk Tonu</label>
                <div class="color-picker-row">
                  ${ACCENT_PRESETS.map(
                    (hex, i) => `
                    <button type="button" class="color-swatch ${i === 0 ? 'active' : ''}" data-color-swatch="${hex}" style="background:${hex}"></button>
                  `
                  ).join('')}
                  <input type="color" name="accent" class="color-native-input" data-color-native value="${ACCENT_PRESETS[0]}" />
                </div>
              </div>
              <div class="admin-field is-full">
                <label>Oda İkonu</label>
                ${buildIconPickerHTML('icon', 'home')}
              </div>
            </div>
          </section>
        </div>

        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">2</span>
                <div>
                  <div class="admin-step-title">Oda Widget Kartları (İsteğe Bağlı)</div>
                  <div class="admin-step-desc">Bu odanın ekranında saat, sıcaklık veya hava durumu kartı gösterilsin mi?</div>
                </div>
              </div>
            </div>
            ${buildWidgetPickerHTML([])}
          </section>
        </div>
      </div>

      <div class="admin-form-footer">
        <span class="admin-field-hint">Oda oluşturulduktan sonra hemen içine cihaz ekleyip ESP32 kartı bağlayabilirsiniz.</span>
        <div class="admin-actions-row">
          <button type="button" class="admin-btn admin-btn-secondary" data-page-back>Vazgeç</button>
          <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>Oda Oluştur</span></button>
        </div>
      </div>
    </form>
  `;

  const form = document.getElementById('page-new-space-form');
  bindIconPickers(form);
  bindColorPickers(form);
  bindWidgetPickers(form);
  mainEl.querySelectorAll('[data-page-back]').forEach((b) => b.addEventListener('click', goBack));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    try {
      const res = await apiRequest('/api/admin/spaces', {
        method: 'POST',
        body: JSON.stringify({
          name: fd.get('name'),
          subtitle: fd.get('subtitle'),
          icon: fd.get('icon'),
          accent: fd.get('accent'),
          widgets: getSelectedWidgets(form),
        }),
      });
      configState = res.snapshot;
      subView = null;
      activeView = res.space.id;
      activeSpaceTab = 'devices';
      renderAll();
      showToast(`"${res.space.name}" odası oluşturuldu.`);
    } catch (err) {
      showToast(err.message);
    }
  });
}

function renderDeviceFormPage(spaceId, deviceId) {
  const space = configState.spaces.find((s) => s.id === spaceId);
  if (!space) {
    subView = null;
    renderAll();
    return;
  }
  const device = deviceId ? space.devices.find((d) => d.id === deviceId) || null : null;
  const isEdit = Boolean(device);
  const accent = space.theme?.accent || '#38bdf8';
  const currentType = device?.type || 'switch';
  const currentIcon = device?.icon || 'bulb';
  const currentSize = device?.size || 'm';
  const currentRight =
    device?.rightControl ||
    (currentType === 'switch' || currentType === 'wol' || currentType === 'radar' ? 'power' : 'metric');
  const currentMac = device?.macAddress || '';
  const currentSensorMode = device?.sensorMode === 'manual' ? 'manual' : 'auto';
  const currentHoldTime = device?.holdTimeSec ?? 60;
  const globalSec = configState.settings?.safetyDelaySec ?? 3;
  const boardProfile = getBoardProfileForModel(space.node?.model);
  const pinUsage = getSpacePinUsageClient(space, device?.id || null);
  const hw = device?.hardware || null;
  const hwEnabled = Boolean(hw);
  const hwDriver = hw?.driver || 'gpio';
  const hwActiveLow = hw?.activeLow !== undefined ? hw.activeLow : true;
  const hwBootState = hw?.bootState || 'off';
  const hwBusAddr = hw?.busAddress || '0x20';
  const hwChannel = hw?.channel ?? 0;
  const wsCfg = hw?.wallSwitch || null;
  const wsMode = wsCfg?.enabled ? wsCfg.mode || 'toggle' : 'none';
  const wsDriver = wsCfg?.driver || 'gpio';
  const wsBusAddr = wsCfg?.busAddress || '0x21';
  const wsChannel = wsCfg?.channel ?? 0;

  const safeGpioOptions = boardProfile.safeGpios.map((pin) => {
    const owner = pinUsage[`gpio:${pin}`];
    return {
      id: String(pin),
      label: owner ? `GPIO ${pin} — Dolu (${owner})` : `GPIO ${pin} (Güvenli / Boş)`,
      disabled: Boolean(owner),
    };
  });
  const firstFreeGpio = safeGpioOptions.find((o) => !o.disabled)?.id || String(boardProfile.safeGpios[0] ?? 4);
  const selectedGpio = hw?.driver === 'gpio' && hw.gpio !== undefined ? String(hw.gpio) : firstFreeGpio;

  const inputGpios = [...boardProfile.safeGpios, ...(boardProfile.inputOnlyGpios || [])];
  const wallGpioOptions = inputGpios.map((pin) => {
    const owner = pinUsage[`gpio:${pin}`];
    return {
      id: String(pin),
      label: owner ? `GPIO ${pin} — Dolu (${owner})` : `GPIO ${pin} (Giriş / Boş)`,
      disabled: Boolean(owner),
    };
  });
  const firstFreeWallGpio =
    wallGpioOptions.find((o) => !o.disabled && o.id !== selectedGpio)?.id ||
    wallGpioOptions.find((o) => !o.disabled)?.id ||
    String(inputGpios[0] ?? 5);
  const selectedWallGpio =
    wsCfg?.enabled && wsCfg.driver === 'gpio' && wsCfg.gpio !== undefined
      ? String(wsCfg.gpio)
      : firstFreeWallGpio;

  const driverSelectOptions = [
    { id: 'gpio', label: 'Doğrudan ESP32 GPIO' },
    { id: 'pcf8574', label: 'I2C PCF8574 (8 Kanal)' },
    { id: 'mcp23017', label: 'I2C MCP23017 (16 Kanal)' },
  ];
  const i2cAddrOptions = ['0x20', '0x21', '0x22', '0x23', '0x24', '0x25', '0x26', '0x27'].map((a) => ({
    id: a,
    label: a,
  }));
  const channelOptions = Array.from({ length: 16 }, (_, i) => ({ id: String(i), label: `Kanal CH${i}` }));
  const wallModeOptions = [
    { id: 'none', label: 'Yok (Sadece Panel / Sensör)' },
    { id: 'toggle', label: 'Kalıcı Duvar Anahtarı (Vavien)' },
    { id: 'momentary', label: 'Yaylı Buton (Anlık Bas-Bırak)' },
  ];
  const bootStateOptions = [
    { id: 'off', label: 'Kapalı Başlasın (Önerilen)' },
    { id: 'on', label: 'Açık Başlasın (Kritik Hat)' },
    { id: 'last', label: 'Son Durumu Geri Yükle (NVS)' },
  ];
  const activeLowOptions = [
    { id: 'true', label: 'Active-Low (Standart Röle Kartı)' },
    { id: 'false', label: 'Active-High (MOSFET / PWM / LED)' },
  ];

  let delayMode = 'global';
  let customDelayVal = 3;
  if (device?.safetyDelaySec === 0) {
    delayMode = 'instant';
  } else if (typeof device?.safetyDelaySec === 'number') {
    delayMode = 'custom';
    customDelayVal = device.safetyDelaySec;
  }

  const goBack = () => {
    subView = null;
    activeView = space.id;
    renderAll();
  };

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(accent)}">${getIcon(currentIcon)}</div>
        <div>
          <h2>${isEdit ? 'Cihazı Düzenle' : 'Yeni Cihaz Ekle'}</h2>
          <p>${escapeHtml(space.name)} • ${isEdit ? escapeHtml(device.name) : '3 kolay adımda cihaz ekleyin'}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" class="admin-back-btn" data-page-back>
          ${getIcon('chevronLeft')}
          <span>${escapeHtml(space.name)}</span>
        </button>
      </div>
    </div>

    <form id="page-device-form" class="admin-steps-form">
      <div class="admin-steps-grid">
        <div class="admin-steps-col">
          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">1</span>
                <div>
                  <div class="admin-step-title">Temel Bilgiler &amp; İkon</div>
                  <div class="admin-step-desc">Cihazın dashboard kartında görünecek adını, türünü ve ikonunu belirleyin</div>
                </div>
              </div>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field">
                <label for="dev-name">Cihaz Adı</label>
                <input id="dev-name" name="name" type="text" class="admin-input" value="${escapeHtml(device?.name || '')}" placeholder="Örn: Tavan LED 1. Bölge" required maxlength="40" />
              </div>
              <div class="admin-field">
                <label>Cihaz Türü</label>
                ${buildCustomSelectHTML('dev-type', 'type', DEVICE_TYPES, currentType)}
              </div>

              <div class="admin-field is-full ${currentType === 'wol' ? '' : 'hidden'}" id="dev-mac-wrap">
                <label for="dev-mac">Bilgisayar / Sunucu MAC Adresi (WOL)</label>
                <input id="dev-mac" name="macAddress" type="text" class="admin-input" value="${escapeHtml(currentMac)}" placeholder="Örn: 00:11:22:33:44:55" maxlength="17" />
                <span class="admin-field-hint">Wake-on-LAN paketi bu MAC adresine gönderilir; ESP32 pini gerekmez.</span>
              </div>

              <div class="admin-field is-full ${currentType === 'radar' ? '' : 'hidden'}" id="dev-radar-wrap">
                <div class="admin-subgrid-2">
                  <div class="admin-field">
                    <label>Varsayılan Sensör Modu</label>
                    ${buildCustomSelectHTML('dev-sensor-mode', 'sensorMode', RADAR_MODE_OPTIONS, currentSensorMode)}
                  </div>
                  <div class="admin-field">
                    <label for="dev-hold-time">Hareket Sonrası Açık Kalma Süresi (sn)</label>
                    <input id="dev-hold-time" name="holdTimeSec" type="number" class="admin-input" min="5" max="600" step="5" value="${currentHoldTime}" placeholder="60" />
                  </div>
                </div>
              </div>

              <div class="admin-field is-full">
                <label>Cihaz İkonu</label>
                ${buildIconPickerHTML('icon', currentIcon)}
              </div>
            </div>
          </section>
        </div>

        <div class="admin-steps-col">
          <section class="admin-step-card ${currentType === 'wol' ? 'hidden' : ''}" id="dev-hw-wrap">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">2</span>
                <div>
                  <div class="admin-step-title">ESP32 Donanım Bağlantısı</div>
                  <div class="admin-step-desc">Bağlı Kart: ${escapeHtml(space.node?.model || 'ESP32 C3 MINI')} (${escapeHtml(space.node?.macAddress || '-')}) • Dolu pinler otomatik kilitlenir</div>
                </div>
              </div>
              <button type="button" id="btn-dev-hw-test" class="admin-icon-action ${hwEnabled ? '' : 'hidden'}" title="Seçili çıkışı 2 saniye açıp kapatarak kabloyu doğrular">Çıkışı Test Et (2 sn)</button>
            </div>

            <div class="segment-group is-cols-2" id="dev-hw-mode-group">
              <button type="button" class="segment-btn ${!hwEnabled ? 'active' : ''}" data-hw-mode="sim">Şimdilik Temsili (Pin Yok)</button>
              <button type="button" class="segment-btn ${hwEnabled ? 'active' : ''}" data-hw-mode="bound">ESP32 Çıkışına Bağlı</button>
            </div>

            <div id="dev-hw-fields" class="admin-form-grid ${hwEnabled ? '' : 'hidden'}">
              <div class="admin-field">
                <label>Çıkış Sürücüsü</label>
                ${buildCustomSelectHTML('hw-driver', 'hwDriver', driverSelectOptions, hwDriver)}
              </div>

              <div class="admin-field ${hwDriver === 'gpio' ? '' : 'hidden'}" id="hw-gpio-wrap">
                <label>ESP32 Güvenli GPIO Pini</label>
                ${buildCustomSelectHTML('hw-gpio', 'hwGpio', safeGpioOptions, selectedGpio)}
              </div>

              <div class="admin-field ${hwDriver !== 'gpio' ? '' : 'hidden'}" id="hw-i2c-ch-wrap">
                <label>Genişletici Kanalı</label>
                ${buildCustomSelectHTML('hw-channel', 'hwChannel', channelOptions, String(hwChannel))}
              </div>

              <div class="admin-field">
                <label>Fiziksel Duvar Anahtarı</label>
                ${buildCustomSelectHTML('hw-ws-mode', 'hwWsMode', wallModeOptions, wsMode)}
              </div>

              <div class="admin-field ${wsMode !== 'none' ? '' : 'hidden'}" id="hw-ws-pin-wrap">
                <label>Duvar Anahtarı Giriş Pini</label>
                ${buildCustomSelectHTML('hw-ws-gpio', 'hwWsGpio', wallGpioOptions, selectedWallGpio)}
              </div>

              <div class="admin-field is-full">
                <details class="admin-advanced-box">
                  <summary>Gelişmiş Donanım Ayarları (Active-Low, Elektrik Kesintisi, I2C Adresi)</summary>
                  <div class="admin-advanced-body">
                    <div class="admin-field">
                      <label>Tetikleme Mantığı</label>
                      ${buildCustomSelectHTML('hw-active-low', 'hwActiveLow', activeLowOptions, String(hwActiveLow))}
                    </div>
                    <div class="admin-field">
                      <label>Elektrik Kesintisi Açılış Durumu</label>
                      ${buildCustomSelectHTML('hw-boot-state', 'hwBootState', bootStateOptions, hwBootState)}
                    </div>
                    <div class="admin-field ${hwDriver !== 'gpio' ? '' : 'hidden'}" id="hw-i2c-addr-wrap">
                      <label>I2C Genişletici Adresi</label>
                      ${buildCustomSelectHTML('hw-bus-addr', 'hwBusAddr', i2cAddrOptions, hwBusAddr)}
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </section>

          <section class="admin-step-card">
            <div class="admin-step-head">
              <div class="admin-step-head-left">
                <span class="admin-step-badge">3</span>
                <div>
                  <div class="admin-step-title">Dashboard Görünümü &amp; Güvenlik Süresi</div>
                  <div class="admin-step-desc">Varsayılan ayarlar çoğu cihaz için idealdir; yalnızca farklı bir boyut veya gecikme isterseniz değiştirin</div>
                </div>
              </div>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field">
                <label>Kart Boyutu</label>
                ${buildCustomSelectHTML('dev-size', 'size', SIZE_OPTIONS, currentSize)}
              </div>
              <div class="admin-field">
                <label>Sağ Kontrol Stili</label>
                ${buildCustomSelectHTML('dev-right', 'rightControl', RIGHT_CONTROL_OPTIONS, currentRight)}
              </div>
              <div class="admin-field is-full">
                <label>Yanlış Dokunma Güvenlik Süresi</label>
                <div class="segment-group" id="dev-delay-mode-group">
                  <button type="button" class="segment-btn ${delayMode === 'global' ? 'active' : ''}" data-delay-mode="global">Genel (${globalSec} sn)</button>
                  <button type="button" class="segment-btn ${delayMode === 'instant' ? 'active' : ''}" data-delay-mode="instant">Anlık (0 sn)</button>
                  <button type="button" class="segment-btn ${delayMode === 'custom' ? 'active' : ''}" data-delay-mode="custom">Özel Süre</button>
                </div>
                <div id="dev-custom-delay-wrap" class="${delayMode === 'custom' ? '' : 'hidden'}" style="margin-top:8px">
                  <input id="dev-custom-delay" type="number" class="admin-input" min="0.5" max="10" step="0.5" value="${customDelayVal}" placeholder="Örn: 3" />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div class="admin-form-footer">
        <span class="admin-field-hint">Kaydedince dashboard anında güncellenir; ESP32 pini atadıysanız odadan <strong>Karta Gönder</strong> diyebilirsiniz.</span>
        <div class="admin-actions-row">
          <button type="button" class="admin-btn admin-btn-secondary" data-page-back>Vazgeç</button>
          <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>${isEdit ? 'Değişiklikleri Kaydet' : 'Cihazı Ekle'}</span></button>
        </div>
      </div>
    </form>
  `;

  const form = document.getElementById('page-device-form');
  bindIconPickers(form);
  bindCustomSelects(form);
  mainEl.querySelectorAll('[data-page-back]').forEach((b) => b.addEventListener('click', goBack));

  const typeInput = document.getElementById('dev-type');
  const rightInput = document.getElementById('dev-right');
  const rightSelectRoot = form.querySelector('[data-custom-select="dev-right"]');
  const macWrap = document.getElementById('dev-mac-wrap');
  const radarWrap = document.getElementById('dev-radar-wrap');
  const hwWrap = document.getElementById('dev-hw-wrap');
  const syncRightLock = () => {
    const t = typeInput.value;
    const isPowerOnly = t === 'switch' || t === 'wol' || t === 'radar';
    if (isPowerOnly) {
      setCustomSelectValue(rightSelectRoot, 'power', false);
    }
    setCustomSelectDisabled(rightSelectRoot, isPowerOnly);
    macWrap?.classList.toggle('hidden', t !== 'wol');
    radarWrap?.classList.toggle('hidden', t !== 'radar');
    hwWrap?.classList.toggle('hidden', t === 'wol');
  };
  syncRightLock();
  typeInput.addEventListener('change', syncRightLock);

  let selectedHwBound = hwEnabled;
  const hwModeGroup = document.getElementById('dev-hw-mode-group');
  const hwFields = document.getElementById('dev-hw-fields');
  const hwTestBtn = document.getElementById('btn-dev-hw-test');
  const hwDriverInput = document.getElementById('hw-driver');
  const hwGpioWrap = document.getElementById('hw-gpio-wrap');
  const hwI2cChWrap = document.getElementById('hw-i2c-ch-wrap');
  const hwI2cAddrWrap = document.getElementById('hw-i2c-addr-wrap');
  const hwWsModeInput = document.getElementById('hw-ws-mode');
  const hwWsPinWrap = document.getElementById('hw-ws-pin-wrap');

  const syncHwVisibility = () => {
    hwFields?.classList.toggle('hidden', !selectedHwBound);
    hwTestBtn?.classList.toggle('hidden', !selectedHwBound);
    const drv = hwDriverInput?.value || 'gpio';
    hwGpioWrap?.classList.toggle('hidden', drv !== 'gpio');
    hwI2cChWrap?.classList.toggle('hidden', drv === 'gpio');
    hwI2cAddrWrap?.classList.toggle('hidden', drv === 'gpio');
    hwWsPinWrap?.classList.toggle('hidden', (hwWsModeInput?.value || 'none') === 'none');
  };
  syncHwVisibility();

  hwModeGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hw-mode]');
    if (!btn) return;
    selectedHwBound = btn.dataset.hwMode === 'bound';
    hwModeGroup.querySelectorAll('.segment-btn').forEach((b) => b.classList.toggle('active', b === btn));
    syncHwVisibility();
  });
  hwDriverInput?.addEventListener('change', syncHwVisibility);
  hwWsModeInput?.addEventListener('change', syncHwVisibility);

  hwTestBtn?.addEventListener('click', async () => {
    const drv = hwDriverInput?.value || 'gpio';
    try {
      const res = await apiRequest('/api/admin/esp32/test-pin', {
        method: 'POST',
        body: JSON.stringify({
          spaceId,
          driver: drv,
          gpio: drv === 'gpio' ? Number(document.getElementById('hw-gpio')?.value) : null,
          busAddress: drv !== 'gpio' ? document.getElementById('hw-bus-addr')?.value || '0x20' : '',
          channel: drv !== 'gpio' ? Number(document.getElementById('hw-channel')?.value) : null,
          activeLow: document.getElementById('hw-active-low')?.value !== 'false',
          durationMs: 2000,
        }),
      });
      esp32Status = res.esp32;
      showToast(res.message);
    } catch (err) {
      showToast(err.message);
    }
  });

  let selectedDelayMode = delayMode;
  const delayGroup = document.getElementById('dev-delay-mode-group');
  const customWrap = document.getElementById('dev-custom-delay-wrap');
  const customInput = document.getElementById('dev-custom-delay');

  delayGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-delay-mode]');
    if (!btn) return;
    selectedDelayMode = btn.dataset.delayMode;
    delayGroup.querySelectorAll('.segment-btn').forEach((b) => b.classList.toggle('active', b === btn));
    customWrap.classList.toggle('hidden', selectedDelayMode !== 'custom');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    let safetyDelaySec = null;
    if (selectedDelayMode === 'instant') safetyDelaySec = 0;
    else if (selectedDelayMode === 'custom') safetyDelaySec = Number(customInput.value) || 1;

    const typeVal = typeInput.value;
    const isPowerOnly = typeVal === 'switch' || typeVal === 'wol' || typeVal === 'radar';

    let hardware = null;
    if (typeVal !== 'wol' && selectedHwBound) {
      const drv = fd.get('hwDriver') || 'gpio';
      const wsModeVal = fd.get('hwWsMode') || 'none';
      hardware = {
        enabled: true,
        driver: drv,
        gpio: drv === 'gpio' ? Number(fd.get('hwGpio')) : undefined,
        busAddress: drv !== 'gpio' ? fd.get('hwBusAddr') || '0x20' : undefined,
        channel: drv !== 'gpio' ? Number(fd.get('hwChannel')) || 0 : undefined,
        activeLow: fd.get('hwActiveLow') !== 'false',
        bootState: fd.get('hwBootState') || 'off',
        wallSwitch:
          wsModeVal !== 'none'
            ? {
                enabled: true,
                mode: wsModeVal,
                driver: 'gpio',
                gpio: Number(fd.get('hwWsGpio')),
              }
            : { enabled: false },
      };
    } else if (typeVal !== 'wol') {
      hardware = { enabled: false };
    }

    const payload = {
      name: fd.get('name'),
      type: typeVal,
      size: fd.get('size'),
      rightControl: isPowerOnly ? 'power' : rightInput.value,
      icon: fd.get('icon'),
      macAddress: typeVal === 'wol' ? fd.get('macAddress') : undefined,
      sensorMode: typeVal === 'radar' ? fd.get('sensorMode') : undefined,
      holdTimeSec: typeVal === 'radar' ? Number(fd.get('holdTimeSec')) || 60 : undefined,
      safetyDelaySec,
      hardware,
    };

    try {
      const url = isEdit
        ? `/api/admin/spaces/${encodeURIComponent(spaceId)}/devices/${encodeURIComponent(device.id)}`
        : `/api/admin/spaces/${encodeURIComponent(spaceId)}/devices`;
      const res = await apiRequest(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      configState = res.snapshot;
      await refreshEsp32Only(false);
      subView = null;
      activeView = spaceId;
      renderAll();
      showToast(isEdit ? 'Cihaz güncellendi ve dashboard senkronize edildi.' : 'Yeni cihaz eklendi.');
    } catch (err) {
      showToast(err.message);
    }
  });
}

// --- Hızlı Senaryolar Yönetimi ---
function renderScenesView() {
  const scenes = Array.isArray(configState.scenes) ? configState.scenes : [];
  const globalSec = configState.settings?.safetyDelaySec ?? 3;

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#38bdf8">${getIcon('sparkle')}</div>
        <div>
          <h2>Hızlı Senaryolar</h2>
          <p>Sol menüde tek tıkla çalışan çok odalı modlar oluşturun (Ofis Modu, Gece Modu, Dışarı Modu vb.)</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" id="btn-add-scene" class="admin-btn admin-btn-accent">
          <span>+ Yeni Senaryo Ekle</span>
        </button>
      </div>
    </div>

    <div class="admin-guide-bar">
      <span><strong>Nasıl Çalışır?</strong> Senaryolar tek dokunuşla birden fazla odadaki cihazı aynı anda açar veya kapatır. Sağdaki <strong>↑ ↓</strong> oklarıyla sol menüdeki sırasını değiştirebilirsiniz.</span>
    </div>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Kayıtlı Senaryolar (${scenes.length})</div>
          <div class="admin-card-sub">Kaydedilen senaryolar dashboard sol menüsünde odaların altında anında görünür.</div>
        </div>
      </div>

      ${
        scenes.length === 0
          ? `<div class="admin-empty-state">Henüz hızlı senaryo tanımlanmamış. Yukarıdaki "+ Yeni Senaryo Ekle" butonundan ilk senaryonuzu oluşturabilirsiniz.</div>`
          : `<div class="admin-devices-list">
              ${scenes
                .map((sc, idx) => {
                  const accent = sc.accent || '#38bdf8';
                  const actionCount = Array.isArray(sc.actions) ? sc.actions.length : 0;
                  const scopeLabel =
                    sc.scope === 'close-others' ? 'Diğerlerini Kapat' : 'Sadece Seçilenler';
                  let delayTag = `<span class="admin-tag">Genel: ${formatDelayLabel(globalSec)}</span>`;
                  if (sc.safetyDelaySec === 0) {
                    delayTag = `<span class="admin-tag is-delay-instant">Anlık (0 sn)</span>`;
                  } else if (typeof sc.safetyDelaySec === 'number') {
                    delayTag = `<span class="admin-tag is-delay-custom">Özel: ${sc.safetyDelaySec} sn</span>`;
                  }

                  return `
                  <div class="admin-device-row">
                    <div class="admin-device-left">
                      <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(accent)}">
                        ${getIcon(sc.icon || 'sparkle')}
                      </div>
                      <div class="admin-device-meta">
                        <span class="admin-device-name">${escapeHtml(sc.name)}</span>
                        ${
                          sc.description
                            ? `<span class="admin-card-sub" style="margin-top:0">${escapeHtml(sc.description)}</span>`
                            : ''
                        }
                        <div class="admin-device-tags">
                          <span class="admin-tag is-type">${actionCount} Cihaz</span>
                          <span class="admin-tag">${scopeLabel}</span>
                          ${delayTag}
                        </div>
                      </div>
                    </div>
                    <div class="admin-row-actions">
                      <div class="scene-reorder-group">
                        <button type="button" class="scene-reorder-btn" data-move-scene="${escapeHtml(sc.id)}" data-dir="-1" title="Yukarı Taşı" ${idx === 0 ? 'disabled' : ''}>↑</button>
                        <button type="button" class="scene-reorder-btn" data-move-scene="${escapeHtml(sc.id)}" data-dir="1" title="Aşağı Taşı" ${idx === scenes.length - 1 ? 'disabled' : ''}>↓</button>
                      </div>
                      <button type="button" class="admin-icon-action" data-edit-scene="${escapeHtml(sc.id)}">Düzenle</button>
                      <button type="button" class="admin-icon-action is-delete" data-delete-scene="${escapeHtml(sc.id)}">Sil</button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>`
      }
    </section>
  `;

  document.getElementById('btn-add-scene').addEventListener('click', () => {
    subView = { type: 'scene-form', sceneId: null };
    renderAll();
  });

  mainEl.querySelectorAll('[data-edit-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      subView = { type: 'scene-form', sceneId: btn.dataset.editScene };
      renderAll();
    });
  });

  mainEl.querySelectorAll('[data-delete-scene]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sc = scenes.find((s) => s.id === btn.dataset.deleteScene);
      if (!sc) return;
      if (!confirm(`"${sc.name}" senaryosunu silmek istediğinize emin misiniz?`)) return;
      try {
        const res = await apiRequest(`/api/admin/scenes/${encodeURIComponent(sc.id)}`, {
          method: 'DELETE',
        });
        configState = res.snapshot;
        renderAll();
        showToast('Senaryo silindi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-move-scene]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.moveScene;
      const dir = Number(btn.dataset.dir);
      const ids = scenes.map((s) => s.id);
      const i = ids.indexOf(id);
      const target = i + dir;
      if (i === -1 || target < 0 || target >= ids.length) return;
      [ids[i], ids[target]] = [ids[target], ids[i]];
      try {
        const res = await apiRequest('/api/admin/scenes-order', {
          method: 'PUT',
          body: JSON.stringify({ sceneIds: ids }),
        });
        configState = res.snapshot;
        renderAll();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function buildSceneDeviceRowHTML(space, dev, existingAction) {
  const isSelected = Boolean(existingAction);
  const key = `${space.id}::${dev.id}`;
  const targetOn = existingAction ? Boolean(existingAction.on) : true;

  let controlsHTML = '';
  if (dev.type === 'radar') {
    const preset =
      existingAction?.sensorMode === 'auto'
        ? 'auto'
        : existingAction
          ? existingAction.on
            ? 'manual-on'
            : 'manual-off'
          : 'auto';
    controlsHTML = `
      <div class="scene-mini-seg" data-scene-radar-preset>
        <button type="button" class="scene-mini-seg-btn is-auto-opt ${preset === 'auto' ? 'active' : ''}" data-val="auto">Oto</button>
        <button type="button" class="scene-mini-seg-btn is-on-opt ${preset === 'manual-on' ? 'active' : ''}" data-val="manual-on">Açık</button>
        <button type="button" class="scene-mini-seg-btn is-off-opt ${preset === 'manual-off' ? 'active' : ''}" data-val="manual-off">Kapalı</button>
      </div>
    `;
  } else if (dev.type === 'dimmer' || dev.type === 'slider' || dev.type === 'fan') {
    const defaultPct =
      dev.type === 'fan'
        ? existingAction?.pwm ?? dev.pwm ?? dev.lastPwm ?? 55
        : existingAction?.value ?? dev.value ?? dev.lastValue ?? 80;
    const pctVal = Math.max(5, Math.min(100, Number(defaultPct) || 80));
    controlsHTML = `
      <div class="scene-mini-seg" data-scene-onoff>
        <button type="button" class="scene-mini-seg-btn is-on-opt ${targetOn ? 'active' : ''}" data-val="on">Aç</button>
        <button type="button" class="scene-mini-seg-btn is-off-opt ${!targetOn ? 'active' : ''}" data-val="off">Kapa</button>
      </div>
      <div class="scene-range-inline ${targetOn ? '' : 'hidden'}" data-scene-level-wrap>
        <input type="range" min="5" max="100" step="5" value="${pctVal}" data-scene-level />
        <span class="scene-range-val" data-scene-level-val>%${pctVal}</span>
      </div>
    `;
  } else if (dev.type === 'climate') {
    const tempVal = existingAction?.targetTemp ?? dev.targetTemp ?? 23;
    const modeVal = existingAction?.mode || dev.mode || 'cool';
    controlsHTML = `
      <div class="scene-mini-seg" data-scene-onoff>
        <button type="button" class="scene-mini-seg-btn is-on-opt ${targetOn ? 'active' : ''}" data-val="on">Aç</button>
        <button type="button" class="scene-mini-seg-btn is-off-opt ${!targetOn ? 'active' : ''}" data-val="off">Kapa</button>
      </div>
      <div class="scene-range-inline ${targetOn ? '' : 'hidden'}" data-scene-level-wrap>
        <input type="number" class="scene-temp-input" min="${dev.min ?? 16}" max="${dev.max ?? 30}" value="${tempVal}" data-scene-temp />
        <div class="scene-mini-seg" data-scene-climate-mode>
          ${SCENE_CLIMATE_MODES.map(
            (m) => `
            <button type="button" class="scene-mini-seg-btn ${modeVal === m.id ? 'active' : ''}" data-val="${m.id}">${m.label}</button>
          `
          ).join('')}
        </div>
      </div>
    `;
  } else {
    controlsHTML = `
      <div class="scene-mini-seg" data-scene-onoff>
        <button type="button" class="scene-mini-seg-btn is-on-opt ${targetOn ? 'active' : ''}" data-val="on">Aç</button>
        <button type="button" class="scene-mini-seg-btn is-off-opt ${!targetOn ? 'active' : ''}" data-val="off">Kapa</button>
      </div>
    `;
  }

  return `
    <div
      class="scene-device-row ${isSelected ? 'is-selected' : ''}"
      data-scene-device-row="${escapeHtml(key)}"
      data-space-id="${escapeHtml(space.id)}"
      data-device-id="${escapeHtml(dev.id)}"
      data-device-type="${escapeHtml(dev.type)}"
    >
      <div class="scene-device-check-label" data-scene-toggle-row role="checkbox" aria-checked="${isSelected ? 'true' : 'false'}" tabindex="0">
        <span class="scene-device-check-box">${getIcon('check')}</span>
        <span class="scene-device-info-inline">
          ${getIcon(dev.icon)}
          <span class="scene-device-title">${escapeHtml(dev.name)}</span>
          <span class="scene-device-type-mini">${escapeHtml(getDeviceTypeLabel(dev.type))}</span>
        </span>
      </div>
      <div class="scene-device-controls">
        ${controlsHTML}
      </div>
    </div>
  `;
}

function renderSceneFormPage(sceneId) {
  const scenes = Array.isArray(configState.scenes) ? configState.scenes : [];
  const scene = sceneId ? scenes.find((s) => s.id === sceneId) || null : null;
  const isEdit = Boolean(scene);
  const currentAccent = scene?.accent || '#38bdf8';
  const currentIcon = scene?.icon || 'sparkle';
  const currentScope = scene?.scope || 'selected-only';
  const globalSec = configState.settings?.safetyDelaySec ?? 3;

  let delayMode = 'global';
  let customDelayVal = 2;
  if (scene?.safetyDelaySec === 0) {
    delayMode = 'instant';
  } else if (typeof scene?.safetyDelaySec === 'number') {
    delayMode = 'custom';
    customDelayVal = scene.safetyDelaySec;
  }

  const actionMap = new Map();
  for (const act of scene?.actions || []) {
    actionMap.set(`${act.spaceId}::${act.deviceId}`, act);
  }

  const spacesPickerHTML = configState.spaces
    .map((space) => {
      if (!space.devices || space.devices.length === 0) return '';
      const accent = space.theme?.accent || '#38bdf8';
      return `
        <div class="scene-space-group" data-scene-space-group="${escapeHtml(space.id)}" style="--space-accent:${escapeHtml(accent)}">
          <div class="scene-space-head">
            <span class="scene-space-title">
              ${getIcon(space.icon)}
              <span>${escapeHtml(space.name)}</span>
            </span>
            <button type="button" class="scene-space-select-all" data-scene-toggle-space="${escapeHtml(space.id)}">Odayı Seç / Temizle</button>
          </div>
          <div class="scene-space-devices">
            ${space.devices
              .map((dev) => buildSceneDeviceRowHTML(space, dev, actionMap.get(`${space.id}::${dev.id}`)))
              .join('')}
          </div>
        </div>
      `;
    })
    .join('');

  const goBack = () => {
    subView = null;
    activeView = 'scenes';
    renderAll();
  };

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(currentAccent)}">${getIcon(currentIcon)}</div>
        <div>
          <h2>${isEdit ? 'Senaryoyu Düzenle' : 'Yeni Hızlı Senaryo Oluştur'}</h2>
          <p>${isEdit ? escapeHtml(scene.name) : 'Tüm odalardan cihaz seçip hedef değerlerini belirleyin'}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" class="admin-back-btn" data-page-back>
          ${getIcon('chevronLeft')}
          <span>Hızlı Senaryolar</span>
        </button>
      </div>
    </div>

    <form id="page-scene-form" class="admin-split-layout">
      <section class="admin-card admin-split-form-card">
        <div class="admin-step-head">
          <div class="admin-step-head-left">
            <span class="admin-step-badge">1</span>
            <div>
              <div class="admin-step-title">Senaryo Bilgileri &amp; Davranışı</div>
              <div class="admin-step-desc">Ad, renk, ikon ve seçilmeyen cihazların ne yapacağını belirleyin</div>
            </div>
          </div>
        </div>

        <div class="admin-form-grid">
          <div class="admin-field">
            <label for="scene-name">Senaryo Adı</label>
            <input id="scene-name" name="name" type="text" class="admin-input" value="${escapeHtml(scene?.name || '')}" placeholder="Örn: Ofis Modu" required maxlength="36" />
          </div>
          <div class="admin-field">
            <label for="scene-desc">Kısa Açıklama</label>
            <input id="scene-desc" name="description" type="text" class="admin-input" value="${escapeHtml(scene?.description || '')}" placeholder="Örn: Ofis ışıkları ve klima açılır" maxlength="90" />
          </div>

          <div class="admin-field is-full">
            <label>Seçilmeyen Cihaz Davranışı</label>
            ${buildCustomSelectHTML('scene-scope', 'scope', SCENE_SCOPE_OPTIONS, currentScope)}
          </div>

          <div class="admin-field is-full">
            <label>Senaryo Güvenlik Geri Sayımı</label>
            <div class="segment-group" id="scene-delay-mode-group">
              <button type="button" class="segment-btn ${delayMode === 'global' ? 'active' : ''}" data-delay-mode="global">Genel (${globalSec} sn)</button>
              <button type="button" class="segment-btn ${delayMode === 'instant' ? 'active' : ''}" data-delay-mode="instant">Anlık (0 sn)</button>
              <button type="button" class="segment-btn ${delayMode === 'custom' ? 'active' : ''}" data-delay-mode="custom">Özel Süre</button>
            </div>
            <div id="scene-custom-delay-wrap" class="${delayMode === 'custom' ? '' : 'hidden'}" style="margin-top:8px">
              <input id="scene-custom-delay" type="number" class="admin-input" min="0.5" max="5" step="0.5" value="${customDelayVal}" placeholder="Örn: 2" />
            </div>
          </div>

          <div class="admin-field is-full">
            <label>Senaryo Renk Tonu</label>
            <div class="color-picker-row">
              ${ACCENT_PRESETS.map(
                (hex) => `
                <button type="button" class="color-swatch ${hex.toLowerCase() === currentAccent.toLowerCase() ? 'active' : ''}" data-color-swatch="${hex}" style="background:${hex}"></button>
              `
              ).join('')}
              <input type="color" name="accent" class="color-native-input" data-color-native value="${escapeHtml(currentAccent)}" />
            </div>
          </div>

          <div class="admin-field is-full">
            <label>Senaryo İkonu</label>
            ${buildIconPickerHTML('icon', currentIcon)}
          </div>

          <div class="admin-field is-full">
            <div class="admin-actions-row">
              <button type="button" class="admin-btn admin-btn-secondary" data-page-back>Vazgeç</button>
              <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>${isEdit ? 'Senaryoyu Kaydet' : 'Senaryoyu Oluştur'}</span></button>
            </div>
          </div>
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-step-head">
          <div class="admin-step-head-left">
            <span class="admin-step-badge">2</span>
            <div>
              <div class="admin-step-title">Etkilenecek Cihazları &amp; Hedefleri Seçin</div>
              <div class="admin-step-desc">Satıra tıklayarak cihazı dahil edin, sağdan Aç/Kapa veya %/°C değerini ayarlayın</div>
            </div>
          </div>
          <span class="scene-picker-count" id="scene-selected-count">Seçili: ${actionMap.size} cihaz</span>
        </div>

        <div class="scene-device-picker" id="scene-device-picker">
          ${spacesPickerHTML}
        </div>
      </section>
    </form>
  `;

  const form = document.getElementById('page-scene-form');
  bindIconPickers(form);
  bindColorPickers(form);
  bindCustomSelects(form);
  mainEl.querySelectorAll('[data-page-back]').forEach((b) => b.addEventListener('click', goBack));

  const pickerEl = document.getElementById('scene-device-picker');
  const countBadge = document.getElementById('scene-selected-count');

  function updateSelectedCount() {
    const n = pickerEl.querySelectorAll('.scene-device-row.is-selected').length;
    countBadge.textContent = `Seçili: ${n} cihaz`;
  }

  pickerEl.addEventListener('click', (e) => {
    const spaceToggleBtn = e.target.closest('[data-scene-toggle-space]');
    if (spaceToggleBtn) {
      const group = spaceToggleBtn.closest('[data-scene-space-group]');
      const rows = [...group.querySelectorAll('.scene-device-row')];
      const allSelected = rows.every((r) => r.classList.contains('is-selected'));
      rows.forEach((r) => {
        r.classList.toggle('is-selected', !allSelected);
        r.querySelector('[data-scene-toggle-row]')?.setAttribute('aria-checked', !allSelected ? 'true' : 'false');
      });
      updateSelectedCount();
      return;
    }

    const segBtn = e.target.closest('.scene-mini-seg-btn');
    if (segBtn) {
      const segGroup = segBtn.closest('.scene-mini-seg');
      segGroup.querySelectorAll('.scene-mini-seg-btn').forEach((b) => b.classList.toggle('active', b === segBtn));
      if (segGroup.hasAttribute('data-scene-onoff')) {
        const row = segBtn.closest('.scene-device-row');
        const levelWrap = row?.querySelector('[data-scene-level-wrap]');
        if (levelWrap) {
          levelWrap.classList.toggle('hidden', segBtn.dataset.val !== 'on');
        }
      }
      return;
    }

    if (e.target.closest('.scene-device-controls')) {
      return;
    }

    const row = e.target.closest('.scene-device-row');
    if (row) {
      const next = !row.classList.contains('is-selected');
      row.classList.toggle('is-selected', next);
      row.querySelector('[data-scene-toggle-row]')?.setAttribute('aria-checked', next ? 'true' : 'false');
      updateSelectedCount();
    }
  });

  pickerEl.addEventListener('input', (e) => {
    const range = e.target.closest('[data-scene-level]');
    if (range) {
      const valEl = range.closest('.scene-range-inline')?.querySelector('[data-scene-level-val]');
      if (valEl) valEl.textContent = `%${range.value}`;
    }
  });

  let selectedDelayMode = delayMode;
  const delayGroup = document.getElementById('scene-delay-mode-group');
  const customWrap = document.getElementById('scene-custom-delay-wrap');
  const customInput = document.getElementById('scene-custom-delay');

  delayGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-delay-mode]');
    if (!btn) return;
    selectedDelayMode = btn.dataset.delayMode;
    delayGroup.querySelectorAll('.segment-btn').forEach((b) => b.classList.toggle('active', b === btn));
    customWrap.classList.toggle('hidden', selectedDelayMode !== 'custom');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    let safetyDelaySec = null;
    if (selectedDelayMode === 'instant') safetyDelaySec = 0;
    else if (selectedDelayMode === 'custom') safetyDelaySec = Number(customInput.value) || 1;

    const actions = [...pickerEl.querySelectorAll('.scene-device-row.is-selected')].map((row) => {
      const spaceId = row.dataset.spaceId;
      const deviceId = row.dataset.deviceId;
      const devType = row.dataset.deviceType;

      if (devType === 'radar') {
        const preset = row.querySelector('[data-scene-radar-preset] .active')?.dataset.val || 'auto';
        if (preset === 'auto') {
          return { spaceId, deviceId, on: false, sensorMode: 'auto' };
        }
        return { spaceId, deviceId, on: preset === 'manual-on', sensorMode: 'manual' };
      }

      const isOn = (row.querySelector('[data-scene-onoff] .active')?.dataset.val || 'on') === 'on';
      const entry = { spaceId, deviceId, on: isOn };

      if (isOn && (devType === 'dimmer' || devType === 'slider')) {
        entry.value = Number(row.querySelector('[data-scene-level]')?.value) || 80;
      } else if (isOn && devType === 'fan') {
        entry.pwm = Number(row.querySelector('[data-scene-level]')?.value) || 55;
      } else if (isOn && devType === 'climate') {
        entry.targetTemp = Number(row.querySelector('[data-scene-temp]')?.value) || 23;
        entry.mode = row.querySelector('[data-scene-climate-mode] .active')?.dataset.val || 'cool';
      }
      return entry;
    });

    const payload = {
      name: fd.get('name'),
      description: fd.get('description'),
      icon: fd.get('icon'),
      accent: fd.get('accent'),
      scope: fd.get('scope'),
      safetyDelaySec,
      actions,
    };

    try {
      const url = isEdit
        ? `/api/admin/scenes/${encodeURIComponent(scene.id)}`
        : '/api/admin/scenes';
      const res = await apiRequest(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      configState = res.snapshot;
      subView = null;
      activeView = 'scenes';
      renderAll();
      showToast(isEdit ? 'Senaryo güncellendi ve dashboard senkronize edildi.' : 'Yeni hızlı senaryo oluşturuldu.');
    } catch (err) {
      showToast(err.message);
    }
  });
}

// --- Güvenlik Kameraları Yönetimi ---
function renderCamerasView() {
  const cameras = Array.isArray(configState.cameras) ? configState.cameras : [];
  const activeCount = cameras.filter((c) => c.enabled !== false).length;

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#fb7185">${getIcon('camera')}</div>
        <div>
          <h2>Güvenlik Kameraları</h2>
          <p>Yerel ağdaki 2 lensli ve tek lensli Wi-Fi kameraların adlarını, ağ bilgilerini, lenslerini ve yeteneklerini yönetin</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" id="btn-add-camera" class="admin-btn admin-btn-accent">
          <span>+ Yeni Kamera Ekle</span>
        </button>
      </div>
    </div>

    <div class="admin-guide-bar">
      <span><strong>Canlı Senkronizasyon &amp; Gizlilik:</strong> Yapılan ekleme, düzenleme, gizleme ve <strong>↑ ↓</strong> sıralama değişiklikleri dashboard'daki <strong>Kameralar</strong> sayfasına anında yansır. Kamera kullanıcı adı, şifre ve RTSP akış yolları yalnızca sunucuda saklanır; tarayıcıya yayınlanmaz.</span>
    </div>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Kayıtlı Kameralar (${activeCount} Aktif / ${cameras.length} Toplam)</div>
          <div class="admin-card-sub">Pasif yapılan kameralar dashboard ekranından gizlenir, ayarları korunur.</div>
        </div>
      </div>

      ${
        cameras.length === 0
          ? `<div class="admin-empty-state">Henüz güvenlik kamerası eklenmemiş. Sağ üstteki "+ Yeni Kamera Ekle" butonundan ilk kameranızı oluşturabilirsiniz.</div>`
          : `<div class="admin-devices-list">
              ${cameras
                .map((cam, idx) => {
                  const accent = cam.accent || '#fb7185';
                  const isEnabled = cam.enabled !== false;
                  const streamMode = cam.streamMode || 'placeholder';
                  const isLiveMode = streamMode === 'tas-tech-dual' || streamMode === 'custom-rtsp';
                  const streamBadgeLabel =
                    streamMode === 'tas-tech-dual'
                      ? 'Canlı • TAS-Tech'
                      : streamMode === 'custom-rtsp'
                        ? 'Canlı • Özel RTSP'
                        : 'Temsili';
                  const lensLabel = cam.lensMode === 'single' ? 'Tek Lens' : '2 Lens (Sabit + PTZ)';
                  const hostInfo = cam.ip ? `${cam.ip}:${cam.port || 554}` : 'IP Tanımlanmadı';
                  const caps = cam.capabilities || {};
                  const capTags = [
                    caps.ptz ? '<span class="admin-tag">PTZ</span>' : '',
                    caps.audio ? '<span class="admin-tag">Ses</span>' : '',
                    caps.nightVision ? '<span class="admin-tag">Gece Görüşü</span>' : '',
                    caps.motion ? '<span class="admin-tag">Hareket</span>' : '',
                  ]
                    .filter(Boolean)
                    .join('');

                  return `
                  <div class="admin-device-row ${isEnabled ? '' : 'is-camera-disabled'}">
                    <div class="admin-device-left">
                      <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(accent)}">
                        ${getIcon('camera')}
                      </div>
                      <div class="admin-device-meta">
                        <span class="admin-device-name">${escapeHtml(cam.name)}</span>
                        <span class="admin-card-sub" style="margin-top:0">
                          ${cam.location ? `${escapeHtml(cam.location)} • ` : ''}${escapeHtml(hostInfo)}
                        </span>
                        <div class="admin-device-tags">
                          <span class="admin-tag ${isEnabled ? 'is-cam-enabled' : 'is-cam-disabled'}">${isEnabled ? 'Aktif' : 'Gizli'}</span>
                          <span class="admin-tag ${isLiveMode ? 'is-cam-enabled' : ''}">${streamBadgeLabel}</span>
                          <span class="admin-tag is-type">${lensLabel}</span>
                          ${capTags}
                          ${cam.hasPassword ? '<span class="admin-tag is-cam-secret">Şifre Kayıtlı</span>' : ''}
                        </div>
                      </div>
                    </div>
                    <div class="admin-row-actions">
                      <div class="scene-reorder-group">
                        <button type="button" class="scene-reorder-btn" data-move-camera="${escapeHtml(cam.id)}" data-dir="-1" title="Yukarı Taşı" ${idx === 0 ? 'disabled' : ''}>↑</button>
                        <button type="button" class="scene-reorder-btn" data-move-camera="${escapeHtml(cam.id)}" data-dir="1" title="Aşağı Taşı" ${idx === cameras.length - 1 ? 'disabled' : ''}>↓</button>
                      </div>
                      <button type="button" class="admin-icon-action" data-toggle-camera="${escapeHtml(cam.id)}">${isEnabled ? 'Gizle' : 'Göster'}</button>
                      <button type="button" class="admin-icon-action" data-edit-camera="${escapeHtml(cam.id)}">Düzenle</button>
                      <button type="button" class="admin-icon-action is-delete" data-delete-camera="${escapeHtml(cam.id)}">Sil</button>
                    </div>
                  </div>
                `;
                })
                .join('')}
            </div>`
      }
    </section>
  `;

  document.getElementById('btn-add-camera').addEventListener('click', () => {
    subView = { type: 'camera-form', cameraId: null };
    renderAll();
  });

  mainEl.querySelectorAll('[data-edit-camera]').forEach((btn) => {
    btn.addEventListener('click', () => {
      subView = { type: 'camera-form', cameraId: btn.dataset.editCamera };
      renderAll();
    });
  });

  mainEl.querySelectorAll('[data-toggle-camera]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const cam = cameras.find((c) => c.id === btn.dataset.toggleCamera);
      if (!cam) return;
      try {
        const res = await apiRequest(`/api/admin/cameras/${encodeURIComponent(cam.id)}`, {
          method: 'PUT',
          body: JSON.stringify({ enabled: cam.enabled === false }),
        });
        configState = res.snapshot;
        renderAll();
        showToast(cam.enabled === false ? `"${cam.name}" dashboard'da görünür yapıldı.` : `"${cam.name}" dashboard'dan gizlendi.`);
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-delete-camera]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const cam = cameras.find((c) => c.id === btn.dataset.deleteCamera);
      if (!cam) return;
      if (!confirm(`"${cam.name}" kamerasını silmek istediğinize emin misiniz?`)) return;
      try {
        const res = await apiRequest(`/api/admin/cameras/${encodeURIComponent(cam.id)}`, {
          method: 'DELETE',
        });
        configState = res.snapshot;
        renderAll();
        showToast('Kamera silindi ve dashboard güncellendi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  mainEl.querySelectorAll('[data-move-camera]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.moveCamera;
      const dir = Number(btn.dataset.dir);
      const ids = cameras.map((c) => c.id);
      const i = ids.indexOf(id);
      const target = i + dir;
      if (i === -1 || target < 0 || target >= ids.length) return;
      [ids[i], ids[target]] = [ids[target], ids[i]];
      try {
        const res = await apiRequest('/api/admin/cameras-order', {
          method: 'PUT',
          body: JSON.stringify({ cameraIds: ids }),
        });
        configState = res.snapshot;
        renderAll();
        showToast('Kamera sıralaması güncellendi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function renderCameraFormPage(cameraId) {
  const cameras = Array.isArray(configState.cameras) ? configState.cameras : [];
  const cam = cameraId ? cameras.find((c) => c.id === cameraId) || null : null;
  const isEdit = Boolean(cam);
  const currentAccent = cam?.accent || '#fb7185';
  const currentLensMode = cam?.lensMode === 'single' ? 'single' : 'dual';
  const currentStreamMode = cam?.streamMode || 'tas-tech-dual';
  const isEnabled = cam ? cam.enabled !== false : true;
  const caps = {
    ptz: cam?.capabilities?.ptz ?? true,
    audio: cam?.capabilities?.audio ?? true,
    nightVision: cam?.capabilities?.nightVision ?? true,
    motion: cam?.capabilities?.motion ?? true,
  };

  const fixedLens =
    cam?.lenses?.find((l) => l.role === 'fixed') ||
    cam?.lenses?.[0] || {
      label: 'Sabit Lens',
      channel: 'Kanal 1 • 2.8mm',
      res: '1280×720',
      streamUrl: '',
    };
  const ptzLens =
    cam?.lenses?.find((l) => l.role === 'ptz') ||
    cam?.lenses?.[1] || {
      label: 'PTZ Lens',
      channel: 'Kanal 2 • 360°',
      res: '1280×720',
      streamUrl: '',
    };

  const goBack = () => {
    subView = null;
    activeView = 'cameras';
    renderAll();
  };

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(currentAccent)}">${getIcon('camera')}</div>
        <div>
          <h2>${isEdit ? 'Kamerayı Düzenle' : 'Yeni Kamera Ekle'}</h2>
          <p>${isEdit ? escapeHtml(cam.name) : 'Ağdaki yeni Wi-Fi kamera için isim, ağ, lens ve yetenek bilgilerini tanımlayın'}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" class="admin-back-btn" data-page-back>
          ${getIcon('chevronLeft')}
          <span>Güvenlik Kameraları</span>
        </button>
      </div>
    </div>

    <form id="page-camera-form" class="admin-split-layout" autocomplete="off">
      <section class="admin-card admin-split-form-card">
        <div class="admin-step-head">
          <div class="admin-step-head-left">
            <span class="admin-step-badge">1</span>
            <div>
              <div class="admin-step-title">Kamera Kimliği &amp; Ağ Erişimi</div>
              <div class="admin-step-desc">İsim, konum, yerel IP/port ve sunucu taraflı erişim bilgileri</div>
            </div>
          </div>
        </div>

        <div class="admin-form-grid">
          <div class="admin-field">
            <label for="cam-name">Kamera Adı</label>
            <input id="cam-name" name="name" type="text" class="admin-input" value="${escapeHtml(cam?.name || '')}" placeholder="Örn: Kamera 01 • Ön Giriş" required maxlength="64" />
          </div>
          <div class="admin-field">
            <label for="cam-location">Konum / Bölge</label>
            <input id="cam-location" name="location" type="text" class="admin-input" value="${escapeHtml(cam?.location || '')}" placeholder="Örn: Ön Cephe &amp; Giriş Kapısı" maxlength="72" />
          </div>

          <div class="admin-field is-full">
            <label>Bağlantı &amp; Akış Modu</label>
            ${buildCustomSelectHTML('cam-stream-mode', 'streamMode', CAMERA_STREAM_MODES, currentStreamMode)}
          </div>

          <div class="admin-field">
            <label for="cam-ip">IP / Host Adresi (LAN)</label>
            <input id="cam-ip" name="ip" type="text" class="admin-input" value="${escapeHtml(cam?.ip || '')}" placeholder="192.168.1.100" maxlength="120" />
          </div>
          <div class="admin-field">
            <label for="cam-port">RTSP / Yayın Portu</label>
            <input id="cam-port" name="port" type="number" class="admin-input" min="1" max="65535" step="1" value="${cam?.port || 554}" />
          </div>

          <div class="admin-field">
            <label for="cam-user">Kullanıcı Adı (Opsiyonel)</label>
            <input id="cam-user" name="username" type="text" class="admin-input" value="${escapeHtml(cam?.username || '')}" placeholder="admin" maxlength="64" autocomplete="off" />
          </div>
          <div class="admin-field">
            <label for="cam-pass">Şifre (Yalnızca Sunucuda Saklanır)</label>
            <input
              id="cam-pass"
              name="password"
              type="password"
              class="admin-input"
              value=""
              placeholder="${cam?.hasPassword ? 'Kayıtlı şifre korunur (değiştirmek için yazın)' : 'Opsiyonel erişim şifresi'}"
              maxlength="128"
              autocomplete="new-password"
            />
            ${
              cam?.hasPassword
                ? `<label class="cam-pass-clear-row"><input type="checkbox" id="cam-clear-pass" /><span>Kayıtlı şifreyi temizle</span></label>`
                : ''
            }
          </div>

          <div class="admin-field">
            <label>Dashboard Görünürlüğü</label>
            <div class="segment-group" id="cam-enabled-group">
              <button type="button" class="segment-btn ${isEnabled ? 'active' : ''}" data-cam-enabled="true">Aktif (Göster)</button>
              <button type="button" class="segment-btn ${!isEnabled ? 'active' : ''}" data-cam-enabled="false">Pasif (Gizle)</button>
            </div>
          </div>
          <div class="admin-field">
            <label>Lens Yapısı</label>
            <div class="segment-group" id="cam-lens-mode-group">
              <button type="button" class="segment-btn ${currentLensMode === 'dual' ? 'active' : ''}" data-cam-lens-mode="dual">2 Lens (Sabit + PTZ)</button>
              <button type="button" class="segment-btn ${currentLensMode === 'single' ? 'active' : ''}" data-cam-lens-mode="single">Tek Lens</button>
            </div>
          </div>

          <div class="admin-field is-full">
            <label>Kamera Vurgu Rengi</label>
            <div class="color-picker-row">
              ${ACCENT_PRESETS.map(
                (hex) => `
                <button type="button" class="color-swatch ${hex.toLowerCase() === currentAccent.toLowerCase() ? 'active' : ''}" data-color-swatch="${hex}" style="background:${hex}"></button>
              `
              ).join('')}
              <input type="color" name="accent" class="color-native-input" data-color-native value="${escapeHtml(currentAccent)}" />
            </div>
          </div>

          <div class="admin-field is-full">
            <div class="admin-actions-row">
              <button type="button" class="admin-btn admin-btn-secondary" data-page-back>Vazgeç</button>
              <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>${isEdit ? 'Kamerayı Kaydet' : 'Kamerayı Oluştur'}</span></button>
            </div>
          </div>
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-step-head">
          <div class="admin-step-head-left">
            <span class="admin-step-badge">2</span>
            <div>
              <div class="admin-step-title">Yetenekler &amp; Lens Ayarları</div>
              <div class="admin-step-desc">Kamera kartında gösterilecek özellik rozetlerini ve her lensin kanal/akış yolunu belirleyin</div>
            </div>
          </div>
        </div>

        <div class="admin-form-grid">
          <div class="admin-field is-full">
            <label>Kamera Yetenekleri</label>
            <div class="cam-cap-grid" id="cam-caps-grid">
              <button type="button" class="cam-cap-chip ${caps.ptz ? 'is-active' : ''}" data-cam-cap="ptz">
                <span class="cam-cap-chip-left">${getIcon('eye')}<span>PTZ Kontrol</span></span>
                <span class="cam-cap-state">${caps.ptz ? 'Açık' : 'Kapalı'}</span>
              </button>
              <button type="button" class="cam-cap-chip ${caps.audio ? 'is-active' : ''}" data-cam-cap="audio">
                <span class="cam-cap-chip-left">${getIcon('speaker')}<span>Ses / Mikrofon</span></span>
                <span class="cam-cap-state">${caps.audio ? 'Açık' : 'Kapalı'}</span>
              </button>
              <button type="button" class="cam-cap-chip ${caps.nightVision ? 'is-active' : ''}" data-cam-cap="nightVision">
                <span class="cam-cap-chip-left">${getIcon('moon')}<span>Gece Görüşü (IR)</span></span>
                <span class="cam-cap-state">${caps.nightVision ? 'Açık' : 'Kapalı'}</span>
              </button>
              <button type="button" class="cam-cap-chip ${caps.motion ? 'is-active' : ''}" data-cam-cap="motion">
                <span class="cam-cap-chip-left">${getIcon('radar')}<span>Hareket Algılama</span></span>
                <span class="cam-cap-state">${caps.motion ? 'Açık' : 'Kapalı'}</span>
              </button>
            </div>
          </div>

          <div class="admin-field is-full">
            <div class="cam-lens-box">
              <div class="cam-lens-box-head">
                <span class="cam-lens-box-title">Lens 1 — Birincil / Sabit Lens</span>
                <span class="cam-lens-box-badge is-fixed">Sabit</span>
              </div>
              <div class="admin-form-grid">
                <div class="admin-field">
                  <label for="lens-fixed-label">Lens Adı</label>
                  <input id="lens-fixed-label" type="text" class="admin-input" value="${escapeHtml(fixedLens.label)}" placeholder="Sabit Lens" maxlength="40" />
                </div>
                <div class="admin-field">
                  <label for="lens-fixed-channel">Kanal / Açıklama</label>
                  <input id="lens-fixed-channel" type="text" class="admin-input" value="${escapeHtml(fixedLens.channel)}" placeholder="Kanal 1 • 2.8mm" maxlength="48" />
                </div>
                <div class="admin-field">
                  <label for="lens-fixed-res">Çözünürlük Etiketi</label>
                  <input id="lens-fixed-res" type="text" class="admin-input" value="${escapeHtml(fixedLens.res)}" placeholder="1280×720" maxlength="32" />
                </div>
                <div class="admin-field">
                  <label for="lens-fixed-url">Akış / RTSP Yolu (Opsiyonel)</label>
                  <input id="lens-fixed-url" type="text" class="admin-input" value="${escapeHtml(fixedLens.streamUrl || '')}" placeholder="rtsp://.../stream1" maxlength="260" />
                </div>
              </div>
            </div>
          </div>

          <div class="admin-field is-full ${currentLensMode === 'dual' ? '' : 'hidden'}" id="cam-lens-ptz-wrap">
            <div class="cam-lens-box">
              <div class="cam-lens-box-head">
                <span class="cam-lens-box-title">Lens 2 — İkincil / PTZ Lens</span>
                <span class="cam-lens-box-badge">PTZ</span>
              </div>
              <div class="admin-form-grid">
                <div class="admin-field">
                  <label for="lens-ptz-label">Lens Adı</label>
                  <input id="lens-ptz-label" type="text" class="admin-input" value="${escapeHtml(ptzLens.label)}" placeholder="PTZ Lens" maxlength="40" />
                </div>
                <div class="admin-field">
                  <label for="lens-ptz-channel">Kanal / Açıklama</label>
                  <input id="lens-ptz-channel" type="text" class="admin-input" value="${escapeHtml(ptzLens.channel)}" placeholder="Kanal 2 • 360°" maxlength="48" />
                </div>
                <div class="admin-field">
                  <label for="lens-ptz-res">Çözünürlük Etiketi</label>
                  <input id="lens-ptz-res" type="text" class="admin-input" value="${escapeHtml(ptzLens.res)}" placeholder="1280×720" maxlength="32" />
                </div>
                <div class="admin-field">
                  <label for="lens-ptz-url">Akış / RTSP Yolu (Opsiyonel)</label>
                  <input id="lens-ptz-url" type="text" class="admin-input" value="${escapeHtml(ptzLens.streamUrl || '')}" placeholder="rtsp://.../stream2" maxlength="260" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </form>
  `;

  const form = document.getElementById('page-camera-form');
  bindColorPickers(form);
  bindCustomSelects(form);
  mainEl.querySelectorAll('[data-page-back]').forEach((b) => b.addEventListener('click', goBack));

  let selectedEnabled = isEnabled;
  let selectedLensMode = currentLensMode;
  const selectedCaps = { ...caps };

  const ptzWrapEl = document.getElementById('cam-lens-ptz-wrap');

  document.getElementById('cam-enabled-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cam-enabled]');
    if (!btn) return;
    selectedEnabled = btn.dataset.camEnabled === 'true';
    document.querySelectorAll('#cam-enabled-group .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
  });

  document.getElementById('cam-lens-mode-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cam-lens-mode]');
    if (!btn) return;
    selectedLensMode = btn.dataset.camLensMode === 'single' ? 'single' : 'dual';
    document.querySelectorAll('#cam-lens-mode-group .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    ptzWrapEl?.classList.toggle('hidden', selectedLensMode !== 'dual');
  });

  document.getElementById('cam-caps-grid')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cam-cap]');
    if (!chip) return;
    const key = chip.dataset.camCap;
    selectedCaps[key] = !selectedCaps[key];
    chip.classList.toggle('is-active', selectedCaps[key]);
    const stateEl = chip.querySelector('.cam-cap-state');
    if (stateEl) stateEl.textContent = selectedCaps[key] ? 'Açık' : 'Kapalı';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('cam-name').value.trim();
    if (!name) {
      showToast('Kamera adı zorunludur.');
      return;
    }

    const lenses = [
      {
        id: fixedLens.id || undefined,
        role: 'fixed',
        label: document.getElementById('lens-fixed-label').value.trim() || 'Sabit Lens',
        channel: document.getElementById('lens-fixed-channel').value.trim() || 'Kanal 1 • 2.8mm',
        res: document.getElementById('lens-fixed-res').value.trim() || '1280×720',
        streamUrl: document.getElementById('lens-fixed-url').value.trim(),
      },
    ];

    if (selectedLensMode === 'dual') {
      lenses.push({
        id: ptzLens.id || undefined,
        role: 'ptz',
        label: document.getElementById('lens-ptz-label').value.trim() || 'PTZ Lens',
        channel: document.getElementById('lens-ptz-channel').value.trim() || 'Kanal 2 • 360°',
        res: document.getElementById('lens-ptz-res').value.trim() || '1280×720',
        streamUrl: document.getElementById('lens-ptz-url').value.trim(),
      });
    }

    const payload = {
      name,
      location: document.getElementById('cam-location').value.trim(),
      ip: document.getElementById('cam-ip').value.trim(),
      port: Number(document.getElementById('cam-port').value) || 554,
      username: document.getElementById('cam-user').value.trim(),
      password: document.getElementById('cam-pass').value,
      clearPassword: Boolean(document.getElementById('cam-clear-pass')?.checked),
      enabled: selectedEnabled,
      streamMode: form.querySelector('input[name="streamMode"]')?.value || 'placeholder',
      lensMode: selectedLensMode,
      accent: form.querySelector('[data-color-native]')?.value || '#fb7185',
      capabilities: selectedCaps,
      lenses,
    };

    try {
      const url = isEdit ? `/api/admin/cameras/${encodeURIComponent(cam.id)}` : '/api/admin/cameras';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await apiRequest(url, {
        method,
        body: JSON.stringify(payload),
      });
      configState = res.snapshot;
      subView = null;
      activeView = 'cameras';
      renderAll();
      showToast(isEdit ? 'Kamera güncellendi ve dashboard senkronize edildi.' : 'Yeni kamera eklendi.');
    } catch (err) {
      showToast(err.message);
    }
  });
}

// --- Stream Deck Yönetimi (PC & Uygulama Tuşları) ---
function copyTextToClipboard(text, okMsg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(okMsg),
      () => showToast('Kopyalama izni alınamadı; metni seçip Ctrl+C ile kopyalayabilirsiniz.')
    );
  } else {
    showToast('Metni seçip Ctrl+C ile kopyalayabilirsiniz.');
  }
}

function getDeckActionLabel(actionType) {
  return DECK_ACTION_TYPES.find((a) => a.id === actionType)?.label.split(' (')[0] || actionType;
}

function getDeckTargetSummary(key, allKeys = []) {
  if (key.actionType === 'lock_screen') return 'Win + L Ekran Kilidi';
  if (key.actionType === 'clock') return 'Canlı Tarih & Saat Widgetı (2 Sütun)';
  if (key.actionType === 'folder') {
    const count = Array.isArray(key.children) ? key.children.length : 0;
    return `Klasör • ${count} alt tuş${key.autoReturn ? ' • Oto Dönüş' : ''}`;
  }
  if (key.actionType === 'text_snippet') {
    const t = String(key.target || '').replace(/\s+/g, ' ').trim();
    return t ? `Metin: "${t.slice(0, 44)}${t.length > 44 ? '…' : ''}"` : 'Metin boş';
  }
  if (key.actionType === 'iot_scene') {
    const sc = (configState?.scenes || []).find((s) => s.id === key.target);
    return sc ? `IoT Senaryo: ${sc.name}` : `IoT Senaryo (${key.target || '—'})`;
  }
  if (key.actionType === 'iot_device') {
    const sp = (configState?.spaces || []).find((s) => s.id === key.iotSpaceId);
    const dev = sp?.devices?.find((d) => d.id === key.iotDeviceId);
    const act = key.iotAction === 'on' ? 'Aç' : key.iotAction === 'off' ? 'Kapa' : 'Aç/Kapa';
    return dev ? `IoT: ${sp.name} / ${dev.name} (${act})` : 'IoT Cihaz seçilmedi';
  }
  if (key.actionType === 'iot_space') {
    const sp = (configState?.spaces || []).find((s) => s.id === key.iotSpaceId);
    const act = key.iotAction === 'on' ? 'Tümünü Aç' : key.iotAction === 'off' ? 'Tümünü Kapa' : 'Tersle';
    return sp ? `IoT Oda: ${sp.name} (${act})` : 'IoT Oda seçilmedi';
  }
  if (key.actionType === 'macro') {
    const steps = Array.isArray(key.macroSteps) ? key.macroSteps : [];
    return steps.length > 0 ? `Gelişmiş Makro • ${steps.length} adım` : 'Makro adımı eklenmedi';
  }
  if (key.actionType === 'system_control') {
    return DECK_SYSTEM_CONTROLS.find((c) => c.id === key.target)?.label || key.target;
  }
  if (key.actionType === 'hotkey') {
    const raw = String(key.target || '');
    if (raw.toLowerCase().startsWith('text:')) {
      return `Metin: "${raw.slice(5, 42)}"`;
    }
    return `Kısayol: ${raw || '—'}`;
  }
  if (key.actionType === 'media_key') {
    return DECK_MEDIA_KEYS.find((m) => m.id === key.target)?.label || key.target;
  }
  if (key.actionType === 'multi_launch') {
    const names = (key.multiTargets || [])
      .map((id) => allKeys.find((k) => k.id === id)?.title)
      .filter(Boolean);
    return names.length > 0 ? `Çoklu: ${names.join(' + ')}` : 'Hedef tuş seçilmedi';
  }
  return key.target || 'Hedef tanımlanmadı';
}

function openDeckAgentInfoModal(pc, safePcFileId) {
  document.getElementById('deck-agent-info-modal-backdrop')?.remove();

  const appDir = `%APPDATA%\\TEKFIKIR-IOT`;
  const scriptPath = `${appDir}\\tfr-deck-agent-${safePcFileId}.ps1`;
  const logPath = `${appDir}\\agent-${safePcFileId}.log`;
  const startupVbsPath = `%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\TEKFIKIR-Deck-${safePcFileId}.vbs`;
  const wsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  const targetWsUrl = `${wsProto}://${window.location.host}/ws/agent`;

  const backdrop = document.createElement('div');
  backdrop.id = 'deck-agent-info-modal-backdrop';
  backdrop.className = 'admin-modal-backdrop';
  backdrop.innerHTML = `
    <div class="admin-modal is-wide" role="dialog" aria-modal="true" aria-labelledby="deck-info-modal-title">
      <div class="deck-info-modal-head">
        <div class="deck-info-modal-title-wrap">
          <div class="deck-info-modal-icon">${getIcon('info')}</div>
          <div>
            <div class="deck-info-modal-title" id="deck-info-modal-title">Windows PC Ajanı Nasıl Çalışır?</div>
            <div class="deck-info-modal-sub">${escapeHtml(pc?.name || 'Bilgisayar')} • Arka plan çalışma yapısı, başlangıç dosyaları ve bakım rehberi</div>
          </div>
        </div>
        <button type="button" class="deck-info-modal-close" data-close-info-modal aria-label="Kapat" title="Kapat">
          ${getIcon('x')}
        </button>
      </div>

      <div class="deck-info-sections">
        <div class="deck-info-block">
          <div class="deck-info-block-title">1. Arka Planda Çalışma &amp; Bağlantı</div>
          <ul class="deck-info-list">
            <li><strong>Tamamen Sessiz Arka Plan:</strong> Kurulum tamamlandığında ajan <code>wscript.exe</code> üzerinden gizli (<code>-WindowStyle Hidden</code>) PowerShell işlemi olarak çalışır. Görev çubuğunda veya ekranda pencere bırakmaz.</li>
            <li><strong>Görev Yöneticisi:</strong> Task Manager içinde <strong>Windows PowerShell</strong> altında hafif bir arka plan işlemi olarak görünür. Ek yazılım, Node.js veya yönetici (UAC) izni gerektirmez.</li>
            <li><strong>Giden WebSocket Bağlantısı:</strong> Ajan bilgisayardan doğrudan <code>${escapeHtml(targetWsUrl)}</code> adresine bağlanır. Modemden port açma veya güvenlik duvarı ayarı gerekmez; bağlantı koparsa otomatik yeniden bağlanır.</li>
          </ul>
        </div>

        <div class="deck-info-block">
          <div class="deck-info-block-title">2. Hedef PC'de Oluşturulan Dosyalar</div>
          <div class="deck-info-files">
            <div class="deck-info-file-item">
              <div class="deck-info-file-top">
                <span class="deck-info-file-name">Ana Ajan Betiği (.ps1)</span>
                <button type="button" class="admin-icon-action" data-copy-info-text="${escapeHtml(appDir)}">Klasör Yolunu Kopyala</button>
              </div>
              <code class="deck-info-file-path">${escapeHtml(scriptPath)}</code>
              <div class="deck-info-file-note">Bu PC'ye özel güvenlik token'ı ve sunucu adresi içine gömülüdür. Uygulamaları tarar ve Stream Deck komutlarını çalıştırır.</div>
            </div>

            <div class="deck-info-file-item">
              <div class="deck-info-file-top">
                <span class="deck-info-file-name">Windows Otomatik Başlangıç Dosyası (.vbs)</span>
                <button type="button" class="admin-icon-action" data-copy-info-text="shell:startup">shell:startup Kopyala</button>
              </div>
              <code class="deck-info-file-path">${escapeHtml(startupVbsPath)}</code>
              <div class="deck-info-file-note">Windows her açıldığında ajanı pencere göstermeden otomatik başlatan 2 satırlık VBS başlatıcıdır. <code>Win+R</code> → <code>shell:startup</code> yazarak bu klasörü görebilirsiniz.</div>
            </div>

            <div class="deck-info-file-item">
              <div class="deck-info-file-top">
                <span class="deck-info-file-name">Çalışma &amp; Hata Kayıtları (.log)</span>
                <button type="button" class="admin-icon-action" data-copy-info-text="${escapeHtml(logPath)}">Log Yolunu Kopyala</button>
              </div>
              <code class="deck-info-file-path">${escapeHtml(logPath)}</code>
              <div class="deck-info-file-note">Bağlantı ve komut kayıtları burada tutulur; dosya 256 KB'a ulaşınca otomatik <code>.old</code> olarak yedeklenip sıfırlanır (disk doldurmaz).</div>
            </div>
          </div>
        </div>

        <div class="deck-info-block">
          <div class="deck-info-block-title">3. Canlıya Geçiş, Güncelleme &amp; Kaldırma</div>
          <ul class="deck-info-list">
            <li><strong>Local vs Canlı Sunucu:</strong> Kurulum hangi adres üzerinden yapıldıysa ajan o sunucuya bağlanır. Canlıya geçtikten sonra canlı <code>/admin</code> panelinden kurulum komutunu veya <code>.cmd</code> dosyasını 1 kez çalıştırmanız yeterlidir.</li>
            <li><strong>Tekrar Kurulum (Üzerine Yazma):</strong> Yeni kurulum komutu veya <code>.cmd</code> dosyası çalıştırıldığında varsa eski çalışan kopyayı otomatik kapatıp günceller; önce kaldırmanıza gerek yoktur.</li>
            <li><strong>Token Yenileme:</strong> <em>Token Yenile</em> yapılırsa mevcut ajanın erişimi anında kesilir; yeni komut veya <code>.cmd</code> dosyasını hedef PC'de tekrar çalıştırmanız gerekir.</li>
            <li><strong>Temiz Kaldırma:</strong> <em>Ajanı Durdur &amp; Başlangıçtan Kaldır</em> komutu arka plandaki işlemi kapatır, <code>.vbs</code> başlangıç kaydını ve <code>.ps1</code> dosyasını tamamen siler.</li>
          </ul>
        </div>
      </div>

      <div class="deck-info-modal-foot">
        <button type="button" class="admin-btn admin-btn-primary" data-close-info-modal>Anladım, Kapat</button>
      </div>
    </div>
  `;

  const closeModal = () => {
    document.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') closeModal();
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-close-info-modal]')) {
      closeModal();
      return;
    }
    const copyBtn = e.target.closest('[data-copy-info-text]');
    if (copyBtn) {
      copyTextToClipboard(copyBtn.dataset.copyInfoText, `"${copyBtn.dataset.copyInfoText}" panoya kopyalandı.`);
    }
  });

  document.addEventListener('keydown', onKeyDown);
  document.body.appendChild(backdrop);
}

function renderDeckView() {
  const deckPcs = Array.isArray(configState.deckPcs) ? configState.deckPcs : [];
  const rawDeckGrid = configState.settings?.deckGrid || {};
  const defaultDeckPcId =
    rawDeckGrid.defaultPcId && deckPcs.some((p) => p.id === rawDeckGrid.defaultPcId)
      ? rawDeckGrid.defaultPcId
      : deckPcs[0]?.id || '';
  if (!selectedDeckPcId || !deckPcs.some((p) => p.id === selectedDeckPcId)) {
    selectedDeckPcId = defaultDeckPcId || deckPcs[0]?.id || null;
    selectedDeckFolderId = null;
  }
  const activePc = deckPcs.find((p) => p.id === selectedDeckPcId) || null;
  const rootKeys = Array.isArray(activePc?.keys) ? activePc.keys : [];
  const activeFolder = selectedDeckFolderId
    ? rootKeys.find((k) => k.id === selectedDeckFolderId && k.actionType === 'folder') || null
    : null;
  if (selectedDeckFolderId && !activeFolder) {
    selectedDeckFolderId = null;
  }
  const keys = activeFolder
    ? Array.isArray(activeFolder.children)
      ? activeFolder.children
      : []
    : rootKeys;
  const deckGrid = {
    landscapeCols: Number(rawDeckGrid.landscapeCols) || 6,
    portraitCols: Number(rawDeckGrid.portraitCols) || 4,
    layoutMode:
      rawDeckGrid.layoutMode === 'row' || rawDeckGrid.layoutMode === 'column'
        ? rawDeckGrid.layoutMode
        : 'grid',
    scrollEnabled: Boolean(rawDeckGrid.scrollEnabled),
    showIcon: rawDeckGrid.showIcon !== false,
    showTitle: rawDeckGrid.showTitle !== false,
    showSub: rawDeckGrid.showSub !== false,
    showBadge: rawDeckGrid.showBadge !== false,
    showAddSlot: rawDeckGrid.showAddSlot !== false,
    defaultPcId: defaultDeckPcId,
  };
  const deckGridOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const isPresetIconOnly = deckGrid.showIcon && !deckGrid.showTitle && !deckGrid.showSub && !deckGrid.showBadge;
  const isPresetIconTitle = deckGrid.showIcon && deckGrid.showTitle && !deckGrid.showSub && !deckGrid.showBadge;
  const isPresetFull = deckGrid.showIcon && deckGrid.showTitle && deckGrid.showSub && deckGrid.showBadge;
  const isPresetTextOnly = !deckGrid.showIcon && deckGrid.showTitle;
  const origin = window.location.origin;
  const safePcFileId = activePc ? activePc.id.replace(/[^a-zA-Z0-9_-]/g, '_') : 'pc';
  const downloadUrl = activePc?.agentToken
    ? `${origin}/api/deck/agent-download/${encodeURIComponent(activePc.id)}?token=${encodeURIComponent(activePc.agentToken)}`
    : '';
  const tlsPrefix = window.location.protocol === 'https:' ? '[Net.ServicePointManager]::SecurityProtocol=3072; ' : '';
  const quickInstallCmd = downloadUrl
    ? `$f="$env:APPDATA\\TEKFIKIR-IOT\\tfr-deck-agent-${safePcFileId}.ps1"; md (Split-Path $f) -Force|Out-Null; ${tlsPrefix}iwr "${downloadUrl}" -UseBasicParsing -OutFile $f; powershell -NoProfile -ExecutionPolicy Bypass -File $f -InstallStartup`
    : '';
  const testOnceCmd = downloadUrl
    ? `$f="$env:APPDATA\\TEKFIKIR-IOT\\tfr-deck-agent-${safePcFileId}.ps1"; md (Split-Path $f) -Force|Out-Null; ${tlsPrefix}iwr "${downloadUrl}" -UseBasicParsing -OutFile $f; powershell -NoProfile -ExecutionPolicy Bypass -File $f`
    : '';
  const uninstallCmd = activePc
    ? `$id="${safePcFileId}"; $f="$env:APPDATA\\TEKFIKIR-IOT\\tfr-deck-agent-$id.ps1"; if(Test-Path $f){ powershell -NoProfile -ExecutionPolicy Bypass -File $f -UninstallStartup } else { Remove-Item "$([Environment]::GetFolderPath('Startup'))\\TEKFIKIR-Deck-$id.vbs" -Force -EA 0; Write-Host "[TFR-DECK] Kaldirildi." }`
    : '';

  const q = deckKeySearchQuery.trim().toLowerCase();
  const byCatKeys =
    deckKeyCategoryFilter === 'all'
      ? keys
      : keys.filter((k) => {
          if (deckKeyCategoryFilter === 'iot') return k.actionType?.startsWith('iot_') || k.kind === 'iot';
          if (deckKeyCategoryFilter === 'folder') return k.actionType === 'folder';
          if (deckKeyCategoryFilter === 'macro') return k.actionType === 'macro' || k.actionType === 'multi_launch';
          if (deckKeyCategoryFilter === 'widget') return k.actionType === 'clock' || k.kind === 'widget';
          return k.kind === deckKeyCategoryFilter;
        });
  const filteredKeys = q
    ? byCatKeys.filter(
        (k) =>
          (k.title || '').toLowerCase().includes(q) ||
          (k.sub || '').toLowerCase().includes(q) ||
          (k.target || '').toLowerCase().includes(q)
      )
    : byCatKeys;

  const deckFilterCounts = {
    all: keys.length,
    app: keys.filter((k) => k.kind === 'app').length,
    media: keys.filter((k) => k.kind === 'media').length,
    folder: keys.filter((k) => k.actionType === 'folder').length,
    iot: keys.filter((k) => k.actionType?.startsWith('iot_') || k.kind === 'iot').length,
    macro: keys.filter((k) => k.actionType === 'macro' || k.actionType === 'multi_launch').length,
    shortcut: keys.filter((k) => k.kind === 'shortcut').length,
    widget: keys.filter((k) => k.actionType === 'clock' || k.kind === 'widget').length,
  };
  const deckFilterTabs = [
    { id: 'all', label: 'Tümü' },
    { id: 'app', label: 'Uygulamalar' },
    { id: 'media', label: 'Medya' },
    { id: 'folder', label: 'Klasörler' },
    { id: 'iot', label: 'IoT' },
    { id: 'macro', label: 'Makrolar' },
    { id: 'shortcut', label: 'Sistem / Kısayol' },
    { id: 'widget', label: 'Widget' },
  ].filter((t) => t.id === 'all' || deckFilterCounts[t.id] > 0);

  const pcStripHTML =
    deckPcs.length === 0
      ? `<div class="admin-empty-state">Henüz hedef bilgisayar eklenmemiş. Sağ üstteki "+ Yeni PC" butonundan ilk bilgisayarınızı ekleyin.</div>`
      : `<div class="deck-admin-pc-strip is-compact">
          ${deckPcs
            .map((pc) => {
              const isSel = pc.id === activePc?.id;
              const accent = pc.accent || '#a78bfa';
              return `
                <div class="deck-admin-pc-card ${isSel ? 'is-selected' : ''}" data-select-deck-pc="${escapeHtml(pc.id)}" style="--space-accent:${escapeHtml(accent)}">
                  <div class="deck-admin-pc-left">
                    <div class="admin-device-icon-box is-sm" style="--space-accent:${escapeHtml(accent)}">
                      ${getIcon(pc.icon || 'monitor')}
                    </div>
                    <div class="deck-admin-pc-meta">
                      <span class="deck-admin-pc-name">${escapeHtml(pc.name)}</span>
                      <span class="deck-admin-pc-sub">
                        <span class="deck-online-dot ${pc.online ? 'is-online' : ''}"></span>
                        <span>${pc.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
                        <span>• ${pc.keys.length} Tuş</span>
                      </span>
                    </div>
                  </div>
                  <div class="admin-row-actions">
                    <button
                      type="button"
                      class="admin-icon-action deck-default-star-btn ${pc.id === deckGrid.defaultPcId ? 'is-default' : ''}"
                      data-set-default-deck-pc="${escapeHtml(pc.id)}"
                      title="${pc.id === deckGrid.defaultPcId ? 'Varsayılan başlangıç bilgisayarı' : 'İlk açılışta varsayılan PC yap'}"
                      aria-label="${pc.id === deckGrid.defaultPcId ? 'Varsayılan başlangıç bilgisayarı' : 'Varsayılan yap'}"
                      aria-pressed="${pc.id === deckGrid.defaultPcId ? 'true' : 'false'}"
                    >${getIcon(pc.id === deckGrid.defaultPcId ? 'starFilled' : 'star')}</button>
                    <button type="button" class="admin-icon-action" data-edit-deck-pc="${escapeHtml(pc.id)}">Düzenle</button>
                    <button type="button" class="admin-icon-action is-delete" data-delete-deck-pc="${escapeHtml(pc.id)}">Sil</button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>`;

  const keysTabHTML = !activePc
    ? `<section class="admin-card"><div class="admin-empty-state">Önce yukarıdan bir hedef bilgisayar ekleyin.</div></section>`
    : `
      <section class="admin-card">
        ${
          activeFolder
            ? `
          <div class="deck-folder-breadcrumb">
            <button type="button" class="admin-icon-action" id="btn-deck-folder-back">
              ${getIcon('chevronLeft')} Ana Ekran
            </button>
            <div class="deck-folder-breadcrumb-info">
              <strong>${escapeHtml(activeFolder.title)}</strong>
              <span>Klasör içi alt tuşlar (${keys.length})${activeFolder.autoReturn ? ' • Tuşa basınca otomatik ana ekrana döner' : ''}</span>
            </div>
            <button type="button" class="admin-btn admin-btn-accent" id="btn-add-deck-folder-key">
              <span>+ Klasöre Tuş Ekle</span>
            </button>
          </div>
        `
            : ''
        }
        <div class="admin-card-head deck-keys-head">
          <div>
            <div class="admin-card-title">${escapeHtml(activePc.name)} — ${activeFolder ? `${escapeHtml(activeFolder.title)} Alt Tuşları` : 'Tuşlar'} (${keys.length})</div>
            <div class="admin-card-sub">Değişiklikler tüm açık dashboard ekranlarına anında yansır.</div>
          </div>
          <div class="deck-keys-head-controls">
            <input
              type="text"
              id="deck-admin-key-search"
              class="admin-input deck-key-search-input"
              placeholder="Tuş ara..."
              value="${escapeHtml(deckKeySearchQuery)}"
            />
            <button type="button" class="admin-icon-action ${deckPaletteExpanded ? 'is-active' : ''}" id="btn-toggle-deck-palette">
              ${deckPaletteExpanded ? 'Paleti Gizle' : '+ Hızlı Kontrol'}
            </button>
          </div>
        </div>

        ${
          deckPaletteExpanded
            ? `
          <div class="deck-palette-drawer">
            <div class="deck-palette-drawer-head">
              <span class="deck-palette-drawer-title">Hızlı Kontrol Paleti (Medya &amp; Sistem Kısayolları)</span>
              <div class="admin-row-actions">
                <button type="button" class="admin-icon-action" id="btn-deck-add-media-pack">+ Medya Paketi</button>
                <button type="button" class="admin-icon-action" id="btn-deck-add-all-pack">+ Tüm Standartlar</button>
              </div>
            </div>
            <div class="deck-preset-palette" id="deck-live-preset-palette">
              ${(() => {
                const existingSigs = new Set(keys.map(getDeckPresetSignature));
                return DECK_QUICK_PRESETS.map((preset) => {
                  const exists = existingSigs.has(getDeckPresetSignature(preset));
                  return `
                    <button
                      type="button"
                      class="deck-preset-chip ${exists ? 'is-added' : ''}"
                      style="--preset-accent:${escapeHtml(preset.accent)}"
                      data-quick-add-preset="${escapeHtml(preset.id)}"
                      ${exists ? 'disabled' : ''}
                      title="${exists ? 'Bu tuş zaten ekli' : `Tek tıkla "${escapeHtml(preset.title)}" tuşunu ekle`}"
                    >
                      <span class="deck-preset-chip-icon">${getIcon(preset.icon)}</span>
                      <span class="deck-preset-chip-meta">
                        <span class="deck-preset-chip-title">${escapeHtml(preset.title)}</span>
                        <span class="deck-preset-chip-sub">${escapeHtml(preset.group === 'media' ? 'Medya & Ses' : preset.group === 'widget' ? 'Widget • 2 Sütun' : 'Sistem')}</span>
                      </span>
                      <span class="deck-preset-chip-state">${exists ? 'Ekli' : '+ Ekle'}</span>
                    </button>
                  `;
                }).join('');
              })()}
            </div>
          </div>
        `
            : ''
        }

        ${
          keys.length > 0 && deckFilterTabs.length > 2
            ? `<div class="deck-keys-filter-bar" role="tablist" aria-label="Tuş Filtresi">
                ${deckFilterTabs
                  .map(
                    (t) => `<button type="button" class="deck-filter-chip ${deckKeyCategoryFilter === t.id ? 'is-active' : ''}" data-deck-cat-filter="${escapeHtml(t.id)}">${escapeHtml(t.label)} <span>${deckFilterCounts[t.id]}</span></button>`
                  )
                  .join('')}
              </div>`
            : ''
        }

        ${
          keys.length === 0
            ? `<div class="admin-empty-state">Bu bilgisayar için henüz tuş eklenmemiş. Sağ üstteki "+ Yeni Tuş Ekle" veya "+ Hızlı Kontrol" ile hemen ekleyin.</div>`
            : filteredKeys.length === 0
              ? `<div class="admin-empty-state">Seçili filtre veya arama ("${escapeHtml(deckKeySearchQuery)}") ile eşleşen tuş bulunamadı.</div>`
              : `<div class="deck-keys-compact-grid">
                  ${filteredKeys
                    .map((key) => {
                      const realIdx = keys.findIndex((k) => k.id === key.id);
                      const accent = key.accent || '#a78bfa';
                      const targetSummary = getDeckTargetSummary(key, keys);
                      const catLabel = DECK_CATEGORIES.find((c) => c.id === key.kind)?.label || key.kind;
                      const pillTypeCls =
                        key.actionType === 'folder'
                          ? 'is-type-folder'
                          : key.actionType === 'macro' || key.actionType === 'multi_launch'
                            ? 'is-type-macro'
                            : key.actionType?.startsWith('iot_')
                              ? 'is-type-iot'
                              : key.actionType === 'clock'
                                ? 'is-type-widget'
                                : '';
                      const spanCols = Number(key.colSpan) === 2 ? 2 : 1;
                      const isKeyConfirmed =
                        key.actionType !== 'folder' &&
                        key.actionType !== 'clock' &&
                        (typeof key.confirmRequired === 'boolean'
                          ? key.confirmRequired
                          : (key.actionType === 'system_control' &&
                              ['shutdown', 'restart', 'sign_out'].includes(key.target)) ||
                            (key.actionType === 'macro' &&
                              Array.isArray(key.macroSteps) &&
                              key.macroSteps.some(
                                (st) =>
                                  st.type === 'system_control' &&
                                  ['shutdown', 'restart', 'sign_out'].includes(st.target)
                              )));
                      return `
                        <div class="deck-key-admin-card" style="--card-accent:${escapeHtml(accent)}">
                          <div class="deck-key-admin-main">
                            <span class="deck-key-admin-index">#${String(realIdx + 1).padStart(2, '0')}</span>
                            <div class="admin-device-icon-box is-sm ${key.customIcon && key.displayMode !== 'text' ? 'has-custom-img' : ''} ${key.displayMode === 'text' ? 'is-text-face' : ''}" style="--space-accent:${escapeHtml(accent)}">
                              ${
                                key.displayMode === 'text'
                                  ? `<span class="admin-deck-text-mini">${escapeHtml((key.iconText || key.title || 'Aa').replace(/<\/?(?:b|i|u)>/gi, '').replace(/\*/g, '').split('\n')[0].slice(0, 8))}</span>`
                                  : key.customIcon
                                    ? `<img src="${escapeHtml(key.customIcon)}" alt="${escapeHtml(key.title)}" />`
                                    : getIcon(key.icon || 'zap')
                              }
                            </div>
                            <div class="deck-key-admin-info">
                              <div class="deck-key-admin-title-row">
                                <span class="deck-key-admin-name">${escapeHtml(key.title)}</span>
                                <span class="deck-key-admin-pill ${pillTypeCls}">${escapeHtml(catLabel)}</span>
                                ${spanCols === 2 ? '<span class="deck-key-admin-pill is-span">2 Sütun</span>' : ''}
                                ${isKeyConfirmed ? '<span class="deck-key-admin-pill is-confirm">Onaylı</span>' : ''}
                              </div>
                              <span class="deck-key-admin-sub" title="${escapeHtml(targetSummary)}">${escapeHtml(targetSummary)}</span>
                            </div>
                          </div>
                          <div class="deck-key-admin-actions">
                            <div class="scene-reorder-group">
                              <button type="button" class="scene-reorder-btn" data-move-deck-key="${escapeHtml(key.id)}" data-dir="-1" title="Yukarı Taşı" ${realIdx <= 0 ? 'disabled' : ''}>↑</button>
                              <button type="button" class="scene-reorder-btn" data-move-deck-key="${escapeHtml(key.id)}" data-dir="1" title="Aşağı Taşı" ${realIdx >= keys.length - 1 ? 'disabled' : ''}>↓</button>
                            </div>
                            ${
                              key.actionType === 'folder'
                                ? `<button type="button" class="admin-icon-action is-active" data-open-deck-folder="${escapeHtml(key.id)}">İçeriği (${Array.isArray(key.children) ? key.children.length : 0})</button>`
                                : key.actionType === 'clock'
                                  ? ''
                                  : `<button type="button" class="admin-icon-action" data-test-deck-key="${escapeHtml(key.id)}" ${activePc.online || key.actionType.startsWith('iot_') || key.actionType === 'macro' ? '' : 'disabled'}>Test</button>`
                            }
                            <button type="button" class="admin-icon-action" data-edit-deck-key="${escapeHtml(key.id)}">Düzenle</button>
                            <button type="button" class="admin-icon-action is-delete" data-delete-deck-key="${escapeHtml(key.id)}">Sil</button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
        }
      </section>
    `;

  const layoutTabHTML = `
    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Görünüm, Izgara &amp; Kaydırma Ayarları</div>
          <div class="admin-card-sub">Yatay/dikey sütun sayısı, kaydırma (scroll) ve tuş içeriği görünümü tüm dashboard ekranlarına anında uygulanır.</div>
        </div>
      </div>

      <div class="deck-grid-settings-row">
        <div class="deck-grid-setting-block">
          <div class="deck-grid-setting-label">
            ${getIcon('tablet')}
            <span>Yatay Ekran (Landscape)</span>
            <strong>${deckGrid.landscapeCols} Buton</strong>
          </div>
          <div class="deck-grid-num-strip is-ten">
            ${deckGridOptions
              .map(
                (n) => `
              <button
                type="button"
                class="deck-grid-num-btn ${deckGrid.landscapeCols === n ? 'is-active' : ''}"
                data-deck-grid-axis="landscapeCols"
                data-deck-grid-val="${n}"
              >${n}</button>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="deck-grid-setting-block">
          <div class="deck-grid-setting-label">
            ${getIcon('smartphone')}
            <span>Dikey Ekran (Portrait)</span>
            <strong>${deckGrid.portraitCols} Buton</strong>
          </div>
          <div class="deck-grid-num-strip is-ten">
            ${deckGridOptions
              .map(
                (n) => `
              <button
                type="button"
                class="deck-grid-num-btn ${deckGrid.portraitCols === n ? 'is-active' : ''}"
                data-deck-grid-axis="portraitCols"
                data-deck-grid-val="${n}"
              >${n}</button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="deck-layout-options-row">
        <div class="deck-grid-setting-block">
          <div class="deck-grid-setting-label">
            ${getIcon('grid')}
            <span>Dizilim Tipi</span>
            <strong>${
              deckGrid.layoutMode === 'row'
                ? 'Tek Satır (Yan Yana)'
                : deckGrid.layoutMode === 'column'
                  ? 'Alt Alta (Aşağı Kaydır)'
                  : 'Izgara (Çok Satır)'
            }</strong>
          </div>
          <div class="deck-mode-seg">
            <button
              type="button"
              class="deck-mode-seg-btn ${deckGrid.layoutMode === 'grid' ? 'is-active' : ''}"
              data-deck-layout-mode="grid"
            >Izgara (Grid)</button>
            <button
              type="button"
              class="deck-mode-seg-btn ${deckGrid.layoutMode === 'row' ? 'is-active' : ''}"
              data-deck-layout-mode="row"
            >Tek Satır (Yan Yana)</button>
            <button
              type="button"
              class="deck-mode-seg-btn ${deckGrid.layoutMode === 'column' ? 'is-active' : ''}"
              data-deck-layout-mode="column"
            >Alt Alta (Aşağı)</button>
          </div>
        </div>

        <div class="deck-grid-setting-block">
          <div class="deck-grid-setting-label">
            ${getIcon('sliders')}
            <span>Kaydırma (Scroll) Davranışı</span>
            <strong>${deckGrid.scrollEnabled ? 'Aktif' : 'Pasif (Ekrana Sığdır)'}</strong>
          </div>
          <label class="deck-check-tile ${deckGrid.scrollEnabled ? 'is-checked' : ''}">
            <input type="checkbox" data-deck-grid-bool="scrollEnabled" ${deckGrid.scrollEnabled ? 'checked' : ''} />
            <span class="deck-check-meta">
              <span class="deck-check-title">Kaydırmayı (Scroll) Aktif Et</span>
              <span class="deck-check-sub">${deckGrid.layoutMode === 'row' ? 'Açıkken tek satırda yatay kaydırılır; kapalıyken ekrana sığar' : 'Açıkken tuşlar sabit boyutta kalır ve dikey kaydırılır; kapalıyken ekrana sığar'}</span>
            </span>
          </label>
        </div>
      </div>

      <div class="deck-display-block">
        <div class="deck-display-head">
          <div class="deck-grid-setting-label" style="margin:0">
            ${getIcon('layers')}
            <span>Tuş İçeriği Görünümü</span>
          </div>
          <div class="deck-display-presets">
            <button type="button" class="deck-view-preset-btn ${isPresetIconOnly ? 'is-active' : ''}" data-deck-display-preset="icon-only">Sadece İkon</button>
            <button type="button" class="deck-view-preset-btn ${isPresetIconTitle ? 'is-active' : ''}" data-deck-display-preset="icon-title">İkon + Başlık</button>
            <button type="button" class="deck-view-preset-btn ${isPresetFull ? 'is-active' : ''}" data-deck-display-preset="full">Tam Görünüm</button>
            <button type="button" class="deck-view-preset-btn ${isPresetTextOnly ? 'is-active' : ''}" data-deck-display-preset="text-only">Sadece Başlık</button>
          </div>
        </div>

        <div class="deck-check-grid">
          <label class="deck-check-tile ${deckGrid.showIcon ? 'is-checked' : ''}">
            <input type="checkbox" data-deck-grid-bool="showIcon" ${deckGrid.showIcon ? 'checked' : ''} />
            <span class="deck-check-meta">
              <span class="deck-check-title">İkon Göster</span>
              <span class="deck-check-sub">SVG veya özel PNG ikon</span>
            </span>
          </label>

          <label class="deck-check-tile ${deckGrid.showTitle ? 'is-checked' : ''}">
            <input type="checkbox" data-deck-grid-bool="showTitle" ${deckGrid.showTitle ? 'checked' : ''} />
            <span class="deck-check-meta">
              <span class="deck-check-title">Başlık Göster</span>
              <span class="deck-check-sub">Tuş ana adı</span>
            </span>
          </label>

          <label class="deck-check-tile ${deckGrid.showSub ? 'is-checked' : ''}">
            <input type="checkbox" data-deck-grid-bool="showSub" ${deckGrid.showSub ? 'checked' : ''} />
            <span class="deck-check-meta">
              <span class="deck-check-title">Alt Yazı Göster</span>
              <span class="deck-check-sub">Kısa alt açıklama</span>
            </span>
          </label>

          <label class="deck-check-tile ${deckGrid.showBadge ? 'is-checked' : ''}">
            <input type="checkbox" data-deck-grid-bool="showBadge" ${deckGrid.showBadge ? 'checked' : ''} />
            <span class="deck-check-meta">
              <span class="deck-check-title">Kategori Rozeti</span>
              <span class="deck-check-sub">Sağ üst UYG / MEDYA</span>
            </span>
          </label>

          <label class="deck-check-tile ${deckGrid.showAddSlot ? 'is-checked' : ''}">
            <input type="checkbox" data-deck-grid-bool="showAddSlot" ${deckGrid.showAddSlot ? 'checked' : ''} />
            <span class="deck-check-meta">
              <span class="deck-check-title">+ Tuş Yönetimi</span>
              <span class="deck-check-sub">Sondaki /admin kartı</span>
            </span>
          </label>
        </div>
      </div>
    </section>
  `;

  const agentTabHTML = !activePc
    ? `<section class="admin-card"><div class="admin-empty-state">Ajan kurulumu için önce bir bilgisayar ekleyin.</div></section>`
    : `
      <section class="admin-card deck-agent-section">
        <div class="admin-card-head">
          <div>
            <div class="admin-card-title deck-agent-status-title">
              <span class="deck-online-dot ${activePc.online ? 'is-online' : ''}"></span>
              <span>${escapeHtml(activePc.name)} — Windows PC Ajanı</span>
              <span class="deck-agent-status-pill ${activePc.online ? 'is-online' : ''}">
                ${activePc.online ? `Çevrimiçi${activePc.hostname ? ` • ${escapeHtml(activePc.hostname)}` : ''}` : 'Bağlı Değil'}
              </span>
            </div>
            <div class="admin-card-sub">
              ${
                activePc.online
                  ? `Keşfedilen Program: <strong>${activePc.discoveredAppsCount || 0}</strong> • Bağlantı aktif, Stream Deck tuşları kullanıma hazır.`
                  : 'Yeni bir bilgisayarı bağlamak için aşağıdaki 2 hızlı kurulum yönteminden birini kullanın. Port açma veya ek program gerekmez.'
              }
            </div>
          </div>
          <div class="admin-row-actions">
            <button type="button" class="admin-icon-action is-info" id="btn-deck-agent-info" title="Ajanın arka planda nasıl çalıştığı ve oluşturduğu dosyalar hakkında detaylı bilgi">
              ${getIcon('info')}
              <span>Nasıl Çalışır?</span>
            </button>
            <button type="button" class="admin-icon-action" id="btn-agent-check-status">Durumu Yenile</button>
            <button type="button" class="admin-icon-action" id="btn-rescan-deck-apps" ${activePc.online ? '' : 'disabled'}>Programları Tara</button>
            <button type="button" class="admin-icon-action is-delete" id="btn-rotate-deck-token" title="Eski ajanın erişimini keser ve yeni güvenlik anahtarı üretir">Token Yenile</button>
          </div>
        </div>

        <div class="deck-setup-grid">
          <div class="deck-setup-card is-recommended">
            <div class="deck-setup-card-top">
              <span class="deck-setup-badge is-primary">ÖNERİLEN • DOSYA İNDİRME YOK</span>
              <div class="deck-setup-title">Tek Satır Komutla Kur</div>
              <div class="deck-setup-desc">Ajanı otomatik indirir, Windows açılışına sessiz ekler ve anında arka planda başlatır.</div>
            </div>

            <div class="deck-setup-steps">
              <span><strong>1.</strong> Kopyala</span>
              <span class="deck-setup-arrow">→</span>
              <span><strong>2.</strong> Hedef PC'de <strong>PowerShell</strong> aç</span>
              <span class="deck-setup-arrow">→</span>
              <span><strong>3.</strong> Yapıştır &amp; Enter</span>
            </div>

            <code class="deck-agent-cmd" title="PowerShell penceresinde doğrudan çalışır (antivirüs dostu, iex kullanmaz)">${escapeHtml(quickInstallCmd)}</code>

            <div class="deck-setup-actions">
              <button type="button" class="admin-btn admin-btn-accent deck-setup-btn" id="btn-copy-deck-quick-install">
                ${getIcon('terminal')}
                <span>Tek Satır Kurulumu Kopyala</span>
              </button>
            </div>
          </div>

          <div class="deck-setup-card">
            <div class="deck-setup-card-top">
              <span class="deck-setup-badge">KOMUT YAZMADAN • ÇİFT TIKLAMA</span>
              <div class="deck-setup-title">Tek Tık Kurulum Dosyası (.cmd)</div>
              <div class="deck-setup-desc">PowerShell açmadan veya komut yapıştırmadan sadece çift tıklayarak kurulumu tamamlar.</div>
            </div>

            <div class="deck-setup-steps">
              <span><strong>1.</strong> Dosyayı indir</span>
              <span class="deck-setup-arrow">→</span>
              <span><strong>2.</strong> Hedef PC'de çift tıkla</span>
              <span class="deck-setup-arrow">→</span>
              <span><strong>3.</strong> Hazır!</span>
            </div>

            <div class="deck-setup-note">
              Hedef bilgisayarın başındaysanız en pratik yöntemdir. Çalıştırıldığında eski kopyayı kapatır, güncel ajanı kurar ve başlangıca ekler.
            </div>

            <div class="deck-setup-actions">
              <a href="/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/installer-cmd" class="admin-btn admin-btn-primary deck-setup-btn" download>
                ${getIcon('upload')}
                <span>Kurulum Dosyasını İndir (.cmd)</span>
              </a>
            </div>
          </div>
        </div>

        <div class="deck-cmd-guide">
          <div class="deck-cmd-guide-head">
            <div class="deck-cmd-guide-title">Diğer Komutlar &amp; Manuel Seçenekler</div>
            <div class="deck-cmd-guide-sub">Her komutun ne zaman kullanılacağı aşağıda belirtilmiştir</div>
          </div>

          <div class="deck-cmd-list">
            <div class="deck-cmd-row">
              <div class="deck-cmd-info">
                <div class="deck-cmd-label">
                  <span>Canlı Test / Sorun Giderme</span>
                  <span class="deck-cmd-tag">Tek Seferlik • Pencere Açık</span>
                </div>
                <div class="deck-cmd-desc">Başlangıca eklemeden pencere açık çalıştırır; bağlantı durumunu ve olası hataları canlı görmek için kullanın.</div>
                <code class="deck-agent-cmd is-compact">${escapeHtml(testOnceCmd)}</code>
              </div>
              <button type="button" class="admin-icon-action deck-cmd-action" id="btn-copy-deck-test">Komutu Kopyala</button>
            </div>

            <div class="deck-cmd-row">
              <div class="deck-cmd-info">
                <div class="deck-cmd-label">
                  <span>Ajanı Durdur &amp; Başlangıçtan Kaldır</span>
                  <span class="deck-cmd-tag is-danger">Kaldırma</span>
                </div>
                <div class="deck-cmd-desc">Arka planda çalışan ajanı durdurur, Windows başlangıç kaydını ve kurulu ajan dosyasını bilgisayardan temizler.</div>
                <code class="deck-agent-cmd is-compact">${escapeHtml(uninstallCmd)}</code>
              </div>
              <button type="button" class="admin-icon-action is-delete deck-cmd-action" id="btn-copy-deck-uninstall">Kaldırma Komutu</button>
            </div>

            <div class="deck-cmd-row">
              <div class="deck-cmd-info">
                <div class="deck-cmd-label">
                  <span>Manuel PowerShell Betiği (.ps1)</span>
                  <span class="deck-cmd-tag">İleri Düzey / İnceleme</span>
                </div>
                <div class="deck-cmd-desc">Ajanın tam kaynak kodunu doğrudan görmek veya çevrimdışı taşımak isterseniz ham <code>.ps1</code> dosyasını indirebilirsiniz.</div>
              </div>
              <a href="/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/agent-script" class="admin-icon-action deck-cmd-action" download>.ps1 İndir</a>
            </div>
          </div>
        </div>
      </section>
    `;

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#a78bfa">${getIcon('streamDeck')}</div>
        <div>
          <h2>Stream Deck Yönetimi</h2>
          <p>Hedef PC'leri, tuşları, görünüm düzenini ve Windows ajanını tek yerden yönetin</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" id="btn-refresh-deck-status" class="admin-btn admin-btn-secondary">
          <span>Durumu Yenile</span>
        </button>
        <button type="button" id="btn-add-deck-pc" class="admin-btn admin-btn-secondary">
          <span>+ Yeni PC</span>
        </button>
        ${
          activePc
            ? `<button type="button" id="btn-add-deck-key" class="admin-btn admin-btn-accent">
                <span>+ Yeni Tuş Ekle</span>
              </button>`
            : ''
        }
      </div>
    </div>

    ${pcStripHTML}

    <div class="admin-tabs-bar deck-tabs-bar" role="tablist" aria-label="Stream Deck Sekmeleri">
      <button type="button" class="admin-tab-btn ${activeDeckTab === 'keys' ? 'active' : ''}" data-deck-tab="keys">
        ${getIcon('streamDeck')}
        <span>Tuşlar</span>
        <span class="admin-tab-count">${keys.length}</span>
      </button>
      <button type="button" class="admin-tab-btn ${activeDeckTab === 'layout' ? 'active' : ''}" data-deck-tab="layout">
        ${getIcon('grid')}
        <span>Görünüm &amp; Izgara</span>
        <span class="admin-tab-count">${deckGrid.landscapeCols}×${deckGrid.portraitCols}</span>
      </button>
      <button type="button" class="admin-tab-btn ${activeDeckTab === 'agent' ? 'active' : ''}" data-deck-tab="agent">
        ${getIcon('monitor')}
        <span>PC Ajanı &amp; Bağlantı</span>
        <span class="admin-tab-count">${activePc?.online ? 'Çevrimiçi' : 'Kapalı'}</span>
      </button>
    </div>

    ${activeDeckTab === 'layout' ? layoutTabHTML : activeDeckTab === 'agent' ? agentTabHTML : keysTabHTML}
  `;

  mainEl.querySelectorAll('[data-deck-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const next = tabBtn.dataset.deckTab;
      if (next && next !== activeDeckTab) {
        activeDeckTab = next;
        renderAll();
      }
    });
  });

  document.getElementById('btn-toggle-deck-palette')?.addEventListener('click', () => {
    deckPaletteExpanded = !deckPaletteExpanded;
    renderAll();
  });

  const keySearchInput = document.getElementById('deck-admin-key-search');
  keySearchInput?.addEventListener('input', () => {
    const pos = keySearchInput.selectionStart;
    deckKeySearchQuery = keySearchInput.value;
    renderAll();
    const nextInput = document.getElementById('deck-admin-key-search');
    if (nextInput) {
      nextInput.focus();
      if (typeof pos === 'number') {
        try {
          nextInput.setSelectionRange(pos, pos);
        } catch {}
      }
    }
  });

  document.getElementById('btn-add-deck-pc')?.addEventListener('click', () => {
    subView = { type: 'deck-pc-form', pcId: null };
    renderAll();
  });

  document.getElementById('btn-add-deck-key')?.addEventListener('click', () => {
    if (!activePc) return;
    subView = {
      type: 'deck-key-form',
      pcId: activePc.id,
      keyId: null,
      parentFolderId: activeFolder?.id || null,
    };
    renderAll();
  });

  document.getElementById('btn-add-deck-folder-key')?.addEventListener('click', () => {
    if (!activePc || !activeFolder) return;
    subView = {
      type: 'deck-key-form',
      pcId: activePc.id,
      keyId: null,
      parentFolderId: activeFolder.id,
    };
    renderAll();
  });

  document.getElementById('btn-deck-folder-back')?.addEventListener('click', () => {
    selectedDeckFolderId = null;
    renderAll();
  });

  mainEl.querySelectorAll('[data-open-deck-folder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDeckFolderId = btn.dataset.openDeckFolder;
      deckKeyCategoryFilter = 'all';
      renderAll();
    });
  });

  mainEl.querySelectorAll('[data-deck-cat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deckKeyCategoryFilter = btn.dataset.deckCatFilter || 'all';
      renderAll();
    });
  });

  document.getElementById('btn-refresh-deck-status')?.addEventListener('click', async () => {
    try {
      configState = await apiRequest('/api/admin/config');
      renderAll();
      showToast('Bilgisayar bağlantı durumları yenilendi.');
    } catch (err) {
      showToast(err.message);
    }
  });

  async function updateDeckGridPatch(patch, toastText) {
    try {
      const res = await apiRequest('/api/admin/deck/grid', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      configState = res.snapshot;
      renderAll();
      if (toastText) showToast(toastText);
    } catch (err) {
      showToast(err.message);
      renderAll();
    }
  }

  mainEl.querySelectorAll('[data-deck-grid-axis]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const axis = btn.dataset.deckGridAxis;
      const val = Number(btn.dataset.deckGridVal);
      if (!axis || !Number.isFinite(val)) return;
      const label = axis === 'landscapeCols' ? 'Yatay ekran' : 'Dikey ekran';
      updateDeckGridPatch({ [axis]: val }, `${label} Stream Deck düzeni ${val} buton olarak güncellendi.`);
    });
  });

  mainEl.querySelectorAll('[data-deck-layout-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.deckLayoutMode;
      if (mode !== 'grid' && mode !== 'row' && mode !== 'column') return;
      const patch = mode === 'column' ? { layoutMode: mode, scrollEnabled: true } : { layoutMode: mode };
      updateDeckGridPatch(
        patch,
        mode === 'row'
          ? 'Stream Deck tek satır (yan yana) düzenine geçirildi.'
          : mode === 'column'
            ? 'Stream Deck alt alta (aşağı kaydır) düzenine geçirildi.'
            : 'Stream Deck çok satırlı ızgara düzenine geçirildi.'
      );
    });
  });

  mainEl.querySelectorAll('[data-deck-grid-bool]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const key = chk.dataset.deckGridBool;
      const checked = Boolean(chk.checked);
      if (!key) return;
      if (key === 'showIcon' && !checked && !deckGrid.showTitle) {
        showToast('İkon ve başlık aynı anda kapatılamaz; en az biri görünür olmalıdır.');
        chk.checked = true;
        return;
      }
      if (key === 'showTitle' && !checked && !deckGrid.showIcon) {
        showToast('İkon ve başlık aynı anda kapatılamaz; en az biri görünür olmalıdır.');
        chk.checked = true;
        return;
      }
      const labels = {
        scrollEnabled: checked ? 'Stream Deck kaydırma (scroll) aktif edildi.' : 'Stream Deck tek ekrana sığdırma (scroll kapalı) moduna alındı.',
        showIcon: checked ? 'Tuş ikonları açıldı.' : 'Tuş ikonları gizlendi.',
        showTitle: checked ? 'Tuş başlıkları açıldı.' : 'Tuş başlıkları gizlendi.',
        showSub: checked ? 'Tuş alt yazıları açıldı.' : 'Tuş alt yazıları gizlendi.',
        showBadge: checked ? 'Kategori rozetleri açıldı.' : 'Kategori rozetleri gizlendi.',
        showAddSlot: checked ? '"+ Tuş Yönetimi" kartı açıldı.' : '"+ Tuş Yönetimi" kartı gizlendi.',
      };
      updateDeckGridPatch({ [key]: checked }, labels[key] || 'Stream Deck görünümü güncellendi.');
    });
  });

  mainEl.querySelectorAll('[data-deck-display-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.deckDisplayPreset;
      const presetMap = {
        'icon-only': {
          patch: { showIcon: true, showTitle: false, showSub: false, showBadge: false },
          msg: 'Görünüm şablonu: Sadece İkon uygulandı.',
        },
        'icon-title': {
          patch: { showIcon: true, showTitle: true, showSub: false, showBadge: false },
          msg: 'Görünüm şablonu: İkon + Başlık uygulandı.',
        },
        full: {
          patch: { showIcon: true, showTitle: true, showSub: true, showBadge: true },
          msg: 'Görünüm şablonu: Tam Görünüm uygulandı.',
        },
        'text-only': {
          patch: { showIcon: false, showTitle: true, showSub: true, showBadge: false },
          msg: 'Görünüm şablonu: Sadece Başlık uygulandı.',
        },
      };
      const entry = presetMap[preset];
      if (!entry) return;
      updateDeckGridPatch(entry.patch, entry.msg);
    });
  });

  mainEl.querySelectorAll('[data-select-deck-pc]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      selectedDeckPcId = card.dataset.selectDeckPc;
      selectedDeckFolderId = null;
      renderAll();
    });
  });

  mainEl.querySelectorAll('[data-set-default-deck-pc]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetPcId = btn.dataset.setDefaultDeckPc;
      const pc = deckPcs.find((p) => p.id === targetPcId);
      if (!pc) return;
      if (pc.id === deckGrid.defaultPcId) {
        showToast(`"${pc.name}" zaten varsayılan başlangıç bilgisayarı.`);
        return;
      }
      updateDeckGridPatch(
        { defaultPcId: pc.id },
        `"${pc.name}" ilk açılışta varsayılan PC olarak ayarlandı.`
      );
    });
  });

  mainEl.querySelectorAll('[data-edit-deck-pc]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      subView = { type: 'deck-pc-form', pcId: btn.dataset.editDeckPc };
      renderAll();
    });
  });

  mainEl.querySelectorAll('[data-delete-deck-pc]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const pc = deckPcs.find((p) => p.id === btn.dataset.deleteDeckPc);
      if (!pc) return;
      if (!confirm(`"${pc.name}" bilgisayarını ve tüm Stream Deck tuşlarını silmek istediğinize emin misiniz?`)) return;
      try {
        const res = await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(pc.id)}`, { method: 'DELETE' });
        configState = res.snapshot;
        if (selectedDeckPcId === pc.id) selectedDeckPcId = null;
        renderAll();
        showToast('Bilgisayar silindi.');
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  if (activePc) {
    document.getElementById('btn-deck-agent-info')?.addEventListener('click', () => {
      openDeckAgentInfoModal(activePc, safePcFileId);
    });

    document.getElementById('btn-agent-check-status')?.addEventListener('click', async () => {
      try {
        configState = await apiRequest('/api/admin/config');
        renderAll();
        const refreshed = (configState.deckPcs || []).find((p) => p.id === activePc.id);
        showToast(refreshed?.online ? `"${refreshed.name}" çevrimiçi ve bağlı!` : `"${activePc.name}" henüz bağlı değil.`);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('btn-copy-deck-quick-install')?.addEventListener('click', () => {
      copyTextToClipboard(
        quickInstallCmd,
        'Tek satır kurulum komutu kopyalandı! Hedef PC\'de PowerShell açıp yapıştırın ve Enter\'a basın.'
      );
    });

    document.getElementById('btn-copy-deck-test')?.addEventListener('click', () => {
      copyTextToClipboard(
        testOnceCmd,
        'Canlı test komutu kopyalandı! Hedef PC\'de PowerShell penceresine yapıştırıp çalıştırabilirsiniz.'
      );
    });

    document.getElementById('btn-copy-deck-uninstall')?.addEventListener('click', () => {
      copyTextToClipboard(
        uninstallCmd,
        'Ajanı durdurma ve başlangıçtan kaldırma komutu panoya kopyalandı.'
      );
    });

    document.getElementById('btn-rescan-deck-apps')?.addEventListener('click', async () => {
      try {
        await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/rescan`, { method: 'POST' });
        showToast('Bilgisayara yeniden tarama komutu gönderildi; birkaç saniye içinde güncellenecek.');
        setTimeout(async () => {
          try {
            configState = await apiRequest('/api/admin/config');
            if (activeView === 'deck' && !subView) renderAll();
          } catch {}
        }, 1600);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('btn-rotate-deck-token')?.addEventListener('click', async () => {
      if (!confirm(`"${activePc.name}" için ajan güvenlik token'ı yenilensin mi? Eski ajan bağlantısı kesilecek; yeni tek satır komutu veya .cmd dosyasını hedef PC'de tekrar çalıştırmanız gerekir.`)) {
        return;
      }
      try {
        const res = await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/rotate-token`, {
          method: 'POST',
        });
        configState = res.snapshot;
        renderAll();
        showToast('Token yenilendi. Güncel tek satır komutu veya .cmd dosyasını PC\'de çalıştırın.');
      } catch (err) {
        showToast(err.message);
      }
    });

    mainEl.querySelectorAll('[data-edit-deck-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subView = {
          type: 'deck-key-form',
          pcId: activePc.id,
          keyId: btn.dataset.editDeckKey,
          parentFolderId: activeFolder?.id || null,
        };
        renderAll();
      });
    });

    async function addPresetsToActivePc(presetList, label) {
      if (!presetList.length) return;
      try {
        const res = await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/keys-batch`, {
          method: 'POST',
          body: JSON.stringify({
            keys: presetList.map(toDeckKeyPayload),
            parentFolderId: activeFolder?.id || '',
          }),
        });
        configState = res.snapshot;
        renderAll();
        if (res.addedCount > 0) {
          showToast(`${res.addedCount} standart kontrol tuşu "${activePc.name}" deck grubuna eklendi.`);
        } else {
          showToast(`${label} içindeki tüm kontroller bu bilgisayarda zaten ekli.`);
        }
      } catch (err) {
        showToast(err.message);
      }
    }

    document.getElementById('btn-deck-add-media-pack')?.addEventListener('click', () => {
      addPresetsToActivePc(
        DECK_QUICK_PRESETS.filter((p) => p.group === 'media'),
        'Medya Paketi'
      );
    });

    document.getElementById('btn-deck-add-all-pack')?.addEventListener('click', () => {
      addPresetsToActivePc(DECK_QUICK_PRESETS, 'Standart Kontroller');
    });

    mainEl.querySelectorAll('[data-quick-add-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = DECK_QUICK_PRESETS.find((p) => p.id === btn.dataset.quickAddPreset);
        if (!preset) return;
        addPresetsToActivePc([preset], preset.title);
      });
    });

    mainEl.querySelectorAll('[data-test-deck-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await apiRequest(
            `/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/keys/${encodeURIComponent(btn.dataset.testDeckKey)}/test`,
            { method: 'POST' }
          );
          showToast(res.message || 'Komut gönderildi.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    mainEl.querySelectorAll('[data-delete-deck-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = keys.find((k) => k.id === btn.dataset.deleteDeckKey);
        if (!key) return;
        if (!confirm(`"${key.title}" tuşunu silmek istediğinize emin misiniz?`)) return;
        try {
          const res = await apiRequest(
            `/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/keys/${encodeURIComponent(key.id)}`,
            { method: 'DELETE' }
          );
          configState = res.snapshot;
          renderAll();
          showToast('Tuş silindi ve dashboard güncellendi.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });

    mainEl.querySelectorAll('[data-move-deck-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.moveDeckKey;
        const dir = Number(btn.dataset.dir);
        const ids = keys.map((k) => k.id);
        const i = ids.indexOf(id);
        const target = i + dir;
        if (i === -1 || target < 0 || target >= ids.length) return;
        [ids[i], ids[target]] = [ids[target], ids[i]];
        try {
          const res = await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(activePc.id)}/keys-order`, {
            method: 'PUT',
            body: JSON.stringify({ keyIds: ids, parentFolderId: activeFolder?.id || '' }),
          });
          configState = res.snapshot;
          renderAll();
          showToast('Tuş sırası güncellendi.');
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }
}

function renderDeckPcFormPage(pcId) {
  const deckPcs = Array.isArray(configState.deckPcs) ? configState.deckPcs : [];
  const pc = pcId ? deckPcs.find((p) => p.id === pcId) || null : null;
  const isEdit = Boolean(pc);
  const currentAccent = pc?.accent || '#a78bfa';
  const currentIcon = pc?.icon || 'monitor';

  const goBack = () => {
    subView = null;
    activeView = 'deck';
    renderAll();
  };

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(currentAccent)}">${getIcon(currentIcon)}</div>
        <div>
          <h2>${isEdit ? 'Bilgisayarı Düzenle' : 'Yeni Stream Deck PC Ekle'}</h2>
          <p>${isEdit ? escapeHtml(pc.name) : 'Ajan kuracağınız yeni hedef bilgisayarı tanımlayın'}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" class="admin-back-btn" data-page-back>
          ${getIcon('chevronLeft')}
          <span>Stream Deck</span>
        </button>
      </div>
    </div>

    <form id="page-deck-pc-form" class="admin-card" autocomplete="off">
      <div class="admin-form-grid">
        <div class="admin-field is-full">
          <label for="deck-pc-name">Bilgisayar Adı</label>
          <input id="deck-pc-name" name="name" type="text" class="admin-input" value="${escapeHtml(pc?.name || '')}" placeholder="Örn: Çalışma PC, Atölye PC" required maxlength="48" />
        </div>

        <div class="admin-field is-full">
          <label>Vurgu Rengi</label>
          <div class="color-picker-row">
            ${ACCENT_PRESETS.map(
              (hex) => `
              <button type="button" class="color-swatch ${hex.toLowerCase() === currentAccent.toLowerCase() ? 'active' : ''}" data-color-swatch="${hex}" style="background:${hex}"></button>
            `
            ).join('')}
            <input type="color" name="accent" class="color-native-input" data-color-native value="${escapeHtml(currentAccent)}" />
          </div>
        </div>

        <div class="admin-field is-full">
          <label>Bilgisayar İkonu</label>
          ${buildIconPickerHTML('icon', currentIcon)}
        </div>

        ${
          !isEdit
            ? `
          <div class="admin-field is-full">
            <div class="deck-preset-form-head">
              <div>
                <label style="margin:0">Hızlı Başlangıç Kontrol Paleti (Opsiyonel)</label>
                <div class="admin-card-sub" style="margin-top:2px">Yeni bilgisayar oluşturulurken seçtiğiniz medya ve standart kontroller otomatik eklenir.</div>
              </div>
              <div class="admin-row-actions">
                <button type="button" class="admin-icon-action" id="btn-new-pc-preset-media">Medya Paketi</button>
                <button type="button" class="admin-icon-action" id="btn-new-pc-preset-all">Tümünü Seç</button>
                <button type="button" class="admin-icon-action" id="btn-new-pc-preset-clear">Temizle</button>
              </div>
            </div>
            <div class="deck-preset-palette" id="new-pc-preset-palette">
              ${DECK_QUICK_PRESETS.map((preset) => {
                const defaultChecked = preset.group === 'media' || preset.id === 'preset-lock';
                return `
                  <button
                    type="button"
                    class="deck-preset-chip ${defaultChecked ? 'is-selected' : ''}"
                    style="--preset-accent:${escapeHtml(preset.accent)}"
                    data-new-pc-preset="${escapeHtml(preset.id)}"
                    aria-pressed="${defaultChecked ? 'true' : 'false'}"
                  >
                    <span class="deck-preset-chip-icon">${getIcon(preset.icon)}</span>
                    <span class="deck-preset-chip-meta">
                      <span class="deck-preset-chip-title">${escapeHtml(preset.title)}</span>
                      <span class="deck-preset-chip-sub">${escapeHtml(preset.group === 'media' ? 'Medya & Ses' : 'Sistem')}</span>
                    </span>
                    <span class="deck-preset-chip-state">${defaultChecked ? 'Seçili' : 'Seç'}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="admin-field is-full">
          <div class="admin-actions-row">
            <button type="button" class="admin-btn admin-btn-secondary" data-page-back>Vazgeç</button>
            <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>${isEdit ? 'Değişiklikleri Kaydet' : 'Bilgisayarı Oluştur'}</span></button>
          </div>
        </div>
      </div>
    </form>
  `;

  const form = document.getElementById('page-deck-pc-form');
  bindIconPickers(form);
  bindColorPickers(form);
  mainEl.querySelectorAll('[data-page-back]').forEach((b) => b.addEventListener('click', goBack));

  const selectedPresets = new Set(
    DECK_QUICK_PRESETS.filter((p) => p.group === 'media' || p.id === 'preset-lock').map((p) => p.id)
  );

  function syncNewPcPresetUI() {
    form.querySelectorAll('[data-new-pc-preset]').forEach((btn) => {
      const active = selectedPresets.has(btn.dataset.newPcPreset);
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const stateEl = btn.querySelector('.deck-preset-chip-state');
      if (stateEl) stateEl.textContent = active ? 'Seçili' : 'Seç';
    });
  }

  form.querySelectorAll('[data-new-pc-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.newPcPreset;
      if (selectedPresets.has(id)) selectedPresets.delete(id);
      else selectedPresets.add(id);
      syncNewPcPresetUI();
    });
  });

  document.getElementById('btn-new-pc-preset-media')?.addEventListener('click', () => {
    selectedPresets.clear();
    DECK_QUICK_PRESETS.filter((p) => p.group === 'media').forEach((p) => selectedPresets.add(p.id));
    syncNewPcPresetUI();
  });

  document.getElementById('btn-new-pc-preset-all')?.addEventListener('click', () => {
    DECK_QUICK_PRESETS.forEach((p) => selectedPresets.add(p.id));
    syncNewPcPresetUI();
  });

  document.getElementById('btn-new-pc-preset-clear')?.addEventListener('click', () => {
    selectedPresets.clear();
    syncNewPcPresetUI();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('deck-pc-name').value.trim();
    if (!name) {
      showToast('Bilgisayar adı zorunludur.');
      return;
    }
    const payload = {
      name,
      icon: form.querySelector('input[name="icon"]')?.value || 'monitor',
      accent: form.querySelector('[data-color-native]')?.value || '#a78bfa',
    };
    if (!isEdit && selectedPresets.size > 0) {
      payload.initialKeys = DECK_QUICK_PRESETS.filter((p) => selectedPresets.has(p.id)).map(toDeckKeyPayload);
    }
    try {
      const url = isEdit ? `/api/admin/deck/pcs/${encodeURIComponent(pc.id)}` : '/api/admin/deck/pcs';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await apiRequest(url, { method, body: JSON.stringify(payload) });
      configState = res.snapshot;
      selectedDeckPcId = res.pc?.id || selectedDeckPcId;
      subView = null;
      activeView = 'deck';
      if (!isEdit) {
        activeDeckTab = 'agent';
      }
      renderAll();
      const addedInfo = !isEdit && payload.initialKeys?.length ? ` (${payload.initialKeys.length} hazır tuş eklendi)` : '';
      showToast(
        isEdit
          ? 'Bilgisayar güncellendi.'
          : `Yeni bilgisayar oluşturuldu${addedInfo}. Aşağıdan tek tıkla kurabilirsiniz.`
      );
    } catch (err) {
      showToast(err.message);
    }
  });
}

function renderDeckKeyFormPage(pcId, keyId, parentFolderId = null) {
  const deckPcs = Array.isArray(configState.deckPcs) ? configState.deckPcs : [];
  const pc = deckPcs.find((p) => p.id === pcId) || null;
  if (!pc) {
    subView = null;
    activeView = 'deck';
    renderAll();
    return;
  }

  const parentFolder = parentFolderId
    ? (pc.keys || []).find((k) => k.id === parentFolderId && k.actionType === 'folder') || null
    : null;
  const searchPool = parentFolder ? parentFolder.children || [] : pc.keys || [];
  let key = keyId ? searchPool.find((k) => k.id === keyId) || null : null;
  if (!key && keyId) {
    // Yedek arama: tüm kök ve klasör içi tuşlarda bul
    for (const rk of pc.keys || []) {
      if (rk.id === keyId) {
        key = rk;
        break;
      }
      if (rk.actionType === 'folder' && Array.isArray(rk.children)) {
        const found = rk.children.find((c) => c.id === keyId);
        if (found) {
          key = found;
          break;
        }
      }
    }
  }

  const isEdit = Boolean(key);
  const spaces = Array.isArray(configState?.spaces) ? configState.spaces : [];
  const scenes = Array.isArray(configState?.scenes) ? configState.scenes : [];
  const availableActionTypes = parentFolder
    ? DECK_ACTION_TYPES.filter((a) => a.id !== 'folder')
    : DECK_ACTION_TYPES;

  const currentAccent = key?.accent || '#a78bfa';
  const currentIcon = key?.icon || 'zap';
  const currentCustomIcon = key?.customIcon || '';
  const currentDisplayMode = key?.displayMode === 'text' ? 'text' : 'icon';
  const currentIconText = key?.iconText || '';
  const currentActionType = key?.actionType || 'launch_app';
  const currentKind = key?.kind || 'app';
  const currentColSpan = Number(key?.colSpan) === 2 ? 2 : currentActionType === 'clock' ? 2 : 1;
  const currentWindowStyle = key?.windowStyle || 'normal';
  const currentMediaKey = currentActionType === 'media_key' ? key?.target || 'play_pause' : 'play_pause';
  const currentSystemControl =
    currentActionType === 'system_control' ? key?.target || 'lock_screen' : 'lock_screen';
  const currentSnippetText = currentActionType === 'text_snippet' ? String(key?.target || '') : '';
  const currentAutoReturn = Boolean(key?.autoReturn);
  const DESTRUCTIVE_SYS_CTRLS = ['shutdown', 'restart', 'sign_out'];
  const currentConfirmRequired =
    currentActionType === 'folder' || currentActionType === 'clock'
      ? false
      : typeof key?.confirmRequired === 'boolean'
        ? key.confirmRequired
        : (currentActionType === 'system_control' && DESTRUCTIVE_SYS_CTRLS.includes(currentSystemControl)) ||
          (currentActionType === 'macro' &&
            Array.isArray(key?.macroSteps) &&
            key.macroSteps.some(
              (st) => st.type === 'system_control' && DESTRUCTIVE_SYS_CTRLS.includes(st.target)
            ));
  const currentIotSceneId =
    currentActionType === 'iot_scene' ? key?.target || scenes[0]?.id || '' : scenes[0]?.id || '';
  const currentIotSpaceId =
    currentActionType === 'iot_device' || currentActionType === 'iot_space'
      ? key?.iotSpaceId || spaces[0]?.id || ''
      : spaces[0]?.id || '';
  const initSpaceObj = spaces.find((s) => s.id === currentIotSpaceId) || spaces[0] || null;
  const currentIotDeviceId =
    currentActionType === 'iot_device'
      ? key?.iotDeviceId || initSpaceObj?.devices?.[0]?.id || ''
      : initSpaceObj?.devices?.[0]?.id || '';
  const currentIotAction = key?.iotAction || 'toggle';
  const initialMacroSteps =
    currentActionType === 'macro' && Array.isArray(key?.macroSteps)
      ? key.macroSteps.map((s, idx) => ({ ...s, id: s.id || `ms-${idx}` }))
      : [];

  const rawHotkeyTarget = currentActionType === 'hotkey' ? String(key?.target || '') : '';
  const initialHotkeyMode = rawHotkeyTarget.toLowerCase().startsWith('text:') ? 'text' : 'combo';
  const initialHotkeyValue =
    initialHotkeyMode === 'text' ? rawHotkeyTarget.slice(5) : rawHotkeyTarget;
  const selectedMulti = new Set(key?.multiTargets || []);
  const candidateMultiKeys = pc.keys.filter(
    (k) => k.id !== key?.id && k.actionType !== 'multi_launch' && k.actionType !== 'folder'
  );

  const goBack = () => {
    subView = null;
    activeView = 'deck';
    selectedDeckPcId = pc.id;
    selectedDeckFolderId = parentFolder?.id || null;
    renderAll();
  };

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(currentAccent)}">${getIcon(currentIcon)}</div>
        <div>
          <h2>${isEdit ? 'Stream Deck Tuşunu Düzenle' : parentFolder ? 'Klasöre Yeni Tuş Ekle' : 'Yeni Stream Deck Tuşu Ekle'}</h2>
          <p>Hedef PC: <strong>${escapeHtml(pc.name)}</strong> ${pc.online ? '• Çevrimiçi' : '• Çevrimdışı'}${parentFolder ? ` • Klasör: <strong>${escapeHtml(parentFolder.title)}</strong>` : ''}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" class="admin-back-btn" data-page-back>
          ${getIcon('chevronLeft')}
          <span>Stream Deck</span>
        </button>
      </div>
    </div>

    <form id="page-deck-key-form" class="admin-split-layout" autocomplete="off">
      <section class="admin-card admin-split-form-card">
        <div class="admin-step-head">
          <div class="admin-step-head-left">
            <span class="admin-step-badge">1</span>
            <div>
              <div class="admin-step-title">Tuş Bilgileri &amp; Aksiyon</div>
              <div class="admin-step-desc">Sağdaki PC program listesinden seçebilir veya manuel tanımlayabilirsiniz</div>
            </div>
          </div>
        </div>

        <div class="admin-form-grid">
          <div class="admin-field">
            <label for="dk-title">Tuş Adı</label>
            <input id="dk-title" name="title" type="text" class="admin-input" value="${escapeHtml(key?.title || '')}" placeholder="Örn: Photoshop, VS Code" required maxlength="48" />
          </div>
          <div class="admin-field">
            <label for="dk-sub">Alt Açıklama</label>
            <input id="dk-sub" name="sub" type="text" class="admin-input" value="${escapeHtml(key?.sub || '')}" placeholder="Örn: Grafik Düzenleyici" maxlength="64" />
          </div>

          <div class="admin-field">
            <label>Aksiyon Tipi</label>
            ${buildCustomSelectHTML('dk-action-type', 'actionType', availableActionTypes, currentActionType)}
          </div>
          <div class="admin-field">
            <label>Deck Kategorisi</label>
            ${buildCustomSelectHTML('dk-kind', 'kind', DECK_CATEGORIES, currentKind)}
          </div>

          <div class="admin-field is-full ${currentActionType === 'launch_app' || currentActionType === 'open_folder' || currentActionType === 'open_url' ? '' : 'hidden'}" id="dk-target-text-wrap">
            <label for="dk-target" id="dk-target-label">Hedef Uygulama Yolu (.exe / .lnk)</label>
            <div class="deck-target-row">
              <input id="dk-target" name="target" type="text" class="admin-input" value="${escapeHtml(currentActionType === 'media_key' ? '' : key?.target || '')}" placeholder="C:\\Program Files\\...\\app.exe" maxlength="420" />
              <button
                type="button"
                id="btn-dk-browse"
                class="deck-browse-btn ${currentActionType === 'launch_app' || currentActionType === 'open_folder' ? '' : 'hidden'}"
                title="Windows Gezgini penceresi açarak program veya klasör seç"
              >
                ${getIcon('folder')}
                <span id="btn-dk-browse-label">PC'den Seç</span>
              </button>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'launch_app' || currentActionType === 'open_folder' ? '' : 'hidden'}" id="dk-window-style-wrap">
            <label>Pencere Açılış Modu</label>
            <div class="segment-group" id="dk-window-style-group">
              <button type="button" class="segment-btn ${currentWindowStyle === 'normal' ? 'active' : ''}" data-dk-winstyle="normal">Normal</button>
              <button type="button" class="segment-btn ${currentWindowStyle === 'maximized' ? 'active' : ''}" data-dk-winstyle="maximized">Tam Ekran</button>
              <button type="button" class="segment-btn ${currentWindowStyle === 'minimized' ? 'active' : ''}" data-dk-winstyle="minimized">Simge Durumu</button>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'media_key' ? '' : 'hidden'}" id="dk-target-media-wrap">
            <label>Medya / Ses Komutu</label>
            ${buildCustomSelectHTML('dk-media-key', 'mediaKey', DECK_MEDIA_KEYS, currentMediaKey)}
          </div>

          <div class="admin-field is-full ${currentActionType === 'hotkey' ? '' : 'hidden'}" id="dk-target-hotkey-wrap">
            <label>Klavye Kısayolu veya Metin Yazdırma</label>
            <div class="segment-group" id="dk-hotkey-mode-group" style="margin-bottom:8px">
              <button type="button" class="segment-btn ${initialHotkeyMode === 'combo' ? 'active' : ''}" data-dk-hkmode="combo">Tuş Kombinasyonu</button>
              <button type="button" class="segment-btn ${initialHotkeyMode === 'text' ? 'active' : ''}" data-dk-hkmode="text">Metin Yazdır</button>
            </div>
            <div class="deck-target-row">
              <input
                id="dk-hotkey-input"
                type="text"
                class="admin-input"
                value="${escapeHtml(initialHotkeyValue)}"
                placeholder="${initialHotkeyMode === 'text' ? 'Örn: Merhaba, otomatik metin...' : 'Örn: Ctrl+Shift+M, Alt+Tab, Win+D, F5'}"
                maxlength="190"
              />
              <button
                type="button"
                id="btn-dk-record-hotkey"
                class="deck-browse-btn ${initialHotkeyMode === 'combo' ? '' : 'hidden'}"
                title="Tıklayıp klavyeden istediğiniz tuş kombinasyonuna basın"
              >
                <span id="btn-dk-record-label">Tuş Kaydet</span>
              </button>
            </div>
            <div class="deck-hotkey-chips ${initialHotkeyMode === 'combo' ? '' : 'hidden'}" id="dk-hotkey-chips">
              ${DECK_HOTKEY_PRESETS.map(
                (p) =>
                  `<button type="button" class="deck-hotkey-chip" data-hk-preset="${escapeHtml(p.combo)}" title="${escapeHtml(p.label)}"><strong>${escapeHtml(p.combo)}</strong> <span>${escapeHtml(p.label)}</span></button>`
              ).join('')}
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'system_control' ? '' : 'hidden'}" id="dk-target-sysctrl-wrap">
            <label>PC Cihaz / Sistem Kontrolü</label>
            ${buildCustomSelectHTML('dk-system-control', 'systemControl', DECK_SYSTEM_CONTROLS, currentSystemControl)}
            <div class="admin-guide-bar" style="margin-top:8px">
              <span><strong>Güvenlik:</strong> <em>Bilgisayarı Kapat</em>, <em>Yeniden Başlat</em> ve <em>Oturumu Kapat</em> tuşlarında tablette tek dokunuşluk onay penceresi açılır; diğer kontroller anında çalışır.</span>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'lock_screen' ? '' : 'hidden'}" id="dk-target-lock-wrap">
            <div class="admin-guide-bar" style="margin:0">
              <span><strong>Win + L Ekran Kilidi:</strong> Tuşa basıldığında hedef Windows bilgisayarın oturumu anında kilitlenir; ek yol girmenize gerek yoktur.</span>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'text_snippet' ? '' : 'hidden'}" id="dk-target-snippet-wrap">
            <label for="dk-snippet-input">Yapıştırılacak Metin / Komut Şablonu</label>
            <textarea
              id="dk-snippet-input"
              class="admin-input deck-snippet-textarea"
              rows="4"
              maxlength="1500"
              placeholder="Örn: Merhaba, talebiniz işleme alınmıştır.&#10;veya çok satırlı terminal komutu..."
            >${escapeHtml(currentSnippetText)}</textarea>
          </div>

          <div class="admin-field is-full ${currentActionType === 'folder' ? '' : 'hidden'}" id="dk-target-folder-wrap">
            <label>Klasör Davranışı</label>
            <label class="deck-check-tile ${currentAutoReturn ? 'is-checked' : ''}" id="dk-folder-autoreturn-tile">
              <input type="checkbox" id="dk-folder-autoreturn" ${currentAutoReturn ? 'checked' : ''} />
              <span class="deck-check-meta">
                <span class="deck-check-title">Tuşa Basınca Otomatik Ana Ekrana Dön</span>
                <span class="deck-check-sub">Aktifken klasör içinde bir aksiyon çalıştırdığınızda otomatik ana Deck ekranına dönülür.</span>
              </span>
            </label>
            <div class="admin-guide-bar" style="margin-top:8px">
              <span><strong>Bilgi:</strong> Klasörü kaydettikten sonra Tuşlar listesinde <em>"İçeriği"</em> butonuna basarak içine alt tuşlar ekleyebilirsiniz.</span>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'iot_scene' ? '' : 'hidden'}" id="dk-target-iot-scene-wrap">
            <label for="dk-iot-scene-select">Çalıştırılacak IoT Senaryosu</label>
            ${
              scenes.length === 0
                ? `<div class="admin-empty-state">Henüz IoT senaryosu tanımlanmamış.</div>`
                : `<select id="dk-iot-scene-select" class="admin-input">
                    ${scenes
                      .map(
                        (sc) =>
                          `<option value="${escapeHtml(sc.id)}" ${sc.id === currentIotSceneId ? 'selected' : ''}>${escapeHtml(sc.name)}</option>`
                      )
                      .join('')}
                  </select>`
            }
          </div>

          <div class="admin-field is-full ${currentActionType === 'iot_device' || currentActionType === 'iot_space' ? '' : 'hidden'}" id="dk-target-iot-space-wrap">
            <div class="deck-iot-picker-grid">
              <div>
                <label for="dk-iot-space-select">IoT Oda / Alan</label>
                <select id="dk-iot-space-select" class="admin-input">
                  ${spaces
                    .map(
                      (sp) =>
                        `<option value="${escapeHtml(sp.id)}" ${sp.id === currentIotSpaceId ? 'selected' : ''}>${escapeHtml(sp.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="${currentActionType === 'iot_device' ? '' : 'hidden'}" id="dk-iot-device-col">
                <label for="dk-iot-device-select">IoT Cihaz</label>
                <select id="dk-iot-device-select" class="admin-input"></select>
              </div>
            </div>
            <div style="margin-top:10px">
              <label>İşlem</label>
              <div class="segment-group" id="dk-iot-action-group">
                <button type="button" class="segment-btn ${currentIotAction === 'toggle' ? 'active' : ''}" data-dk-iot-action="toggle">Aç / Kapa (Toggle)</button>
                <button type="button" class="segment-btn ${currentIotAction === 'on' ? 'active' : ''}" data-dk-iot-action="on">Sadece Aç</button>
                <button type="button" class="segment-btn ${currentIotAction === 'off' ? 'active' : ''}" data-dk-iot-action="off">Sadece Kapa</button>
              </div>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'macro' ? '' : 'hidden'}" id="dk-target-macro-wrap">
            <div class="deck-macro-head">
              <label style="margin:0">Gelişmiş Makro Adımları (Sıralı Akış)</label>
              <div class="deck-macro-quick-btns">
                <button type="button" class="admin-icon-action" data-macro-add="iot_scene">+ IoT Senaryo</button>
                <button type="button" class="admin-icon-action" data-macro-add="iot_device">+ IoT Cihaz</button>
                <button type="button" class="admin-icon-action" data-macro-add="launch_app">+ Uygulama</button>
                <button type="button" class="admin-icon-action" data-macro-add="delay">+ Bekle (1sn)</button>
                <button type="button" class="admin-icon-action" data-macro-add="text_snippet">+ Metin</button>
              </div>
            </div>
            <div id="dk-macro-steps-list" class="deck-macro-steps-list"></div>
            <div class="admin-guide-bar" style="margin-top:8px">
              <span><strong>Çevrimdışı Koruması:</strong> Hedef PC çevrimdışı olsa bile makro içindeki IoT adımları çalışmaya devam eder ve PC adımları için kısa uyarı gösterilir.</span>
            </div>
          </div>

          <div class="admin-field is-full ${currentActionType === 'multi_launch' ? '' : 'hidden'}" id="dk-target-multi-wrap">
            <label>Birlikte Çalıştırılacak Tuşları Seçin</label>
            ${
              candidateMultiKeys.length === 0
                ? `<div class="admin-empty-state">Çoklu aksiyon oluşturmak için önce bu PC'ye en az bir tekil tuş ekleyin.</div>`
                : `<div class="deck-multi-picker">
                    ${candidateMultiKeys
                      .map(
                        (ck) => `
                      <label class="deck-multi-row">
                        <input type="checkbox" name="multiTargets" value="${escapeHtml(ck.id)}" ${selectedMulti.has(ck.id) ? 'checked' : ''} />
                        <span><strong>${escapeHtml(ck.title)}</strong> — ${escapeHtml(getDeckActionLabel(ck.actionType))}</span>
                      </label>
                    `
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <div class="admin-field is-full ${currentActionType === 'folder' || currentActionType === 'clock' ? 'hidden' : ''}" id="dk-confirm-required-wrap">
            <label>Güvenlik Onayı (İsteğe Bağlı)</label>
            <label class="deck-check-tile ${currentConfirmRequired ? 'is-checked' : ''}" id="dk-confirm-required-tile">
              <input type="checkbox" id="dk-confirm-required" ${currentConfirmRequired ? 'checked' : ''} />
              <span class="deck-check-meta">
                <span class="deck-check-title">Çalıştırmadan Önce Onay İste</span>
                <span class="deck-check-sub">Aktifken Stream Deck'te bu tuşa basıldığında doğrudan çalışmaz; önce tek dokunuşluk "Evet, Çalıştır" onay penceresi açılır.</span>
              </span>
            </label>
          </div>

          <div class="admin-field is-full">
            <label>Kart Genişliği (Izgara Sütun Alanı)</label>
            <div class="segment-group" id="dk-colspan-group">
              <button type="button" class="segment-btn ${currentColSpan === 1 ? 'active' : ''}" data-dk-colspan="1">1 Sütun (Standart)</button>
              <button type="button" class="segment-btn ${currentColSpan === 2 ? 'active' : ''}" data-dk-colspan="2">2 Sütun (Geniş)</button>
            </div>
          </div>

          <div class="admin-field is-full">
            <label>Tuş Vurgu Rengi</label>
            <div class="color-picker-row">
              ${ACCENT_PRESETS.map(
                (hex) => `
                <button type="button" class="color-swatch ${hex.toLowerCase() === currentAccent.toLowerCase() ? 'active' : ''}" data-color-swatch="${hex}" style="background:${hex}"></button>
              `
              ).join('')}
              <input type="color" name="accent" class="color-native-input" data-color-native value="${escapeHtml(currentAccent)}" />
            </div>
          </div>

          <div class="admin-field is-full">
            <label>Buton Görünümü (İkon veya Kısa Yazı)</label>
            <div class="segment-group" id="dk-display-mode-group">
              <button type="button" class="segment-btn ${currentDisplayMode === 'icon' ? 'active' : ''}" data-dk-display-mode="icon">İkon / Özel Görsel</button>
              <button type="button" class="segment-btn ${currentDisplayMode === 'text' ? 'active' : ''}" data-dk-display-mode="text">İkon Yerine Kısa Yazı</button>
            </div>
            <div class="admin-card-sub" style="margin-top:4px">Hızlı cevaplar veya klasörler için <strong>İkon Yerine Kısa Yazı</strong> seçerseniz, Stream Deck sadece-ikon modunda olsa bile butonun ortasında okunaklı metin görünür.</div>
          </div>

          <div class="admin-field is-full ${currentDisplayMode === 'text' ? '' : 'hidden'}" id="dk-text-face-wrap">
            <label for="dk-icon-text">Buton Üzerinde Görünecek Kısa Yazı (İsteğe Bağlı)</label>
            <div class="deck-text-face-editor">
              <div class="deck-text-face-input-col">
                <div class="deck-text-format-bar" id="dk-text-format-bar" role="toolbar" aria-label="Metin Biçimlendirme">
                  <button type="button" class="deck-fmt-btn" data-fmt-open="&lt;b&gt;" data-fmt-close="&lt;/b&gt;" title="Kalın (Ctrl+B) — &lt;b&gt;...&lt;/b&gt;"><b>B</b></button>
                  <button type="button" class="deck-fmt-btn" data-fmt-open="&lt;i&gt;" data-fmt-close="&lt;/i&gt;" title="İtalik (Ctrl+I) — &lt;i&gt;...&lt;/i&gt;"><i>I</i></button>
                  <button type="button" class="deck-fmt-btn" data-fmt-open="&lt;u&gt;" data-fmt-close="&lt;/u&gt;" title="Altı Çizili (Ctrl+U) — &lt;u&gt;...&lt;/u&gt;"><u>U</u></button>
                  <span class="deck-fmt-sep" aria-hidden="true"></span>
                  <button type="button" class="deck-fmt-btn is-badge-btn" data-fmt-open="*" data-fmt-close="*" title="Üst Rozet (Badge) — *...*">*Rozet*</button>
                </div>
                <textarea
                  id="dk-icon-text"
                  name="iconText"
                  rows="4"
                  maxlength="180"
                  class="admin-input deck-snippet-textarea"
                  placeholder="Boş bırakırsanız Tuş Başlığı kullanılır.&#10;Örn: *100 ADET*&#10;Telefon Standı&#10;&lt;b&gt;HAKKINDA&lt;/b&gt;"
                >${escapeHtml(currentIconText)}</textarea>
                <div class="admin-card-sub" style="margin-top:4px">Alt satır için <strong>Enter</strong>, rozet için <code>*...*</code>, stil için <code>&lt;b&gt;</code>, <code>&lt;i&gt;</code>, <code>&lt;u&gt;</code> kullanın (en fazla 4 satır).</div>
              </div>
              <div class="deck-text-face-preview-wrap">
                <div class="deck-text-face-preview" id="dk-text-face-preview" style="--preview-accent:${escapeHtml(currentAccent)}">
                  <span id="dk-text-face-preview-text">${escapeHtml(currentIconText || key?.title || 'Önizleme').replace(/\n/g, '<br />')}</span>
                </div>
                <span class="deck-text-face-preview-cap">Canlı Buton Önizleme</span>
              </div>
            </div>
          </div>

          <div class="admin-field is-full ${currentDisplayMode === 'icon' ? '' : 'hidden'}" id="dk-custom-icon-field">
            <label>Özel Tuş Görseli (PNG / JPG / WebP — Panodan Yapıştır veya Yükle)</label>
            <div class="deck-custom-icon-box" id="dk-custom-icon-dropzone" tabindex="0">
              <div class="deck-custom-icon-left">
                <div class="deck-custom-icon-preview" id="dk-custom-icon-preview">
                  ${currentCustomIcon ? `<img src="${escapeHtml(currentCustomIcon)}" alt="Özel ikon" />` : getIcon(currentIcon)}
                </div>
                <div>
                  <div class="admin-card-title" style="font-size:0.84rem" id="dk-custom-icon-status">
                    ${currentCustomIcon ? 'Özel görsel aktif' : 'Standart SVG ikon kullanılıyor'}
                  </div>
                  <div class="admin-card-sub" style="margin-top:2px">Görsele sağ tıklayıp <strong>Resmi kopyala</strong> → burada <strong>Ctrl+V</strong> yapın veya sürükleyip bırakın (256×256 optimize).</div>
                </div>
              </div>
              <div class="admin-row-actions">
                <input type="file" id="dk-custom-icon-file" accept="image/png,image/jpeg,image/webp" class="hidden" />
                <button type="button" class="admin-icon-action" id="btn-dk-paste-icon">Panodan Yapıştır</button>
                <button type="button" class="admin-icon-action" id="btn-dk-upload-icon">Dosya Seç</button>
                <button type="button" class="admin-icon-action is-delete ${currentCustomIcon ? '' : 'hidden'}" id="btn-dk-clear-icon">Kaldır</button>
              </div>
            </div>
          </div>

          <div class="admin-field is-full ${currentDisplayMode === 'icon' ? '' : 'hidden'}" id="dk-std-icon-field">
            <label>Standart Tuş İkonu (Özel görsel yoksa kullanılır)</label>
            ${buildIconPickerHTML('icon', currentIcon)}
          </div>

          <div class="admin-field is-full">
            <div class="admin-actions-row">
              <button type="button" class="admin-btn admin-btn-secondary" data-page-back>Vazgeç</button>
              <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>${isEdit ? 'Tuşu Kaydet' : 'Tuşu Oluştur'}</span></button>
            </div>
          </div>
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-step-head">
          <div class="admin-step-head-left">
            <span class="admin-step-badge">2</span>
            <div>
              <div class="admin-step-title">PC'deki Kurulu Programlardan Seç</div>
              <div class="admin-step-desc">Ajanın Başlat Menüsü'nden taradığı uygulamalara tıklayarak formu otomatik doldurun</div>
            </div>
          </div>
          <button type="button" class="admin-icon-action" id="btn-picker-rescan" ${pc.online ? '' : 'disabled'}>Yenile</button>
        </div>

        <div class="segment-group" id="dk-app-cat-tabs" style="margin-bottom:10px">
          <button type="button" class="segment-btn active" data-app-cat="all">Tümü (<span id="dk-cat-all-count">0</span>)</button>
          <button type="button" class="segment-btn" data-app-cat="pwa">Web Uygulamaları / PWA (<span id="dk-cat-pwa-count">0</span>)</button>
          <button type="button" class="segment-btn" data-app-cat="app">Uygulamalar (<span id="dk-cat-app-count">0</span>)</button>
        </div>

        <div class="admin-field" style="margin-bottom:10px">
          <input id="dk-app-search" type="text" class="admin-input" placeholder="Program veya PWA ara (örn: YouTube Music, CRM, Photoshop)..." />
        </div>

        <div id="dk-apps-picker-container" class="deck-app-picker-list">
          <div class="admin-empty-state">Program listesi yükleniyor...</div>
        </div>
      </section>
    </form>
  `;

  const form = document.getElementById('page-deck-key-form');
  bindIconPickers(form);
  bindColorPickers(form);
  bindCustomSelects(form);
  mainEl.querySelectorAll('[data-page-back]').forEach((b) => b.addEventListener('click', goBack));

  const actionInput = form.querySelector('input[name="actionType"]');
  const textWrap = document.getElementById('dk-target-text-wrap');
  const textLabel = document.getElementById('dk-target-label');
  const targetInput = document.getElementById('dk-target');
  const browseBtn = document.getElementById('btn-dk-browse');
  const browseLabel = document.getElementById('btn-dk-browse-label');
  const winStyleWrap = document.getElementById('dk-window-style-wrap');
  const mediaWrap = document.getElementById('dk-target-media-wrap');
  const hotkeyWrap = document.getElementById('dk-target-hotkey-wrap');
  const sysCtrlWrap = document.getElementById('dk-target-sysctrl-wrap');
  const lockWrap = document.getElementById('dk-target-lock-wrap');
  const snippetWrap = document.getElementById('dk-target-snippet-wrap');
  const snippetInputEl = document.getElementById('dk-snippet-input');
  const folderWrap = document.getElementById('dk-target-folder-wrap');
  const folderAutoReturnEl = document.getElementById('dk-folder-autoreturn');
  const folderAutoReturnTile = document.getElementById('dk-folder-autoreturn-tile');
  const iotSceneWrap = document.getElementById('dk-target-iot-scene-wrap');
  const iotSceneSelect = document.getElementById('dk-iot-scene-select');
  const iotSpaceWrap = document.getElementById('dk-target-iot-space-wrap');
  const iotSpaceSelect = document.getElementById('dk-iot-space-select');
  const iotDeviceCol = document.getElementById('dk-iot-device-col');
  const iotDeviceSelect = document.getElementById('dk-iot-device-select');
  const macroWrap = document.getElementById('dk-target-macro-wrap');
  const macroStepsListEl = document.getElementById('dk-macro-steps-list');
  const multiWrap = document.getElementById('dk-target-multi-wrap');
  const confirmRequiredWrap = document.getElementById('dk-confirm-required-wrap');
  const confirmRequiredTile = document.getElementById('dk-confirm-required-tile');
  const confirmRequiredEl = document.getElementById('dk-confirm-required');
  const sysCtrlInput = form.querySelector('input[name="systemControl"]');

  let selectedWindowStyle = currentWindowStyle;
  let selectedColSpan = currentColSpan;
  let selectedCustomIcon = currentCustomIcon;
  let selectedDisplayMode = currentDisplayMode;
  let userTouchedDisplayMode = false;
  let userTouchedConfirm = false;
  let selectedIotAction = currentIotAction;
  let macroSteps = initialMacroSteps.map((s) => ({ ...s }));
  let hotkeyMode = initialHotkeyMode;
  let isRecordingHotkey = false;

  folderAutoReturnEl?.addEventListener('change', () => {
    folderAutoReturnTile?.classList.toggle('is-checked', Boolean(folderAutoReturnEl.checked));
  });

  function setConfirmRequiredUI(checked) {
    if (confirmRequiredEl) confirmRequiredEl.checked = Boolean(checked);
    confirmRequiredTile?.classList.toggle('is-checked', Boolean(checked));
  }

  confirmRequiredEl?.addEventListener('change', () => {
    userTouchedConfirm = true;
    confirmRequiredTile?.classList.toggle('is-checked', Boolean(confirmRequiredEl.checked));
  });

  sysCtrlInput?.addEventListener('change', () => {
    if (!isEdit && !userTouchedConfirm && actionInput?.value === 'system_control') {
      setConfirmRequiredUI(DESTRUCTIVE_SYS_CTRLS.includes(sysCtrlInput.value));
    }
  });

  function populateIotDeviceOptions(spaceId, preferDeviceId = '') {
    if (!iotDeviceSelect) return;
    const sp = spaces.find((s) => s.id === spaceId) || spaces[0] || null;
    const devs = Array.isArray(sp?.devices) ? sp.devices : [];
    if (devs.length === 0) {
      iotDeviceSelect.innerHTML = '<option value="">Bu odada cihaz yok</option>';
      return;
    }
    const chosenId = devs.some((d) => d.id === preferDeviceId) ? preferDeviceId : devs[0].id;
    iotDeviceSelect.innerHTML = devs
      .map(
        (d) =>
          `<option value="${escapeHtml(d.id)}" ${d.id === chosenId ? 'selected' : ''}>${escapeHtml(d.name)}</option>`
      )
      .join('');
  }

  populateIotDeviceOptions(currentIotSpaceId, currentIotDeviceId);
  iotSpaceSelect?.addEventListener('change', () => {
    populateIotDeviceOptions(iotSpaceSelect.value, '');
  });

  document.getElementById('dk-iot-action-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dk-iot-action]');
    if (!btn) return;
    selectedIotAction = btn.dataset.dkIotAction || 'toggle';
    document.querySelectorAll('#dk-iot-action-group .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
  });

  // --- Gelişmiş Makro Adım Oluşturucu ---
  function createDefaultMacroStep(type = 'launch_app') {
    const firstSpace = spaces[0] || null;
    const firstDev = firstSpace?.devices?.[0] || null;
    const firstScene = scenes[0] || null;
    return {
      id: `ms-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      target:
        type === 'media_key'
          ? 'play_pause'
          : type === 'system_control'
            ? 'lock_screen'
            : type === 'iot_scene'
              ? firstScene?.id || ''
              : '',
      windowStyle: 'normal',
      delayMs: type === 'delay' ? 1000 : 0,
      iotSpaceId: type === 'iot_device' || type === 'iot_space' ? firstSpace?.id || '' : '',
      iotDeviceId: type === 'iot_device' ? firstDev?.id || '' : '',
      iotSceneId: type === 'iot_scene' ? firstScene?.id || '' : '',
      iotAction: 'toggle',
    };
  }

  function renderMacroStepValueField(step, idx) {
    if (step.type === 'delay') {
      return `<div class="deck-macro-inline">
        <input type="number" class="admin-input" data-macro-field="delayMs" data-macro-idx="${idx}" min="100" max="30000" step="100" value="${Number(step.delayMs) || 1000}" />
        <span class="deck-macro-unit">ms</span>
      </div>`;
    }
    if (step.type === 'media_key') {
      return `<select class="admin-input" data-macro-field="target" data-macro-idx="${idx}">
        ${DECK_MEDIA_KEYS.map((m) => `<option value="${escapeHtml(m.id)}" ${m.id === step.target ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
      </select>`;
    }
    if (step.type === 'system_control') {
      return `<select class="admin-input" data-macro-field="target" data-macro-idx="${idx}">
        ${DECK_SYSTEM_CONTROLS.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === step.target ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
      </select>`;
    }
    if (step.type === 'iot_scene') {
      return `<select class="admin-input" data-macro-field="iotSceneId" data-macro-idx="${idx}">
        ${scenes.map((sc) => `<option value="${escapeHtml(sc.id)}" ${sc.id === (step.iotSceneId || step.target) ? 'selected' : ''}>${escapeHtml(sc.name)}</option>`).join('')}
      </select>`;
    }
    if (step.type === 'iot_space') {
      return `<div class="deck-macro-inline">
        <select class="admin-input" data-macro-field="iotSpaceId" data-macro-idx="${idx}">
          ${spaces.map((sp) => `<option value="${escapeHtml(sp.id)}" ${sp.id === step.iotSpaceId ? 'selected' : ''}>${escapeHtml(sp.name)}</option>`).join('')}
        </select>
        <select class="admin-input is-narrow" data-macro-field="iotAction" data-macro-idx="${idx}">
          <option value="toggle" ${step.iotAction === 'toggle' ? 'selected' : ''}>Aç/Kapa</option>
          <option value="on" ${step.iotAction === 'on' ? 'selected' : ''}>Aç</option>
          <option value="off" ${step.iotAction === 'off' ? 'selected' : ''}>Kapa</option>
        </select>
      </div>`;
    }
    if (step.type === 'iot_device') {
      const sp = spaces.find((s) => s.id === step.iotSpaceId) || spaces[0] || null;
      const devs = Array.isArray(sp?.devices) ? sp.devices : [];
      return `<div class="deck-macro-inline">
        <select class="admin-input" data-macro-field="iotSpaceId" data-macro-idx="${idx}">
          ${spaces.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === (sp?.id || '') ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
        <select class="admin-input" data-macro-field="iotDeviceId" data-macro-idx="${idx}">
          ${devs.map((d) => `<option value="${escapeHtml(d.id)}" ${d.id === step.iotDeviceId ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
        </select>
        <select class="admin-input is-narrow" data-macro-field="iotAction" data-macro-idx="${idx}">
          <option value="toggle" ${step.iotAction === 'toggle' ? 'selected' : ''}>Aç/Kapa</option>
          <option value="on" ${step.iotAction === 'on' ? 'selected' : ''}>Aç</option>
          <option value="off" ${step.iotAction === 'off' ? 'selected' : ''}>Kapa</option>
        </select>
      </div>`;
    }
    if (step.type === 'text_snippet') {
      return `<textarea
        rows="3"
        maxlength="1500"
        class="admin-input deck-macro-snippet-textarea"
        data-macro-field="target"
        data-macro-idx="${idx}"
        placeholder="Çok satırlı metin yazabilirsiniz (Enter ile alt satıra geçin — tek mesajda yapıştırılır)..."
      >${escapeHtml(step.target || '')}</textarea>`;
    }
    const placeholders = {
      launch_app: 'C:\\Program Files\\...\\app.exe',
      open_url: 'https://...',
      open_folder: 'C:\\xampp\\htdocs',
      hotkey: 'Ctrl+Shift+M',
    };
    return `<input type="text" class="admin-input" data-macro-field="target" data-macro-idx="${idx}" value="${escapeHtml(step.target || '')}" placeholder="${escapeHtml(placeholders[step.type] || '')}" />`;
  }

  function renderMacroSteps() {
    if (!macroStepsListEl) return;
    if (macroSteps.length === 0) {
      macroStepsListEl.innerHTML = `<div class="admin-empty-state">Henüz adım eklenmedi. Yukarıdaki butonlarla PC, IoT, Bekleme veya Metin adımı ekleyin.</div>`;
      return;
    }
    macroStepsListEl.innerHTML = macroSteps
      .map(
        (step, idx) => `
      <div class="deck-macro-step-row ${step.type === 'text_snippet' ? 'is-multiline-step' : ''}" data-macro-row="${idx}">
        <span class="deck-macro-step-num">${idx + 1}</span>
        <select class="admin-input deck-macro-type-select" data-macro-field="type" data-macro-idx="${idx}">
          ${DECK_MACRO_STEP_TYPES.map((t) => `<option value="${escapeHtml(t.id)}" ${t.id === step.type ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
        </select>
        <div class="deck-macro-value-col">
          ${renderMacroStepValueField(step, idx)}
        </div>
        <div class="deck-macro-step-btns">
          <button type="button" class="scene-reorder-btn" data-macro-move="${idx}" data-dir="-1" title="Yukarı" ${idx === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" class="scene-reorder-btn" data-macro-move="${idx}" data-dir="1" title="Aşağı" ${idx === macroSteps.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" class="scene-reorder-btn is-del" data-macro-del="${idx}" title="Adımı Sil">×</button>
        </div>
      </div>
    `
      )
      .join('');
  }

  renderMacroSteps();

  macroWrap?.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-macro-add]');
    if (addBtn) {
      if (macroSteps.length >= 20) {
        showToast('Bir makroda en fazla 20 adım olabilir.');
        return;
      }
      macroSteps.push(createDefaultMacroStep(addBtn.dataset.macroAdd || 'launch_app'));
      renderMacroSteps();
      return;
    }
    const moveBtn = e.target.closest('[data-macro-move]');
    if (moveBtn) {
      const idx = Number(moveBtn.dataset.macroMove);
      const dir = Number(moveBtn.dataset.dir);
      const targetIdx = idx + dir;
      if (targetIdx >= 0 && targetIdx < macroSteps.length) {
        [macroSteps[idx], macroSteps[targetIdx]] = [macroSteps[targetIdx], macroSteps[idx]];
        renderMacroSteps();
      }
      return;
    }
    const delBtn = e.target.closest('[data-macro-del]');
    if (delBtn) {
      const idx = Number(delBtn.dataset.macroDel);
      if (idx >= 0 && idx < macroSteps.length) {
        macroSteps.splice(idx, 1);
        renderMacroSteps();
      }
    }
  });

  macroStepsListEl?.addEventListener('change', (e) => {
    const el = e.target.closest('[data-macro-field]');
    if (!el) return;
    const idx = Number(el.dataset.macroIdx);
    const field = el.dataset.macroField;
    const step = macroSteps[idx];
    if (!step) return;

    if (field === 'type') {
      macroSteps[idx] = createDefaultMacroStep(el.value);
      renderMacroSteps();
      return;
    }
    if (field === 'iotSpaceId') {
      step.iotSpaceId = el.value;
      if (step.type === 'iot_device') {
        const sp = spaces.find((s) => s.id === el.value);
        step.iotDeviceId = sp?.devices?.[0]?.id || '';
        renderMacroSteps();
      }
      return;
    }
    if (field === 'iotSceneId') {
      step.iotSceneId = el.value;
      step.target = el.value;
      return;
    }
    if (field === 'delayMs') {
      step.delayMs = Math.max(100, Math.min(30000, Math.round(Number(el.value) || 1000)));
      return;
    }
    step[field] = el.value;
  });

  macroStepsListEl?.addEventListener('input', (e) => {
    const el = e.target.closest('[data-macro-field]');
    if (!el || el.tagName === 'SELECT') return;
    const idx = Number(el.dataset.macroIdx);
    const field = el.dataset.macroField;
    const step = macroSteps[idx];
    if (!step) return;
    if (field === 'delayMs') {
      step.delayMs = Math.max(100, Math.min(30000, Math.round(Number(el.value) || 1000)));
    } else {
      step[field] = el.value;
    }
  });

  function syncActionFields(type) {
    const isText = type === 'launch_app' || type === 'open_folder' || type === 'open_url';
    const canBrowse = type === 'launch_app' || type === 'open_folder';
    const hasWinStyle = type === 'launch_app' || type === 'open_folder' || type === 'open_url';
    textWrap?.classList.toggle('hidden', !isText);
    browseBtn?.classList.toggle('hidden', !canBrowse);
    winStyleWrap?.classList.toggle('hidden', !hasWinStyle);
    mediaWrap?.classList.toggle('hidden', type !== 'media_key');
    hotkeyWrap?.classList.toggle('hidden', type !== 'hotkey');
    sysCtrlWrap?.classList.toggle('hidden', type !== 'system_control');
    lockWrap?.classList.toggle('hidden', type !== 'lock_screen');
    snippetWrap?.classList.toggle('hidden', type !== 'text_snippet');
    folderWrap?.classList.toggle('hidden', type !== 'folder');
    iotSceneWrap?.classList.toggle('hidden', type !== 'iot_scene');
    iotSpaceWrap?.classList.toggle('hidden', type !== 'iot_device' && type !== 'iot_space');
    iotDeviceCol?.classList.toggle('hidden', type !== 'iot_device');
    macroWrap?.classList.toggle('hidden', type !== 'macro');
    multiWrap?.classList.toggle('hidden', type !== 'multi_launch');
    confirmRequiredWrap?.classList.toggle('hidden', type === 'folder' || type === 'clock');

    if (type === 'launch_app') {
      if (textLabel) textLabel.textContent = 'Hedef Uygulama Yolu (.exe / .lnk)';
      if (targetInput) targetInput.placeholder = 'C:\\Program Files\\...\\app.exe';
      if (browseLabel) browseLabel.textContent = "PC'den Seç";
    } else if (type === 'open_folder') {
      if (textLabel) textLabel.textContent = 'Hedef Klasör Yolu';
      if (targetInput) targetInput.placeholder = 'C:\\xampp\\htdocs';
      if (browseLabel) browseLabel.textContent = 'Klasör Seç';
    } else if (type === 'open_url') {
      if (textLabel) textLabel.textContent = 'Web Adresi (URL)';
      if (targetInput) targetInput.placeholder = 'https://youtube.com';
    }
  }

  document.getElementById('dk-colspan-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dk-colspan]');
    if (!btn) return;
    selectedColSpan = Number(btn.dataset.dkColspan) === 2 ? 2 : 1;
    document.querySelectorAll('#dk-colspan-group .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
  });

  const displayModeGroup = document.getElementById('dk-display-mode-group');
  const textFaceWrap = document.getElementById('dk-text-face-wrap');
  const iconTextInput = document.getElementById('dk-icon-text');
  const textFacePreviewEl = document.getElementById('dk-text-face-preview');
  const textFacePreviewTextEl = document.getElementById('dk-text-face-preview-text');
  const customIconFieldEl = document.getElementById('dk-custom-icon-field');
  const stdIconFieldEl = document.getElementById('dk-std-icon-field');
  const dkTitleInput = document.getElementById('dk-title');

  function renderSafeAdminInlineHTML(text) {
    const escaped = escapeHtml(String(text || ''));
    const openStack = [];
    const out = escaped.replace(/&lt;(\/?)(b|i|u)&gt;/gi, (_, slash, rawTag) => {
      const tag = rawTag.toLowerCase();
      if (!slash) {
        openStack.push(tag);
        return `<${tag}>`;
      }
      const idx = openStack.lastIndexOf(tag);
      if (idx === -1) return '';
      let closing = '';
      while (openStack.length > idx) {
        closing += `</${openStack.pop()}>`;
      }
      return closing;
    });
    let tail = '';
    while (openStack.length > 0) {
      tail += `</${openStack.pop()}>`;
    }
    return out + tail;
  }

  function formatAdminTextFacePreviewHTML(rawStr) {
    const rawLines = String(rawStr || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4);

    const badges = [];
    const bodyLines = [];
    for (const line of rawLines) {
      const cleaned = line
        .replace(/\*([^*\n]+)\*/g, (_, inner) => {
          const t = inner.trim();
          if (t) badges.push(t);
          return ' ';
        })
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned) bodyLines.push(cleaned);
    }

    if (bodyLines.length === 0 && badges.length > 0) {
      return `<span class="deck-text-body">${badges
        .map((b) => `<span class="deck-text-badge">${renderSafeAdminInlineHTML(b)}</span>`)
        .join('')}</span>`;
    }

    const topBadgesHTML =
      badges.length > 0
        ? `<span class="deck-text-top-badges">${badges
            .map((b) => `<span class="deck-text-badge">${renderSafeAdminInlineHTML(b)}</span>`)
            .join('')}</span>`
        : '';
    const bodyHTML = `<span class="deck-text-body"><span class="deck-text-lines">${bodyLines
      .map((line) => renderSafeAdminInlineHTML(line))
      .join('<br />')}</span></span>`;

    return `${topBadgesHTML}${bodyHTML}`;
  }

  function applyIconTextFormat(openTag, closeTag) {
    if (!iconTextInput) return;
    const val = iconTextInput.value || '';
    const start = iconTextInput.selectionStart ?? val.length;
    const end = iconTextInput.selectionEnd ?? val.length;
    const before = val.slice(0, start);
    const selected = val.slice(start, end);
    const after = val.slice(end);
    const openLower = openTag.toLowerCase();
    const closeLower = closeTag.toLowerCase();

    let nextVal = val;
    let nextStart = start;
    let nextEnd = end;

    if (selected.length > 0) {
      // Seçili metin zaten bu etiketle sarılıysa etiketi kaldır (toggle)
      if (
        selected.length >= openTag.length + closeTag.length &&
        selected.slice(0, openTag.length).toLowerCase() === openLower &&
        selected.slice(-closeTag.length).toLowerCase() === closeLower
      ) {
        const inner = selected.slice(openTag.length, selected.length - closeTag.length);
        nextVal = `${before}${inner}${after}`;
        nextStart = start;
        nextEnd = start + inner.length;
      } else if (
        before.slice(-openTag.length).toLowerCase() === openLower &&
        after.slice(0, closeTag.length).toLowerCase() === closeLower
      ) {
        nextVal = `${before.slice(0, -openTag.length)}${selected}${after.slice(closeTag.length)}`;
        nextStart = start - openTag.length;
        nextEnd = nextStart + selected.length;
      } else {
        nextVal = `${before}${openTag}${selected}${closeTag}${after}`;
        nextStart = start + openTag.length;
        nextEnd = nextStart + selected.length;
      }
    } else {
      nextVal = `${before}${openTag}${closeTag}${after}`;
      nextStart = start + openTag.length;
      nextEnd = nextStart;
    }

    const maxLen = Number(iconTextInput.maxLength) > 0 ? Number(iconTextInput.maxLength) : 180;
    if (nextVal.length > maxLen) {
      showToast(`En fazla ${maxLen} karakter yazılabilir.`);
      return;
    }

    iconTextInput.value = nextVal;
    iconTextInput.focus();
    iconTextInput.setSelectionRange(nextStart, nextEnd);
    syncTextFacePreview();
  }

  const textFormatBar = document.getElementById('dk-text-format-bar');
  textFormatBar?.addEventListener('mousedown', (e) => {
    if (e.target.closest('[data-fmt-open]')) {
      e.preventDefault();
    }
  });
  textFormatBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fmt-open]');
    if (!btn) return;
    applyIconTextFormat(btn.dataset.fmtOpen || '', btn.dataset.fmtClose || '');
  });

  iconTextInput?.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    const k = String(e.key || '').toLowerCase();
    if (k === 'b' || k === 'i' || k === 'u') {
      e.preventDefault();
      applyIconTextFormat(`<${k}>`, `</${k}>`);
    }
  });

  function syncTextFacePreview() {
    const raw = (iconTextInput?.value || '').trim() || (dkTitleInput?.value || '').trim() || 'Önizleme';
    const lines = raw
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 4);
    const displayStr = lines.join('\n') || 'Önizleme';
    if (textFacePreviewTextEl) {
      textFacePreviewTextEl.innerHTML = formatAdminTextFacePreviewHTML(displayStr);
    }
    if (textFacePreviewEl) {
      const hex = form.querySelector('[data-color-native]')?.value || currentAccent;
      textFacePreviewEl.style.setProperty('--preview-accent', hex);
      const m = hex.trim().match(/^#([0-9a-fA-F]{6})$/);
      if (m) {
        const n = parseInt(m[1], 16);
        textFacePreviewEl.style.setProperty(
          '--preview-accent-rgb',
          `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
        );
      }
      const len = displayStr.replace(/<\/?(?:b|i|u)>/gi, '').replace(/[\n*]/g, '').length;
      textFacePreviewEl.dataset.lenTier = lines.length >= 4 || len > 26 ? 'long' : len <= 12 ? 'short' : 'medium';
    }
  }

  function applyDisplayModeUI(mode) {
    selectedDisplayMode = mode === 'text' ? 'text' : 'icon';
    displayModeGroup?.querySelectorAll('[data-dk-display-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.dkDisplayMode === selectedDisplayMode);
    });
    textFaceWrap?.classList.toggle('hidden', selectedDisplayMode !== 'text');
    customIconFieldEl?.classList.toggle('hidden', selectedDisplayMode !== 'icon');
    stdIconFieldEl?.classList.toggle('hidden', selectedDisplayMode !== 'icon');
    if (selectedDisplayMode === 'text') syncTextFacePreview();
  }

  displayModeGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dk-display-mode]');
    if (!btn) return;
    userTouchedDisplayMode = true;
    applyDisplayModeUI(btn.dataset.dkDisplayMode);
  });

  iconTextInput?.addEventListener('input', syncTextFacePreview);
  dkTitleInput?.addEventListener('input', () => {
    if (selectedDisplayMode === 'text') syncTextFacePreview();
  });
  form.querySelectorAll('[data-color-swatch]').forEach((sw) => {
    sw.addEventListener('click', () => requestAnimationFrame(syncTextFacePreview));
  });
  form.querySelector('[data-color-native]')?.addEventListener('input', syncTextFacePreview);
  syncTextFacePreview();

  syncActionFields(currentActionType);
  actionInput?.addEventListener('change', () => {
    const nextType = actionInput.value;
    syncActionFields(nextType);
    if (!isEdit && !userTouchedDisplayMode && nextType === 'text_snippet') {
      applyDisplayModeUI('text');
    }
    if (!isEdit && !userTouchedConfirm) {
      const shouldAutoConfirm =
        nextType === 'system_control' && DESTRUCTIVE_SYS_CTRLS.includes(sysCtrlInput?.value || '');
      setConfirmRequiredUI(shouldAutoConfirm);
    }
    if (nextType === 'clock' && selectedColSpan !== 2) {
      selectedColSpan = 2;
      document.querySelectorAll('#dk-colspan-group .segment-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.dkColspan === '2');
      });
    }
  });

  document.getElementById('dk-window-style-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dk-winstyle]');
    if (!btn) return;
    selectedWindowStyle = btn.dataset.dkWinstyle;
    document.querySelectorAll('#dk-window-style-group .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
  });

  // Klavye kısayolu modu & etkileşimli tuş kaydedici
  const hotkeyInputEl = document.getElementById('dk-hotkey-input');
  const recordHotkeyBtn = document.getElementById('btn-dk-record-hotkey');
  const recordHotkeyLabel = document.getElementById('btn-dk-record-label');
  const hotkeyChipsEl = document.getElementById('dk-hotkey-chips');

  function stopHotkeyRecording() {
    isRecordingHotkey = false;
    recordHotkeyBtn?.classList.remove('is-recording');
    if (recordHotkeyLabel) recordHotkeyLabel.textContent = 'Tuş Kaydet';
  }

  document.getElementById('dk-hotkey-mode-group')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dk-hkmode]');
    if (!btn) return;
    hotkeyMode = btn.dataset.dkHkmode === 'text' ? 'text' : 'combo';
    stopHotkeyRecording();
    document.querySelectorAll('#dk-hotkey-mode-group .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    recordHotkeyBtn?.classList.toggle('hidden', hotkeyMode !== 'combo');
    hotkeyChipsEl?.classList.toggle('hidden', hotkeyMode !== 'combo');
    if (hotkeyInputEl) {
      hotkeyInputEl.placeholder =
        hotkeyMode === 'text'
          ? 'Örn: Merhaba, otomatik metin...'
          : 'Örn: Ctrl+Shift+M, Alt+Tab, Win+D, F5';
    }
  });

  hotkeyChipsEl?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-hk-preset]');
    if (!chip) return;
    stopHotkeyRecording();
    if (hotkeyInputEl) hotkeyInputEl.value = chip.dataset.hkPreset;
  });

  recordHotkeyBtn?.addEventListener('click', () => {
    if (isRecordingHotkey) {
      stopHotkeyRecording();
      return;
    }
    isRecordingHotkey = true;
    recordHotkeyBtn.classList.add('is-recording');
    if (recordHotkeyLabel) recordHotkeyLabel.textContent = 'Tuşa Basın...';
    hotkeyInputEl?.focus();
  });

  const handleHotkeyCapture = (e) => {
    if (!isRecordingHotkey) return;
    if (!document.getElementById('page-deck-key-form')) {
      document.removeEventListener('keydown', handleHotkeyCapture, true);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const rawKey = e.key;
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(rawKey)) return;

    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.shiftKey) parts.push('Shift');
    if (e.altKey) parts.push('Alt');
    if (e.metaKey) parts.push('Win');

    let keyName = rawKey;
    if (keyName === ' ') keyName = 'Space';
    else if (keyName === 'Escape') keyName = 'Esc';
    else if (keyName.startsWith('Arrow')) keyName = keyName.slice(5);
    else if (keyName.length === 1) keyName = keyName.toUpperCase();

    parts.push(keyName);
    if (hotkeyInputEl) hotkeyInputEl.value = parts.join('+');
    stopHotkeyRecording();
  };
  document.addEventListener('keydown', handleHotkeyCapture, true);

  // Hedef PC'de yerel Windows Gezgini (Gözat) penceresini aç
  browseBtn?.addEventListener('click', async () => {
    const mode = actionInput?.value === 'open_folder' ? 'folder' : 'file';
    browseBtn.disabled = true;
    const prevLabel = browseLabel?.textContent || "PC'den Seç";
    if (browseLabel) browseLabel.textContent = "PC'de Gezgin Açık...";
    showToast(`"${pc.name}" ekranında Windows Gezgini açıldı; program veya klasörü seçin.`);
    try {
      const res = await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(pc.id)}/browse`, {
        method: 'POST',
        body: JSON.stringify({
          mode,
          initialPath: targetInput?.value.trim() || '',
        }),
      });
      if (res.cancelled) {
        showToast('Seçim iptal edildi.');
      } else if (res.path) {
        if (targetInput) targetInput.value = res.path;
        const titleEl = document.getElementById('dk-title');
        if (titleEl && !titleEl.value.trim() && res.name) {
          titleEl.value = res.name.slice(0, 48);
        }
        showToast(`Seçildi: ${res.path}`);
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      browseBtn.disabled = false;
      if (browseLabel) browseLabel.textContent = prevLabel;
    }
  });

  // Özel PNG/JPG/WebP Tuş Görseli Yükleme + Panodan Yapıştırma (Ctrl+V) + Sürükle-Bırak
  const dropzoneEl = document.getElementById('dk-custom-icon-dropzone');
  const fileInputEl = document.getElementById('dk-custom-icon-file');
  const pasteBtnEl = document.getElementById('btn-dk-paste-icon');
  const uploadBtnEl = document.getElementById('btn-dk-upload-icon');
  const clearIconBtnEl = document.getElementById('btn-dk-clear-icon');
  const previewBoxEl = document.getElementById('dk-custom-icon-preview');
  const iconStatusEl = document.getElementById('dk-custom-icon-status');
  let iconUploading = false;

  function syncCustomIconPreview() {
    if (selectedCustomIcon) {
      if (previewBoxEl) previewBoxEl.innerHTML = `<img src="${escapeHtml(selectedCustomIcon)}" alt="Özel ikon" />`;
      if (iconStatusEl) iconStatusEl.textContent = 'Özel görsel aktif';
      clearIconBtnEl?.classList.remove('hidden');
    } else {
      const fallbackSvg = form.querySelector('input[name="icon"]')?.value || currentIcon;
      if (previewBoxEl) previewBoxEl.innerHTML = getIcon(fallbackSvg);
      if (iconStatusEl) iconStatusEl.textContent = 'Standart SVG ikon kullanılıyor';
      clearIconBtnEl?.classList.add('hidden');
    }
  }

  function resizeImageFileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Görsel okunamadı.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Geçersiz görsel dosyası.'));
        img.onload = () => {
          const maxDim = 256;
          let w = img.naturalWidth || maxDim;
          let h = img.naturalHeight || maxDim;
          if (w > maxDim || h > maxDim) {
            const scale = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const isJpeg = file.type === 'image/jpeg';
          const outMime = isJpeg ? 'image/jpeg' : 'image/png';
          resolve(canvas.toDataURL(outMime, isJpeg ? 0.88 : undefined));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function processAndUploadIconBlob(blob, sourceLabel = 'Görsel') {
    if (!blob || iconUploading) return;
    const mime = String(blob.type || '').toLowerCase();
    if (mime && !mime.startsWith('image/')) {
      showToast('Yalnızca görsel dosyaları (PNG, JPG, WebP) yüklenebilir.');
      return;
    }
    iconUploading = true;
    if (uploadBtnEl) uploadBtnEl.disabled = true;
    if (pasteBtnEl) pasteBtnEl.disabled = true;
    if (iconStatusEl) iconStatusEl.textContent = 'Optimize edilip yükleniyor...';
    try {
      const dataUrl = await resizeImageFileToDataUrl(blob);
      const res = await apiRequest('/api/admin/deck/upload-icon', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      selectedCustomIcon = res.iconUrl;
      syncCustomIconPreview();
      showToast(`${sourceLabel} optimize edilip yüklendi.`);
    } catch (err) {
      syncCustomIconPreview();
      showToast(err.message || 'Görsel yüklenemedi.');
    } finally {
      iconUploading = false;
      if (uploadBtnEl) uploadBtnEl.disabled = false;
      if (pasteBtnEl) pasteBtnEl.disabled = false;
      if (fileInputEl) fileInputEl.value = '';
    }
  }

  function extractImageBlobFromClipboardData(dt) {
    if (!dt) return null;
    if (dt.items && dt.items.length > 0) {
      for (const item of dt.items) {
        if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) return f;
        }
      }
    }
    if (dt.files && dt.files.length > 0) {
      for (const f of dt.files) {
        if (f.type && f.type.startsWith('image/')) return f;
      }
    }
    return null;
  }

  uploadBtnEl?.addEventListener('click', () => fileInputEl?.click());

  pasteBtnEl?.addEventListener('click', async () => {
    if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((t) => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            await processAndUploadIconBlob(blob, 'Panodaki görsel');
            return;
          }
        }
        showToast("Panoda görsel bulunamadı. Tarayıcıda görsele sağ tıklayıp 'Resmi kopyala' deyin.");
        return;
      } catch {
        // HTTP ortamında veya izin reddedildiğinde Ctrl+V fallback'ine yönlendir
      }
    }
    dropzoneEl?.focus();
    showToast('Görseli yapıştırmak için şimdi Ctrl+V tuşlarına basın.');
  });

  clearIconBtnEl?.addEventListener('click', () => {
    selectedCustomIcon = '';
    if (fileInputEl) fileInputEl.value = '';
    syncCustomIconPreview();
    showToast('Özel görsel kaldırıldı; standart SVG ikon kullanılacak.');
  });

  fileInputEl?.addEventListener('change', async () => {
    const file = fileInputEl.files?.[0];
    if (!file) return;
    await processAndUploadIconBlob(file, 'Özel tuş görseli');
  });

  // Sürükle-bırak ile görsel yükleme
  dropzoneEl?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzoneEl.classList.add('is-drop-active');
  });
  dropzoneEl?.addEventListener('dragleave', () => {
    dropzoneEl.classList.remove('is-drop-active');
  });
  dropzoneEl?.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropzoneEl.classList.remove('is-drop-active');
    const blob = extractImageBlobFromClipboardData(e.dataTransfer);
    if (blob) {
      await processAndUploadIconBlob(blob, 'Bırakılan görsel');
    } else {
      showToast('Lütfen bir görsel dosyası (PNG / JPG / WebP) bırakın.');
    }
  });

  // Form açıkken Ctrl+V ile doğrudan kopyalanmış resmi veya resim dosyasını yakala
  const handleDeckFormPaste = async (e) => {
    if (!document.body.contains(form)) {
      document.removeEventListener('paste', handleDeckFormPaste);
      return;
    }
    const blob = extractImageBlobFromClipboardData(e.clipboardData);
    if (blob) {
      e.preventDefault();
      await processAndUploadIconBlob(blob, 'Panodan yapıştırılan görsel');
      return;
    }
    // Kullanıcı doğrudan özel ikon kutusuna URL yapıştırırsa nazikçe doğru yöntemi bildir
    if (document.activeElement === dropzoneEl) {
      const txt = e.clipboardData?.getData('text/plain')?.trim() || '';
      if (/^https?:\/\//i.test(txt)) {
        e.preventDefault();
        showToast("Link yerine görsele sağ tıklayıp 'Resmi kopyala' deyin ve Ctrl+V yapın (daha hızlı ve güvenli).");
      }
    }
  };
  document.addEventListener('paste', handleDeckFormPaste);

  // Keşfedilen PC programlarını & PWA'ları yükle ve filtrele
  const pickerContainer = document.getElementById('dk-apps-picker-container');
  const searchInput = document.getElementById('dk-app-search');
  let loadedApps = deckAppsCache.get(pc.id) || [];
  let appCatFilter = 'all';

  const isPwaApp = (a) => /pwa|web uygulamas/i.test(String(a?.category || ''));

  function renderAppPicker() {
    if (!pickerContainer) return;
    const pwaCount = loadedApps.filter(isPwaApp).length;
    const stdCount = loadedApps.length - pwaCount;
    const cAll = document.getElementById('dk-cat-all-count');
    const cPwa = document.getElementById('dk-cat-pwa-count');
    const cApp = document.getElementById('dk-cat-app-count');
    if (cAll) cAll.textContent = String(loadedApps.length);
    if (cPwa) cPwa.textContent = String(pwaCount);
    if (cApp) cApp.textContent = String(stdCount);

    const byCat =
      appCatFilter === 'pwa'
        ? loadedApps.filter(isPwaApp)
        : appCatFilter === 'app'
          ? loadedApps.filter((a) => !isPwaApp(a))
          : loadedApps;

    const q = (searchInput?.value || '').trim().toLowerCase();
    const filtered = q
      ? byCat.filter((a) => a.name.toLowerCase().includes(q) || a.path.toLowerCase().includes(q))
      : byCat;

    if (loadedApps.length === 0) {
      pickerContainer.innerHTML = pc.online
        ? `<div class="admin-empty-state">Ajan bağlı ancak henüz program listesi alınmadı. Yukarıdaki "Yenile" butonuna basabilirsiniz.</div>`
        : `<div class="admin-empty-state"><strong>${escapeHtml(pc.name)} çevrimdışı.</strong> Bilgisayarda .ps1 ajanını çalıştırdığınızda tüm Başlat Menüsü programları ve yüklü Web Uygulamaları (PWA) burada otomatik listelenir.</div>`;
      return;
    }

    if (filtered.length === 0) {
      pickerContainer.innerHTML = `<div class="admin-empty-state">${appCatFilter === 'pwa' ? 'Bu PC\'de yüklü Chrome/Edge/Firefox Web Uygulaması (PWA) bulunamadı.' : 'Aramanızla eşleşen program bulunamadı.'}</div>`;
      return;
    }

    pickerContainer.innerHTML = filtered
      .slice(0, 80)
      .map((app, i) => {
        const pwa = isPwaApp(app);
        return `
        <button type="button" class="deck-app-item" data-pick-app-idx="${i}">
          <span class="deck-app-item-meta">
            <span class="deck-app-item-name">${escapeHtml(app.name)} ${pwa ? '<span class="deck-pwa-badge">PWA</span>' : ''}</span>
            <span class="deck-app-item-path">${escapeHtml(app.path)}</span>
          </span>
          <span class="deck-app-pick-tag">Seç</span>
        </button>
      `;
      })
      .join('');

    pickerContainer.querySelectorAll('[data-pick-app-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = filtered[Number(btn.dataset.pickAppIdx)];
        if (!chosen) return;
        document.getElementById('dk-title').value = chosen.name.slice(0, 48);
        const subEl = document.getElementById('dk-sub');
        if (subEl && !subEl.value.trim()) {
          subEl.value = isPwaApp(chosen) ? 'Web Uygulaması (PWA)' : 'Windows Uygulaması';
        }
        if (actionInput) {
          actionInput.value = 'launch_app';
          const triggerLabel = form.querySelector('#dk-action-type .custom-select-value');
          if (triggerLabel) triggerLabel.textContent = DECK_ACTION_TYPES[0].label;
          syncActionFields('launch_app');
        }
        if (targetInput) targetInput.value = chosen.path;
        showToast(`"${chosen.name}" seçildi — isterseniz ikon/renk seçip Kaydet'e basın.`);
      });
    });
  }

  document.getElementById('dk-app-cat-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-app-cat]');
    if (!btn) return;
    appCatFilter = btn.dataset.appCat || 'all';
    document.querySelectorAll('#dk-app-cat-tabs .segment-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderAppPicker();
  });

  async function fetchApps() {
    try {
      const data = await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(pc.id)}/apps`);
      loadedApps = Array.isArray(data.apps) ? data.apps : [];
      deckAppsCache.set(pc.id, loadedApps);
      renderAppPicker();
    } catch {
      renderAppPicker();
    }
  }

  searchInput?.addEventListener('input', renderAppPicker);
  document.getElementById('btn-picker-rescan')?.addEventListener('click', async () => {
    try {
      await apiRequest(`/api/admin/deck/pcs/${encodeURIComponent(pc.id)}/rescan`, { method: 'POST' });
      showToast('Bilgisayar programları yeniden taranıyor...');
      setTimeout(fetchApps, 1500);
    } catch (err) {
      showToast(err.message);
    }
  });

  fetchApps();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('dk-title').value.trim();
    if (!title) {
      showToast('Tuş adı zorunludur.');
      return;
    }

    const actionType = actionInput?.value || 'launch_app';
    let target = '';
    let multiTargets = [];
    let iotSpaceId = '';
    let iotDeviceId = '';
    let iotAction = selectedIotAction || 'toggle';
    let autoReturn = false;
    let submitMacroSteps = [];

    if (actionType === 'media_key') {
      target = form.querySelector('input[name="mediaKey"]')?.value || 'play_pause';
    } else if (actionType === 'system_control') {
      target = form.querySelector('input[name="systemControl"]')?.value || 'lock_screen';
    } else if (actionType === 'hotkey') {
      const rawHk = hotkeyInputEl?.value.trim() || '';
      if (!rawHk) {
        showToast(hotkeyMode === 'text' ? 'Yazdırılacak metni girin.' : 'Lütfen bir klavye kısayolu girin veya kaydedin.');
        return;
      }
      target = hotkeyMode === 'text' ? `text:${rawHk}` : rawHk;
    } else if (actionType === 'text_snippet') {
      target = snippetInputEl?.value || '';
      if (!target.trim()) {
        showToast('Lütfen yapıştırılacak metni girin.');
        return;
      }
    } else if (actionType === 'folder') {
      autoReturn = Boolean(folderAutoReturnEl?.checked);
    } else if (actionType === 'iot_scene') {
      target = iotSceneSelect?.value || '';
      if (!target) {
        showToast('Lütfen bir IoT senaryosu seçin.');
        return;
      }
    } else if (actionType === 'iot_device') {
      iotSpaceId = iotSpaceSelect?.value || '';
      iotDeviceId = iotDeviceSelect?.value || '';
      if (!iotSpaceId || !iotDeviceId) {
        showToast('Lütfen bir IoT odası ve cihaz seçin.');
        return;
      }
    } else if (actionType === 'iot_space') {
      iotSpaceId = iotSpaceSelect?.value || '';
      if (!iotSpaceId) {
        showToast('Lütfen bir IoT odası seçin.');
        return;
      }
    } else if (actionType === 'macro') {
      if (macroSteps.length === 0) {
        showToast('Gelişmiş makro için en az 1 adım eklemelisiniz.');
        return;
      }
      submitMacroSteps = macroSteps;
    } else if (actionType === 'multi_launch') {
      multiTargets = [...form.querySelectorAll('input[name="multiTargets"]:checked')].map((el) => el.value);
      if (multiTargets.length === 0) {
        showToast('Çoklu aksiyon için en az 1 hedef tuş seçmelisiniz.');
        return;
      }
    } else if (actionType !== 'lock_screen' && actionType !== 'clock') {
      target = targetInput?.value.trim() || '';
      if (!target) {
        showToast('Lütfen hedef yol veya URL girin.');
        return;
      }
    }

    const payload = {
      title,
      sub: document.getElementById('dk-sub').value.trim(),
      actionType,
      kind: form.querySelector('input[name="kind"]')?.value || 'app',
      target,
      colSpan: selectedColSpan,
      confirmRequired:
        actionType === 'folder' || actionType === 'clock'
          ? false
          : Boolean(confirmRequiredEl?.checked),
      windowStyle: selectedWindowStyle,
      customIcon: selectedCustomIcon,
      displayMode: selectedDisplayMode,
      iconText: (iconTextInput?.value || '').trim(),
      multiTargets,
      iotSpaceId,
      iotDeviceId,
      iotAction,
      autoReturn,
      macroSteps: submitMacroSteps,
      parentFolderId: !isEdit && parentFolder ? parentFolder.id : undefined,
      icon: form.querySelector('input[name="icon"]')?.value || 'zap',
      accent: form.querySelector('[data-color-native]')?.value || '#a78bfa',
    };

    try {
      const url = isEdit
        ? `/api/admin/deck/pcs/${encodeURIComponent(pc.id)}/keys/${encodeURIComponent(key.id)}`
        : `/api/admin/deck/pcs/${encodeURIComponent(pc.id)}/keys`;
      const method = isEdit ? 'PUT' : 'POST';
      const res = await apiRequest(url, { method, body: JSON.stringify(payload) });
      configState = res.snapshot;
      selectedDeckPcId = pc.id;
      selectedDeckFolderId = parentFolder?.id || null;
      subView = null;
      activeView = 'deck';
      renderAll();
      showToast(isEdit ? 'Stream Deck tuşu güncellendi.' : 'Yeni Stream Deck tuşu eklendi.');
    } catch (err) {
      showToast(err.message);
    }
  });
}

function renderBackupView() {
  const spaces = Array.isArray(configState?.spaces) ? configState.spaces : [];
  const totalDevices = spaces.reduce((acc, s) => acc + (Array.isArray(s.devices) ? s.devices.length : 0), 0);
  const scenes = Array.isArray(configState?.scenes) ? configState.scenes : [];
  const cameras = Array.isArray(configState?.cameras) ? configState.cameras : [];
  const deckPcs = Array.isArray(configState?.deckPcs) ? configState.deckPcs : [];
  const totalDeckKeys = deckPcs.reduce((acc, p) => acc + (Array.isArray(p.keys) ? p.keys.length : 0), 0);

  let parsedBackup = null;
  let selectedFileName = '';

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:#38bdf8">${getIcon('hardDrive')}</div>
        <div>
          <h2>Yedekleme &amp; Veri Aktarımı</h2>
          <p>Local ve canlı sunucu arasında tüm odaları, cihazları, kameraları, senaryoları ve Stream Deck kayıtlarını tek dosyada taşıyın</p>
        </div>
      </div>
    </div>

    <div class="admin-guide-bar">
      <span><strong>Nasıl Çalışır?</strong> Local bilgisayarınızdaki <code>/admin</code> panelinden <strong>Tam Yedeği İndir</strong> deyip oluşan <code>.json</code> dosyasını sunucudaki bu ekrandan yükleyebilirsiniz. Ayrıca <code>data/admin-config.json</code> dosyası da doğrudan yüklenebilir.</span>
    </div>

    <div class="backup-stats-grid">
      <div class="backup-stat-card">
        <span class="backup-stat-val">${spaces.length}</span>
        <span class="backup-stat-lbl">Oda</span>
      </div>
      <div class="backup-stat-card">
        <span class="backup-stat-val">${totalDevices}</span>
        <span class="backup-stat-lbl">Cihaz</span>
      </div>
      <div class="backup-stat-card">
        <span class="backup-stat-val">${scenes.length}</span>
        <span class="backup-stat-lbl">Senaryo</span>
      </div>
      <div class="backup-stat-card">
        <span class="backup-stat-val">${cameras.length}</span>
        <span class="backup-stat-lbl">Kamera</span>
      </div>
      <div class="backup-stat-card">
        <span class="backup-stat-val">${deckPcs.length}</span>
        <span class="backup-stat-lbl">Stream Deck PC</span>
      </div>
      <div class="backup-stat-card">
        <span class="backup-stat-val">${totalDeckKeys}</span>
        <span class="backup-stat-lbl">Deck Tuşu</span>
      </div>
    </div>

    <div class="backup-split-grid">
      <section class="admin-card">
        <div class="admin-card-head">
          <div>
            <div class="admin-card-title">1. Tam Yedeği Dışa Aktar (.json)</div>
            <div class="admin-card-sub">Tüm odalar, cihazlar, kameralar (akış bilgileri dahil), senaryolar, widget ayarları, Stream Deck tuşları ve yüklenen özel tuş ikonları tek JSON paketinde indirilir.</div>
          </div>
        </div>
        <div class="backup-card-body">
          <div class="backup-note-box">
            İndirilen dosya kamera şifreleri ve Stream Deck ajan anahtarlarını içerir; güvenilir ortamda saklayın.
          </div>
          <div class="admin-actions-row" style="justify-content:flex-start">
            <button type="button" id="btn-backup-export" class="admin-btn admin-btn-primary">
              ${getIcon('hardDrive')}
              <span>Tam Yedeği İndir (.json)</span>
            </button>
          </div>
        </div>
      </section>

      <section class="admin-card">
        <div class="admin-card-head">
          <div>
            <div class="admin-card-title">2. Yedekten İçe Aktar (Geri Yükle)</div>
            <div class="admin-card-sub">İndirdiğiniz <code>tfr-iot-yedek-*.json</code> dosyasını veya doğrudan local <code>data/admin-config.json</code> dosyasını seçin.</div>
          </div>
        </div>
        <div class="backup-card-body">
          <label class="backup-file-picker" for="backup-file-input">
            <input type="file" id="backup-file-input" accept="application/json,.json" hidden />
            <span class="backup-file-icon">${getIcon('upload')}</span>
            <span class="backup-file-text" id="backup-file-label">JSON yedek dosyası seçmek için tıklayın</span>
          </label>

          <div id="backup-preview-box" class="backup-preview-box hidden"></div>

          <div class="admin-actions-row" style="justify-content:flex-start">
            <button type="button" id="btn-backup-import" class="admin-btn admin-btn-accent" disabled>
              ${getIcon('check')}
              <span>Seçili Yedeği Sunucuya Uygula</span>
            </button>
          </div>
        </div>
      </section>
    </div>

    <section class="admin-card" style="margin-top:14px">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Git ile Otomatik Senkronizasyon Komutları</div>
          <div class="admin-card-sub">Local'de yaptığınız kod ve kayıt değişikliklerini sunucuya tek adımda aktarmak için:</div>
        </div>
      </div>
      <div class="backup-cmd-grid">
        <div class="backup-cmd-item">
          <span class="backup-cmd-label">1. Local PC (Windows) — Kayıtları &amp; Kodu GitHub'a Gönder:</span>
          <code class="backup-code-box">node scripts/git-push.mjs "guncelleme"</code>
        </div>
        <div class="backup-cmd-item">
          <span class="backup-cmd-label">2. Canlı Sunucu (Linux) — Kod + Local Kayıtları Çek &amp; Yeniden Başlat:</span>
          <code class="backup-code-box">./update.sh</code>
        </div>
        <div class="backup-cmd-item">
          <span class="backup-cmd-label">İsteğe Bağlı — Sadece Kodu Güncelle (Sunucu Kayıtlarını Koru):</span>
          <code class="backup-code-box">./update.sh --keep-server-data</code>
        </div>
      </div>
    </section>
  `;

  const exportBtn = document.getElementById('btn-backup-export');
  const fileInput = document.getElementById('backup-file-input');
  const fileLabel = document.getElementById('backup-file-label');
  const previewBox = document.getElementById('backup-preview-box');
  const importBtn = document.getElementById('btn-backup-import');

  exportBtn?.addEventListener('click', async () => {
    exportBtn.disabled = true;
    try {
      const res = await fetch('/api/admin/backup/export', { credentials: 'same-origin' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Yedek oluşturulamadı.');
      }
      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') || '';
      const fnMatch = cd.match(/filename="([^"]+)"/);
      const filename = fnMatch ? fnMatch[1] : `tfr-iot-yedek-${Date.now()}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Tam yedek indirildi: ${filename}`);
    } catch (err) {
      showToast(err.message || 'Yedek indirilemedi.');
    } finally {
      exportBtn.disabled = false;
    }
  });

  fileInput?.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    parsedBackup = null;
    selectedFileName = '';
    importBtn.disabled = true;
    previewBox.classList.add('hidden');
    if (!file) {
      fileLabel.textContent = 'JSON yedek dosyası seçmek için tıklayın';
      return;
    }
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const cfg =
        json && json.format === 'tfr-iot-backup' && json.config && typeof json.config === 'object'
          ? json.config
          : json;
      const pSpaces = Array.isArray(cfg?.spaces) ? cfg.spaces.length : 0;
      const pDevices = Array.isArray(cfg?.spaces)
        ? cfg.spaces.reduce((acc, s) => acc + (Array.isArray(s.devices) ? s.devices.length : 0), 0)
        : 0;
      const pScenes = Array.isArray(cfg?.scenes) ? cfg.scenes.length : 0;
      const pCameras = Array.isArray(cfg?.cameras) ? cfg.cameras.length : 0;
      const pDeckPcs = Array.isArray(cfg?.deckPcs) ? cfg.deckPcs.length : 0;
      const pDeckKeys = Array.isArray(cfg?.deckPcs)
        ? cfg.deckPcs.reduce((acc, p) => acc + (Array.isArray(p.keys) ? p.keys.length : 0), 0)
        : 0;
      const pIcons =
        json?.deckIcons && typeof json.deckIcons === 'object' && !Array.isArray(json.deckIcons)
          ? Object.keys(json.deckIcons).length
          : 0;

      if (pSpaces === 0 && pCameras === 0 && pDeckPcs === 0 && pScenes === 0) {
        throw new Error('Bu JSON dosyasında geçerli bir TFR-IoT yedeği bulunamadı.');
      }

      parsedBackup = json;
      selectedFileName = file.name;
      fileLabel.textContent = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
      previewBox.innerHTML = `
        <div class="backup-preview-title">Yedek Önizlemesi — Hazır</div>
        <div class="backup-preview-meta">
          <span><strong>${pSpaces}</strong> Oda</span>
          <span><strong>${pDevices}</strong> Cihaz</span>
          <span><strong>${pScenes}</strong> Senaryo</span>
          <span><strong>${pCameras}</strong> Kamera</span>
          <span><strong>${pDeckPcs}</strong> Deck PC (${pDeckKeys} tuş)</span>
          ${pIcons > 0 ? `<span><strong>${pIcons}</strong> Özel İkon</span>` : ''}
        </div>
      `;
      previewBox.classList.remove('hidden');
      importBtn.disabled = false;
    } catch (err) {
      fileLabel.textContent = 'JSON dosyası okunamadı — tekrar seçin';
      showToast(err.message || 'Geçersiz JSON dosyası.');
    }
  });

  importBtn?.addEventListener('click', async () => {
    if (!parsedBackup) return;
    const confirmed = window.confirm(
      `"${selectedFileName}" yedeğini uygulamak istediğinize emin misiniz?\n\nMevcut sunucu kayıtları bu yedekteki kayıtlarla güncellenecektir.`
    );
    if (!confirmed) return;

    importBtn.disabled = true;
    try {
      const result = await apiRequest('/api/admin/backup/import', {
        method: 'POST',
        body: JSON.stringify(parsedBackup),
      });
      if (result.adminSnapshot) {
        configState = result.adminSnapshot;
      } else {
        configState = await apiRequest('/api/admin/config');
      }
      const c = result.counts || {};
      const iconText = result.importedIcons > 0 ? `, ${result.importedIcons} özel ikon` : '';
      showToast(
        `Yedek uygulandı: ${c.spaces ?? 0} oda, ${c.devices ?? 0} cihaz, ${c.cameras ?? 0} kamera, ${c.deckPcs ?? 0} Deck PC (${c.deckKeys ?? 0} tuş)${iconText}.`
      );
      renderAll();
    } catch (err) {
      showToast(err.message || 'Yedek içe aktarılamadı.');
      importBtn.disabled = false;
    }
  });
}

// Navigasyon & Eylemler
navSafetyBtn.addEventListener('click', () => {
  subView = null;
  activeView = 'safety';
  renderAll();
});

navScenesBtn.addEventListener('click', () => {
  subView = null;
  activeView = 'scenes';
  renderAll();
});

navEsp32Btn.addEventListener('click', async () => {
  subView = null;
  activeView = 'esp32';
  renderAll();
  await refreshEsp32Only(true);
});

dockEsp32Btn?.addEventListener('click', async () => {
  subView = null;
  activeView = 'esp32';
  renderAll();
  await refreshEsp32Only(true);
});

navWidgetsBtn?.addEventListener('click', () => {
  subView = null;
  activeView = 'widgets';
  renderAll();
});

dockWidgetsBtn?.addEventListener('click', () => {
  subView = null;
  activeView = 'widgets';
  renderAll();
});

navCamerasBtn?.addEventListener('click', async () => {
  subView = null;
  activeView = 'cameras';
  renderAll();
  // Diğer sekmelerden dönüldüğünde admin kamera metadata'sını (hasPassword, streamUrl) taze tut
  try {
    configState = await apiRequest('/api/admin/config');
    if (activeView === 'cameras' && !subView) renderAll();
  } catch {
    // Mevcut snapshot ile devam
  }
});

navDeckBtn?.addEventListener('click', async () => {
  subView = null;
  activeView = 'deck';
  renderAll();
  try {
    configState = await apiRequest('/api/admin/config');
    if (activeView === 'deck' && !subView) renderAll();
  } catch {}
});

navBackupBtn?.addEventListener('click', async () => {
  subView = null;
  activeView = 'backup';
  renderAll();
  try {
    configState = await apiRequest('/api/admin/config');
    if (activeView === 'backup' && !subView) renderAll();
  } catch {}
});

spaceNavEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-admin-view]');
  if (!btn) return;
  subView = null;
  if (activeView !== btn.dataset.adminView) {
    activeSpaceTab = 'devices';
  }
  activeView = btn.dataset.adminView;
  renderAll();
});

document.getElementById('btn-open-new-space').addEventListener('click', () => {
  subView = { type: 'new-space' };
  renderAll();
});

document.getElementById('admin-logout-btn').addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
  adminShell.classList.add('hidden');
  authOverlay.classList.remove('hidden');
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.classList.add('hidden');
  try {
    await apiRequest('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({
        username: loginForm.username.value.trim(),
        password: loginForm.password.value,
      }),
    });
    loginForm.reset();
    authOverlay.classList.add('hidden');
    adminShell.classList.remove('hidden');
    await loadConfig();
    showToast('Yönetici oturumu başlatıldı.');
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden');
  }
});

async function initAdmin() {
  try {
    const res = await fetch('/api/admin/me', { credentials: 'same-origin' });
    if (res.ok) {
      authOverlay.classList.add('hidden');
      adminShell.classList.remove('hidden');
      await loadConfig();
      return;
    }
  } catch {
    // Oturum yok
  }
  adminShell.classList.add('hidden');
  authOverlay.classList.remove('hidden');
}

initAdmin();
