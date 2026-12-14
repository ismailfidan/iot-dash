/**
 * Güvenlik Kameraları Görünümü (Sayfa 2 — Full-Width, Başlıksız, go2rtc MSE + MJPEG Yedekli + ONVIF PTZ)
 * - /admin → Kameralar verisiyle canlı senkronize olur
 * - Öncelikli olarak /ws/camera (go2rtc MSE <video>) üzerinden sıfır transcode / düşük gecikmeyle akar;
 *   go2rtc yoksa veya tarayıcı desteklemiyorsa otomatik dahili FFmpeg MJPEG <img> yedeğine geçer
 * - Akışlar yalnızca Kameralar sayfası aktifken bağlanır; başka sayfaya geçince veya sekme gizlenince kesilir
 */
import { getIcon } from './icons.js';

function hexToRgbTriplet(hex, fallback = '251, 113, 133') {
  const m = typeof hex === 'string' && hex.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}
import { createMseVideoPlayer, isMseSupported } from './cameraPlayer.js';

const ICON_UP = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`;
const ICON_DOWN = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;
const ICON_STOP = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>`;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isLiveCamera(cam) {
  return cam && (cam.streamMode === 'tas-tech-dual' || cam.streamMode === 'custom-rtsp');
}

function buildLensSlotHTML(cam, lens, isModal = false, quality = 'hd') {
  const isPtz = lens.role === 'ptz';
  const live = isLiveCamera(cam);
  const tagClass = isPtz ? 'camera-lens-tag is-ptz' : 'camera-lens-tag';
  const tagName = isModal ? 'div' : 'button';
  const extraAttrs = isModal
    ? ''
    : `type="button" data-cam-open="${escapeHtml(cam.id)}" data-lens-role="${escapeHtml(lens.role)}" title="${escapeHtml(cam.name)} — ${escapeHtml(lens.label)} büyüt"`;

  const mjpegUrl = `/api/cameras/${encodeURIComponent(cam.id)}/stream/${encodeURIComponent(lens.role)}`;
  const wsPath = `/ws/camera?cam=${encodeURIComponent(cam.id)}&lens=${encodeURIComponent(lens.role)}&q=${encodeURIComponent(quality)}`;

  return `
    <${tagName}
      class="camera-lens-slot"
      data-camera-slot="${escapeHtml(lens.id)}"
      data-camera-id="${escapeHtml(cam.id)}"
      data-lens-type="${escapeHtml(lens.role)}"
      ${live ? `data-live-ws="${wsPath}" data-live-mjpeg="${mjpegUrl}"` : ''}
      ${extraAttrs}
    >
      ${
        live
          ? `<video class="camera-live-video hidden" muted autoplay playsinline></video>
             <img class="camera-live-img hidden" alt="${escapeHtml(cam.name)} ${escapeHtml(lens.label)}" decoding="async" />`
          : ''
      }
      <div class="camera-lens-top">
        <span class="${tagClass}">${escapeHtml(lens.label)}</span>
        <span class="camera-lens-res">${escapeHtml(quality === 'sd' ? '640×360' : lens.res || '1280×720')}</span>
      </div>

      <div class="camera-lens-center">
        <span class="camera-lens-center-icon">${getIcon('camera')}</span>
        <span class="camera-lens-center-text">${live ? 'Canlı Akışa Bağlanıyor...' : 'Video Akış Yuvası'}</span>
      </div>

      <div class="camera-lens-bottom">
        <span>${escapeHtml(lens.channel || '')}</span>
        <span data-slot-engine-label>${live ? 'Yerel LAN' : 'Temsili Yuva'}</span>
      </div>
    </${tagName}>
  `;
}

