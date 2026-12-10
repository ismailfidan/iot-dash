import { getIcon } from './icons.js';
import { store } from './state.js';
import {
  applyDeviceGridVars,
  clearDeviceLayoutsOnly,
  getCurrentOrientation,
  getCustomLayoutSpaceCount,
  getDevicePrefs,
  hasCustomCols,
  hasCustomLayouts,
  resetAllDevicePrefs,
  resetDeviceCols,
  resolveSpaceDevices,
  saveDeviceSpaceLayout,
  setDeviceCols,
} from './devicePrefs.js';
import {
  bindDashboardEvents,
  buildSpaceBulkActionsHTML,
  cancelAllPendingToggles,
  patchDeviceCard,
  renderDashboardContent,
  renderNavigation,
  renderScenes,
  syncBulkButtonsUI,
  triggerSpaceBulkToggleWithSafety,
} from './components.js';
import {
  applyWidgetSettings,
  getCalibratedSpaceSensors,
  startWeatherAutoRefresh,
  startWidgetClockTicker,
  updateMountedClockWidgets,
} from './widgets.js';
import { createModuleCarousel } from './carousel.js';
import { mountCamerasView } from './camerasView.js';
import { mountServerStatusView } from './serverStatusView.js';
import { mountDeckView } from './deckView.js';

const authOverlay = document.getElementById('auth-overlay');
const appShell = document.getElementById('app-shell');
const loginForm = document.getElementById('login-form');
const authError = document.getElementById('auth-error');
const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
const sidebarToggleIcon = document.getElementById('sidebar-toggle-icon');
const SIDEBAR_STORAGE_KEY = 'tfr_sidebar_collapsed';

const spaceNavEl = document.getElementById('space-nav');
const scenesGridEl = document.getElementById('scenes-grid');
const dashboardContentEl = document.getElementById('dashboard-content');
const pageHeadingEl = document.getElementById('page-heading');
const viewIconEl = document.getElementById('view-icon');
const viewTitleEl = document.getElementById('view-title');
const viewSubtitleEl = document.getElementById('view-subtitle');
const viewSensorsEl = document.getElementById('view-sensors');
const toastContainer = document.getElementById('toast-container');

const topbarWifiBtn = document.getElementById('topbar-wifi-btn');
const topbarWifiIcon = document.getElementById('topbar-wifi-icon');
const topbarActiveBtn = document.getElementById('topbar-active-btn');
const topbarBoltIcon = document.getElementById('topbar-bolt-icon');
const topbarActiveBadge = document.getElementById('topbar-active-badge');
const topbarTopologyBtn = document.getElementById('topbar-topology-btn');
const topbarTopologyIcon = document.getElementById('topbar-topology-icon');
const btnToggleEdit = document.getElementById('btn-toggle-edit');
const iconToggleEdit = document.getElementById('icon-toggle-edit');
const editActionsEl = document.getElementById('edit-actions');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const iconCancelEdit = document.getElementById('icon-cancel-edit');
const btnSaveEdit = document.getElementById('btn-save-edit');
const iconSaveEdit = document.getElementById('icon-save-edit');
const topbarSettingsBtn = document.getElementById('topbar-settings-btn');
const topbarSettingsIcon = document.getElementById('topbar-settings-icon');
const topbarLogoutBtn = document.getElementById('topbar-logout-btn');
const topbarLogoutIcon = document.getElementById('topbar-logout-icon');
const deviceSettingsBackdrop = document.getElementById('device-settings-backdrop');
const deviceSettingsPopover = document.getElementById('device-settings-popover');
const carouselViewportEl = document.getElementById('carousel-viewport');
const carouselTrackEl = document.getElementById('carousel-track');
const carouselNavPillsEl = document.getElementById('carousel-nav-pills');
const carouselDotsEl = document.getElementById('carousel-dots');
const camerasViewRoot = document.getElementById('cameras-view-root');
const serverViewRoot = document.getElementById('server-view-root');
const deckViewRoot = document.getElementById('deck-view-root');

