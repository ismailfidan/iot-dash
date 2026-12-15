/**
 * Stream Deck Görünümü (Sayfa 4 — Canlı WebSocket Senkronlu & Whitelist Aksiyon Tetikleyici)
 * - Sol üstte büyük harfli kategori filtreleri, sağ üstte Sırala butonu ve yalnızca PC adını gösteren Modal seçici
 * - PC Seçim Modalı: Kayıtlı tüm bilgisayarlar ve canlı Çevrimiçi / Çevrimdışı durumları
 * - Akıllı Alanlar ile birebir aynı Pointer Events sürükle-bırak (drag & drop) tuş sıralama
 * - /admin → Stream Deck üzerinden ayarlanan Yatay (landscape) ve Dikey (portrait) ayrı sütun sayısı
 */
import { getIcon } from './icons.js';
import { resolveEffectiveDeckGrid } from './devicePrefs.js';

const DECK_PC_STORAGE_KEY = 'tfr_deck_selected_pc_v1';
const DECK_DEFAULT_SEEN_KEY = 'tfr_deck_default_pc_seen_v1';

function loadSeenDefaultPcId() {
  try {
    return localStorage.getItem(DECK_DEFAULT_SEEN_KEY) || '';
  } catch {
    return '';
  }
}

function saveSeenDefaultPcId(pcId) {
  try {
    if (pcId) localStorage.setItem(DECK_DEFAULT_SEEN_KEY, pcId);
  } catch {}
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hexToRgbTriplet(hex, fallback = '167, 139, 250') {
  const m = typeof hex === 'string' && hex.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function loadPreferredPcId() {
  try {
    return localStorage.getItem(DECK_PC_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function savePreferredPcId(pcId) {
  try {
    if (pcId) localStorage.setItem(DECK_PC_STORAGE_KEY, pcId);
  } catch {}
}

function normalizeGridConfig(raw) {
  const lc = Number(raw?.landscapeCols);
  const pc = Number(raw?.portraitCols);
  let showIcon = raw?.showIcon !== false;
  const showTitle = raw?.showTitle !== false;
  if (!showIcon && !showTitle) showIcon = true;
  return {
    landscapeCols: Number.isFinite(lc) ? Math.max(1, Math.min(10, Math.round(lc))) : 6,
    portraitCols: Number.isFinite(pc) ? Math.max(1, Math.min(10, Math.round(pc))) : 4,
    layoutMode:
      raw?.layoutMode === 'row' || raw?.layoutMode === 'column' ? raw.layoutMode : 'grid',
    scrollEnabled: Boolean(raw?.scrollEnabled),
    showIcon,
    showTitle,
    showSub: raw?.showSub !== false,
    showBadge: raw?.showBadge !== false,
    showAddSlot: raw?.showAddSlot !== false,
    defaultPcId: typeof raw?.defaultPcId === 'string' ? raw.defaultPcId.trim() : '',
  };
}

export function mountDeckView(
  rootEl,
  { onNotify = () => {}, onReorderChange = () => {}, onPcModalChange = () => {} } = {}
) {
  if (!rootEl) return null;

  let pcs = [];
  let iotContext = { spaces: [], activeScene: null };
  let serverDeckGrid = null;
  let deckGrid = normalizeGridConfig(resolveEffectiveDeckGrid(null));
  let activePcId = loadPreferredPcId();
  let activeFolderId = null;
  let lastSeenDefaultPcId = loadSeenDefaultPcId();
  let isReorderMode = false;
  let isPcModalOpen = false;
  let dragState = null;
  let justDragged = false;
  let holdRepeat = null;
  let suppressClickUntil = 0;
  let clockTicker = null;
  const inflightKeyLocks = new Map(); // keyId -> expiryMs (çift tıklama / çakışma koruması)

  const TR_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const TR_MONTHS = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
  ];

  function formatDeckClockParts(now = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return {
      hm: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
      sec: pad(now.getSeconds()),
      dateText: `${pad(now.getDate())} ${TR_MONTHS[now.getMonth()]} ${now.getFullYear()} ${TR_DAYS[now.getDay()]}`,
    };
  }

  function updateDeckClockNodes() {
    const nodes = rootEl.querySelectorAll('.deck-clock-tile-body');
    if (nodes.length === 0) {
      if (clockTicker) {
        clearInterval(clockTicker);
        clockTicker = null;
      }
      return;
    }
    const p = formatDeckClockParts(new Date());
    nodes.forEach((box) => {
      const hmEl = box.querySelector('[data-deck-clock-hm]');
      const secEl = box.querySelector('[data-deck-clock-sec]');
      const dateEl = box.querySelector('[data-deck-clock-date]');
      if (hmEl) hmEl.textContent = p.hm;
      if (secEl) secEl.textContent = p.sec;
      if (dateEl) dateEl.textContent = p.dateText;
    });
  }

  function ensureDeckClockTicker() {
    const hasClock = Boolean(rootEl.querySelector('.deck-clock-tile-body'));
    if (!hasClock) {
      if (clockTicker) {
        clearInterval(clockTicker);
        clockTicker = null;
      }
      return;
    }
    updateDeckClockNodes();
    if (!clockTicker) {
      clockTicker = setInterval(updateDeckClockNodes, 1000);
    }
  }

  // PC Seçim Modalı (carousel transform etkisinden bağımsız tam ekran sabit katman)
  let modalBackdrop = document.getElementById('deck-pc-modal-backdrop');
  if (!modalBackdrop) {
    modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'deck-pc-modal-backdrop';
    modalBackdrop.className = 'deck-pc-modal-backdrop hidden';
    modalBackdrop.setAttribute('data-no-swipe', 'true');
    document.body.appendChild(modalBackdrop);
  }

  function getActivePc() {
    if (activePcId) {
      const found = pcs.find((p) => p.id === activePcId);
      if (found) return found;
    }
    if (deckGrid.defaultPcId) {
      const def = pcs.find((p) => p.id === deckGrid.defaultPcId);
      if (def) return def;
    }
    return pcs[0] || null;
  }

  function getActiveFolder(pc) {
    if (!pc || !activeFolderId) return null;
    const found = (pc.keys || []).find((k) => k.id === activeFolderId && k.actionType === 'folder');
    if (!found) {
      activeFolderId = null;
      return null;
    }
    return found;
  }

  function getVisibleKeys(pc) {
    const folder = getActiveFolder(pc);
    if (folder) {
      return Array.isArray(folder.children) ? folder.children : [];
    }
    return Array.isArray(pc?.keys) ? pc.keys : [];
  }

  function isDeckKeyIotActive(key) {
    if (!key) return false;
    if (key.actionType === 'iot_scene') {
      return Boolean(iotContext.activeScene && key.target && key.target === iotContext.activeScene);
    }
    if (key.actionType === 'iot_device') {
      const space = (iotContext.spaces || []).find((s) => s.id === key.iotSpaceId);
      const dev = space?.devices?.find((d) => d.id === key.iotDeviceId);
      return Boolean(dev?.on);
    }
    if (key.actionType === 'iot_space') {
      const space = (iotContext.spaces || []).find((s) => s.id === key.iotSpaceId);
      return Boolean(
        space?.devices?.some((d) => d.type !== 'sensor' && d.type !== 'wol' && Boolean(d.on))
      );
    }
    return false;
  }

  function isKeyIotCapable(key) {
    if (!key) return false;
    return (
      key.actionType === 'iot_scene' ||
      key.actionType === 'iot_device' ||
      key.actionType === 'iot_space' ||
      (key.actionType === 'macro' && Boolean(key.hasIotSteps))
    );
  }

  function stopHoldRepeat() {
    if (!holdRepeat) return;
    clearTimeout(holdRepeat.timer);
    clearInterval(holdRepeat.interval);
    if (holdRepeat.firedCount > 0) {
      suppressClickUntil = Date.now() + 260;
    }
    holdRepeat = null;
  }

  function getActiveCols() {
    const isLandscape = window.innerWidth > window.innerHeight;
    return isLandscape ? deckGrid.landscapeCols : deckGrid.portraitCols;
  }

  function applyGridLayout() {
    const gridEl = rootEl.querySelector('#deck-grid');
    if (!gridEl) return;
    const isRow = deckGrid.layoutMode === 'row';
    const isColumn = deckGrid.layoutMode === 'column';
    const cols = isColumn ? 1 : getActiveCols();
    const childrenEls = [...gridEl.children];
    const slotCount = Math.max(
      1,
      childrenEls.reduce((acc, el) => {
        const sp = Number(el.dataset.colSpan) === 2 && !isColumn && cols >= 2 ? 2 : 1;
        return acc + sp;
      }, 0)
    );
    const isScroll = Boolean(deckGrid.scrollEnabled);
    const rows = isRow ? 1 : isColumn ? childrenEls.length : Math.max(1, Math.ceil(slotCount / cols));
    const viewMode =
      deckGrid.showIcon && !deckGrid.showTitle && !deckGrid.showSub
        ? 'icon-only'
        : !deckGrid.showIcon
          ? 'text-only'
          : 'standard';

    gridEl.style.setProperty('--deck-cols', String(cols));
    gridEl.style.setProperty('--deck-rows', String(rows));
    gridEl.style.setProperty('--deck-slot-count', String(slotCount));
    gridEl.dataset.deckCols = String(cols);
    gridEl.dataset.deckLayout = isRow ? 'row' : isColumn ? 'column' : 'grid';
    gridEl.dataset.deckScroll = isScroll ? 'on' : 'off';
    gridEl.dataset.deckView = viewMode;
    gridEl.dataset.deckDensity =
      !isScroll && (cols >= 7 || rows >= 5 || (isRow && slotCount >= 7))
        ? 'ultra'
        : cols >= 5 || (!isScroll && rows >= 4)
          ? 'compact'
          : 'normal';

    if (isRow && isScroll) {
      gridEl.setAttribute('data-no-swipe', 'true');
    } else {
      gridEl.removeAttribute('data-no-swipe');
    }

    const slideEl = rootEl.closest('.carousel-slide[data-carousel-slide="deck"]');
    const shellEl = rootEl.querySelector('.deck-shell');
    const verticalScroll = !isRow && isScroll;
    rootEl.classList.toggle('is-deck-scrollable', isScroll);
    shellEl?.classList.toggle('is-deck-scrollable', isScroll);
    slideEl?.classList.toggle('is-deck-vertical-scroll', verticalScroll);

    // Android 5.0 dahil tüm cihazlarda piksel bazlı kesin 1:1 kare ikon ölçüsü hesapla
    requestAnimationFrame(() => {
      const firstKey = gridEl.querySelector('.deck-key');
      if (!firstKey) return;
      const w = firstKey.clientWidth;
      const h = firstKey.clientHeight;
      if (w < 16 || h < 16) return;
      const isIconOnly = viewMode === 'icon-only';
      let side;
      if (isColumn) {
        const rawSide = isIconOnly ? Math.min(w * 0.5, h * 0.7) : Math.min(w * 0.24, h * 0.66);
        side = Math.max(32, Math.min(isIconOnly ? 64 : 54, Math.floor(rawSide)));
      } else {
        const rawSide = isIconOnly
          ? Math.min(w * 0.66, h * 0.66)
          : Math.min(w * 0.56, h * 0.48);
        const minSide = isIconOnly ? 42 : 36;
        const maxSide = isIconOnly ? 132 : 108;
        side = Math.max(minSide, Math.min(maxSide, Math.floor(rawSide)));
      }
      gridEl.style.setProperty('--deck-icon-size', `${side}px`);
    });
  }

  function setReorderMode(enabled, notify = false) {
    const next = Boolean(enabled);
    if (isReorderMode === next) return;
    isReorderMode = next;
    if (!isReorderMode) {
      cleanupDrag(false);
    }
    document.body.classList.toggle('is-deck-edit-mode', isReorderMode);
    onReorderChange(isReorderMode);
    render();
    if (notify) {
      onNotify(
        isReorderMode
          ? 'Sıralama modu: Tuşları sürükleyerek yerlerini değiştirin.'
          : 'Stream Deck tuş sıralaması kaydedildi.'
      );
    }
  }

  function toggleReorderMode() {
    setReorderMode(!isReorderMode, true);
  }

  function renderPcModal() {
    if (!modalBackdrop) return;
    if (!isPcModalOpen) {
      modalBackdrop.classList.add('hidden');
      return;
    }

    const activePc = getActivePc();
    modalBackdrop.classList.remove('hidden');
    modalBackdrop.innerHTML = `
      <div class="deck-pc-modal" role="dialog" aria-modal="true" aria-label="Stream Deck Bilgisayar Seçimi">
        <div class="deck-pc-modal-head">
          <div class="deck-pc-modal-title-wrap">
            <span class="deck-pc-modal-head-icon">${getIcon('layers')}</span>
            <div>
              <div class="deck-pc-modal-title">Kayıtlı Bilgisayarlar</div>
              <div class="deck-pc-modal-sub">Stream Deck tuşlarını yönlendirmek istediğiniz bilgisayarı seçin</div>
            </div>
          </div>
          <button type="button" class="deck-pc-modal-close" data-deck-modal-close aria-label="Kapat">
            ${getIcon('x')}
          </button>
        </div>

        <div class="deck-pc-modal-list">
          ${
            pcs.length === 0
              ? `<div class="deck-pc-modal-empty">Henüz kayıtlı bilgisayar yok. /admin → Stream Deck bölümünden ekleyebilirsiniz.</div>`
              : pcs
                  .map((item) => {
                    const isSelected = item.id === activePc?.id;
                    const accent = item.accent || '#a78bfa';
                    return `
                      <button
                        type="button"
                        class="deck-pc-modal-item ${isSelected ? 'is-selected' : ''}"
                        style="--pc-accent:${escapeHtml(accent)};--pc-accent-rgb:${hexToRgbTriplet(accent)}"
                        data-deck-modal-pick="${escapeHtml(item.id)}"
                      >
                        <span class="deck-pc-modal-item-icon">${getIcon(item.icon || 'monitor')}</span>
                        <span class="deck-pc-modal-item-meta">
                          <span class="deck-pc-modal-item-name">${escapeHtml(item.name)}</span>
                          ${
                            item.hostname
                              ? `<span class="deck-pc-modal-item-host">${escapeHtml(item.hostname)}</span>`
                              : ''
                          }
                        </span>
                        <span class="deck-pc-modal-item-right">
                          <span class="deck-pc-status-pill ${item.online ? 'is-online' : 'is-offline'}">
                            <span class="deck-pc-dot ${item.online ? 'is-online' : ''}"></span>
                            <span>${item.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
                          </span>
                          ${isSelected ? `<span class="deck-pc-selected-check">${getIcon('check')}</span>` : ''}
                        </span>
                      </button>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  }

  function openPcModal() {
    isPcModalOpen = true;
    renderPcModal();
    onPcModalChange(true);
  }

  function closePcModal() {
    if (!isPcModalOpen) return;
    isPcModalOpen = false;
    renderPcModal();
    onPcModalChange(false);
  }

  function togglePcModal() {
    if (isPcModalOpen) closePcModal();
    else openPcModal();
  }

  function render() {
    if (pcs.length === 0) {
      rootEl.innerHTML = `
        <div class="cameras-empty-state">
          <span class="camera-card-icon" style="--cam-accent:#a78bfa">${getIcon('layers')}</span>
          <strong>Henüz Stream Deck PC tanımlanmamış</strong>
          <span>/admin → Stream Deck bölümünden hedef bilgisayarınızı ve uygulama tuşlarını ekleyebilirsiniz.</span>
        </div>
      `;
      if (isPcModalOpen) renderPcModal();
      return;
    }

    const pc = getActivePc();
    if (pc && pc.id !== activePcId) {
      activePcId = pc.id;
      activeFolderId = null;
    }
    const activeFolder = getActiveFolder(pc);
    const keys = getVisibleKeys(pc);

    rootEl.innerHTML = `
      <div class="deck-shell ${isReorderMode ? 'is-reorder-mode' : ''} ${activeFolder ? 'is-in-folder' : ''}" data-deck-pc="${escapeHtml(pc?.id || '')}">
        <div class="deck-grid" id="deck-grid">
          ${
            activeFolder
              ? `<button
                  type="button"
                  class="deck-key is-folder-back"
                  data-deck-folder-back="true"
                  style="--key-accent: #38bdf8; --key-accent-rgb: 56, 189, 248"
                  title="Ana Deck Ekranına Dön"
                >
                  ${deckGrid.showBadge ? `<span class="deck-key-kind">Geri</span>` : ''}
                  ${deckGrid.showIcon ? `<span class="deck-key-icon">${getIcon('chevronLeft')}</span>` : ''}
                  ${
                    deckGrid.showTitle || deckGrid.showSub
                      ? `<span class="deck-key-meta">
                          ${deckGrid.showTitle ? '<span class="deck-key-title">Geri</span>' : ''}
                          ${deckGrid.showSub ? `<span class="deck-key-sub">${escapeHtml(activeFolder.title)}</span>` : ''}
                        </span>`
                      : ''
                  }
                </button>`
              : ''
          }
          ${keys
            .map((key) => {
              const showMeta = deckGrid.showTitle || (deckGrid.showSub && Boolean(key.sub));
              const accent = key.accent || '#a78bfa';
              const accentRgb = hexToRgbTriplet(accent);
              const isFolder = key.actionType === 'folder';
              const isClock = key.actionType === 'clock';
              const colSpan = Number(key.colSpan) === 2 ? 2 : 1;
              if (isClock) {
                const cp = formatDeckClockParts(new Date());
                return `
            <div
              class="deck-key is-clock-tile"
              data-deck-slot="${escapeHtml(key.id)}"
              data-col-span="${colSpan}"
              style="--key-accent: ${escapeHtml(accent)}; --key-accent-rgb: ${accentRgb}"
              title="${escapeHtml(key.title)}"
            >
              <span class="deck-key-grip" aria-hidden="true">${getIcon('grip')}</span>
              <div class="deck-clock-tile-body">
                <div class="deck-clock-time-row">
                  <span class="deck-clock-hm" data-deck-clock-hm>${cp.hm}</span>
                  <span class="deck-clock-sec-wrap"><span class="deck-clock-sec-colon">:</span><span class="deck-clock-sec" data-deck-clock-sec>${cp.sec}</span></span>
                </div>
                <div class="deck-clock-date-row" data-deck-clock-date>${cp.dateText}</div>
              </div>
            </div>
          `;
              }
              const isIotActive = isDeckKeyIotActive(key);
              const isRunning = Boolean(pc?.online && key.running);
              const isFocused = Boolean(pc?.online && key.focused);
              const folderCount = isFolder && Array.isArray(key.children) ? key.children.length : 0;
              const badgeText = isFolder
                ? `${folderCount} Tuş`
                : key.actionType === 'macro' && key.macroStepCount
                  ? `${key.macroStepCount} Adım`
                  : key.kindLabel || 'Tuş';
              const statusTitle = isFolder
                ? ` • Klasör (${folderCount} tuş)`
                : isIotActive
                  ? ' • Aktif'
                  : isFocused
                    ? ' • Açık (Önde)'
                    : isRunning
                      ? ' • Açık'
                      : '';
              return `
            <button
              type="button"
              class="deck-key ${isFolder ? 'is-folder-key' : ''} ${isIotActive ? 'is-iot-active' : ''} ${isRunning ? 'is-app-open' : ''} ${isFocused ? 'is-app-focused' : ''}"
              data-deck-slot="${escapeHtml(key.id)}"
              data-col-span="${colSpan}"
              style="--key-accent: ${escapeHtml(accent)}; --key-accent-rgb: ${accentRgb}"
              title="${escapeHtml(key.title)}${key.sub ? ` — ${escapeHtml(key.sub)}` : ''}${statusTitle}"
            >
              <span class="deck-key-grip" aria-hidden="true">${getIcon('grip')}</span>
              <span class="deck-key-live-dot" aria-hidden="true"></span>
              ${deckGrid.showBadge ? `<span class="deck-key-kind">${escapeHtml(badgeText)}</span>` : ''}
              ${
                deckGrid.showIcon
                  ? `<span class="deck-key-icon ${key.customIcon ? 'has-custom-img' : ''}">
                      ${key.customIcon ? `<img class="deck-key-custom-img" src="${escapeHtml(key.customIcon)}" alt="${escapeHtml(key.title)}" loading="lazy" />` : getIcon(key.icon || (isFolder ? 'folder' : 'zap'))}
                    </span>`
                  : ''
              }
              ${
                showMeta
                  ? `<span class="deck-key-meta">
                      ${deckGrid.showTitle ? `<span class="deck-key-title">${escapeHtml(key.title)}</span>` : ''}
                      ${deckGrid.showSub && key.sub ? `<span class="deck-key-sub">${escapeHtml(key.sub)}</span>` : ''}
                    </span>`
                  : ''
              }
            </button>
          `;
            })
            .join('')}

          ${
            isReorderMode || !deckGrid.showAddSlot || activeFolder
              ? ''
              : `<a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="deck-key is-add-slot"
                  style="text-decoration:none"
                  title="/admin → Stream Deck üzerinden yeni uygulama veya makro tuşu ekle"
                >
                  ${deckGrid.showIcon ? `<span class="deck-key-icon">${getIcon('plus')}</span>` : ''}
                  ${
                    deckGrid.showTitle || deckGrid.showSub
                      ? `<span class="deck-key-meta">
                          ${deckGrid.showTitle ? '<span class="deck-key-title">Tuş Yönetimi</span>' : ''}
                          ${deckGrid.showSub ? '<span class="deck-key-sub">/admin → Stream Deck</span>' : ''}
                        </span>`
                      : ''
                  }
                </a>`
          }
        </div>
      </div>
    `;

    applyGridLayout();
    ensureDeckClockTicker();
    if (isPcModalOpen) renderPcModal();
  }

  // --- Sürükle-Bırak (Drag & Drop) Sıralama Motoru (Akıllı Alanlar ile Aynı Dokunmatik + Fare Deneyimi) ---
  async function persistDeckOrder(pcId, keyIds, parentFolderId = null) {
    const pc = pcs.find((p) => p.id === pcId);
    if (!pc || !Array.isArray(keyIds) || keyIds.length === 0) return;

    const folder = parentFolderId
      ? (pc.keys || []).find((k) => k.id === parentFolderId && k.actionType === 'folder')
      : null;
    const list = folder ? folder.children || [] : pc.keys || [];

    const prevIds = list.map((k) => k.id);
    const changed =
      prevIds.length === keyIds.length && prevIds.some((id, idx) => id !== keyIds[idx]);
    if (!changed) return;

    // İyimser yerel sıralama güncellemesi
    const map = new Map(list.map((k) => [k.id, k]));
    const reordered = [];
    for (const id of keyIds) {
      if (map.has(id)) {
        reordered.push(map.get(id));
        map.delete(id);
      }
    }
    for (const leftover of map.values()) reordered.push(leftover);
    if (folder) {
      folder.children = reordered;
    } else {
      pc.keys = reordered;
    }

    try {
      const res = await fetch(`/api/deck/${encodeURIComponent(pcId)}/reorder`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyIds, parentFolderId: folder?.id || '' }),
      });
      if (!res.ok) {
        onNotify('Tuş sıralaması kaydedilemedi.');
      }
    } catch {
      onNotify('Sunucuya ulaşılamadı; sıralama kaydedilemedi.');
    }
  }

  function cleanupDrag(commit = true) {
    if (!dragState) return;
    const state = dragState;
    dragState = null;

    if (state.active) {
      state.card.classList.remove('is-dragging');
      state.ghost?.remove();
      document.body.classList.remove('is-reordering');

      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 140);

      if (commit && state.grid && state.pcId) {
        const nextIds = [...state.grid.querySelectorAll('[data-deck-slot]')].map(
          (el) => el.dataset.deckSlot
        );
        persistDeckOrder(state.pcId, nextIds, state.parentFolderId || null);
      }
    }
  }

  function startDrag(state, clientX, clientY) {
    state.active = true;
    const rect = state.card.getBoundingClientRect();
    state.offsetX = clientX - rect.left;
    state.offsetY = clientY - rect.top;

    const ghost = state.card.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
    document.body.appendChild(ghost);
    state.ghost = ghost;

    state.card.classList.add('is-dragging');
    document.body.classList.add('is-reordering');
    navigator.vibrate?.(15);
  }

  // Tekil basış tepkisi yöneticisi (touchstart / pointerdown / :active / click çakışıp çift yanıp sönmez)
  const firedTimers = new WeakMap();
  function pulseKeyFired(el, durationMs = 170) {
    if (!el) return;
    const prev = firedTimers.get(el);
    if (prev) clearTimeout(prev);
    el.classList.add('is-fired');
    const t = setTimeout(() => {
      el.classList.remove('is-fired');
      firedTimers.delete(el);
    }, durationMs);
    firedTimers.set(el, t);
  }

  rootEl.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;

    const card = e.target.closest('[data-deck-slot]');
    const grid = card?.closest('#deck-grid');
    if (!card || !grid) return;

    const pc = getActivePc();
    if (!pc) return;

    if (isReorderMode) {
      e.preventDefault();
      const state = {
        card,
        grid,
        pcId: pc.id,
        parentFolderId: activeFolderId || null,
        pointerId: e.pointerId,
        offsetX: 0,
        offsetY: 0,
        active: false,
        ghost: null,
      };
      startDrag(state, e.clientX, e.clientY);
      dragState = state;
      return;
    }

    // Hold-to-Repeat (Ses Aç / Ses Kıs gibi tekrarlanabilir tuşlarda basılı tutma)
    const key = getVisibleKeys(pc).find((k) => k.id === card.dataset.deckSlot);
    if (key?.repeatable && pc.online) {
      stopHoldRepeat();
      const state = {
        pointerId: e.pointerId,
        firedCount: 0,
        timer: null,
        interval: null,
      };
      state.timer = setTimeout(() => {
        if (holdRepeat !== state) return;
        state.firedCount += 1;
        executeDeckKey(pc, key, card, { silentRepeat: true });
        state.interval = setInterval(() => {
          if (holdRepeat !== state) return;
          state.firedCount += 1;
          executeDeckKey(pc, key, card, { silentRepeat: true });
        }, 120);
      }, 350);
      holdRepeat = state;
    }
  });

  rootEl.addEventListener('contextmenu', (e) => {
    if (isReorderMode || dragState?.active) {
      e.preventDefault();
    }
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragState || e.pointerId !== dragState.pointerId) return;

      if (dragState.ghost) {
        const x = e.clientX - dragState.offsetX;
        const y = e.clientY - dragState.offsetY;
        dragState.ghost.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      const targetCard = elUnder?.closest('[data-deck-slot]');
      if (
        targetCard &&
        targetCard !== dragState.card &&
        targetCard.closest('#deck-grid') === dragState.grid
      ) {
        const targetRect = targetCard.getBoundingClientRect();
        const dragRect = dragState.card.getBoundingClientRect();
        const insertAfter =
          e.clientY > targetRect.top + targetRect.height / 2 ||
          (Math.abs(e.clientY - (targetRect.top + targetRect.height / 2)) < targetRect.height * 0.35 &&
            dragRect.left < targetRect.left);

        if (insertAfter) {
          targetCard.after(dragState.card);
        } else {
          targetCard.before(dragState.card);
        }
      }
    },
    { passive: true }
  );

  window.addEventListener('pointerup', (e) => {
    if (holdRepeat && e.pointerId === holdRepeat.pointerId) {
      stopHoldRepeat();
    }
    if (dragState && e.pointerId === dragState.pointerId) {
      cleanupDrag(true);
    }
  });

  window.addEventListener('pointercancel', () => {
    stopHoldRepeat();
    cleanupDrag(false);
  });

  rootEl.addEventListener(
    'scroll',
    () => {
      if (holdRepeat) stopHoldRepeat();
    },
    { capture: true, passive: true }
  );

  // Modal etkileşimleri
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop || e.target.closest('[data-deck-modal-close]')) {
      closePcModal();
      return;
    }
    const pickBtn = e.target.closest('[data-deck-modal-pick]');
    if (pickBtn) {
      const nextId = pickBtn.dataset.deckModalPick;
      if (nextId && nextId !== activePcId) {
        activePcId = nextId;
        activeFolderId = null;
        savePreferredPcId(activePcId);
      }
      closePcModal();
      render();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isPcModalOpen) {
      closePcModal();
    }
  });

  // Tuş tıklamaları
  rootEl.addEventListener('click', async (e) => {
    if (justDragged || Date.now() < suppressClickUntil) {
      e.preventDefault();
      return;
    }

    const backBtn = e.target.closest('[data-deck-folder-back]');
    if (backBtn) {
      backBtn.blur();
      activeFolderId = null;
      render();
      return;
    }

    const keyBtn = e.target.closest('[data-deck-slot]');
    if (!keyBtn || isReorderMode) return;
    keyBtn.blur();

    const pc = getActivePc();
    const activeFolder = getActiveFolder(pc);
    const key = getVisibleKeys(pc).find((k) => k.id === keyBtn.dataset.deckSlot);
    if (!pc || !key) return;

    // Klasör tuşuna tıklandığında klasöre gir
    if (key.actionType === 'folder') {
      pulseKeyFired(keyBtn, 120);
      activeFolderId = key.id;
      render();
      return;
    }

    if (key.actionType === 'clock') {
      return;
    }

    // Yalnızca PC gerektiren tuşlarda çevrimdışı uyarısı ver; IoT & hibrit makrolar sunucuda çalışır
    if (!pc.online && !isKeyIotCapable(key)) {
      pulseKeyFired(keyBtn, 170);
      onNotify(`"${pc.name}" çevrimdışı — bilgisayarda .ps1 ajanı açık değil.`);
      return;
    }

    if (key.confirmRequired) {
      openConfirmModal(pc, key, keyBtn, activeFolder);
      return;
    }

    executeDeckKey(pc, key, keyBtn, { activeFolder });
  });

  function openConfirmModal(pc, key, keyBtn, activeFolder = null) {
    document.getElementById('deck-confirm-overlay')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'deck-confirm-overlay';
    overlay.className = 'deck-confirm-overlay';
    overlay.innerHTML = `
      <div class="deck-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="deck-confirm-title">
        <div class="deck-confirm-head">
          <span class="deck-confirm-icon" style="--key-accent:${escapeHtml(key.accent || '#ef4444')}">${getIcon(key.icon || 'power')}</span>
          <div>
            <div class="deck-confirm-title" id="deck-confirm-title">${escapeHtml(key.title)}</div>
            <div class="deck-confirm-sub">Hedef PC: ${escapeHtml(pc.name)}</div>
          </div>
        </div>
        <p class="deck-confirm-msg">Bu sistem komutunu <strong>${escapeHtml(pc.name)}</strong> üzerinde çalıştırmak istediğinizden emin misiniz?</p>
        <div class="deck-confirm-actions">
          <button type="button" class="deck-confirm-btn is-cancel" data-confirm-cancel>İptal</button>
          <button type="button" class="deck-confirm-btn is-danger" data-confirm-ok>Evet, Çalıştır</button>
        </div>
      </div>
    `;
    const close = () => overlay.remove();
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay || ev.target.closest('[data-confirm-cancel]')) {
        close();
        return;
      }
      if (ev.target.closest('[data-confirm-ok]')) {
        close();
        executeDeckKey(pc, key, keyBtn, { activeFolder });
      }
    });
    document.body.appendChild(overlay);
  }

  async function executeDeckKey(pc, key, keyBtn, { silentRepeat = false, activeFolder = null } = {}) {
    const needsLaunchLock =
      !silentRepeat &&
      key.actionType !== 'media_key' &&
      key.actionType !== 'hotkey' &&
      key.actionType !== 'iot_device' &&
      key.actionType !== 'iot_space' &&
      key.actionType !== 'iot_scene';
    const lockKey = `${pc.id}:${key.id}`;
    if (needsLaunchLock) {
      const lockedUntil = inflightKeyLocks.get(lockKey) || 0;
      if (Date.now() < lockedUntil) return;
      inflightKeyLocks.set(lockKey, Date.now() + 2500);
    }

    pulseKeyFired(keyBtn, silentRepeat ? 95 : 170);

    if (activeFolder?.autoReturn && activeFolderId === activeFolder.id) {
      setTimeout(() => {
        if (activeFolderId === activeFolder.id) {
          activeFolderId = null;
          render();
        }
      }, 160);
    }

    try {
      const res = await fetch(
        `/api/deck/${encodeURIComponent(pc.id)}/trigger/${encodeURIComponent(key.id)}`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        if (!silentRepeat) onNotify(data.error || data.message || 'Komut çalıştırılamadı.');
      } else if (data.partial && data.message && !silentRepeat) {
        onNotify(data.message);
      }
    } catch {
      if (!silentRepeat) onNotify('Sunucuya ulaşılamadı.');
    } finally {
      if (needsLaunchLock) {
        inflightKeyLocks.set(lockKey, Date.now() + 700);
      }
    }
  }

  function buildKeySignature(k) {
    const kids = Array.isArray(k.children) ? k.children.map(buildKeySignature).join(',') : '';
    return `${k.id}|${k.actionType}|${k.colSpan || 1}|${k.title}|${k.sub || ''}|${k.icon}|${k.customIcon || ''}|${k.accent}|${k.kindLabel || ''}|${k.macroStepCount || 0}|${k.autoReturn ? 1 : 0}|[${kids}]`;
  }

  function buildStructureSignature(pcList, gridCfg) {
    const active = pcList.find((p) => p.id === activePcId) || pcList[0] || null;
    if (!active) return 'empty';
    const keysSig = (active.keys || []).map(buildKeySignature).join(';');
    return `${active.id}|${active.online ? 1 : 0}|${activeFolderId || ''}|${JSON.stringify(gridCfg)}|${keysSig}`;
  }

  function patchLiveStatusClasses() {
    const pc = getActivePc();
    if (!pc) return;
    const keyMap = new Map(getVisibleKeys(pc).map((k) => [k.id, k]));
    rootEl.querySelectorAll('.deck-key[data-deck-slot]').forEach((btn) => {
      const k = keyMap.get(btn.dataset.deckSlot);
      if (!k) return;
      const isRunning = Boolean(pc.online && k.running);
      const isFocused = Boolean(pc.online && k.focused);
      const isIotActive = isDeckKeyIotActive(k);
      btn.classList.toggle('is-app-open', isRunning);
      btn.classList.toggle('is-app-focused', isFocused);
      btn.classList.toggle('is-iot-active', isIotActive);
    });
  }

  let lastStructSig = '';

  render();
  lastStructSig = buildStructureSignature(pcs, deckGrid);

  return {
    update(nextPcs, nextDeckGrid, nextIotContext = null) {
      if (nextDeckGrid && typeof nextDeckGrid === 'object') {
        serverDeckGrid = nextDeckGrid;
      }
      if (nextIotContext && typeof nextIotContext === 'object') {
        iotContext = {
          spaces: Array.isArray(nextIotContext.spaces) ? nextIotContext.spaces : iotContext.spaces,
          activeScene: nextIotContext.activeScene ?? null,
        };
      }
      deckGrid = normalizeGridConfig(resolveEffectiveDeckGrid(serverDeckGrid));
      if (Array.isArray(nextPcs)) {
        pcs = nextPcs;
      }
      // Admin varsayılan başlangıç PC'sini belirlediğinde veya değiştirdiğinde otomatik o PC ile açıl
      if (deckGrid.defaultPcId && pcs.some((p) => p.id === deckGrid.defaultPcId)) {
        if (!activePcId || deckGrid.defaultPcId !== lastSeenDefaultPcId) {
          activePcId = deckGrid.defaultPcId;
          lastSeenDefaultPcId = deckGrid.defaultPcId;
          saveSeenDefaultPcId(deckGrid.defaultPcId);
          savePreferredPcId(activePcId);
        }
      }
      if (activePcId && !pcs.some((p) => p.id === activePcId)) {
        activePcId =
          (deckGrid.defaultPcId && pcs.some((p) => p.id === deckGrid.defaultPcId)
            ? deckGrid.defaultPcId
            : pcs[0]?.id) || null;
      }
      if (dragState?.active) return;

      const nextSig = buildStructureSignature(pcs, deckGrid);
      if (nextSig === lastStructSig && rootEl.querySelector('#deck-grid')) {
        patchLiveStatusClasses();
        if (isPcModalOpen) renderPcModal();
        return;
      }
      lastStructSig = nextSig;
      render();
    },
    applyGridLayout,
    updateIotContext(nextIotContext) {
      if (!nextIotContext || typeof nextIotContext !== 'object') return;
      iotContext = {
        spaces: Array.isArray(nextIotContext.spaces) ? nextIotContext.spaces : iotContext.spaces,
        activeScene: nextIotContext.activeScene ?? null,
      };
      patchLiveStatusClasses();
    },
    refreshDevicePrefs() {
      deckGrid = normalizeGridConfig(resolveEffectiveDeckGrid(serverDeckGrid));
      lastStructSig = buildStructureSignature(pcs, deckGrid);
      applyGridLayout();
    },
    toggleReorderMode,
    openPcModal,
    closePcModal,
    togglePcModal,
    isPcModalOpen() {
      return isPcModalOpen;
    },
    isReorderMode() {
      return isReorderMode;
    },
    onActivate() {
      applyGridLayout();
    },
    onDeactivate() {
      stopHoldRepeat();
      if (isReorderMode) setReorderMode(false, false);
      closePcModal();
    },
  };
}