function buildCameraCardHTML(cam, quality = 'hd') {
  const accent = cam.accent || '#fb7185';
  const lenses = Array.isArray(cam.lenses) ? cam.lenses : [];
  const isSingle = lenses.length <= 1;
  const live = isLiveCamera(cam);
  const subParts = [];
  if (cam.location) subParts.push(cam.location);
  if (cam.ip) subParts.push(cam.ip);
  const subText = subParts.join(' • ') || 'Yerel Ağ Kamerası';

  const caps = cam.capabilities || {};
  const capBadges = [
    caps.ptz ? '<span class="camera-cap-badge" title="PTZ Kontrol">PTZ</span>' : '',
    caps.audio ? '<span class="camera-cap-badge" title="Ses / Mikrofon">Ses</span>' : '',
    caps.nightVision ? '<span class="camera-cap-badge" title="Gece Görüşü (IR)">IR</span>' : '',
    caps.motion ? '<span class="camera-cap-badge" title="Hareket Algılama">Hareket</span>' : '',
  ]
    .filter(Boolean)
    .join('');

  return `
    <article class="camera-card" data-camera-card="${escapeHtml(cam.id)}" style="--cam-accent: ${escapeHtml(accent)}; --cam-accent-rgb: ${hexToRgbTriplet(accent)}">
      <header class="camera-card-head">
        <div class="camera-card-title-wrap">
          <div class="camera-card-icon">${getIcon('camera')}</div>
          <div class="camera-card-meta">
            <h3 class="camera-card-name">${escapeHtml(cam.name)}</h3>
            <span class="camera-card-sub">${escapeHtml(subText)}</span>
          </div>
        </div>
        <div class="camera-card-actions">
          ${capBadges ? `<div class="camera-cap-badges">${capBadges}</div>` : ''}
          <span class="camera-status-chip ${live ? 'is-live' : ''}">
            <span class="camera-status-dot"></span>
            <span>${live ? 'Canlı' : isSingle ? '1 Lens' : `${lenses.length} Lens`}</span>
          </span>
          <button
            type="button"
            class="camera-expand-btn"
            data-cam-open="${escapeHtml(cam.id)}"
            data-lens-role="${isSingle ? 'fixed' : 'dual'}"
            title="${isSingle ? 'Tam Ekran Önizleme' : 'Çift Lens & PTZ Kontrolü'}"
            aria-label="${escapeHtml(cam.name)} tam ekran önizleme"
          >
            ${getIcon('fullscreen')}
          </button>
        </div>
      </header>

      <div class="camera-lenses-pair ${isSingle ? 'is-single' : ''}">
        ${lenses.map((lens) => buildLensSlotHTML(cam, lens, false, quality)).join('')}
      </div>
    </article>
  `;
}