// Statik ikonları yerleştir
document.getElementById('auth-logo-icon').innerHTML = getIcon('shield');
if (topbarWifiIcon) topbarWifiIcon.innerHTML = getIcon('wifi');
if (topbarBoltIcon) topbarBoltIcon.innerHTML = getIcon('zap');
if (topbarTopologyIcon) topbarTopologyIcon.innerHTML = getIcon('cpu');
if (iconToggleEdit) iconToggleEdit.innerHTML = getIcon('edit');
if (iconCancelEdit) iconCancelEdit.innerHTML = getIcon('x');
if (iconSaveEdit) iconSaveEdit.innerHTML = getIcon('check');
if (topbarSettingsIcon) topbarSettingsIcon.innerHTML = getIcon('settings');
if (topbarLogoutIcon) topbarLogoutIcon.innerHTML = getIcon('logout');
carouselNavPillsEl?.querySelectorAll('[data-pill-icon]').forEach((el) => {
  el.innerHTML = getIcon(el.dataset.pillIcon);
});

// Temsili Kameralar, Sunucu Durumu & Stream Deck Modüllerini ve Ana Carousel'i Başlat
const camerasView = mountCamerasView(camerasViewRoot);
const serverStatusView = mountServerStatusView(serverViewRoot);
const deckView = mountDeckView(deckViewRoot, { onNotify: showToast });

const moduleCarousel = createModuleCarousel({
  appShellEl: appShell,
  viewportEl: carouselViewportEl,
  trackEl: carouselTrackEl,
  navEl: carouselNavPillsEl,
  dotsEl: carouselDotsEl,
  slides: ['spaces', 'cameras', 'server', 'deck'],
  initialIndex: 0,
  onChange({ id, prevId }) {
    closeDeviceSettings();
    if (prevId === 'spaces' && document.body.classList.contains('is-edit-mode')) {
      setEditMode(false);
      if (store.snapshot) {
        renderDashboardContent(dashboardContentEl, store.snapshot, store.activeFilter);
        applyDeviceGridVars();
      }
    }
    if (prevId === 'cameras') camerasView?.onDeactivate?.();
    if (prevId === 'server') serverStatusView?.onDeactivate?.();
    if (prevId === 'deck') deckView?.onDeactivate?.();

    if (id === 'cameras') camerasView?.onActivate?.();
    if (id === 'server') serverStatusView?.onActivate?.();
    if (id === 'deck') deckView?.onActivate?.();
    if (id === 'spaces') {
      requestAnimationFrame(() => applyDeviceGridVars());
    }
  },
});

function setEditMode(enabled) {
  if (enabled) cancelAllPendingToggles();
  document.body.classList.toggle('is-edit-mode', enabled);
  editActionsEl?.classList.toggle('hidden', !enabled);
}

btnToggleEdit?.addEventListener('click', () => {
  closeDeviceSettings();
  if (store.activeFilter === 'topology' || store.activeFilter === 'scenes') {
    store.setFilter('hub-main');
  }
  setEditMode(true);
  showToast("Bu cihaz için düzenleme modu: Boyut seçin (S/M/L), sürükleyin ve Kaydet'e basın.");
});

btnCancelEdit?.addEventListener('click', () => {
  setEditMode(false);
  if (store.snapshot) {
    renderDashboardContent(dashboardContentEl, store.snapshot, store.activeFilter);
    applyDeviceGridVars();
  }
  showToast('Düzenleme değişiklikleri iptal edildi.');
});

btnSaveEdit?.addEventListener('click', () => {
  dashboardContentEl.querySelectorAll('[data-space-section]').forEach((section) => {
    const spaceId = section.dataset.spaceSection;
    const items = [...section.querySelectorAll('[data-device-card]')].map((el) => ({
      id: el.dataset.deviceCard,
      size: el.dataset.size || 'm',
      rightControl: el.dataset.rightControl || 'metric',
    }));
    if (spaceId && items.length > 0) {
      saveDeviceSpaceLayout(spaceId, items);
    }
  });
  setEditMode(false);
  if (store.snapshot) {
    renderDashboardContent(dashboardContentEl, store.snapshot, store.activeFilter);
    applyDeviceGridVars();
  }
  syncSettingsIndicator();
  showToast('Kart düzeni yalnızca bu cihaz için kaydedildi.');
});

