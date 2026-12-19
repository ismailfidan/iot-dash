import { getIcon } from './icons.js';

// Eski tablet tarayıcıları (Android 5.0 WebView / Chrome < 43 / eski Safari) için
// classList.toggle(cls, force) 2. parametre uyumluluk yaması:
// Bazı eski tarayıcılar force=true/false değerini yok sayıp sınıfı her çağrıda tersine çevirir.
(function ensureClassListToggleForceSupport() {
  try {
    const probe = document.createElement('div');
    probe.classList.add('tfr-probe');
    probe.classList.toggle('tfr-probe', true);
    const keepsOnTrue = probe.classList.contains('tfr-probe');
    probe.classList.toggle('tfr-probe', false);
    const removesOnFalse = !probe.classList.contains('tfr-probe');
    probe.classList.toggle('tfr-probe', false);
    const staysRemovedOnFalse = !probe.classList.contains('tfr-probe');
    if (keepsOnTrue && removesOnFalse && staysRemovedOnFalse) return;

    const nativeToggle = DOMTokenList.prototype.toggle;
    DOMTokenList.prototype.toggle = function patchedToggle(token, force) {
      if (arguments.length > 1) {
        if (force) {
          this.add(token);
          return true;
        }
        this.remove(token);
        return false;
      }
      return nativeToggle.call(this, token);
    };
  } catch {
    // Eski ortam kısıtı
  }
})();
import { store } from './state.js';
import {
  applyDeviceGridVars,
  clearDeviceLayoutsOnly,
  getCurrentOrientation,
  getCustomLayoutSpaceCount,
  getDeckDevicePrefs,
  getDeviceModuleOrder,
  getDevicePrefs,
  hasCustomCols,
  hasCustomDeckPrefs,
  hasCustomLayouts,
  hasCustomModuleOrder,
  moveDeviceModule,
  resetAllDevicePrefs,
  resetDeckDevicePrefs,
  resetDeviceCols,
  resetDeviceModuleOrder,
  resolveEffectiveDeckGrid,
  resolveSpaceDevices,
  saveDeviceSpaceLayout,
  setDeckDeviceCols,
  setDeckDeviceLayoutMode,
  setDeckDeviceScroll,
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
const topbarDeckPcBtn = document.getElementById('topbar-deck-pc-btn');
const topbarDeckPcIcon = document.getElementById('topbar-deck-pc-icon');
const topbarDeckReorderBtn = document.getElementById('topbar-deck-reorder-btn');
const topbarDeckReorderIcon = document.getElementById('topbar-deck-reorder-icon');
const topbarCollapseBtn = document.getElementById('topbar-collapse-btn');
const topbarCollapseIcon = document.getElementById('topbar-collapse-icon');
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
if (topbarDeckPcIcon) topbarDeckPcIcon.innerHTML = getIcon('monitor');
if (topbarDeckReorderIcon) topbarDeckReorderIcon.innerHTML = getIcon('sortArrows');
if (topbarCollapseIcon) topbarCollapseIcon.innerHTML = getIcon('chevronUp');
if (topbarSettingsIcon) topbarSettingsIcon.innerHTML = getIcon('settings');
if (topbarLogoutIcon) topbarLogoutIcon.innerHTML = getIcon('logout');
carouselNavPillsEl?.querySelectorAll('[data-pill-icon]').forEach((el) => {
  el.innerHTML = getIcon(el.dataset.pillIcon);
});

// Temsili Kameralar, Sunucu Durumu & Stream Deck Modüllerini ve Ana Carousel'i Başlat
const initialModuleOrder = getDeviceModuleOrder();
let activeModuleId = initialModuleOrder[0] || 'spaces';
const camerasView = mountCamerasView(camerasViewRoot);
const serverStatusView = mountServerStatusView(serverViewRoot);
const deckView = mountDeckView(deckViewRoot, {
  onNotify: showToast,
  onReorderChange(active) {
    if (!topbarDeckReorderBtn) return;
    topbarDeckReorderBtn.classList.toggle('is-active', Boolean(active));
    topbarDeckReorderBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    topbarDeckReorderBtn.title = active ? 'Sıralamayı Bitir' : 'Stream Deck Tuşlarını Sırala';
    if (topbarDeckReorderIcon) {
      topbarDeckReorderIcon.innerHTML = getIcon(active ? 'check' : 'sortArrows');
    }
  },
  onPcModalChange() {
    syncSettingsIndicator();
  },
});

const moduleCarousel = createModuleCarousel({
  appShellEl: appShell,
  viewportEl: carouselViewportEl,
  trackEl: carouselTrackEl,
  navEl: carouselNavPillsEl,
  dotsEl: carouselDotsEl,
  slides: initialModuleOrder,
  initialIndex: 0,
  onChange({ id, prevId }) {
    activeModuleId = id;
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
    syncSettingsIndicator();
  },
});

topbarDeckPcBtn?.addEventListener('click', () => {
  if (activeModuleId !== 'deck') return;
  closeDeviceSettings();
  deckView?.togglePcModal?.();
});

topbarDeckReorderBtn?.addEventListener('click', () => {
  if (activeModuleId !== 'deck') return;
  deckView?.toggleReorderMode?.();
});

// --- Üst Çubuk (Header) Gizle / Göster Kulakçığı (Cihaz Bazlı Kalıcı Tercih) ---
const TOPBAR_COLLAPSE_KEY = 'tfr_topbar_collapsed_v1';
const topbarEl = appShell?.querySelector('.topbar');
let isDeviceSettingsOpen = false;
let isTopbarCollapsed = false;
try {
  isTopbarCollapsed = localStorage.getItem(TOPBAR_COLLAPSE_KEY) === '1';
} catch {}

function syncTopbarMetrics() {
  const rootStyle = document.documentElement.style;
  if (isTopbarCollapsed || !topbarEl) {
    rootStyle.setProperty('--topbar-total-height', '0px');
    return;
  }
  const rect = topbarEl.getBoundingClientRect();
  if (rect.height > 0) {
    rootStyle.setProperty('--topbar-total-height', `${Math.round(rect.height)}px`);
  } else {
    rootStyle.removeProperty('--topbar-total-height');
  }
}

if (topbarEl && typeof ResizeObserver === 'function') {
  const topbarResizeObserver = new ResizeObserver(() => syncTopbarMetrics());
  topbarResizeObserver.observe(topbarEl);
}

function applyTopbarCollapsedState(collapsed, persist = false) {
  isTopbarCollapsed = Boolean(collapsed);
  if (isTopbarCollapsed) {
    closeDeviceSettings();
  }
  appShell?.classList.toggle('is-topbar-collapsed', isTopbarCollapsed);
  document.documentElement.classList.toggle('is-topbar-collapsed', isTopbarCollapsed);
  syncTopbarMetrics();
  if (topbarCollapseBtn) {
    topbarCollapseBtn.classList.toggle('is-collapsed', isTopbarCollapsed);
    topbarCollapseBtn.setAttribute('aria-expanded', isTopbarCollapsed ? 'false' : 'true');
    const label = isTopbarCollapsed ? 'Üst Çubuğu Göster' : 'Üst Çubuğu Gizle';
    topbarCollapseBtn.title = label;
    topbarCollapseBtn.setAttribute('aria-label', label);
  }
  if (topbarCollapseIcon) {
    topbarCollapseIcon.innerHTML = getIcon(isTopbarCollapsed ? 'chevronDown' : 'chevronUp');
  }
  if (persist) {
    try {
      localStorage.setItem(TOPBAR_COLLAPSE_KEY, isTopbarCollapsed ? '1' : '0');
    } catch {}
  }
  requestAnimationFrame(() => {
    applyDeviceGridVars();
    deckView?.applyGridLayout?.();
  });
}

applyTopbarCollapsedState(isTopbarCollapsed, false);

topbarCollapseBtn?.addEventListener('click', () => {
  applyTopbarCollapsedState(!isTopbarCollapsed, true);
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
function syncSettingsIndicator() {
  if (topbarDeckPcBtn) {
    const pcOpen = Boolean(deckView?.isPcModalOpen?.());
    topbarDeckPcBtn.classList.toggle('is-selected', activeModuleId === 'deck' && pcOpen);
    topbarDeckPcBtn.setAttribute('aria-pressed', activeModuleId === 'deck' && pcOpen ? 'true' : 'false');
  }
  if (!topbarSettingsBtn) return;
  if (activeModuleId === 'deck') {
    const hasCustomDeck = hasCustomDeckPrefs() || hasCustomModuleOrder();
    topbarSettingsBtn.classList.toggle('has-custom-badge', hasCustomDeck);
    topbarSettingsBtn.classList.toggle('is-selected', isDeviceSettingsOpen);
    topbarSettingsBtn.title = 'Stream Deck Cihaz Görünüm Ayarları';
    topbarSettingsBtn.setAttribute('aria-label', 'Stream Deck Cihaz Görünüm Ayarları');
    return;
  }
  const hasAny = hasCustomCols() || hasCustomLayouts() || hasCustomModuleOrder();
  topbarSettingsBtn.classList.toggle('has-custom-badge', hasAny);
  topbarSettingsBtn.classList.toggle('is-selected', isDeviceSettingsOpen);
  topbarSettingsBtn.title = 'Ayarlar';
  topbarSettingsBtn.setAttribute('aria-label', 'Ayarlar');
}

const MODULE_META = {
  spaces: { label: 'Alanlar', icon: 'grid', accent: '#38bdf8' },
  cameras: { label: 'Kameralar', icon: 'camera', accent: '#fb7185' },
  server: { label: 'Sunucu', icon: 'serverRack', accent: '#34d399' },
  deck: { label: 'Stream Deck', icon: 'streamDeck', accent: '#a78bfa' },
};

function buildModuleOrderSectionHTML() {
  const order = getDeviceModuleOrder();
  const isCustom = hasCustomModuleOrder();
  return `
    <div class="dsp-section">
      <div class="dsp-section-head">
        <span>Sekme Sırası (Bu Cihaz)</span>
        ${
          isCustom
            ? '<button type="button" class="dsp-inline-reset" data-dsp-action="reset-module-order">Varsayılan</button>'
            : '<span class="dsp-active-tag">1. = Açılış</span>'
        }
      </div>
      <div class="dsp-mod-order-list" role="list" aria-label="Cihaza özgü sekme sırası">
        ${order
          .map((modId, idx) => {
            const meta = MODULE_META[modId] || { label: modId, icon: 'grid', accent: '#38bdf8' };
            return `
              <div class="dsp-mod-order-row" role="listitem">
                <span class="dsp-mod-order-left">
                  <span class="dsp-mod-order-num">${idx + 1}</span>
                  <span class="dsp-mod-order-icon" style="color:${meta.accent}">${getIcon(meta.icon)}</span>
                  <span class="dsp-mod-order-label">${meta.label}</span>
                  ${idx === 0 ? '<span class="dsp-mod-start-pill">Açılış</span>' : ''}
                </span>
                <span class="dsp-mod-order-btns">
                  <button
                    type="button"
                    class="dsp-mod-move-btn"
                    data-dsp-mod-move="${modId}"
                    data-dsp-mod-dir="-1"
                    title="Yukarı / Sola Taşı"
                    aria-label="${meta.label} sekmesini sola taşı"
                    ${idx === 0 ? 'disabled' : ''}
                  >${getIcon('chevronUp')}</button>
                  <button
                    type="button"
                    class="dsp-mod-move-btn"
                    data-dsp-mod-move="${modId}"
                    data-dsp-mod-dir="1"
                    title="Aşağı / Sağa Taşı"
                    aria-label="${meta.label} sekmesini sağa taşı"
                    ${idx === order.length - 1 ? 'disabled' : ''}
                  >${getIcon('chevronDown')}</button>
                </span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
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

function buildDeckColButtonsHTML(orientation, selectedCols, serverDefaultCols) {
  const values = [null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  return values
    .map((val) => {
      const isActive = selectedCols === val;
      const label = val === null ? `Oto (${serverDefaultCols})` : String(val);
      const dataVal = val === null ? 'auto' : String(val);
      const wideCls = val === null ? 'is-auto-wide' : '';
      return `<button type="button" class="dsp-col-btn ${wideCls} ${isActive ? 'is-active' : ''}" data-dsp-deck-orientation="${orientation}" data-dsp-deck-cols="${dataVal}">${label}</button>`;
    })
    .join('');
}

function renderDeckSettingsPopover() {
  if (!deviceSettingsPopover) return;
  const prefs = getDeckDevicePrefs();
  const serverGrid = store.snapshot?.settings?.deckGrid || {};
  const effective = resolveEffectiveDeckGrid(serverGrid);
  const orientation = getCurrentOrientation();
  const isPortrait = orientation === 'portrait';
  const hasCustom = hasCustomDeckPrefs();

  const serverPortraitCols = Number(serverGrid.portraitCols) || 4;
  const serverLandscapeCols = Number(serverGrid.landscapeCols) || 6;
  const effectiveMode =
    effective.layoutMode === 'row' || effective.layoutMode === 'column' ? effective.layoutMode : 'grid';
  const effectiveScroll = Boolean(effective.scrollEnabled);

  const scrollDirHint =
    effectiveMode === 'row'
      ? 'Sağa / Sola Kaydır'
      : 'Aşağı Kaydır (Dikey)';

  const scrollDesc =
    effectiveMode === 'row'
      ? effectiveScroll
        ? 'Tek satırda sağa/sola yatay kaydırma aktif.'
        : 'Tüm tuşlar tek satıra sığdırılır.'
      : effectiveMode === 'column'
        ? effectiveScroll
          ? 'Tuşlar alt alta dizilir ve aşağı kaydırılır.'
          : 'Alt alta tüm tuşlar ekrana sığdırılır.'
        : effectiveScroll
          ? 'Izgara tuşları sabit yükseklikte kalır ve aşağı kaydırılır.'
          : 'Izgara tüm tuşları tek ekrana sığdırır.';

  deviceSettingsPopover.innerHTML = `
    <div class="dsp-head">
      <div class="dsp-title-wrap">
        <div class="dsp-title-icon">${getIcon('streamDeck')}</div>
        <div>
          <div class="dsp-title">Deck Cihaz Görünüm Ayarları</div>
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
        <span>Yerleşim Modu</span>
        <span class="dsp-active-tag">${
          effectiveMode === 'row'
            ? 'Tek Satır'
            : effectiveMode === 'column'
              ? 'Alt Alta'
              : 'Izgara'
        }</span>
      </div>
      <div class="dsp-seg-row" role="group" aria-label="Stream Deck yerleşim modu">
        <button type="button" class="dsp-seg-btn ${prefs.layoutMode === null ? 'is-active' : ''}" data-dsp-deck-layout="auto">Varsayılan</button>
        <button type="button" class="dsp-seg-btn ${prefs.layoutMode === 'grid' ? 'is-active' : ''}" data-dsp-deck-layout="grid">Izgara (Çok Satır)</button>
        <button type="button" class="dsp-seg-btn ${prefs.layoutMode === 'row' ? 'is-active' : ''}" data-dsp-deck-layout="row">Tek Satır (Yan Yana)</button>
        <button type="button" class="dsp-seg-btn ${prefs.layoutMode === 'column' ? 'is-active' : ''}" data-dsp-deck-layout="column">Alt Alta (Aşağı)</button>
      </div>
    </div>

    <div class="dsp-section">
      <div class="dsp-section-head">
        <span>Kaydırma (Scroll)</span>
        <span class="dsp-active-tag">${effectiveScroll ? scrollDirHint : 'Ekrana Sığdır'}</span>
      </div>
      <div class="dsp-seg-row is-three" role="group" aria-label="Stream Deck kaydırma modu">
        <button type="button" class="dsp-seg-btn ${prefs.scrollEnabled === null ? 'is-active' : ''}" data-dsp-deck-scroll="auto">Varsayılan</button>
        <button type="button" class="dsp-seg-btn ${prefs.scrollEnabled === false ? 'is-active' : ''}" data-dsp-deck-scroll="off">Ekrana Sığdır</button>
        <button type="button" class="dsp-seg-btn ${prefs.scrollEnabled === true ? 'is-active' : ''}" data-dsp-deck-scroll="on">${effectiveMode === 'row' ? 'Sağa/Sola' : 'Aşağı Kaydır'}</button>
      </div>
    </div>

    ${
      effectiveMode !== 'column'
        ? `
    <div class="dsp-section">
      <div class="dsp-section-head">
        <span>Dikey (Portrait) Sütun Sayısı</span>
        ${isPortrait ? '<span class="dsp-active-tag">Aktif</span>' : ''}
      </div>
      <div class="dsp-cols-row is-deck-cols" role="group" aria-label="Deck dikey sütun sayısı">
        ${buildDeckColButtonsHTML('portrait', prefs.portraitCols, serverPortraitCols)}
      </div>
    </div>

    <div class="dsp-section">
      <div class="dsp-section-head">
        <span>Yatay (Landscape) Sütun Sayısı</span>
        ${!isPortrait ? '<span class="dsp-active-tag">Aktif</span>' : ''}
      </div>
      <div class="dsp-cols-row is-deck-cols" role="group" aria-label="Deck yatay sütun sayısı">
        ${buildDeckColButtonsHTML('landscape', prefs.landscapeCols, serverLandscapeCols)}
      </div>
    </div>
        `
        : ''
    }

    ${buildModuleOrderSectionHTML()}

    <div class="dsp-note">
      <strong>Aktif davranış:</strong> ${scrollDesc} Ayarlar yalnızca bu tablet/telefonda geçerlidir; diğer cihazları etkilemez.
    </div>

    <div class="dsp-actions">
      <button type="button" class="dsp-btn is-danger" data-dsp-action="deck-reset" ${hasCustom ? '' : 'disabled'}>
        ${getIcon('rotateCcw')}
        <span>Sunucu Varsayılanına Sıfırla</span>
      </button>
    </div>
  `;
}

function renderDeviceSettingsPopover() {
  if (!deviceSettingsPopover) return;
  if (activeModuleId === 'deck') {
    renderDeckSettingsPopover();
    return;
  }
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

    ${buildModuleOrderSectionHTML()}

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
  syncTopbarMetrics();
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
  if (activeModuleId === 'deck') {
    deckView?.closePcModal?.();
  }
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
  const modMoveBtn = e.target.closest('[data-dsp-mod-move]');
  if (modMoveBtn) {
    const modId = modMoveBtn.dataset.dspModMove;
    const dir = Number(modMoveBtn.dataset.dspModDir) || 0;
    if (modId && dir !== 0) {
      const nextOrder = moveDeviceModule(modId, dir);
      moduleCarousel.setOrder(nextOrder, { keepActive: true });
      renderDeviceSettingsPopover();
      syncSettingsIndicator();
    }
    return;
  }

  const deckLayoutBtn = e.target.closest('[data-dsp-deck-layout]');
  if (deckLayoutBtn) {
    const rawMode = deckLayoutBtn.dataset.dspDeckLayout;
    const nextMode = rawMode === 'auto' ? null : rawMode;
    setDeckDeviceLayoutMode(nextMode);
    // "Alt Alta (Aşağı)" seçildiğinde kaydırma açık değilse otomatik aşağı kaydırmayı aç
    if (nextMode === 'column') {
      const curPrefs = getDeckDevicePrefs();
      const serverScroll = Boolean(store.snapshot?.settings?.deckGrid?.scrollEnabled);
      if (curPrefs.scrollEnabled === null && !serverScroll) {
        setDeckDeviceScroll(true);
      }
    }
    deckView?.refreshDevicePrefs?.();
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    const modeLabels = {
      grid: 'Izgara (Çok Satır)',
      row: 'Tek Satır (Yan Yana)',
      column: 'Alt Alta (Aşağı Kaydır)',
    };
    showToast(
      nextMode === null
        ? 'Deck yerleşimi sunucu varsayılanına alındı.'
        : `Deck yerleşimi "${modeLabels[nextMode]}" olarak ayarlandı.`
    );
    return;
  }

  const deckScrollBtn = e.target.closest('[data-dsp-deck-scroll]');
  if (deckScrollBtn) {
    const rawScroll = deckScrollBtn.dataset.dspDeckScroll;
    const nextScroll = rawScroll === 'auto' ? null : rawScroll === 'on';
    setDeckDeviceScroll(nextScroll);
    deckView?.refreshDevicePrefs?.();
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    showToast(
      nextScroll === null
        ? 'Deck kaydırma ayarı sunucu varsayılanına alındı.'
        : nextScroll
          ? 'Deck kaydırma (scroll) bu cihaz için aktif edildi.'
          : 'Deck tek ekrana sığdırma modu bu cihaz için seçildi.'
    );
    return;
  }

  const deckColBtn = e.target.closest('[data-dsp-deck-cols]');
  if (deckColBtn) {
    const orientation = deckColBtn.dataset.dspDeckOrientation;
    const rawVal = deckColBtn.dataset.dspDeckCols;
    const nextVal = rawVal === 'auto' ? null : Number(rawVal);
    setDeckDeviceCols(orientation, nextVal);
    deckView?.refreshDevicePrefs?.();
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    const dirLabel = orientation === 'portrait' ? 'Dikey' : 'Yatay';
    showToast(
      nextVal === null
        ? `Deck ${dirLabel.toLowerCase()} sütun ayarı sunucu varsayılanına alındı.`
        : `Deck ${dirLabel.toLowerCase()} görünüm ${nextVal} sütun olarak ayarlandı.`
    );
    return;
  }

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

  if (action === 'reset-module-order') {
    const defOrder = resetDeviceModuleOrder();
    moduleCarousel.setOrder(defOrder, { keepActive: true });
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    showToast('Bu cihazın sekme sırası varsayılana döndürüldü.');
    return;
  }

  if (action === 'deck-reset') {
    resetDeckDevicePrefs();
    deckView?.refreshDevicePrefs?.();
    renderDeviceSettingsPopover();
    syncSettingsIndicator();
    showToast('Stream Deck cihaz ayarları sunucu varsayılanına sıfırlandı.');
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
    deckView?.updateIotContext?.({ spaces: snapshot.spaces, activeScene: snapshot.activeScene });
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
    deckView?.updateIotContext?.({ spaces: snapshot.spaces, activeScene: snapshot.activeScene });
    return;
  }

  if (event.type === 'scene:updated') {
    renderNavigation(spaceNavEl, snapshot, store.activeFilter);
    renderScenes(scenesGridEl, snapshot);
    updateHeaderTitles(snapshot, store.activeFilter);
    updateActiveDevicesBadge(snapshot);
    deckView?.updateIotContext?.({ spaces: snapshot.spaces, activeScene: snapshot.activeScene });
    const activeSc = snapshot.scenes?.find((s) => s.id === snapshot.activeScene);
    if (activeSc && event.showToast) {
      showToast(`"${activeSc.name}" uygulandı.`);
    }
    return;
  }

  if (event.type === 'deck:updated') {
    deckView?.update?.(snapshot.deckPcs, snapshot.settings?.deckGrid, {
      spaces: snapshot.spaces,
      activeScene: snapshot.activeScene,
    });
    return;
  }

  if (event.type === 'cameras:updated') {
    camerasView?.update?.(snapshot.cameras);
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
  deckView?.update?.(snapshot.deckPcs, snapshot.settings?.deckGrid, {
    spaces: snapshot.spaces,
    activeScene: snapshot.activeScene,
  });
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
  syncTopbarMetrics();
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
  activeModuleId = moduleCarousel.getActiveId();
  if (activeModuleId === 'cameras') camerasView?.onActivate?.();
  if (activeModuleId === 'server') serverStatusView?.onActivate?.();
  if (activeModuleId === 'deck') deckView?.onActivate?.();
  syncSettingsIndicator();
  syncBrandTextWidth();
  syncTopbarMetrics();
  document.fonts?.ready?.then(() => {
    syncBrandTextWidth();
    syncTopbarMetrics();
  });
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
    const res = await fetch('/api/auth/me', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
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

// PWA Service Worker Kaydı (Mobil & Masaüstü Uygulama Kurulumu + Güncelleme Otomatik Yenileme)
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let swRefreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || swRefreshing) return;
    swRefreshing = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch(() => {});
  });
}
