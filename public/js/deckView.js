/**
 * Stream Deck Görünümü (Sayfa 4 — Canlı WebSocket Senkronlu & Whitelist Aksiyon Tetikleyici)
 * - Sol üstte büyük harfli kategori filtreleri, sağ üstte Sırala butonu ve yalnızca PC adını gösteren Modal seçici
 * - PC Seçim Modalı: Kayıtlı tüm bilgisayarlar ve canlı Çevrimiçi / Çevrimdışı durumları
 * - Akıllı Alanlar ile birebir aynı Pointer Events sürükle-bırak (drag & drop) tuş sıralama
 * - /admin → Stream Deck üzerinden ayarlanan Yatay (landscape) ve Dikey (portrait) ayrı sütun sayısı
 */
import { getIcon } from './icons.js';

const DECK_PC_STORAGE_KEY = 'tfr_deck_selected_pc_v1';

const DECK_CATEGORIES = [
  { id: 'all', label: 'TÜMÜ' },
  { id: 'app', label: 'UYGULAMALAR' },
  { id: 'media', label: 'MEDYA & SES' },
  { id: 'shortcut', label: 'KISAYOL & MAKRO' },
];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
  return {
    landscapeCols: Number.isFinite(lc) ? Math.max(1, Math.min(10, Math.round(lc))) : 6,
    portraitCols: Number.isFinite(pc) ? Math.max(1, Math.min(10, Math.round(pc))) : 4,
  };
}