topbarActiveBtn?.addEventListener('click', () => {
  moduleCarousel.goTo('spaces');
  store.setFilter('all');
});

topbarTopologyBtn?.addEventListener('click', () => {
  moduleCarousel.goTo('spaces');
  store.setFilter('topology');
});

function updateWifiButtonState(isConnected) {
  if (!topbarWifiBtn || !topbarWifiIcon) return;
  topbarWifiBtn.classList.toggle('is-active', isConnected);
  topbarWifiBtn.classList.toggle('is-passive', !isConnected);
  topbarWifiIcon.innerHTML = getIcon(isConnected ? 'wifi' : 'wifiOff');
  topbarWifiBtn.title = isConnected ? 'Bağlantı Durumu: Aktif' : 'Bağlantı Durumu: Pasif';
}

function updateActiveDevicesBadge(snapshot) {
  if (!topbarActiveBadge || !snapshot?.spaces) return;
  const totalActive = snapshot.spaces.reduce(
    (sum, space) => sum + space.devices.filter((d) => d.on).length,
    0
  );
  topbarActiveBadge.textContent = String(totalActive);
  topbarActiveBadge.classList.toggle('hidden', totalActive === 0);
}

function applySidebarState(collapsed) {
  appShell.classList.toggle('is-collapsed', collapsed);
  if (sidebarToggleIcon) {
    sidebarToggleIcon.innerHTML = getIcon(collapsed ? 'sidebarExpand' : 'sidebarCollapse');
  }
  sidebarToggleBtn.title = collapsed ? 'Menüyü Aç' : 'Menüyü Daralt';
}

// Kayıtlı sabitleme/gizleme tercihini yükle (mobilde varsayılan gizli, masaüstünde açık)
const savedCollapsed = localStorage.getItem(SIDEBAR_STORAGE_KEY);
const initialCollapsed = savedCollapsed !== null ? savedCollapsed === 'true' : window.innerWidth <= 900;
applySidebarState(initialCollapsed);

sidebarToggleBtn.addEventListener('click', () => {
  const nextCollapsed = !appShell.classList.contains('is-collapsed');
  localStorage.setItem(SIDEBAR_STORAGE_KEY, String(nextCollapsed));
  applySidebarState(nextCollapsed);
  requestAnimationFrame(() => applyDeviceGridVars());
});

// --- Cihaza Özgü Görünüm & Izgara Ayarları Paneli ---
let isDeviceSettingsOpen = false;

function syncSettingsIndicator() {
  if (!topbarSettingsBtn) return;
  const hasAny = hasCustomCols() || hasCustomLayouts();
  topbarSettingsBtn.classList.toggle('has-custom-badge', hasAny);
  topbarSettingsBtn.classList.toggle('is-selected', isDeviceSettingsOpen);
}

function buildColButtonsHTML(orientation, selectedCols) {
  const values = [null, 1, 2, 3, 4, 5, 6];
  return values
    .map((val) => {
      const isActive = selectedCols === val;
      const label = val === null ? 'Oto' : String(val);
      const dataVal = val === null ? 'auto' : String(val);
      return `<button type="button" class="dsp-col-btn ${isActive ? 'is-active' : ''}" data-dsp-orientation="${orientation}" data-dsp-cols="${dataVal}">${label}</button>`;
    })
    .join('');
}