export function mountCamerasView(rootEl) {
  if (!rootEl) return null;

  const backdropEl = document.getElementById('camera-preview-backdrop');
  const modalEl = document.getElementById('camera-preview-modal');

  let currentCameras = [];
  let isPageActive = false;
  let previewState = null; // { camId, mode: 'dual' | 'fixed' | 'ptz', quality: 'hd' | 'sd', savePresetArmed: boolean }
  let activeKeyDir = null;
  let ptzHolding = false;
  const cameraQualities = new Map(); // camId -> 'hd' | 'sd'
  const activePlayers = new Map(); // slotEl -> { destroy() }
  const retryTimers = new Set();

  function clearRetryTimers() {
    for (const t of retryTimers) clearTimeout(t);
    retryTimers.clear();
  }

  function attachMjpegFallback(slot) {
    const img = slot.querySelector('.camera-live-img');
    const video = slot.querySelector('.camera-live-video');
    const baseSrc = slot.dataset.liveMjpeg;
    if (!img || !baseSrc) return;

    video?.classList.add('hidden');
    img.classList.remove('hidden');

    const engineLabel = slot.querySelector('[data-slot-engine-label]');
    if (engineLabel) engineLabel.textContent = 'MJPEG';

    img.onload = () => {
      slot.classList.add('is-stream-live');
    };

    img.onerror = () => {
      slot.classList.remove('is-stream-live');
      if (!isPageActive || document.visibilityState === 'hidden') return;
      const centerText = slot.querySelector('.camera-lens-center-text');
      if (centerText) centerText.textContent = 'Yeniden bağlanıyor...';
      const timer = setTimeout(() => {
        retryTimers.delete(timer);
        if (!isPageActive || document.visibilityState === 'hidden' || !img.isConnected) return;
        img.src = `${baseSrc}?r=${Date.now()}`;
      }, 2500);
      retryTimers.add(timer);
    };

    img.src = `${baseSrc}?t=${Date.now()}`;
  }

  function attachStreamsIn(container) {
    if (!container) return;
    const slots = container.querySelectorAll('.camera-lens-slot[data-live-ws]');
    const mseOk = isMseSupported();

    slots.forEach((slot) => {
      if (activePlayers.has(slot)) return;

      const wsPath = slot.dataset.liveWs;
      const video = slot.querySelector('.camera-live-video');
      const img = slot.querySelector('.camera-live-img');

      if (!mseOk || !video || !wsPath) {
        attachMjpegFallback(slot);
        activePlayers.set(slot, {
          destroy() {
            if (img) {
              img.onload = null;
              img.onerror = null;
              img.removeAttribute('src');
              img.src = '';
              img.classList.add('hidden');
            }
            slot.classList.remove('is-stream-live');
          },
        });
        return;
      }

      img?.classList.add('hidden');
      video.classList.remove('hidden');

      let fellBack = false;
      const msePlayer = createMseVideoPlayer(video, wsPath, {
        onLive() {
          slot.classList.add('is-stream-live');
          const engineLabel = slot.querySelector('[data-slot-engine-label]');
          if (engineLabel) engineLabel.textContent = 'MSE Canlı';
        },
        onFallback() {
          if (fellBack || !slot.isConnected) return;
          fellBack = true;
          attachMjpegFallback(slot);
        },
      });

      activePlayers.set(slot, {
        destroy() {
          msePlayer.destroy();
          video.classList.add('hidden');
          if (img) {
            img.onload = null;
            img.onerror = null;
            img.removeAttribute('src');
            img.src = '';
            img.classList.add('hidden');
          }
          slot.classList.remove('is-stream-live');
        },
      });
    });
  }

  function detachStreamsIn(container) {
    if (!container) return;
    container.querySelectorAll('.camera-lens-slot[data-live-ws]').forEach((slot) => {
      const player = activePlayers.get(slot);
      if (player) {
        player.destroy();
        activePlayers.delete(slot);
      }
    });
  }

  function setModalStatus(text) {
    const el = modalEl?.querySelector('#cam-ptz-status');
    if (el) el.textContent = text;
  }

  async function sendCameraPost(url, body = {}) {
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json().catch(() => ({ ok: res.ok }));
  }

  async function ptzMove(x, y, label = '') {
    if (!previewState) return;
    ptzHolding = true;
    if (label) setModalStatus(`PTZ: ${label}`);
    try {
      const r = await sendCameraPost(`/api/cameras/${encodeURIComponent(previewState.camId)}/ptz/move`, { x, y, z: 0 });
      if (!r.ok) setModalStatus(r.error || 'PTZ komutu gönderilemedi');
    } catch {
      setModalStatus('PTZ bağlantı hatası');
    }
  }

  async function ptzStop() {
    if (!previewState) return;
    if (!ptzHolding) return;
    ptzHolding = false;
    try {
      await sendCameraPost(`/api/cameras/${encodeURIComponent(previewState.camId)}/ptz/stop`);
      setModalStatus('PTZ durduruldu');
    } catch {}
  }

  function renderGrid() {
    clearRetryTimers();
    detachStreamsIn(rootEl);

    const activeCameras = currentCameras.filter((c) => c && c.enabled !== false);
    if (activeCameras.length === 0) {
      rootEl.innerHTML = `
        <div class="cameras-empty-state">
          <span class="camera-card-icon">${getIcon('camera')}</span>
          <strong>Aktif kamera bulunamadı</strong>
          <span>/admin → Kameralar bölümünden yeni kamera ekleyebilir veya gizli kameraları aktif edebilirsiniz.</span>
        </div>
      `;
      return;
    }

    const fitClass = activeCameras.length <= 4 ? 'is-fit-viewport' : '';
    const rowClass = activeCameras.length <= 2 ? 'is-single-row' : '';

    rootEl.innerHTML = `
      <div class="cameras-grid ${fitClass} ${rowClass}" id="cameras-grid">
        ${activeCameras.map((cam) => buildCameraCardHTML(cam, cameraQualities.get(cam.id) || 'hd')).join('')}
      </div>
    `;

    if (isPageActive && document.visibilityState !== 'hidden') {
      attachStreamsIn(rootEl);
    }
  }

  function renderPreviewModal() {
    if (!previewState || !modalEl) return;
    detachStreamsIn(modalEl);

    const cam = currentCameras.find((c) => c.id === previewState.camId && c.enabled !== false);
    if (!cam) {
      closePreview();
      return;
    }

    const live = isLiveCamera(cam);
    const hasPtzControl = live && Boolean(cam.capabilities?.ptz);
    const lenses = Array.isArray(cam.lenses) ? cam.lenses : [];
    const hasPtzLens = lenses.some((l) => l.role === 'ptz');
    if (!hasPtzLens && previewState.mode !== 'fixed') {
      previewState.mode = 'fixed';
    }

    const visibleLenses =
      previewState.mode === 'dual'
        ? lenses
        : lenses.filter((l) => l.role === previewState.mode);

    const accent = cam.accent || '#fb7185';
    const subParts = [];
    if (cam.location) subParts.push(cam.location);
    if (cam.ip) subParts.push(`LAN • ${cam.ip}`);
    subParts.push(live ? 'Canlı Yayın' : 'Temsili Önizleme');

    const ptzBarHTML = live
      ? `
      <div class="camera-ptz-bar">
        ${
          hasPtzControl
            ? `
          <div class="camera-ptz-group" role="group" aria-label="PTZ Yön Kontrolü">
            <span class="camera-ptz-group-label">PTZ</span>
            <button type="button" class="camera-ptz-btn" data-ptz-dir="left" title="Sola Çevir (Sol Ok)">${getIcon('chevronLeft')}</button>
            <button type="button" class="camera-ptz-btn" data-ptz-dir="up" title="Yukarı Çevir (Yukarı Ok)">${ICON_UP}</button>
            <button type="button" class="camera-ptz-btn is-stop" data-ptz-action="stop" title="Durdur (Boşluk)">${ICON_STOP}</button>
            <button type="button" class="camera-ptz-btn" data-ptz-dir="down" title="Aşağı Çevir (Aşağı Ok)">${ICON_DOWN}</button>
            <button type="button" class="camera-ptz-btn" data-ptz-dir="right" title="Sağa Çevir (Sağ Ok)">${getIcon('chevronRight')}</button>
            <button type="button" class="camera-ptz-btn" data-ptz-action="home" title="Başlangıç (Home) Konumu">${getIcon('home')}</button>
          </div>

          <div class="camera-ptz-group" role="group" aria-label="Preset Konumları">
            <span class="camera-ptz-group-label">Preset</span>
            ${[1, 2, 3, 4]
              .map(
                (n) =>
                  `<button type="button" class="camera-ptz-btn ${previewState.savePresetArmed ? 'is-save-armed' : ''}" data-ptz-preset="${n}" title="${previewState.savePresetArmed ? `Mevcut açıyı Preset ${n} olarak kaydet` : `Preset ${n} konumuna git`}">P${n}</button>`
              )
              .join('')}
            <button type="button" class="camera-ptz-btn ${previewState.savePresetArmed ? 'is-save-armed' : ''}" data-ptz-action="toggle-save-preset" title="Kaydetme modunu aç/kapat">
              ${previewState.savePresetArmed ? 'Kaydet Modu' : 'Konum Kaydet'}
            </button>
          </div>
        `
            : ''
        }

        <div class="camera-ptz-group">
          <span class="camera-ptz-status" id="cam-ptz-status">${previewState.quality === 'sd' ? 'SD • 640×360' : 'HD • 1280×720'}</span>
          <button type="button" class="camera-ptz-btn ${previewState.quality === 'hd' ? 'is-active' : ''}" data-cam-quality="hd" title="1280×720 HD">HD</button>
          <button type="button" class="camera-ptz-btn ${previewState.quality === 'sd' ? 'is-active' : ''}" data-cam-quality="sd" title="640×360 SD">SD</button>
          <button type="button" class="camera-ptz-btn" data-cam-action="restart" title="Akışı Yeniden Başlat">${getIcon('rotateCcw')}</button>
        </div>
      </div>
    `
      : '';

    modalEl.innerHTML = `
      <div class="camera-preview-head" style="--cam-accent: ${escapeHtml(accent)}; --cam-accent-rgb: ${hexToRgbTriplet(accent)}">
        <div class="camera-card-title-wrap">
          <div class="camera-card-icon">${getIcon('camera')}</div>
          <div class="camera-card-meta">
            <h3 class="camera-card-name">${escapeHtml(cam.name)}</h3>
            <span class="camera-card-sub">${escapeHtml(subParts.join(' • '))}</span>
          </div>
        </div>

        <div class="camera-card-actions">
          ${
            hasPtzLens
              ? `<div class="camera-preview-mode-tabs" role="tablist" aria-label="Lens Görünümü">
                  <button type="button" class="camera-preview-mode-btn ${previewState.mode === 'dual' ? 'is-active' : ''}" data-preview-mode="dual">Çift Lens</button>
                  <button type="button" class="camera-preview-mode-btn ${previewState.mode === 'fixed' ? 'is-active' : ''}" data-preview-mode="fixed">Sabit</button>
                  <button type="button" class="camera-preview-mode-btn ${previewState.mode === 'ptz' ? 'is-active' : ''}" data-preview-mode="ptz">PTZ</button>
                </div>`
              : ''
          }
          <button type="button" class="camera-expand-btn" data-preview-close aria-label="Kapat" title="Kapat">
            ${getIcon('x')}
          </button>
        </div>
      </div>

      <div class="camera-preview-stage ${visibleLenses.length <= 1 ? 'is-single' : ''}">
        ${visibleLenses.map((lens) => buildLensSlotHTML(cam, lens, true, previewState.quality)).join('')}
      </div>

      ${ptzBarHTML}
    `;

    if (live) {
      attachStreamsIn(modalEl);
    }
  }

  function openPreview(camId, mode = 'dual') {
    if (!backdropEl || !modalEl) return;
    const savedQ = cameraQualities.get(camId) || 'hd';
    previewState = { camId, mode, quality: savedQ, savePresetArmed: false };
    renderPreviewModal();
    backdropEl.classList.remove('hidden');
  }

  function closePreview() {
    if (ptzHolding) ptzStop();
    activeKeyDir = null;
    detachStreamsIn(modalEl);
    previewState = null;
    backdropEl?.classList.add('hidden');
  }

  rootEl.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-cam-open]');
    if (!trigger) return;
    openPreview(trigger.dataset.camOpen, trigger.dataset.lensRole || 'dual');
  });

  // PTZ basılı tutma (dokunmatik + fare)
  const DIR_VECTORS = {
    left: { x: -0.55, y: 0, label: 'Sola dönüyor...' },
    right: { x: 0.55, y: 0, label: 'Sağa dönüyor...' },
    up: { x: 0, y: 0.55, label: 'Yukarı dönüyor...' },
    down: { x: 0, y: -0.55, label: 'Aşağı dönüyor...' },
  };

  modalEl?.addEventListener('pointerdown', (e) => {
    const dirBtn = e.target.closest('[data-ptz-dir]');
    if (!dirBtn || !previewState) return;
    e.preventDefault();
    const vec = DIR_VECTORS[dirBtn.dataset.ptzDir];
    if (!vec) return;
    dirBtn.classList.add('is-pressed');
    ptzMove(vec.x, vec.y, vec.label);
  });

  function releasePtzHold() {
    modalEl?.querySelectorAll('[data-ptz-dir].is-pressed').forEach((b) => b.classList.remove('is-pressed'));
    if (ptzHolding) ptzStop();
  }

  modalEl?.addEventListener('pointerup', releasePtzHold);
  modalEl?.addEventListener('pointercancel', releasePtzHold);
  modalEl?.addEventListener('pointerleave', releasePtzHold);

  backdropEl?.addEventListener('click', async (e) => {
    if (e.target === backdropEl || e.target.closest('[data-preview-close]')) {
      closePreview();
      return;
    }

    if (!previewState) return;

    const modeBtn = e.target.closest('[data-preview-mode]');
    if (modeBtn) {
      previewState.mode = modeBtn.dataset.previewMode;
      renderPreviewModal();
      return;
    }

    const ptzActionBtn = e.target.closest('[data-ptz-action]');
    if (ptzActionBtn) {
      const action = ptzActionBtn.dataset.ptzAction;
      if (action === 'stop') {
        ptzHolding = true;
        await ptzStop();
      } else if (action === 'home') {
        setModalStatus('Home konumuna gidiliyor...');
        const r = await sendCameraPost(`/api/cameras/${encodeURIComponent(previewState.camId)}/ptz/home`);
        setModalStatus(r.ok ? 'Home konumu gönderildi' : r.error || 'Home başarısız');
      } else if (action === 'toggle-save-preset') {
        previewState.savePresetArmed = !previewState.savePresetArmed;
        renderPreviewModal();
        if (previewState.savePresetArmed) {
          setModalStatus('Kaydetmek istediğiniz P1–P4 butonuna basın');
        }
      }
      return;
    }

    const presetBtn = e.target.closest('[data-ptz-preset]');
    if (presetBtn) {
      const token = presetBtn.dataset.ptzPreset;
      const isSave = previewState.savePresetArmed;
      setModalStatus(isSave ? `Preset ${token} kaydediliyor...` : `Preset ${token} konumuna gidiliyor...`);
      const r = await sendCameraPost(`/api/cameras/${encodeURIComponent(previewState.camId)}/ptz/preset`, {
        action: isSave ? 'set' : 'goto',
        token,
      });
      if (isSave) {
        previewState.savePresetArmed = false;
        renderPreviewModal();
      }
      setModalStatus(r.ok ? (isSave ? `Preset ${token} kaydedildi` : `Preset ${token} çağrıldı`) : r.error || 'Preset hatası');
      return;
    }

    const qualityBtn = e.target.closest('[data-cam-quality]');
    if (qualityBtn) {
      const q = qualityBtn.dataset.camQuality;
      previewState.quality = q;
      cameraQualities.set(previewState.camId, q);
      await sendCameraPost(`/api/cameras/${encodeURIComponent(previewState.camId)}/quality`, { quality: q });
      renderPreviewModal();
      renderGrid();
      return;
    }

    const camActionBtn = e.target.closest('[data-cam-action="restart"]');
    if (camActionBtn) {
      setModalStatus('Akış yeniden başlatılıyor...');
      await sendCameraPost(`/api/cameras/${encodeURIComponent(previewState.camId)}/restart`);
      detachStreamsIn(modalEl);
      attachStreamsIn(modalEl);
    }
  });

  // Tam ekran modal açıkken klavye ok tuşları ve Space ile PTZ kontrolü
  const KEY_TO_DIR = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  };

  document.addEventListener('keydown', (e) => {
    if (!previewState) return;
    if (e.key === 'Escape') {
      closePreview();
      return;
    }
    const cam = currentCameras.find((c) => c.id === previewState.camId);
    if (!isLiveCamera(cam) || !cam?.capabilities?.ptz) return;

    if (e.code === 'Space') {
      e.preventDefault();
      ptzHolding = true;
      ptzStop();
      return;
    }

    const dir = KEY_TO_DIR[e.key];
    if (dir && activeKeyDir !== dir) {
      e.preventDefault();
      activeKeyDir = dir;
      const vec = DIR_VECTORS[dir];
      ptzMove(vec.x, vec.y, vec.label);
    }
  });

  document.addEventListener('keyup', (e) => {
    if (!previewState) return;
    const dir = KEY_TO_DIR[e.key];
    if (dir && activeKeyDir === dir) {
      activeKeyDir = null;
      ptzStop();
    }
  });

  // Sekme arka plana alındığında tüm MSE/MJPEG akışlarını durdur, geri dönünce devam ettir
  document.addEventListener('visibilitychange', () => {
    if (!isPageActive) return;
    if (document.visibilityState === 'hidden') {
      clearRetryTimers();
      detachStreamsIn(rootEl);
      if (previewState) detachStreamsIn(modalEl);
    } else {
      attachStreamsIn(rootEl);
      if (previewState) attachStreamsIn(modalEl);
    }
  });

  return {
    update(cameras) {
      if (!Array.isArray(cameras)) return;
      currentCameras = cameras;
      renderGrid();
      if (previewState) renderPreviewModal();
    },
    onActivate() {
      isPageActive = true;
      if (document.visibilityState !== 'hidden') {
        attachStreamsIn(rootEl);
      }
    },
    onDeactivate() {
      isPageActive = false;
      clearRetryTimers();
      closePreview();
      detachStreamsIn(rootEl);
    },
  };
}
