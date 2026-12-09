/**
 * Güvenlik Kameraları Görünümü (Sayfa 2 — Tasarımsal / Temsili Yerleşim)
 * - Aynı yerel ağdaki 4 adet 2 lensli Wi-Fi kamera için 2×2 kart ızgarası
 * - Her kart içinde yan yana 2 adet 16:9 lens yuvası (Sabit Lens + PTZ Lens)
 * - Her lens yuvasında gerçek video/akış entegrasyonu için `data-camera-slot` tanımlıdır
 */
import { getIcon } from './icons.js';

const PLACEHOLDER_CAMERAS = [
  {
    id: 'cam-1',
    name: 'Kamera 01 • Ön Giriş',
    ip: '192.168.1.201',
    rssi: '-52 dBm',
    lenses: [
      { id: 'cam-1-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1080p • 25fps' },
      { id: 'cam-1-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1080p • 25fps' },
    ],
  },
  {
    id: 'cam-2',
    name: 'Kamera 02 • Atölye Ana Hat',
    ip: '192.168.1.202',
    rssi: '-56 dBm',
    lenses: [
      { id: 'cam-2-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1080p • 25fps' },
      { id: 'cam-2-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1080p • 25fps' },
    ],
  },
  {
    id: 'cam-3',
    name: 'Kamera 03 • Lazer & Montaj',
    ip: '192.168.1.203',
    rssi: '-60 dBm',
    lenses: [
      { id: 'cam-3-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1080p • 25fps' },
      { id: 'cam-3-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1080p • 25fps' },
    ],
  },
  {
    id: 'cam-4',
    name: 'Kamera 04 • Arka Çevre',
    ip: '192.168.1.204',
    rssi: '-64 dBm',
    lenses: [
      { id: 'cam-4-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1080p • 25fps' },
      { id: 'cam-4-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1080p • 25fps' },
    ],
  },
];

function buildLensSlotHTML(cam, lens, isModal = false) {
  const isPtz = lens.role === 'ptz';
  const tagClass = isPtz ? 'camera-lens-tag is-ptz' : 'camera-lens-tag';
  const tagName = isModal ? 'div' : 'button';
  const extraAttrs = isModal
    ? ''
    : `type="button" data-cam-open="${cam.id}" data-lens-role="${lens.role}" title="${cam.name} — ${lens.label} büyüt"`;

  return `
    <${tagName}
      class="camera-lens-slot"
      data-camera-slot="${lens.id}"
      data-camera-id="${cam.id}"
      data-lens-type="${lens.role}"
      ${extraAttrs}
    >
      <div class="camera-lens-top">
        <span class="${tagClass}">${lens.label}</span>
        <span class="camera-lens-res">${lens.res}</span>
      </div>

      <div class="camera-lens-center">
        <span class="camera-lens-center-icon">${getIcon('camera')}</span>
        <span class="camera-lens-center-text">Video Akış Yuvası</span>
      </div>

      <div class="camera-lens-bottom">
        <span>${lens.channel}</span>
        <span>Entegrasyona Hazır</span>
      </div>
    </${tagName}>
  `;
}

function buildCameraCardHTML(cam) {
  return `
    <article class="camera-card" data-camera-card="${cam.id}">
      <header class="camera-card-head">
        <div class="camera-card-title-wrap">
          <div class="camera-card-icon">${getIcon('camera')}</div>
          <div class="camera-card-meta">
            <h3 class="camera-card-name">${cam.name}</h3>
            <span class="camera-card-sub">LAN • ${cam.ip} • ${cam.rssi}</span>
          </div>
        </div>
        <div class="camera-card-actions">
          <span class="camera-status-chip">
            <span class="camera-status-dot"></span>
            <span>2 Lens</span>
          </span>
          <button
            type="button"
            class="camera-expand-btn"
            data-cam-open="${cam.id}"
            data-lens-role="dual"
            title="Çift Lens Önizleme"
            aria-label="${cam.name} tam ekran önizleme"
          >
            ${getIcon('fullscreen')}
          </button>
        </div>
      </header>

      <div class="camera-lenses-pair">
        ${cam.lenses.map((lens) => buildLensSlotHTML(cam, lens, false)).join('')}
      </div>
    </article>
  `;
}