function renderDeviceSettingsPopover() {
  if (!deviceSettingsPopover) return;
  const prefs = getDevicePrefs();
  const orientation = getCurrentOrientation();
  const customCols = hasCustomCols();
  const customLayouts = hasCustomLayouts();
  const customSpaceCount = getCustomLayoutSpaceCount();
  const isPortrait = orientation === 'portrait';

  const layoutNoteHTML = customLayouts
    ? `Bu cihazda <strong>${customSpaceCount} oda</strong> için özel kart sıralaması/boyutu kayıtlı. Diğer cihazlar etkilenmez.`
    : `Kart sıralama ve boyutları <strong>sunucu varsayılanını</strong> kullanıyor. Kalem butonuyla yalnızca bu cihaza özel düzenleyebilirsiniz.`;

  deviceSettingsPopover.innerHTML = `
    <div class="dsp-head">
      <div class="dsp-title-wrap">
        <div class="dsp-title-icon">${getIcon('grid')}</div>
        <div>
          <div class="dsp-title">Cihaz Görünüm Ayarları</div>
          <div class="dsp-sub">Yalnızca bu cihazın tarayıcısında saklanır</div>
        </div>
      </div>
      <button type="button" class="dsp-close-btn" data-dsp-action="close" aria-label="Kapat" title="Kapat">
        ${getIcon('x')}
      </button>
    </div>

    <div class="dsp-status-bar">
      <span class="dsp-orientation-pill">
        ${getIcon(isPortrait ? 'smartphone' : 'tablet')}
        <span>${isPortrait ? 'Dikey Ekran (Portrait)' : 'Yatay Ekran (Landscape)'}</span>
      </span>
      <span class="dsp-viewport-dim">${window.innerWidth} × ${window.innerHeight} px</span>
    </div>

    <div class="dsp-section">
      <div class="dsp-section-head">
        <span>Dikey (Portrait) Yan Yana Kart</span>
        ${isPortrait ? '<span class="dsp-active-tag">Aktif</span>' : ''}
      </div>
      <div class="dsp-cols-row" role="group" aria-label="Dikey ekran sütun sayısı">
        ${buildColButtonsHTML('portrait', prefs.cols.portrait)}
      </div>
    </div>

    <div class="dsp-section">
      <div class="dsp-section-head">
        <span>Yatay (Landscape) Yan Yana Kart</span>
        ${!isPortrait ? '<span class="dsp-active-tag">Aktif</span>' : ''}
      </div>
      <div class="dsp-cols-row" role="group" aria-label="Yatay ekran sütun sayısı">
        ${buildColButtonsHTML('landscape', prefs.cols.landscape)}
      </div>
    </div>

    <div class="dsp-note">${layoutNoteHTML}</div>

    <div class="dsp-actions">
      <div class="dsp-actions-row">
        <button type="button" class="dsp-btn" data-dsp-action="reset-cols" ${customCols ? '' : 'disabled'}>
          ${getIcon('rotateCcw')}
          <span>Sütunları Sıfırla</span>
        </button>
        <button type="button" class="dsp-btn is-danger" data-dsp-action="reset-all" ${customCols || customLayouts ? '' : 'disabled'}>
          ${getIcon('rotateCcw')}
          <span>Tüm Düzeni Sıfırla</span>
        </button>
      </div>
      <button
        type="button"
        class="dsp-btn is-accent"
        data-dsp-action="promote-default"
        ${customLayouts && store.snapshot ? '' : 'disabled'}
        title="Bu cihazdaki kart sıralama ve S/M/L boyutlarını sunucu varsayılanı olarak kaydeder"
      >
        ${getIcon('upload')}
        <span>Bu Düzeni Tüm Cihazlara Varsayılan Yap</span>
      </button>
    </div>
  `;
}

function openDeviceSettings() {
  if (!deviceSettingsPopover || !deviceSettingsBackdrop) return;
  isDeviceSettingsOpen = true;
  renderDeviceSettingsPopover();
  deviceSettingsBackdrop.classList.remove('hidden');
  deviceSettingsPopover.classList.remove('hidden');
  syncSettingsIndicator();
}

function closeDeviceSettings() {
  if (!deviceSettingsPopover || !deviceSettingsBackdrop) return;
  isDeviceSettingsOpen = false;
  deviceSettingsBackdrop.classList.add('hidden');
  deviceSettingsPopover.classList.add('hidden');
  syncSettingsIndicator();
}

topbarSettingsBtn?.addEventListener('click', () => {
  if (isDeviceSettingsOpen) {
    closeDeviceSettings();
  } else {
    openDeviceSettings();
  }
});

deviceSettingsBackdrop?.addEventListener('click', closeDeviceSettings);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isDeviceSettingsOpen) {
    closeDeviceSettings();
  }
});

