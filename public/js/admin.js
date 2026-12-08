import { getIcon, ICON_CATALOG } from './icons.js';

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
const modalBackdrop = document.getElementById('admin-modal-backdrop');
const modalContent = document.getElementById('admin-modal-content');
const toastContainer = document.getElementById('toast-container');
const navSafetyBtn = document.getElementById('nav-safety-btn');
const navSafetyBadge = document.getElementById('nav-safety-badge');

document.getElementById('admin-auth-icon').innerHTML = getIcon('shield');
document.getElementById('admin-open-dash-icon').innerHTML = getIcon('grid');
document.getElementById('admin-logout-icon').innerHTML = getIcon('logout');
document.getElementById('nav-safety-icon').innerHTML = getIcon('shield');

let configState = null;
let activeView = 'safety'; // 'safety' veya spaceId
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
  configState = await apiRequest('/api/admin/config');
  if (activeView !== 'safety' && !configState.spaces.some((s) => s.id === activeView)) {
    activeView = 'safety';
  }
  renderAll();
}

function renderAll() {
  renderSidebar();
  if (activeView === 'safety') {
    renderSafetyView();
  } else {
    renderSpaceView(activeView);
  }
}

function renderSidebar() {
  if (!configState) return;
  const globalSec = configState.settings?.safetyDelaySec ?? 3;
  navSafetyBadge.textContent = globalSec === 0 ? 'Kapalı' : `${globalSec} sn`;
  navSafetyBtn.classList.toggle('active', activeView === 'safety');

  spaceNavEl.innerHTML = configState.spaces
    .map((space) => {
      const accent = space.theme?.accent || '#38bdf8';
      const isActive = activeView === space.id;
      return `
        <button
          type="button"
          class="nav-item ${isActive ? 'active' : ''}"
          data-admin-view="${escapeHtml(space.id)}"
          style="--space-accent:${escapeHtml(accent)}"
        >
          <span class="nav-item-left">
            ${getIcon(space.icon)}
            <span class="nav-item-label">${escapeHtml(space.name)}</span>
          </span>
          <span class="admin-pill-mini">${space.devices.length}</span>
        </button>
      `;
    })
    .join('');
}

function buildIconPickerHTML(inputName, selectedIcon) {
  return `
    <div class="icon-picker-grid" data-icon-picker="${inputName}">
      ${ICON_CATALOG.map(
        (ic) => `
        <button
          type="button"
          class="icon-pick-btn ${ic.id === selectedIcon ? 'active' : ''}"
          data-pick-icon="${ic.id}"
          title="${escapeHtml(ic.label)}"
          aria-label="${escapeHtml(ic.label)}"
        >
          ${getIcon(ic.id)}
        </button>
      `
      ).join('')}
    </div>
    <input type="hidden" name="${inputName}" value="${escapeHtml(selectedIcon || 'bulb')}" />
  `;
}