export function mountCamerasView(rootEl) {
  if (!rootEl) return null;

  const backdropEl = document.getElementById('camera-preview-backdrop');
  const modalEl = document.getElementById('camera-preview-modal');

  let previewState = null; // { camId, mode: 'dual' | 'fixed' | 'ptz' }

  rootEl.innerHTML = `
    <header class="page-heading space-header" style="--space-accent: #fb7185">
      <div class="space-title-group">
        <div class="space-icon-box">${getIcon('camera')}</div>
        <div>
          <h2>Güvenlik Kameraları</h2>
          <p class="space-subtitle">Yerel Ağ • 4 Wi-Fi Kamera × 2 Lens (Sabit + PTZ)</p>
        </div>
      </div>
      <div class="space-telemetry" style="--space-accent: #fb7185">
        <span class="module-design-pill">${getIcon('eye')} <span>4 Kamera • 8 Lens Yuvası</span></span>
        <span class="sensor-pill"><strong>Yerleşim Önizleme</strong></span>
      </div>
    </header>

    <div class="cameras-grid" id="cameras-grid">
      ${PLACEHOLDER_CAMERAS.map(buildCameraCardHTML).join('')}
    </div>
  `;

  function renderPreviewModal() {
    if (!previewState || !modalEl) return;
    const cam = PLACEHOLDER_CAMERAS.find((c) => c.id === previewState.camId);
    if (!cam) return;

    const visibleLenses =
      previewState.mode === 'dual'
        ? cam.lenses
        : cam.lenses.filter((l) => l.role === previewState.mode);

    modalEl.innerHTML = `
      <div class="camera-preview-head">
        <div class="camera-card-title-wrap">
          <div class="camera-card-icon">${getIcon('camera')}</div>
          <div class="camera-card-meta">
            <h3 class="camera-card-name">${cam.name}</h3>
            <span class="camera-card-sub">LAN • ${cam.ip} • Temsili Akış Önizlemesi</span>
          </div>
        </div>

        <div class="camera-card-actions">
          <div class="camera-preview-mode-tabs" role="tablist" aria-label="Lens Görünümü">
            <button type="button" class="camera-preview-mode-btn ${previewState.mode === 'dual' ? 'is-active' : ''}" data-preview-mode="dual">Çift Lens</button>
            <button type="button" class="camera-preview-mode-btn ${previewState.mode === 'fixed' ? 'is-active' : ''}" data-preview-mode="fixed">Sabit</button>
            <button type="button" class="camera-preview-mode-btn ${previewState.mode === 'ptz' ? 'is-active' : ''}" data-preview-mode="ptz">PTZ</button>
          </div>
          <button type="button" class="camera-expand-btn" data-preview-close aria-label="Kapat" title="Kapat">
            ${getIcon('x')}
          </button>
        </div>
      </div>

      <div class="camera-preview-stage ${visibleLenses.length === 1 ? 'is-single' : ''}">
        ${visibleLenses.map((lens) => buildLensSlotHTML(cam, lens, true)).join('')}
      </div>
    `;
  }

  function openPreview(camId, mode = 'dual') {
    if (!backdropEl || !modalEl) return;
    previewState = { camId, mode };
    renderPreviewModal();
    backdropEl.classList.remove('hidden');
  }

  function closePreview() {
    previewState = null;
    backdropEl?.classList.add('hidden');
  }

  rootEl.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-cam-open]');
    if (!trigger) return;
    openPreview(trigger.dataset.camOpen, trigger.dataset.lensRole || 'dual');
  });

  backdropEl?.addEventListener('click', (e) => {
    if (e.target === backdropEl || e.target.closest('[data-preview-close]')) {
      closePreview();
      return;
    }
    const modeBtn = e.target.closest('[data-preview-mode]');
    if (modeBtn && previewState) {
      previewState.mode = modeBtn.dataset.previewMode;
      renderPreviewModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && previewState) {
      closePreview();
    }
  });

  return {
    onActivate() {
      // Gerçek kamera akışı entegre edildiğinde sayfa aktif olunca akışlar buradan başlatılacak
    },
    onDeactivate() {
      // Sayfadan çıkıldığında aktif önizleme modalı kapatılır; ileride canlı akışlar burada duraklatılacak
      closePreview();
    },
  };
}