deviceSettingsPopover?.addEventListener('click', (e) => {
  const colBtn = e.target.closest('[data-dsp-cols]');
  if (colBtn) {
    const orientation = colBtn.dataset.dspOrientation;
    const rawVal = colBtn.dataset.dspCols;
    const nextVal = rawVal === 'auto' ? null : Number(rawVal);
    setDeviceCols(orientation, nextVal);
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    const dirLabel = orientation === 'portrait' ? 'Dikey' : 'Yatay';
    showToast(
      nextVal === null
        ? `${dirLabel} sütun ayarı Otomatik yapıldı.`
        : `${dirLabel} görünüm yan yana ${nextVal} kart olarak ayarlandı.`
    );
    return;
  }

  const actionBtn = e.target.closest('[data-dsp-action]');
  if (!actionBtn) return;
  const action = actionBtn.dataset.dspAction;

  if (action === 'close') {
    closeDeviceSettings();
    return;
  }

  if (action === 'reset-cols') {
    resetDeviceCols();
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    showToast('Bu cihazın sütun ayarları Otomatik yapıldı.');
    return;
  }

  if (action === 'reset-all') {
    resetAllDevicePrefs();
    if (store.snapshot) {
      renderDashboardContent(dashboardContentEl, store.snapshot, store.activeFilter);
      applyDeviceGridVars();
    }
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    showToast('Tüm cihaz düzeni sunucu varsayılanına sıfırlandı.');
    return;
  }

  if (action === 'promote-default') {
    if (!store.snapshot?.spaces) return;
    const prefs = getDevicePrefs();
    const customSpaceIds = Object.keys(prefs.layouts);
    if (customSpaceIds.length === 0) return;

    for (const spaceId of customSpaceIds) {
      const space = store.snapshot.spaces.find((s) => s.id === spaceId);
      if (!space) continue;
      const merged = resolveSpaceDevices(spaceId, space.devices);
      const items = merged.map((dev) => ({
        id: dev.id,
        size: dev.size || 'm',
        rightControl: dev.rightControl || (dev.type === 'switch' ? 'power' : 'metric'),
      }));
      if (items.length > 0) {
        store.sendSpaceLayout(spaceId, items);
      }
    }

    clearDeviceLayoutsOnly();
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    showToast('Bu cihazdaki kart düzeni tüm cihazlar için sunucu varsayılanı yapıldı.');
  }
});

// Başlangıçta cihaza kayıtlı sütun tercihini uygula
applyDeviceGridVars();
syncSettingsIndicator();

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function updateHeaderTitles(snapshot, filter) {
  topbarActiveBtn?.classList.toggle('is-selected', filter === 'all');
  topbarTopologyBtn?.classList.toggle('is-selected', filter === 'topology');

  if (filter === 'all') {
    viewTitleEl.textContent = 'Aktif Cihazlar';
    if (viewSubtitleEl) viewSubtitleEl.textContent = 'Tüm Yaşam Alanları • Anlık Kontrol';
    if (viewIconEl) {
      viewIconEl.innerHTML = '';
      viewIconEl.classList.add('hidden');
    }
    pageHeadingEl?.style.setProperty('--space-accent', '#38bdf8');
    viewSensorsEl.innerHTML = `<span class="sensor-pill"><strong>${snapshot.spaces.length} Düğüm</strong></span>`;
  } else if (filter === 'scenes') {
    const scenes = Array.isArray(snapshot.scenes) ? snapshot.scenes : [];
    const activeSceneObj = scenes.find((s) => s.id === snapshot.activeScene);
    viewTitleEl.textContent = 'Hızlı Senaryolar';
    if (viewSubtitleEl) viewSubtitleEl.textContent = 'Tek dokunuşla çoklu oda ve cihaz otomasyonu';
    if (viewIconEl) {
      viewIconEl.classList.remove('hidden');
      viewIconEl.innerHTML = getIcon('sparkle');
    }
    pageHeadingEl?.style.setProperty('--space-accent', activeSceneObj?.accent || '#38bdf8');
    viewSensorsEl.innerHTML = activeSceneObj
      ? `<span class="sensor-pill"><strong>Aktif: ${activeSceneObj.name}</strong></span>`
      : `<span class="sensor-pill"><strong>${scenes.length} Senaryo</strong></span>`;
  } else if (filter === 'topology') {
    viewTitleEl.textContent = 'ESP-NOW Ağı';
    if (viewSubtitleEl) viewSubtitleEl.textContent = 'Kablosuz Düğüm & Sinyal Topolojisi';
    if (viewIconEl) {
      viewIconEl.classList.remove('hidden');
      viewIconEl.innerHTML = getIcon('cpu');
    }
    pageHeadingEl?.style.setProperty('--space-accent', '#38bdf8');
    viewSensorsEl.innerHTML = `<span class="sensor-pill"><strong>1 Ana + ${snapshot.spaces.length - 1} Mini</strong></span>`;
  } else {
    const space = snapshot.spaces.find((s) => s.id === filter);
    if (space) {
      viewTitleEl.textContent = space.name;
      if (viewSubtitleEl) viewSubtitleEl.textContent = space.subtitle || '';
      if (viewIconEl) {
        viewIconEl.classList.remove('hidden');
        viewIconEl.innerHTML = getIcon(space.icon);
      }
      pageHeadingEl?.style.setProperty('--space-accent', space.theme?.accent || '#38bdf8');
      const cal = getCalibratedSpaceSensors(space);
      viewSensorsEl.innerHTML = `
        <span class="sensor-pill">${getIcon('thermometer')} <strong>${cal.temperature.toFixed(1)}°C</strong></span>
        <span class="sensor-pill">${getIcon('humidity')} <strong>%${cal.humidity}</strong></span>
        <span class="node-pill">${getIcon('wifi')} <span>${space.node.rssi} dBm</span></span>
        ${buildSpaceBulkActionsHTML(space.id)}
      `;
    }
  }
}