export function mountDeckView(rootEl, { onNotify = () => {} } = {}) {
  if (!rootEl) return null;

  let pcs = [];
  let deckGrid = normalizeGridConfig(null);
  let activePcId = loadPreferredPcId();
  let activeCategory = 'all';
  let isReorderMode = false;
  let isPcModalOpen = false;
  let dragState = null;
  let justDragged = false;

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
    return pcs.find((p) => p.id === activePcId) || pcs[0] || null;
  }

  function getActiveCols() {
    const isLandscape = window.innerWidth > window.innerHeight;
    return isLandscape ? deckGrid.landscapeCols : deckGrid.portraitCols;
  }

  function applyGridLayout() {
    const gridEl = rootEl.querySelector('#deck-grid');
    if (!gridEl) return;
    const cols = getActiveCols();
    const slotCount = Math.max(1, gridEl.children.length);
    const rows = Math.max(1, Math.ceil(slotCount / cols));
    gridEl.style.setProperty('--deck-cols', String(cols));
    gridEl.style.setProperty('--deck-rows', String(rows));
    gridEl.dataset.deckDensity =
      cols >= 7 || rows >= 5 ? 'ultra' : cols >= 5 || rows >= 4 ? 'compact' : 'normal';
  }

  function setReorderMode(enabled) {
    const next = Boolean(enabled);
    if (isReorderMode === next) return;
    isReorderMode = next;
    if (isReorderMode) {
      activeCategory = 'all';
    } else {
      cleanupDrag(false);
    }
    document.body.classList.toggle('is-deck-edit-mode', isReorderMode);
    render();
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
                        style="--pc-accent:${escapeHtml(accent)}"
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
  }

  function closePcModal() {
    if (!isPcModalOpen) return;
    isPcModalOpen = false;
    renderPcModal();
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
    }
    const allKeys = Array.isArray(pc?.keys) ? pc.keys : [];
    const keys =
      isReorderMode || activeCategory === 'all'
        ? allKeys
        : allKeys.filter((k) => k.kind === activeCategory);

    rootEl.innerHTML = `
      <div class="deck-shell ${isReorderMode ? 'is-reorder-mode' : ''}" data-deck-pc="${escapeHtml(pc?.id || '')}">
        <div class="deck-toolbar">
          <div class="deck-toolbar-left">
            <div class="deck-cat-tabs" role="tablist" aria-label="Tuş Kategorileri">
              ${DECK_CATEGORIES.map(
                (cat) => `
                <button
                  type="button"
                  class="deck-cat-btn ${cat.id === activeCategory ? 'is-active' : ''}"
                  data-deck-cat="${cat.id}"
                  ${isReorderMode && cat.id !== 'all' ? 'disabled' : ''}
                >${cat.label}</button>
              `
              ).join('')}
            </div>
          </div>

          <div class="deck-toolbar-right">
            <button
              type="button"
              class="deck-reorder-toggle-btn ${isReorderMode ? 'is-active' : ''}"
              data-deck-toggle-reorder
              aria-pressed="${isReorderMode ? 'true' : 'false'}"
              title="${isReorderMode ? 'Sıralama modunu kapat' : 'Tuşları sürükleyerek sırala'}"
            >
              ${getIcon(isReorderMode ? 'check' : 'grip')}
              <span>${isReorderMode ? 'BİTTİ' : 'SIRALA'}</span>
            </button>

            <button
              type="button"
              class="deck-pc-trigger-btn"
              data-deck-open-pc-modal
              aria-haspopup="dialog"
              title="Kayıtlı bilgisayarlar arasında geçiş yap"
            >
              <span class="deck-pc-dot ${pc?.online ? 'is-online' : ''}"></span>
              <span class="deck-pc-trigger-name">${escapeHtml(pc?.name || 'Bilgisayar Seç')}</span>
              <span class="deck-pc-trigger-chevron">${getIcon('chevronDown')}</span>
            </button>
          </div>
        </div>

        <div class="deck-grid" id="deck-grid">
          ${keys
            .map(
              (key) => `
            <button
              type="button"
              class="deck-key"
              data-deck-slot="${escapeHtml(key.id)}"
              style="--key-accent: ${escapeHtml(key.accent || '#a78bfa')}"
              title="${escapeHtml(key.title)}${key.sub ? ` — ${escapeHtml(key.sub)}` : ''}"
            >
              <span class="deck-key-grip" aria-hidden="true">${getIcon('grip')}</span>
              <span class="deck-key-kind">${escapeHtml(key.kindLabel || 'Tuş')}</span>
              <span class="deck-key-icon ${key.customIcon ? 'has-custom-img' : ''}">
                ${key.customIcon ? `<img class="deck-key-custom-img" src="${escapeHtml(key.customIcon)}" alt="${escapeHtml(key.title)}" loading="lazy" />` : getIcon(key.icon || 'zap')}
              </span>
              <span class="deck-key-meta">
                <span class="deck-key-title">${escapeHtml(key.title)}</span>
                <span class="deck-key-sub">${escapeHtml(key.sub || '')}</span>
              </span>
            </button>
          `
            )
            .join('')}

          ${
            isReorderMode
              ? ''
              : `<a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="deck-key is-add-slot"
                  style="text-decoration:none"
                  title="/admin → Stream Deck üzerinden yeni uygulama veya makro tuşu ekle"
                >
                  <span class="deck-key-icon">${getIcon('plus')}</span>
                  <span class="deck-key-meta">
                    <span class="deck-key-title">Tuş Yönetimi</span>
                    <span class="deck-key-sub">/admin → Stream Deck</span>
                  </span>
                </a>`
          }
        </div>
      </div>
    `;

    applyGridLayout();
    if (isPcModalOpen) renderPcModal();
  }

  // --- Sürükle-Bırak (Drag & Drop) Sıralama Motoru (Akıllı Alanlar ile Aynı Dokunmatik + Fare Deneyimi) ---
  async function persistDeckOrder(pcId, keyIds) {
    const pc = pcs.find((p) => p.id === pcId);
    if (!pc || !Array.isArray(keyIds) || keyIds.length === 0) return;

    const prevIds = pc.keys.map((k) => k.id);
    const changed =
      prevIds.length === keyIds.length && prevIds.some((id, idx) => id !== keyIds[idx]);
    if (!changed) return;

    // İyimser yerel sıralama güncellemesi
    const map = new Map(pc.keys.map((k) => [k.id, k]));
    const reordered = [];
    for (const id of keyIds) {
      if (map.has(id)) {
        reordered.push(map.get(id));
        map.delete(id);
      }
    }
    for (const leftover of map.values()) reordered.push(leftover);
    pc.keys = reordered;

    try {
      const res = await fetch(`/api/deck/${encodeURIComponent(pcId)}/reorder`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keyIds }),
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
        persistDeckOrder(state.pcId, nextIds);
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

  rootEl.addEventListener('pointerdown', (e) => {
    if (!isReorderMode) return;
    if (e.button && e.button !== 0) return;

    const card = e.target.closest('[data-deck-slot]');
    const grid = card?.closest('#deck-grid');
    if (!card || !grid) return;

    const pc = getActivePc();
    if (!pc) return;

    e.preventDefault();
    const state = {
      card,
      grid,
      pcId: pc.id,
      pointerId: e.pointerId,
      offsetX: 0,
      offsetY: 0,
      active: false,
      ghost: null,
    };
    startDrag(state, e.clientX, e.clientY);
    dragState = state;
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
    if (dragState && e.pointerId === dragState.pointerId) {
      cleanupDrag(true);
    }
  });

  window.addEventListener('pointercancel', () => {
    cleanupDrag(false);
  });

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

  // Toolbar ve tuş tıklamaları
  rootEl.addEventListener('click', async (e) => {
    if (justDragged) {
      e.preventDefault();
      return;
    }

    const openModalBtn = e.target.closest('[data-deck-open-pc-modal]');
    if (openModalBtn) {
      openPcModal();
      return;
    }

    const reorderBtn = e.target.closest('[data-deck-toggle-reorder]');
    if (reorderBtn) {
      const nextMode = !isReorderMode;
      setReorderMode(nextMode);
      onNotify(
        nextMode
          ? 'Sıralama modu: Tuşları sürükleyerek yerlerini değiştirin.'
          : 'Stream Deck tuş sıralaması kaydedildi.'
      );
      return;
    }

    const catBtn = e.target.closest('[data-deck-cat]');
    if (catBtn && !catBtn.disabled) {
      activeCategory = catBtn.dataset.deckCat;
      render();
      return;
    }

    const keyBtn = e.target.closest('[data-deck-slot]');
    if (!keyBtn || isReorderMode) return;
    keyBtn.blur();

    const pc = getActivePc();
    const key = pc?.keys?.find((k) => k.id === keyBtn.dataset.deckSlot);
    if (!pc || !key) return;

    keyBtn.classList.add('is-fired');
    setTimeout(() => keyBtn.classList.remove('is-fired'), 200);

    if (!pc.online) {
      onNotify(`"${pc.name}" çevrimdışı — bilgisayarda .ps1 ajanı açık değil.`);
      return;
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
        onNotify(data.error || data.message || 'Komut çalıştırılamadı.');
      }
    } catch {
      onNotify('Sunucuya ulaşılamadı.');
    }
  });

  render();

  return {
    update(nextPcs, nextDeckGrid) {
      if (Array.isArray(nextPcs)) {
        pcs = nextPcs;
        if (activePcId && !pcs.some((p) => p.id === activePcId)) {
          activePcId = pcs[0]?.id || null;
        }
      }
      if (nextDeckGrid && typeof nextDeckGrid === 'object') {
        deckGrid = normalizeGridConfig(nextDeckGrid);
      }
      if (dragState?.active) return;
      render();
    },
    applyGridLayout,
    onActivate() {
      applyGridLayout();
    },
    onDeactivate() {
      if (isReorderMode) setReorderMode(false);
      closePcModal();
    },
  };
}