function bindIconPickers(root) {
  root.querySelectorAll('[data-icon-picker]').forEach((grid) => {
    const inputName = grid.dataset.iconPicker;
    const hidden = root.querySelector(`input[name="${inputName}"]`);
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-icon]');
      if (!btn) return;
      grid.querySelectorAll('.icon-pick-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (hidden) hidden.value = btn.dataset.pickIcon;
    });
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
  const activeOpt = options.find((o) => o.id === selectedValue) || options[0];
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
            const isSelected = opt.id === activeOpt?.id;
            return `
              <button
                type="button"
                class="custom-select-option ${isSelected ? 'active' : ''}"
                role="option"
                aria-selected="${isSelected ? 'true' : 'false'}"
                data-select-option="${escapeHtml(opt.id)}"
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
      if (!optBtn) return;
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
                    <button type="button" class="admin-icon-action" data-jump-space="${escapeHtml(space.id)}">Odaya Git</button>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>`
      }
    </section>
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
  const widgetCountSuffix = activeWidgets.length > 0 ? ` • ${activeWidgets.length} Widget` : '';

  mainEl.innerHTML = `
    <div class="admin-page-head">
      <div class="admin-page-title-group">
        <div class="admin-page-icon" style="--space-accent:${escapeHtml(accent)}">${getIcon(space.icon)}</div>
        <div>
          <h2>${escapeHtml(space.name)}</h2>
          <p>${escapeHtml(space.subtitle || 'Oda ve cihaz yapılandırması')} • ${space.devices.length} Cihaz${widgetCountSuffix}</p>
        </div>
      </div>
      <div class="admin-actions-row">
        <button type="button" id="btn-add-device" class="admin-btn admin-btn-accent">
          <span>+ Yeni Cihaz Ekle</span>
        </button>
      </div>
    </div>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Oda Bilgileri</div>
          <div class="admin-card-sub">Oda adı, alt başlık, tema rengi ve sol menü ikonu anında dashboard'a yansır</div>
        </div>
      </div>

      <form id="admin-space-form" class="admin-form-grid">
        <div class="admin-field">
          <label for="space-name">Oda Adı</label>
          <input id="space-name" name="name" type="text" class="admin-input" value="${escapeHtml(space.name)}" required maxlength="40" />
        </div>
        <div class="admin-field">
          <label for="space-subtitle">Alt Başlık / Açıklama</label>
          <input id="space-subtitle" name="subtitle" type="text" class="admin-input" value="${escapeHtml(space.subtitle || '')}" maxlength="80" />
        </div>
        <div class="admin-field is-full">
          <label>Oda Renk Tonu (--space-accent)</label>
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
        <div class="admin-field is-full">
          <label>Oda Widget'ları (Dashboard Kartları)</label>
          ${buildWidgetPickerHTML(activeWidgets)}
        </div>
        <div class="admin-field is-full">
          <div class="admin-actions-row" style="justify-content:space-between">
            <button type="button" id="btn-delete-space" class="admin-btn admin-btn-danger">
              <span>Odayı Sil</span>
            </button>
            <button type="submit" class="admin-btn admin-btn-primary">
              ${getIcon('check')}
              <span>Oda Bilgilerini Kaydet</span>
            </button>
          </div>
        </div>
      </form>
    </section>

    <section class="admin-card">
      <div class="admin-card-head">
        <div>
          <div class="admin-card-title">Odadaki Cihazlar (${space.devices.length})</div>
          <div class="admin-card-sub">Her cihazın türünü (anahtar, dimmer, fan, perde, klima), ikonunu ve özel güvenlik süresini ayrı yönetebilirsiniz</div>
        </div>
      </div>

      ${
        space.devices.length === 0
          ? `<div class="admin-empty-state">Bu odada henüz cihaz yok. Yukarıdaki "+ Yeni Cihaz Ekle" butonundan cihaz ekleyebilirsiniz.</div>`
          : `<div class="admin-devices-list">
              ${space.devices
                .map((dev) => {
                  let delayTag = `<span class="admin-tag">Genel: ${formatDelayLabel(globalSec)}</span>`;
                  if (dev.safetyDelaySec === 0) {
                    delayTag = `<span class="admin-tag is-delay-instant">Anlık (0 sn)</span>`;
                  } else if (typeof dev.safetyDelaySec === 'number') {
                    delayTag = `<span class="admin-tag is-delay-custom">Özel: ${dev.safetyDelaySec} sn</span>`;
                  }
                  const sizeLabel = (dev.size || 'm').toUpperCase();
                  const rightLabel = dev.rightControl === 'power' ? '⏻ Güç' : '% Gösterge';
                  const radarModeTag =
                    dev.type === 'radar'
                      ? `<span class="admin-tag">${dev.sensorMode === 'manual' ? 'Manuel Mod' : `Oto Sensör (${dev.holdTimeSec ?? 60} sn)`}</span>`
                      : '';

                  return `
                  <div class="admin-device-row">
                    <div class="admin-device-left">
                      <div class="admin-device-icon-box" style="--space-accent:${escapeHtml(accent)}">
                        ${getIcon(dev.icon)}
                      </div>
                      <div class="admin-device-meta">
                        <span class="admin-device-name">${escapeHtml(dev.name)}</span>
                        <div class="admin-device-tags">
                          <span class="admin-tag is-type">${escapeHtml(getDeviceTypeLabel(dev.type))}</span>
                          ${radarModeTag}
                          <span class="admin-tag">Boyut: ${sizeLabel}</span>
                          <span class="admin-tag">${rightLabel}</span>
                          ${delayTag}
                        </div>
                      </div>
                    </div>
                    <div class="admin-row-actions">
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

  const spaceForm = document.getElementById('admin-space-form');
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

  document.getElementById('btn-delete-space').addEventListener('click', async () => {
    if (!confirm(`"${space.name}" odasını ve içindeki ${space.devices.length} cihazı silmek istediğinize emin misiniz?`)) {
      return;
    }
    try {
      const res = await apiRequest(`/api/admin/spaces/${encodeURIComponent(space.id)}`, {
        method: 'DELETE',
      });
      configState = res.snapshot;
      activeView = configState.spaces[0]?.id || 'safety';
      renderAll();
      showToast('Oda silindi.');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('btn-add-device').addEventListener('click', () => {
    openDeviceModal(space.id, null);
  });

  mainEl.querySelectorAll('[data-edit-device]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dev = space.devices.find((d) => d.id === btn.dataset.editDevice);
      if (dev) openDeviceModal(space.id, dev);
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

function openModal(html) {
  modalContent.innerHTML = html;
  modalBackdrop.classList.remove('hidden');
  modalContent.querySelector('[data-modal-close]')?.addEventListener('click', closeModal);
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalContent.innerHTML = '';
}

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});

function openNewSpaceModal() {
  openModal(`
    <div class="admin-modal-head">
      <h3>Yeni Oda Ekle</h3>
      <button type="button" class="admin-modal-close" data-modal-close aria-label="Kapat">${getIcon('x')}</button>
    </div>
    <form id="modal-new-space-form" class="admin-form-grid">
      <div class="admin-field">
        <label for="new-space-name">Oda Adı</label>
        <input id="new-space-name" name="name" type="text" class="admin-input" placeholder="Örn: Toplantı Odası" required maxlength="40" />
      </div>
      <div class="admin-field">
        <label for="new-space-sub">Alt Başlık</label>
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
      <div class="admin-field is-full">
        <label>Oda Widget'ları (İsteğe Bağlı)</label>
        ${buildWidgetPickerHTML([])}
      </div>
      <div class="admin-field is-full">
        <div class="admin-actions-row">
          <button type="button" class="admin-btn admin-btn-secondary" data-modal-close>Vazgeç</button>
          <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>Oda Oluştur</span></button>
        </div>
      </div>
    </form>
  `);

  const form = document.getElementById('modal-new-space-form');
  bindIconPickers(form);
  bindColorPickers(form);
  bindWidgetPickers(form);
  form.querySelector('[data-modal-close]')?.addEventListener('click', closeModal);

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
      activeView = res.space.id;
      closeModal();
      renderAll();
      showToast(`"${res.space.name}" odası oluşturuldu.`);
    } catch (err) {
      showToast(err.message);
    }
  });
}

function openDeviceModal(spaceId, device) {
  const isEdit = Boolean(device);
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

  let delayMode = 'global';
  let customDelayVal = 3;
  if (device?.safetyDelaySec === 0) {
    delayMode = 'instant';
  } else if (typeof device?.safetyDelaySec === 'number') {
    delayMode = 'custom';
    customDelayVal = device.safetyDelaySec;
  }

  openModal(`
    <div class="admin-modal-head">
      <h3>${isEdit ? 'Cihazı Düzenle' : 'Yeni Cihaz Ekle'}</h3>
      <button type="button" class="admin-modal-close" data-modal-close aria-label="Kapat">${getIcon('x')}</button>
    </div>
    <form id="modal-device-form" class="admin-form-grid">
      <div class="admin-field">
        <label for="dev-name">Cihaz Adı</label>
        <input id="dev-name" name="name" type="text" class="admin-input" value="${escapeHtml(device?.name || '')}" placeholder="Örn: Tavan LED" required maxlength="40" />
      </div>
      <div class="admin-field">
        <label>Cihaz Türü</label>
        ${buildCustomSelectHTML('dev-type', 'type', DEVICE_TYPES, currentType)}
      </div>
      <div class="admin-field">
        <label>Kart Boyutu</label>
        ${buildCustomSelectHTML('dev-size', 'size', SIZE_OPTIONS, currentSize)}
      </div>
      <div class="admin-field">
        <label>Sağ Kontrol Stili</label>
        ${buildCustomSelectHTML('dev-right', 'rightControl', RIGHT_CONTROL_OPTIONS, currentRight)}
      </div>

      <div class="admin-field is-full ${currentType === 'wol' ? '' : 'hidden'}" id="dev-mac-wrap">
        <label for="dev-mac">WOL MAC Adresi</label>
        <input id="dev-mac" name="macAddress" type="text" class="admin-input" value="${escapeHtml(currentMac)}" placeholder="Örn: 00:11:22:33:44:55" maxlength="17" />
      </div>

      <div class="admin-field is-full ${currentType === 'radar' ? '' : 'hidden'}" id="dev-radar-wrap">
        <div class="admin-subgrid-2">
          <div class="admin-field">
            <label>Varsayılan Sensör Modu</label>
            ${buildCustomSelectHTML('dev-sensor-mode', 'sensorMode', RADAR_MODE_OPTIONS, currentSensorMode)}
          </div>
          <div class="admin-field">
            <label for="dev-hold-time">Sensör Açık Kalma Süresi (sn)</label>
            <input id="dev-hold-time" name="holdTimeSec" type="number" class="admin-input" min="5" max="600" step="5" value="${currentHoldTime}" placeholder="60" />
          </div>
        </div>
      </div>

      <div class="admin-field is-full">
        <label>Cihaz Güvenlik Süresi</label>
        <div class="segment-group" id="dev-delay-mode-group">
          <button type="button" class="segment-btn ${delayMode === 'global' ? 'active' : ''}" data-delay-mode="global">Genel (${globalSec} sn)</button>
          <button type="button" class="segment-btn ${delayMode === 'instant' ? 'active' : ''}" data-delay-mode="instant">Anlık (0 sn)</button>
          <button type="button" class="segment-btn ${delayMode === 'custom' ? 'active' : ''}" data-delay-mode="custom">Özel Süre</button>
        </div>
        <div id="dev-custom-delay-wrap" class="${delayMode === 'custom' ? '' : 'hidden'}" style="margin-top:8px">
          <input id="dev-custom-delay" type="number" class="admin-input" min="0.5" max="10" step="0.5" value="${customDelayVal}" placeholder="Örn: 3" />
        </div>
      </div>

      <div class="admin-field is-full">
        <label>Cihaz İkonu</label>
        ${buildIconPickerHTML('icon', currentIcon)}
      </div>

      <div class="admin-field is-full">
        <div class="admin-actions-row">
          <button type="button" class="admin-btn admin-btn-secondary" data-modal-close>Vazgeç</button>
          <button type="submit" class="admin-btn admin-btn-primary">${getIcon('check')}<span>${isEdit ? 'Değişiklikleri Kaydet' : 'Cihazı Ekle'}</span></button>
        </div>
      </div>
    </form>
  `);

  const form = document.getElementById('modal-device-form');
  bindIconPickers(form);
  bindCustomSelects(form);
  form.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', closeModal));

  const typeInput = document.getElementById('dev-type');
  const rightInput = document.getElementById('dev-right');
  const rightSelectRoot = form.querySelector('[data-custom-select="dev-right"]');
  const macWrap = document.getElementById('dev-mac-wrap');
  const radarWrap = document.getElementById('dev-radar-wrap');
  const syncRightLock = () => {
    const t = typeInput.value;
    const isPowerOnly = t === 'switch' || t === 'wol' || t === 'radar';
    if (isPowerOnly) {
      setCustomSelectValue(rightSelectRoot, 'power', false);
    }
    setCustomSelectDisabled(rightSelectRoot, isPowerOnly);
    macWrap?.classList.toggle('hidden', t !== 'wol');
    radarWrap?.classList.toggle('hidden', t !== 'radar');
  };
  syncRightLock();
  typeInput.addEventListener('change', syncRightLock);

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
      closeModal();
      renderAll();
      showToast(isEdit ? 'Cihaz güncellendi ve dashboard senkronize edildi.' : 'Yeni cihaz eklendi.');
    } catch (err) {
      showToast(err.message);
    }
  });
}

// Navigasyon & Eylemler
navSafetyBtn.addEventListener('click', () => {
  activeView = 'safety';
  renderAll();
});

spaceNavEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-admin-view]');
  if (!btn) return;
  activeView = btn.dataset.adminView;
  renderAll();
});

document.getElementById('btn-open-new-space').addEventListener('click', openNewSpaceModal);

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