// Store abonelikleri
store.subscribe((event, snapshot) => {
  if (!snapshot) return;

  if (event.type === 'device:updated') {
    patchDeviceCard(event.deviceId, event.device);
    if (event.spaceId) syncBulkButtonsUI(event.spaceId);
    renderNavigation(spaceNavEl, snapshot, store.activeFilter);
    renderScenes(scenesGridEl, snapshot);
    updateActiveDevicesBadge(snapshot);
    return;
  }

  if (event.type === 'space:toggled') {
    if (Array.isArray(event.devices)) {
      for (const dev of event.devices) {
        patchDeviceCard(dev.id, dev);
      }
    }
    if (event.spaceId) syncBulkButtonsUI(event.spaceId);
    renderNavigation(spaceNavEl, snapshot, store.activeFilter);
    renderScenes(scenesGridEl, snapshot);
    updateActiveDevicesBadge(snapshot);
    return;
  }

  if (event.type === 'scene:updated') {
    renderNavigation(spaceNavEl, snapshot, store.activeFilter);
    renderScenes(scenesGridEl, snapshot);
    updateHeaderTitles(snapshot, store.activeFilter);
    updateActiveDevicesBadge(snapshot);
    const activeSc = snapshot.scenes?.find((s) => s.id === snapshot.activeScene);
    if (activeSc && event.showToast) {
      showToast(`"${activeSc.name}" uygulandı.`);
    }
    return;
  }

  if (event.type === 'hub:status') {
    updateHeaderTitles(snapshot, store.activeFilter);
    showToast(snapshot.hubConnected ? 'ESP32 Ana Merkez bağlandı!' : 'ESP32 Ana Merkez bağlantısı kesildi.');
    return;
  }

  if (event.type === 'state:snapshot') {
    cancelAllPendingToggles();
    applyWidgetSettings(snapshot.settings?.widgets, snapshot.serverTimeMs);
  }

  if (
    store.activeFilter !== 'all' &&
    store.activeFilter !== 'topology' &&
    store.activeFilter !== 'scenes' &&
    snapshot.spaces?.length > 0 &&
    !snapshot.spaces.some((s) => s.id === store.activeFilter)
  ) {
    store.activeFilter = snapshot.spaces[0].id;
  }

  renderNavigation(spaceNavEl, snapshot, store.activeFilter);
  renderScenes(scenesGridEl, snapshot);
  renderDashboardContent(dashboardContentEl, snapshot, store.activeFilter);
  camerasView?.update?.(snapshot.cameras);
  deckView?.update?.(snapshot.deckPcs, snapshot.settings?.deckGrid);
  updateMountedClockWidgets();
  applyDeviceGridVars();
  updateHeaderTitles(snapshot, store.activeFilter);
  updateActiveDevicesBadge(snapshot);
  if (isDeviceSettingsOpen) renderDeviceSettingsPopover();
});

store.onWsStatus((status) => {
  updateWifiButtonState(status === 'connected');
});

bindDashboardEvents(dashboardContentEl, scenesGridEl, spaceNavEl);

pageHeadingEl?.addEventListener('click', (e) => {
  if (document.body.classList.contains('is-edit-mode')) return;
  const bulkBtn = e.target.closest('[data-space-toggle-all]');
  if (!bulkBtn) return;
  e.preventDefault();
  const targetSpaceId = bulkBtn.dataset.spaceToggleAll;
  const targetOn = bulkBtn.dataset.targetOn === 'true';
  triggerSpaceBulkToggleWithSafety(targetSpaceId, targetOn);
});

function syncBrandTextWidth() {
  const titleEl = document.querySelector('.topbar-brand .brand-title');
  const subEl = document.querySelector('.topbar-brand .brand-sub');
  if (!titleEl || !subEl) return;

  titleEl.style.letterSpacing = '0px';
  titleEl.style.marginRight = '0px';
  const baseTitleW = titleEl.getBoundingClientRect().width;
  const targetSubW = subEl.getBoundingClientRect().width;
  const charCount = [...titleEl.textContent.trim()].length;

  if (charCount > 1 && targetSubW > baseTitleW) {
    const ls = ((targetSubW - baseTitleW) / (charCount - 1)) * 0.86;
    titleEl.style.letterSpacing = `${ls.toFixed(2)}px`;
    titleEl.style.marginRight = `${(-ls).toFixed(2)}px`;
  } else {
    titleEl.style.removeProperty('letter-spacing');
    titleEl.style.removeProperty('margin-right');
  }
}

function handleViewportChange() {
  syncBrandTextWidth();
  applyDeviceGridVars();
  deckView?.applyGridLayout?.();
  if (isDeviceSettingsOpen) renderDeviceSettingsPopover();
}

window.addEventListener('resize', handleViewportChange);
window.addEventListener('orientationchange', handleViewportChange);
document.fonts?.ready?.then(syncBrandTextWidth);

// Oturum kontrolü ve giriş işlemleri
async function startAuthenticatedApp() {
  authOverlay.classList.add('hidden');
  appShell.classList.remove('hidden');
  moduleCarousel.goTo(0, { silent: true, animate: false });
  syncBrandTextWidth();
  document.fonts?.ready?.then(syncBrandTextWidth);
  try {
    await store.fetchInitialState();
    store.connectWebSocket();
    startWidgetClockTicker();
    startWeatherAutoRefresh();
  } catch {
    showToast('Sunucu durumu alınamadı.');
  }
}

async function checkSession() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      await startAuthenticatedApp();
      return;
    }
  } catch {
    // Ağ hatası
  }
  appShell.classList.add('hidden');
  authOverlay.classList.remove('hidden');
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.classList.add('hidden');

  const username = loginForm.username.value.trim();
  const password = loginForm.password.value;

  async function attemptLogin() {
    return fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
      body: JSON.stringify({ username, password }),
    });
  }

  try {
    let res;
    try {
      res = await attemptLogin();
    } catch {
      // Mobil / Tailscale NAT üzerinde bayat keep-alive soketi koptuysa yeni soketle 1 kez otomatik tekrar dene
      res = await attemptLogin();
    }

    const data = await res.json();
    if (!res.ok) {
      authError.textContent = data.error || 'Giriş başarısız.';
      authError.classList.remove('hidden');
      return;
    }

    loginForm.reset();
    await startAuthenticatedApp();
    showToast('Güvenli oturum başlatıldı.');
  } catch {
    authError.textContent = 'Sunucuya bağlanılamadı. Lütfen sayfayı yenileyip tekrar deneyin.';
    authError.classList.remove('hidden');
  }
});

topbarLogoutBtn?.addEventListener('click', async () => {
  closeDeviceSettings();
  store.disconnectWebSocket();
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  appShell.classList.add('hidden');
  authOverlay.classList.remove('hidden');
});

checkSession();

// PWA Service Worker Kaydı (Mobil & Masaüstü Uygulama Kurulumu)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
