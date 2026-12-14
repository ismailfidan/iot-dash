import { getIcon } from './icons.js';

function hexToRgbTriplet(hex, fallback = '56, 189, 248') {
  const m = typeof hex === 'string' && hex.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}
import { store } from './state.js';
import { resolveSpaceDevices, resolveSpaceGridEntries } from './devicePrefs.js';
import {
  buildWidgetCardHTML,
  getWidgetsForSpace,
  getWidgetMeta,
  handleClockWidgetClick,
} from './widgets.js';

const FAN_LABELS = ['Kapalı', 'Düşük', 'Orta', 'Yüksek'];
const CLIMATE_MODES = [
  { id: 'cool', label: 'Soğut', icon: 'climate' },
  { id: 'heat', label: 'Isıt', icon: 'flame' },
  { id: 'dry', label: 'Nem', icon: 'droplet' },
  { id: 'auto', label: 'Oto', icon: 'sparkle' },
];

function getFanDuration(device) {
  if (!device.on || device.pwm === 0) return null;
  // PWM yükseldikçe dönüş hızlanır (1.8s -> 0.35s)
  const duration = Math.max(0.35, 1.9 - (device.pwm / 100) * 1.55);
  return `${duration.toFixed(2)}s`;
}

function getDeviceStateText(device) {
  if (device.type === 'switch') {
    return device.on ? 'Açık' : 'Kapalı';
  }
  if (device.type === 'wol') {
    return device.on ? 'Çevrimiçi' : 'Çevrimdışı';
  }
  if (device.type === 'radar') {
    const isAuto = device.sensorMode !== 'manual';
    if (isAuto) {
      return device.on ? 'Hareket • Açık' : 'Sensör Aktif';
    }
    return device.on ? 'Sürekli Açık' : 'Kapalı';
  }
  if (device.type === 'dimmer') {
    return device.on ? `Parlaklık %${device.value}` : 'Kapalı';
  }
  if (device.type === 'slider') {
    return device.value === 0 ? 'Tam Kapalı' : `%${device.value} Açık`;
  }
  if (device.type === 'fan') {
    if (!device.on || !device.pwm) return 'Kapalı';
    return `Hız: %${device.pwm}`;
  }
  if (device.type === 'climate') {
    if (!device.on) return 'Kapalı';
    const modeObj = CLIMATE_MODES.find((m) => m.id === device.mode);
    return `${modeObj ? modeObj.label : 'Açık'} • ${device.targetTemp}°C`;
  }
  return '';
}

/**
 * Güvenlik Geri Sayımı (Yanlış Dokunma Koruması) & Sıralı Toplu Aç/Kapa Kuyruk Deposu
 */
const pendingToggles = new Map();
const pendingScenes = new Map();
const bulkQueues = new Map();
const SEQUENTIAL_MIN_STEP_MS = 220;

let activeSceneRun = null; // { sceneId, steps, index, timer, completed, total }
let scenePreCountdown = null; // { sceneId, remainingSec, intervalId }
let sceneAutoClose = null; // { remainingSec, intervalId }
let sceneModalOpenedAt = 0;
const SCENE_PRE_COUNTDOWN_SEC = 5;
const SCENE_AUTO_CLOSE_SEC = 5;

function getEffectiveSceneStepDelayMs(scene) {
  const snapshot = store.snapshot;
  let sec = 0;
  if (scene && typeof scene.safetyDelaySec === 'number') {
    sec = scene.safetyDelaySec;
  } else {
    sec = Number(snapshot?.settings?.safetyDelaySec ?? 1);
  }
  const ms = Number.isFinite(sec) ? Math.max(0, Math.round(sec * 1000)) : 1000;
  return Math.max(280, ms);
}

function buildSceneExecutionSteps(scene, snapshot) {
  if (!scene || !snapshot?.spaces) return [];
  const steps = [];
  const seenKeys = new Set();

  for (const act of scene.actions || []) {
    const space = snapshot.spaces.find((s) => s.id === act.spaceId);
    const dev = space?.devices?.find((d) => d.id === act.deviceId);
    if (!space || !dev) continue;
    seenKeys.add(`${space.id}::${dev.id}`);

    let patch = { on: Boolean(act.on) };
    let targetLabel = act.on ? 'Açılacak' : 'Kapanacak';
    let isTurningOn = Boolean(act.on);

    if (dev.type === 'radar') {
      if (act.sensorMode === 'auto') {
        patch = { sensorMode: 'auto' };
        targetLabel = 'Otomatik Sensör';
        isTurningOn = true;
      } else {
        patch = { sensorMode: 'manual', on: Boolean(act.on) };
        targetLabel = act.on ? 'Sürekli Açık' : 'Manuel Kapalı';
        isTurningOn = Boolean(act.on);
      }
    } else if (dev.type === 'dimmer' || dev.type === 'slider') {
      if (act.on) {
        const v = typeof act.value === 'number' ? act.value : dev.lastValue || 80;
        patch = { on: true, value: v };
        targetLabel = `Aç • %${v}`;
      } else {
        patch = { on: false };
        targetLabel = 'Kapanacak';
      }
    } else if (dev.type === 'fan') {
      if (act.on) {
        const p = typeof act.pwm === 'number' ? act.pwm : dev.lastPwm || 55;
        patch = { on: true, pwm: p };
        targetLabel = `Aç • Hız %${p}`;
      } else {
        patch = { on: false };
        targetLabel = 'Kapanacak';
      }
    } else if (dev.type === 'climate') {
      if (act.on) {
        const t = typeof act.targetTemp === 'number' ? act.targetTemp : dev.targetTemp || 23;
        const m = act.mode || dev.mode || 'cool';
        const modeObj = CLIMATE_MODES.find((cm) => cm.id === m);
        patch = { on: true, targetTemp: t, mode: m };
        targetLabel = `${modeObj ? modeObj.label : 'Aç'} • ${t}°C`;
      } else {
        patch = { on: false };
        targetLabel = 'Kapanacak';
      }
    }

    steps.push({
      spaceId: space.id,
      spaceName: space.name,
      spaceAccent: space.theme?.accent || '#38bdf8',
      device: dev,
      patch,
      targetLabel,
      isTurningOn,
    });
  }

  if (scene.scope === 'close-others') {
    for (const space of snapshot.spaces) {
      for (const dev of space.devices || []) {
        const key = `${space.id}::${dev.id}`;
        if (seenKeys.has(key)) continue;
        if (dev.type === 'wol') continue; // WOL bilgisayar/sunucu korunur
        if (dev.type === 'radar') {
          if (dev.sensorMode !== 'auto' || dev.on) {
            steps.push({
              spaceId: space.id,
              spaceName: space.name,
              spaceAccent: space.theme?.accent || '#38bdf8',
              device: dev,
              patch: { sensorMode: 'auto', motionDetected: false },
              targetLabel: 'Oto Bekleme',
              isTurningOn: false,
            });
          }
          continue;
        }
        if (dev.on) {
          steps.push({
            spaceId: space.id,
            spaceName: space.name,
            spaceAccent: space.theme?.accent || '#38bdf8',
            device: dev,
            patch: { on: false },
            targetLabel: 'Kapanacak',
            isTurningOn: false,
          });
        }
      }
    }
  }

  return steps;
}

function buildSceneStartInnerHTML(iconName, labelText, withFill = false) {
  const fillHTML = withFill ? '<span class="scene-start-fill" aria-hidden="true"></span>' : '';
  return `${fillHTML}<span class="scene-start-content"><span class="scene-start-icon-box">${getIcon(iconName)}</span><span class="scene-start-text">${labelText}</span></span>`;
}

function cancelSceneAutoClose() {
  if (!sceneAutoClose) return false;
  clearInterval(sceneAutoClose.intervalId);
  sceneAutoClose = null;
  return true;
}

function startSceneAutoCloseCountdown() {
  cancelSceneAutoClose();
  sceneAutoClose = {
    remainingSec: SCENE_AUTO_CLOSE_SEC,
    intervalId: null,
  };
  syncSceneExecStartButton();

  sceneAutoClose.intervalId = setInterval(() => {
    if (!sceneAutoClose) return;
    sceneAutoClose.remainingSec -= 1;
    if (sceneAutoClose.remainingSec <= 0) {
      cancelSceneAutoClose();
      closeSceneExecModal(true);
      return;
    }
    const textEl = document.querySelector('#scene-exec-start-btn .scene-start-text');
    if (textEl) {
      textEl.textContent = `TAMAMLANDI • ${sceneAutoClose.remainingSec} SN SONRA KAPANIYOR`;
    }
  }, 1000);
}

function syncSceneExecStartButton() {
  const btn = document.getElementById('scene-exec-start-btn');
  if (!btn) return;
  const total = Number(btn.dataset.totalSteps || 0);
  if (scenePreCountdown) {
    btn.classList.remove('is-running', 'is-done');
    if (!btn.classList.contains('is-countdown')) {
      btn.style.setProperty('--countdown-duration', `${SCENE_PRE_COUNTDOWN_SEC * 1000}ms`);
      btn.classList.add('is-countdown');
    }
    btn.innerHTML = buildSceneStartInnerHTML(
      'x',
      `${scenePreCountdown.remainingSec} SN İÇİNDE BAŞLIYOR — İPTAL ET`,
      true
    );
  } else if (activeSceneRun) {
    const current = Math.min(activeSceneRun.completed + 1, activeSceneRun.total);
    btn.classList.remove('is-done', 'is-countdown');
    btn.style.removeProperty('--countdown-duration');
    btn.classList.add('is-running');
    btn.innerHTML = buildSceneStartInnerHTML('x', `İPTAL ET (${current} / ${activeSceneRun.total})`);
  } else if (btn.dataset.finished === 'true') {
    btn.classList.remove('is-running', 'is-countdown');
    btn.style.removeProperty('--countdown-duration');
    btn.classList.add('is-done');
    const closeSuffix = sceneAutoClose
      ? ` • ${sceneAutoClose.remainingSec} SN SONRA KAPANIYOR`
      : '';
    btn.innerHTML = buildSceneStartInnerHTML('check', `TAMAMLANDI${closeSuffix}`);
  } else {
    btn.classList.remove('is-running', 'is-done', 'is-countdown');
    btn.style.removeProperty('--countdown-duration');
    btn.innerHTML = buildSceneStartInnerHTML(
      'play',
      `SENARYOYU BAŞLAT${total > 0 ? ` (${total} CİHAZ)` : ''}`
    );
  }
}

function updatePreCountdownLabelOnly() {
  const btn = document.getElementById('scene-exec-start-btn');
  if (!btn || !scenePreCountdown) return;
  const textEl = btn.querySelector('.scene-start-text');
  if (textEl) {
    textEl.textContent = `${scenePreCountdown.remainingSec} SN İÇİNDE BAŞLIYOR — İPTAL ET`;
  }
}

export function cancelScenePreCountdown() {
  if (!scenePreCountdown) return false;
  clearInterval(scenePreCountdown.intervalId);
  scenePreCountdown = null;
  syncSceneExecStartButton();
  return true;
}

export function cancelSceneSequentialRun() {
  cancelSceneAutoClose();
  const cancelledPre = cancelScenePreCountdown();
  if (!activeSceneRun) return cancelledPre;
  if (activeSceneRun.timer) {
    clearTimeout(activeSceneRun.timer);
  }
  const modal = document.getElementById('scene-exec-modal');
  if (modal) {
    modal.querySelectorAll('.device-card').forEach((card) => {
      card.classList.remove('is-pending', 'is-pending-on', 'is-queued');
      card.style.removeProperty('--safety-duration');
    });
  }
  activeSceneRun = null;
  syncSceneExecStartButton();
  return true;
}

function processNextSceneStep() {
  if (!activeSceneRun) return;
  const { sceneId, steps, index, stepDelayMs } = activeSceneRun;

  if (index >= steps.length) {
    activeSceneRun = null;
    const btn = document.getElementById('scene-exec-start-btn');
    if (btn) btn.dataset.finished = 'true';
    store.sendSceneApply(sceneId);
    startSceneAutoCloseCountdown();
    return;
  }

  const step = steps[index];
  const modal = document.getElementById('scene-exec-modal');
  const itemEl = modal?.querySelector(`[data-scene-step-idx="${index}"]`);
  const card = itemEl?.querySelector('[data-device-card]');

  syncSceneExecStartButton();

  if (card) {
    card.classList.remove('is-queued');
    card.style.setProperty('--safety-duration', `${stepDelayMs}ms`);
    card.classList.remove('is-pending', 'is-pending-on');
    void card.offsetWidth;
    card.classList.add('is-pending');
    if (step.isTurningOn) card.classList.add('is-pending-on');
    itemEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  activeSceneRun.timer = setTimeout(() => {
    if (!activeSceneRun) return;
    if (card) {
      card.classList.remove('is-pending', 'is-pending-on');
      card.style.removeProperty('--safety-duration');
    }
    if (itemEl) {
      itemEl.classList.add('is-step-done');
    }

    store.sendDeviceUpdate(step.spaceId, step.device.id, step.patch);

    activeSceneRun.completed += 1;
    activeSceneRun.index += 1;
    processNextSceneStep();
  }, stepDelayMs);
}

function beginSceneSequentialSteps(sceneId) {
  const snapshot = store.snapshot;
  const scene = snapshot?.scenes?.find((s) => s.id === sceneId);
  if (!scene) return;

  const steps = buildSceneExecutionSteps(scene, snapshot);
  const btn = document.getElementById('scene-exec-start-btn');
  if (btn) btn.dataset.finished = 'false';

  if (steps.length === 0) {
    store.sendSceneApply(sceneId);
    if (btn) btn.dataset.finished = 'true';
    startSceneAutoCloseCountdown();
    return;
  }

  const modal = document.getElementById('scene-exec-modal');
  if (modal) {
    modal.querySelectorAll('[data-scene-step-idx]').forEach((el) => {
      el.classList.remove('is-step-done');
      el.querySelector('[data-device-card]')?.classList.add('is-queued');
    });
  }

  activeSceneRun = {
    sceneId,
    steps,
    index: 0,
    completed: 0,
    total: steps.length,
    stepDelayMs: getEffectiveSceneStepDelayMs(scene),
    timer: null,
  };

  processNextSceneStep();
}

function startSceneSequentialRun(sceneId) {
  // Geri sayım veya sıralı çalışma sürerken tıklanırsa iptal et
  if (scenePreCountdown) {
    cancelScenePreCountdown();
    return;
  }
  if (activeSceneRun) {
    cancelSceneSequentialRun();
    return;
  }

  cancelSceneAutoClose();
  const btn = document.getElementById('scene-exec-start-btn');
  if (btn) btn.dataset.finished = 'false';

  // 5'ten geriye sayım başlat; 5 sn bitince sıralı tetikleme başlar
  scenePreCountdown = {
    sceneId,
    remainingSec: SCENE_PRE_COUNTDOWN_SEC,
    intervalId: null,
  };
  syncSceneExecStartButton();

  scenePreCountdown.intervalId = setInterval(() => {
    if (!scenePreCountdown) return;
    scenePreCountdown.remainingSec -= 1;
    if (scenePreCountdown.remainingSec <= 0) {
      const targetId = scenePreCountdown.sceneId;
      clearInterval(scenePreCountdown.intervalId);
      scenePreCountdown = null;
      beginSceneSequentialSteps(targetId);
      return;
    }
    updatePreCountdownLabelOnly();
  }, 1000);
}

export function closeSceneExecModal(forceReturnToDash = false) {
  const btn = document.getElementById('scene-exec-start-btn');
  const wasFinished = btn?.dataset.finished === 'true';
  cancelSceneSequentialRun();
  const backdrop = document.getElementById('scene-exec-backdrop');
  const modal = document.getElementById('scene-exec-modal');
  if (backdrop) backdrop.classList.add('hidden');
  if (modal) modal.innerHTML = '';

  if (forceReturnToDash || wasFinished) {
    const firstSpaceId = store.snapshot?.spaces?.[0]?.id || 'hub-main';
    store.setFilter(firstSpaceId);
  }
}

export function openSceneExecModal(sceneId) {
  const snapshot = store.snapshot;
  const scene = snapshot?.scenes?.find((s) => s.id === sceneId);
  const backdrop = document.getElementById('scene-exec-backdrop');
  const modal = document.getElementById('scene-exec-modal');
  if (!scene || !backdrop || !modal) return;

  cancelSceneSequentialRun();

  const accent = scene.accent || '#38bdf8';
  const steps = buildSceneExecutionSteps(scene, snapshot);
  const descText =
    scene.description ||
    (scene.scope === 'close-others'
      ? 'Seçilen cihazlar ayarlanır, diğer aktif cihazlar sırayla kapatılır'
      : 'Senaryoya kayıtlı cihazlar sırayla uygulanır');

  modal.style.setProperty('--scene-accent', accent);
  modal.style.setProperty('--scene-accent-rgb', hexToRgbTriplet(accent));
  modal.innerHTML = `
    <div class="scene-exec-head">
      <div class="scene-exec-title-group">
        <div class="scene-exec-icon">${getIcon(scene.icon || 'sparkle')}</div>
        <div class="scene-exec-titles">
          <h3>${scene.name}</h3>
          <p>${descText}</p>
        </div>
      </div>
      <button type="button" class="scene-exec-close" data-scene-modal-close aria-label="Kapat">
        ${getIcon('x')}
      </button>
    </div>

    <div class="scene-exec-hero-action">
      <button
        type="button"
        id="scene-exec-start-btn"
        class="scene-exec-start-btn"
        data-scene-exec-start="${scene.id}"
        data-total-steps="${steps.length}"
      >
        ${buildSceneStartInnerHTML('play', `SENARYOYU BAŞLAT${steps.length > 0 ? ` (${steps.length} CİHAZ)` : ''}`)}
      </button>
    </div>

    <div class="scene-exec-body">
      <div class="scene-exec-list-head">
        <span>Senaryodaki Cihazlar</span>
        <span class="scene-exec-count-pill">${steps.length} Cihaz</span>
      </div>
      ${
        steps.length === 0
          ? `<div class="scene-exec-empty">Şu an kapatılacak veya değiştirilecek aktif cihaz bulunmuyor. Başlat'a basarak senaryoyu aktif olarak işaretleyebilirsiniz.</div>`
          : `<div class="scene-exec-grid">
              ${steps
                .map((step, idx) => {
                  const previewDev = { ...step.device, size: 'm' };
                  return `
                    <div
                      class="scene-exec-item"
                      data-scene-step-idx="${idx}"
                      style="--space-accent:${step.spaceAccent};--space-accent-rgb:${hexToRgbTriplet(step.spaceAccent)}"
                    >
                      <div class="scene-exec-item-meta">
                        <span class="scene-exec-room-tag">${step.spaceName}</span>
                        <span class="scene-exec-target-tag ${step.isTurningOn ? 'is-on' : 'is-off'}">${step.targetLabel}</span>
                      </div>
                      ${buildDeviceCardHTML(step.spaceId, previewDev)}
                    </div>
                  `;
                })
                .join('')}
            </div>`
      }
    </div>
  `;

  sceneModalOpenedAt = Date.now();
  backdrop.classList.remove('hidden');

  modal.querySelector('[data-scene-modal-close]')?.addEventListener('click', () => closeSceneExecModal());
  modal.querySelector('[data-scene-exec-start]')?.addEventListener('click', () => {
    startSceneSequentialRun(scene.id);
  });

  // Modal içindeki kartlara doğrudan tıklanırsa (çalışıyorsa iptal etsin)
  modal.querySelector('.scene-exec-grid')?.addEventListener('click', (e) => {
    const pendingRing = e.target.closest('[data-role="pending-ring"]');
    if (pendingRing && activeSceneRun) {
      e.preventDefault();
      e.stopPropagation();
      cancelSceneSequentialRun();
    }
  });
}

export function cancelPendingScene(sceneId) {
  const entry = pendingScenes.get(sceneId);
  if (!entry) return false;
  clearTimeout(entry.timer);
  pendingScenes.delete(sceneId);
  return true;
}

export function triggerSceneWithSafety(sceneId) {
  openSceneExecModal(sceneId);
}

function getEffectiveSafetyDelayMs(spaceId, deviceId) {
  const snapshot = store.snapshot;
  if (!snapshot) return 0;
  const space = snapshot.spaces?.find((s) => s.id === spaceId);
  const device = space?.devices?.find((d) => d.id === deviceId);
  if (device && typeof device.safetyDelaySec === 'number') {
    return Math.max(0, Math.round(device.safetyDelaySec * 1000));
  }
  const globalSec = Number(snapshot.settings?.safetyDelaySec ?? 0);
  return Number.isFinite(globalSec) ? Math.max(0, Math.round(globalSec * 1000)) : 0;
}

function buildBulkButtonsInnerHTML(spaceId) {
  const job = bulkQueues.get(spaceId);
  const isRunningOn = Boolean(job && job.targetOn === true);
  const isRunningOff = Boolean(job && job.targetOn === false);
  const stepNum = job ? Math.min(job.completedCount + (job.currentDeviceId ? 1 : 0), job.totalCount) : 0;
  const progressLabel = job ? ` (${stepNum}/${job.totalCount})` : '';

  const space = store.snapshot?.spaces?.find((s) => s.id === spaceId);
  const devices = Array.isArray(space?.devices) ? space.devices : [];
  const allOn = devices.length === 0 || devices.every((d) => Boolean(d.on));
  const allOff = devices.length === 0 || devices.every((d) => !d.on);

  const disableOnBtn = isRunningOff || (!isRunningOn && allOn);
  const disableOffBtn = isRunningOn || (!isRunningOff && allOff);

  return `
    <button
      type="button"
      class="space-bulk-btn ${isRunningOn ? 'is-running-cancel' : 'is-on'}"
      data-space-toggle-all="${spaceId}"
      data-target-on="true"
      ${disableOnBtn ? 'disabled' : ''}
      title="${isRunningOn ? 'Devam eden açma işlemini iptal et' : allOn ? 'Odadaki tüm cihazlar zaten açık' : 'Bu odadaki tüm cihazları sırayla aç'}"
    >
      ${getIcon(isRunningOn ? 'x' : 'power')}
      <span>${isRunningOn ? `İptal<span class="bulk-label-ext"> Et</span>${progressLabel}` : '<span class="bulk-label-ext">Tümünü </span>Aç'}</span>
    </button>
    <button
      type="button"
      class="space-bulk-btn ${isRunningOff ? 'is-running-cancel' : 'is-off'}"
      data-space-toggle-all="${spaceId}"
      data-target-on="false"
      ${disableOffBtn ? 'disabled' : ''}
      title="${isRunningOff ? 'Devam eden kapatma işlemini iptal et' : allOff ? 'Odadaki tüm cihazlar zaten kapalı' : 'Bu odadaki tüm cihazları sırayla kapat'}"
    >
      ${getIcon(isRunningOff ? 'x' : 'power')}
      <span>${isRunningOff ? `İptal<span class="bulk-label-ext"> Et</span>${progressLabel}` : '<span class="bulk-label-ext">Tümünü </span>Kapat'}</span>
    </button>
  `;
}

export function syncBulkButtonsUI(spaceId) {
  document.querySelectorAll(`[data-space-bulk-group="${spaceId}"]`).forEach((group) => {
    group.innerHTML = buildBulkButtonsInnerHTML(spaceId);
  });
}

export function cancelPendingToggle(deviceId, notifyQueue = true) {
  const entry = pendingToggles.get(deviceId);
  if (!entry) return false;
  clearTimeout(entry.timer);
  pendingToggles.delete(deviceId);
  const card = document.querySelector(`[data-device-card="${deviceId}"]`);
  if (card) {
    card.classList.remove('is-pending', 'is-pending-on');
    card.style.removeProperty('--safety-duration');
  }
  if (notifyQueue && typeof entry.onCancel === 'function') {
    entry.onCancel();
  }
  return true;
}

export function cancelSpaceBulkQueue(spaceId) {
  const job = bulkQueues.get(spaceId);
  if (!job) return false;

  // Önce kuyruğu haritadan kaldır ki aktif cihaz iptal edildiğinde sonraki cihaza geçmesin
  bulkQueues.delete(spaceId);

  if (job.currentDeviceId) {
    cancelPendingToggle(job.currentDeviceId, false);
  }

  for (const queuedId of job.queue) {
    const qCard = document.querySelector(`[data-device-card="${queuedId}"]`);
    if (qCard) qCard.classList.remove('is-queued');
  }

  syncBulkButtonsUI(spaceId);
  return true;
}

export function cancelAllPendingToggles(spaceId = null) {
  let cancelled = 0;
  if (!spaceId) {
    if (cancelSceneSequentialRun()) cancelled += 1;
    for (const activeSceneId of [...pendingScenes.keys()]) {
      if (cancelPendingScene(activeSceneId)) cancelled += 1;
    }
  }
  for (const activeSpaceId of [...bulkQueues.keys()]) {
    if (spaceId && activeSpaceId !== spaceId) continue;
    if (cancelSpaceBulkQueue(activeSpaceId)) cancelled += 1;
  }

  for (const [deviceId, entry] of [...pendingToggles.entries()]) {
    if (spaceId && entry.spaceId !== spaceId) continue;
    clearTimeout(entry.timer);
    pendingToggles.delete(deviceId);
    const card = document.querySelector(`[data-device-card="${deviceId}"]`);
    if (card) {
      card.classList.remove('is-pending', 'is-pending-on');
      card.style.removeProperty('--safety-duration');
    }
    cancelled += 1;
  }
  return cancelled;
}

function startPendingCountdown(spaceId, deviceId, targetOn, delayMs, { onComplete, onCancel } = {}) {
  const card = document.querySelector(`[data-device-card="${deviceId}"]`);
  if (card) {
    card.classList.remove('is-queued');
    card.style.setProperty('--safety-duration', `${delayMs}ms`);
    card.classList.remove('is-pending', 'is-pending-on');
    void card.offsetWidth;
    card.classList.add('is-pending');
    if (targetOn) card.classList.add('is-pending-on');
  }

  const timer = setTimeout(() => {
    pendingToggles.delete(deviceId);
    const liveCard = document.querySelector(`[data-device-card="${deviceId}"]`);
    if (liveCard) {
      liveCard.classList.remove('is-pending', 'is-pending-on');
      liveCard.style.removeProperty('--safety-duration');
    }
    store.sendDeviceUpdate(spaceId, deviceId, { on: targetOn });
    if (typeof onComplete === 'function') onComplete();
  }, delayMs);

  pendingToggles.set(deviceId, { timer, spaceId, deviceId, targetOn, onCancel });
}

export function triggerDeviceToggleWithSafety(spaceId, deviceId, targetOn) {
  // Kart aktif bir toplu sırada bekliyorsa, karta tıklamak sadece bu kartı sıradan çıkarır
  const activeJob = bulkQueues.get(spaceId);
  if (activeJob && activeJob.queue.includes(deviceId)) {
    activeJob.queue = activeJob.queue.filter((id) => id !== deviceId);
    activeJob.totalCount = Math.max(1, activeJob.totalCount - 1);
    const qCard = document.querySelector(`[data-device-card="${deviceId}"]`);
    if (qCard) qCard.classList.remove('is-queued');
    syncBulkButtonsUI(spaceId);
    return;
  }

  if (pendingToggles.has(deviceId)) {
    cancelPendingToggle(deviceId, true);
    return;
  }

  const delayMs = getEffectiveSafetyDelayMs(spaceId, deviceId);
  if (delayMs <= 0) {
    store.sendDeviceUpdate(spaceId, deviceId, { on: targetOn });
    return;
  }

  startPendingCountdown(spaceId, deviceId, targetOn, delayMs);
}

function processNextInBulkQueue(spaceId) {
  const job = bulkQueues.get(spaceId);
  if (!job) return;

  const space = store.snapshot?.spaces?.find((s) => s.id === spaceId);
  if (!space) {
    cancelSpaceBulkQueue(spaceId);
    return;
  }

  while (job.queue.length > 0) {
    const nextId = job.queue.shift();
    const nextCard = document.querySelector(`[data-device-card="${nextId}"]`);
    if (nextCard) nextCard.classList.remove('is-queued');

    const dev = space.devices.find((d) => d.id === nextId);
    if (!dev || Boolean(dev.on) === job.targetOn) {
      job.completedCount += 1;
      continue;
    }

    job.currentDeviceId = nextId;
    syncBulkButtonsUI(spaceId);

    const configuredDelay = getEffectiveSafetyDelayMs(spaceId, nextId);
    const stepDelay = configuredDelay > 0 ? configuredDelay : SEQUENTIAL_MIN_STEP_MS;

    startPendingCountdown(spaceId, nextId, job.targetOn, stepDelay, {
      onComplete: () => {
        const liveJob = bulkQueues.get(spaceId);
        if (!liveJob) return;
        liveJob.completedCount += 1;
        liveJob.currentDeviceId = null;
        processNextInBulkQueue(spaceId);
      },
      onCancel: () => {
        // Kullanıcı sadece bu kartın X butonuna bastıysa bu kartı atla ve sıradakine geç
        const liveJob = bulkQueues.get(spaceId);
        if (!liveJob) return;
        liveJob.currentDeviceId = null;
        liveJob.totalCount = Math.max(liveJob.completedCount, liveJob.totalCount - 1);
        processNextInBulkQueue(spaceId);
      },
    });
    return;
  }

  // Kuyruk tamamen bitti
  bulkQueues.delete(spaceId);
  syncBulkButtonsUI(spaceId);
}

export function triggerSpaceBulkToggleWithSafety(spaceId, targetOn) {
  // Bu odada zaten çalışan bir sıralı toplu işlem varsa iptal et (tamamlananlara dokunma, devam eden ve bekleyenleri durdur)
  if (bulkQueues.has(spaceId)) {
    cancelSpaceBulkQueue(spaceId);
    return;
  }

  // Odaya ait tekil bekleyen sayaçları temizle
  cancelAllPendingToggles(spaceId);

  const space = store.snapshot?.spaces?.find((s) => s.id === spaceId);
  if (!space || !Array.isArray(space.devices)) return;

  const orderedDevices = resolveSpaceDevices(spaceId, space.devices);
  const affected = orderedDevices.filter((dev) => Boolean(dev.on) !== Boolean(targetOn));
  if (affected.length === 0) return;

  const queueIds = affected.map((d) => d.id);
  for (const id of queueIds) {
    const card = document.querySelector(`[data-device-card="${id}"]`);
    if (card) card.classList.add('is-queued');
  }

  bulkQueues.set(spaceId, {
    spaceId,
    targetOn: Boolean(targetOn),
    queue: queueIds,
    currentDeviceId: null,
    completedCount: 0,
    totalCount: queueIds.length,
  });

  syncBulkButtonsUI(spaceId);
  processNextInBulkQueue(spaceId);
}

/**
 * Yan Menü Navigasyonu (Kiosk Sırası: Odalar üstte, Tüm Alanlar & ESP-NOW altta)
 * DOM zaten çizilmişse ve oda meta verileri değişmemişse yalnızca aktif sınıfı ve rozetleri günceller (0ms reflow).
 */
export function renderNavigation(navEl, snapshot, activeFilter) {
  const scenesCount = Array.isArray(snapshot.scenes) ? snapshot.scenes.length : 0;
  const navSignature =
    snapshot.spaces
      .map((s) => `${s.id}|${s.name}|${s.icon}|${s.theme?.accent || ''}`)
      .join(';;') + `::scenes:${scenesCount}`;

  const existingBtns = navEl.querySelectorAll('[data-filter]');
  if (existingBtns.length === snapshot.spaces.length + 1 && navEl.dataset.navSig === navSignature) {
    for (const space of snapshot.spaces) {
      const btn = navEl.querySelector(`[data-filter="${space.id}"]`);
      if (!btn) continue;
      const activeCount = space.devices.filter((d) => d.on).length;
      const hasActive = activeCount > 0;
      btn.classList.toggle('active', activeFilter === space.id);
      btn.classList.toggle('has-active', hasActive);
      let badge = btn.querySelector('.nav-badge');
      if (hasActive) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'nav-badge';
          btn.appendChild(badge);
        }
        const countStr = String(activeCount);
        if (badge.textContent !== countStr) badge.textContent = countStr;
      } else if (badge) {
        badge.remove();
      }
    }
    const scenesBtn = navEl.querySelector('[data-filter="scenes"]');
    if (scenesBtn) {
      scenesBtn.classList.toggle('active', activeFilter === 'scenes');
      scenesBtn.classList.toggle('has-active', Boolean(snapshot.activeScene));
    }
    return;
  }

  navEl.dataset.navSig = navSignature;
  let html = '';

  for (const space of snapshot.spaces) {
    const activeCount = space.devices.filter((d) => d.on).length;
    const hasActive = activeCount > 0;
    const accent = space.theme?.accent || '#38bdf8';
    const glow = space.theme?.glow || 'rgba(56, 189, 248, 0.22)';
    const badgeHTML = hasActive ? `<span class="nav-badge">${activeCount}</span>` : '';
    html += `
      <button
        type="button"
        class="nav-item ${activeFilter === space.id ? 'active' : ''} ${hasActive ? 'has-active' : ''}"
        data-filter="${space.id}"
        title="${space.name}${hasActive ? ` (${activeCount} Aktif)` : ''}"
        style="--space-accent:${accent};--space-accent-rgb:${hexToRgbTriplet(accent)};--space-glow:${glow}"
      >
        <span class="nav-item-left">
          ${getIcon(space.icon)}
          <span class="nav-item-label">${space.name}</span>
        </span>
        ${badgeHTML}
      </button>
    `;
  }

  const sceneBadge = scenesCount > 0 ? `<span class="nav-badge">${scenesCount}</span>` : '';
  html += `
    <div class="nav-divider"></div>
    <button
      type="button"
      class="nav-item ${activeFilter === 'scenes' ? 'active' : ''} ${snapshot.activeScene ? 'has-active' : ''}"
      data-filter="scenes"
      title="Hızlı Senaryolar (${scenesCount})"
      style="--space-accent:#38bdf8;--space-accent-rgb:56, 189, 248;--space-glow:rgba(56, 189, 248, 0.22)"
    >
      <span class="nav-item-left">
        ${getIcon('sparkle')}
        <span class="nav-item-label">Senaryolar</span>
      </span>
      ${sceneBadge}
    </button>
  `;

  navEl.innerHTML = html;
}

/**
 * Senaryo sayfası açıkken aktif senaryo kartı sınıfını ve alt durum metnini günceller
 */
export function renderScenes(_scenesEl, snapshot) {
  const cards = document.querySelectorAll('[data-scene-card]');
  if (cards.length === 0) return;
  cards.forEach((card) => {
    const isAct = snapshot.activeScene === card.dataset.sceneCard;
    card.classList.toggle('is-on', isAct);
    const st = card.querySelector('[data-role="scene-state-text"]');
    if (st) {
      st.textContent = isAct ? 'Aktif Senaryo' : card.dataset.sceneSub || '';
    }
  });
}

/**
 * Tekil Cihaz Kartı HTML'i
 */
function getDeviceMetricText(device) {
  if (device.type === 'dimmer' || device.type === 'slider') {
    return `%${device.value ?? 0}`;
  }
  if (device.type === 'fan') {
    return `%${device.pwm ?? 0}`;
  }
  if (device.type === 'climate') {
    return `${device.targetTemp ?? 22}°C`;
  }
  return '';
}

function getDeviceDefaultSize(device) {
  if (device.size === 's' || device.size === 'm' || device.size === 'l') {
    return device.size;
  }
  if (device.type === 'climate' || device.sliderStyle === 'bar') return 'l';
  if (device.type === 'switch') return 's';
  return 'm';
}

function getDeviceDefaultRightControl(device) {
  if (device.type === 'switch' || device.type === 'wol' || device.type === 'radar') {
    return 'power';
  }
  if (device.rightControl === 'metric' || device.rightControl === 'power') {
    return device.rightControl;
  }
  return 'metric';
}

export function buildDeviceCardHTML(spaceId, device) {
  const size = getDeviceDefaultSize(device);
  const rightControl = getDeviceDefaultRightControl(device);

  const isFanSpinning = device.type === 'fan' && device.on && device.pwm > 0;
  const fanDur = isFanSpinning ? getFanDuration(device) : null;
  const iconClass = isFanSpinning ? 'fan-spinning' : '';
  const iconStyle = fanDur ? `style="--fan-duration:${fanDur}"` : '';

  const isSliderDevice = device.type === 'dimmer' || device.type === 'slider' || device.type === 'fan';
  const isBarSlider = isSliderDevice && size === 'l';
  const isSurfaceSlider = isSliderDevice && !isBarSlider;
  const hasBottomBar = size === 'l';

  let fillPct = 0;
  if (device.on) {
    fillPct = device.type === 'fan' ? (device.pwm ?? 0) : (device.value ?? 0);
  }

  let controlsHTML = '';

  if (size === 'l') {
    if (isSliderDevice) {
      const min = device.min ?? 0;
      const max = device.max ?? 100;
      const actionName = device.type === 'fan' ? 'fan-pwm' : 'slider';
      const ariaText = device.type === 'fan' ? `${device.name} PWM Hızı` : `${device.name} Seviyesi`;
      controlsHTML = `
        <div class="slider-wrap">
          <div class="touch-slider" style="--slider-pct:${fillPct}%" data-zero="${fillPct <= 0}">
            <div class="touch-slider-fill">
              <span class="touch-slider-handle"></span>
            </div>
            <input
              type="range"
              class="range-slider"
              min="${min}"
              max="${max}"
              value="${fillPct}"
              data-action="${actionName}"
              data-space-id="${spaceId}"
              data-device-id="${device.id}"
              aria-label="${ariaText}"
            />
          </div>
        </div>
      `;
    } else if (device.type === 'climate') {
      const min = device.min ?? 16;
      const max = device.max ?? 30;
      const pct = Math.round(((device.targetTemp - min) / (max - min)) * 100);

      controlsHTML = `
        <div class="slider-wrap">
          <div class="climate-bar" data-climate-bar>
            <button type="button" class="climate-step-btn" data-action="climate-temp" data-delta="-1" data-space-id="${spaceId}" data-device-id="${device.id}" aria-label="Sıcaklığı Azalt"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
            <div class="climate-meter">
              <div class="climate-meter-fill" data-role="climate-fill" style="width:${pct}%"></div>
              <span class="climate-meter-text" data-role="climate-meter-text">${device.targetTemp}°C</span>
            </div>
            <button type="button" class="climate-step-btn" data-action="climate-temp" data-delta="1" data-space-id="${spaceId}" data-device-id="${device.id}" aria-label="Sıcaklığı Artır"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg></button>
          </div>
        </div>
      `;
    } else if (device.type === 'switch' || device.type === 'wol' || device.type === 'radar') {
      const largeText =
        device.type === 'wol'
          ? `${device.macAddress ? `WOL • ${device.macAddress} • ` : 'WOL • '}${device.on ? 'Çevrimiçi' : 'Uyandırmak için dokun'}`
          : device.type === 'radar'
            ? device.sensorMode === 'manual'
              ? device.on
                ? 'Manuel Mod • Sürekli Açık'
                : 'Manuel Mod • Kapalı'
              : `Otomatik Sensör • Açık Kalma ${device.holdTimeSec ?? 60} sn`
            : device.on
              ? 'Devrede • Kapatmak için dokun'
              : 'Beklemede • Açmak için dokun';
      controlsHTML = `
        <div class="slider-wrap">
          <div class="large-switch-bar">
            <span class="large-switch-dot"></span>
            <span data-role="large-switch-text">${largeText}</span>
          </div>
        </div>
      `;
    }
  }

  const pendingRingHTML = `
    <span class="card-pending-ring-btn" data-role="pending-ring" aria-label="İşlemi İptal Et" title="İptal etmek için dokun">
      ${getIcon('x')}
      <svg class="pending-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22.5"></circle>
      </svg>
    </span>
  `;

  const hasPowerBox = rightControl === 'power';
  const metricText = getDeviceMetricText(device);
  let rightSideHTML = '';
  if (hasPowerBox) {
    rightSideHTML = `
      <button
        type="button"
        class="card-power-btn"
        data-action="power-toggle"
        data-space-id="${spaceId}"
        data-device-id="${device.id}"
        title="Aç / Kapat"
        aria-label="${device.name} Aç / Kapat"
      >
        ${getIcon('power')}
      </button>
    `;
  } else if (metricText) {
    rightSideHTML = `<span class="device-metric" data-role="device-metric">${metricText}</span>`;
  }

  let subtitleHTML = `<span class="device-state-text" data-role="state-text">${getDeviceStateText(device)}</span>`;

  if (device.type === 'wol') {
    subtitleHTML = `
      <span class="wol-status-row">
        <span class="wol-led-dot" aria-hidden="true"></span>
        <span class="device-state-text" data-role="state-text">${getDeviceStateText(device)}</span>
        <span class="wol-badge">WOL</span>
      </span>
    `;
  } else if (device.type === 'radar') {
    const sensorMode = device.sensorMode === 'manual' ? 'manual' : 'auto';
    const isAuto = sensorMode === 'auto';
    subtitleHTML = `
      <button
        type="button"
        class="radar-mode-toggle ${isAuto ? 'is-auto' : ''}"
        data-action="radar-mode-toggle"
        data-space-id="${spaceId}"
        data-device-id="${device.id}"
        data-sensor-mode="${sensorMode}"
        aria-pressed="${isAuto ? 'true' : 'false'}"
        title="${isAuto ? 'Otomatik Sensör Modu (Manuele geçmek için dokun)' : 'Manuel Mod (Otomatiğe geçmek için dokun)'}"
      >
        <span class="radar-led-dot" aria-hidden="true"></span>
        <span class="radar-mode-label" data-role="radar-mode-label">${isAuto ? 'OTOMATİK' : 'MANUEL'}</span>
      </button>
    `;
  } else if (device.type === 'fan' && size === 'l') {
    const activeSpeed = device.on ? (device.speed ?? 0) : 0;
    subtitleHTML = `<div class="fan-steps">${[0, 1, 2, 3]
      .map(
        (spd) => `
      <button
        type="button"
        class="fan-step-btn ${activeSpeed === spd ? 'active' : ''}"
        data-action="fan-step"
        data-speed="${spd}"
        data-space-id="${spaceId}"
        data-device-id="${device.id}"
        title="${FAN_LABELS[spd]}"
        aria-label="Fan Kademe ${spd}"
      >${spd}</button>
    `
      )
      .join('')}</div>`;
  } else if (device.type === 'climate' && size !== 's') {
    subtitleHTML = `<div class="climate-modes">${CLIMATE_MODES.map(
      (m) => `
      <button
        type="button"
        class="climate-mode-btn ${device.mode === m.id ? 'active' : ''}"
        data-action="climate-mode"
        data-mode="${m.id}"
        data-space-id="${spaceId}"
        data-device-id="${device.id}"
        title="${m.label}"
        aria-label="${m.label}"
      >${getIcon(m.icon)}</button>
    `
    ).join('')}</div>`;
  }

  const showRightToggle = device.type !== 'switch' && device.type !== 'wol' && device.type !== 'radar';
  const isQueued = Boolean(bulkQueues.get(spaceId)?.queue?.includes(device.id));
  const radarAttr =
    device.type === 'radar'
      ? `data-sensor-mode="${device.sensorMode === 'manual' ? 'manual' : 'auto'}"`
      : '';

  return `
    <article
      class="device-card ${device.on ? 'is-on' : ''} ${isSurfaceSlider ? 'has-surface-slider' : ''} ${hasBottomBar ? 'has-bottom-bar' : ''} ${isQueued ? 'is-queued' : ''}"
      data-device-card="${device.id}"
      data-space-id="${spaceId}"
      data-type="${device.type}"
      data-size="${size}"
      data-right-control="${rightControl}"
      ${radarAttr}
    >
      ${isSurfaceSlider ? `<div class="card-surface-fill" data-role="card-surface-fill" data-pct="${fillPct}" style="--fill-scale:${(fillPct / 100).toFixed(4)}"></div>` : ''}
      <div class="card-edit-toolbar" data-edit-toolbar>
        <div class="edit-size-group" role="group" aria-label="Kart Boyutu">
          <button type="button" class="edit-pill-btn ${size === 's' ? 'active' : ''}" data-edit-size="s" title="Küçük (1x1)">S</button>
          <button type="button" class="edit-pill-btn ${size === 'm' ? 'active' : ''}" data-edit-size="m" title="Orta (2x1)">M</button>
          <button type="button" class="edit-pill-btn ${size === 'l' ? 'active' : ''}" data-edit-size="l" title="Büyük (2x2)">L</button>
        </div>
        ${
          showRightToggle
            ? `<button
                type="button"
                class="edit-pill-btn edit-style-btn ${rightControl === 'power' ? 'active' : ''}"
                data-edit-right="${rightControl === 'power' ? 'metric' : 'power'}"
                title="${rightControl === 'power' ? 'Sağ: Güç Butonu (% Göstergeye Geç)' : 'Sağ: % Gösterge (Güç Butonuna Geç)'}"
              >${rightControl === 'power' ? '⏻' : '%'}</button>`
            : ''
        }
        <span class="card-drag-handle" data-drag-handle title="Sürükle ve Sırala">
          ${getIcon('grip')}
        </span>
      </div>
      <div class="device-top">
        <div class="device-identity">
          <div class="device-icon" ${iconStyle}>
            ${getIcon(device.icon, iconClass)}
          </div>
          <div class="device-info">
            <span class="device-name">${device.name}</span>
            ${subtitleHTML}
          </div>
        </div>
        ${rightSideHTML}
        ${pendingRingHTML}
      </div>
      ${controlsHTML}
    </article>
  `;
}

/**
 * Yüzey slider'ı (dimmer, fan, slider) sürüklenirken kartın görsel durumunu anlık günceller
 */
function applySurfaceSliderPreview(card, type, pct) {
  const isOn = pct > 0;
  card.classList.toggle('is-on', isOn);

  const fillEl = card.querySelector('[data-role="card-surface-fill"]');
  if (fillEl) {
    fillEl.dataset.pct = String(pct);
    fillEl.style.setProperty('--fill-scale', (pct / 100).toFixed(4));
  }

  const metricEl = card.querySelector('[data-role="device-metric"]');
  if (metricEl) {
    metricEl.textContent = `%${pct}`;
  }

  const stateTextEl = card.querySelector('[data-role="state-text"]');
  if (stateTextEl) {
    if (type === 'dimmer') {
      stateTextEl.textContent = isOn ? `Parlaklık %${pct}` : 'Kapalı';
    } else if (type === 'slider') {
      stateTextEl.textContent = pct === 0 ? 'Tam Kapalı' : `%${pct} Açık`;
    } else if (type === 'fan') {
      stateTextEl.textContent = isOn ? `Hız: %${pct}` : 'Kapalı';
    }
  }

  if (type === 'fan') {
    const iconBox = card.querySelector('.device-icon');
    const svg = iconBox?.querySelector('svg');
    if (svg && iconBox) {
      if (isOn) {
        const duration = Math.max(0.35, 1.9 - (pct / 100) * 1.55);
        svg.classList.add('fan-spinning');
        iconBox.style.setProperty('--fan-duration', `${duration.toFixed(2)}s`);
      } else {
        svg.classList.remove('fan-spinning');
        iconBox.style.removeProperty('--fan-duration');
      }
    }
  }
}

/**
 * Tek bir cihaz kartını DOM'da sıfırdan çizmeden akıcı şekilde günceller
 */
function patchSingleDeviceCard(card, device) {
  // Kullanıcı şu an bu kartın yüzeyini parmağıyla/faresiyle sürüklüyorsa veya yeni bıraktıysa WebSocket yankısını ezme
  if (card.classList.contains('is-sliding')) return;
  const holdUntil = Number(card.dataset.slideHoldUntil || 0);
  if (holdUntil > Date.now()) return;

  card.classList.toggle('is-on', Boolean(device.on));

  const stateTextEl = card.querySelector('[data-role="state-text"]');
  if (stateTextEl) stateTextEl.textContent = getDeviceStateText(device);

  const metricEl = card.querySelector('[data-role="device-metric"]');
  if (metricEl) metricEl.textContent = getDeviceMetricText(device);

  const largeSwitchTextEl = card.querySelector('[data-role="large-switch-text"]');
  if (largeSwitchTextEl) {
    if (device.type === 'wol') {
      const macPrefix = device.macAddress ? `WOL • ${device.macAddress} • ` : 'WOL • ';
      largeSwitchTextEl.textContent = `${macPrefix}${device.on ? 'Çevrimiçi' : 'Uyandırmak için dokun'}`;
    } else if (device.type === 'radar') {
      largeSwitchTextEl.textContent =
        device.sensorMode === 'manual'
          ? device.on
            ? 'Manuel Mod • Sürekli Açık'
            : 'Manuel Mod • Kapalı'
          : `Otomatik Sensör • Açık Kalma ${device.holdTimeSec ?? 60} sn`;
    } else {
      largeSwitchTextEl.textContent = device.on
        ? 'Devrede • Kapatmak için dokun'
        : 'Beklemede • Açmak için dokun';
    }
  }

  const surfaceFillEl = card.querySelector('[data-role="card-surface-fill"]');
  if (surfaceFillEl) {
    let fillPct = 0;
    if (device.on) {
      fillPct = device.type === 'fan' ? (device.pwm ?? 0) : (device.value ?? 0);
    }
    surfaceFillEl.dataset.pct = String(fillPct);
    surfaceFillEl.style.setProperty('--fill-scale', (fillPct / 100).toFixed(4));
  }

  const sliderEl = card.querySelector('input[type="range"]');
  const touchSliderEl = card.querySelector('.touch-slider');
  if (sliderEl) {
    const val = device.on ? (device.type === 'fan' ? (device.pwm ?? 0) : (device.value ?? 0)) : 0;
    if (document.activeElement !== sliderEl) {
      sliderEl.value = val;
    }
    if (touchSliderEl) {
      touchSliderEl.style.setProperty('--slider-pct', `${val}%`);
      touchSliderEl.dataset.zero = String(val <= 0);
    }
  }

  if (device.type === 'fan') {
    const iconBox = card.querySelector('.device-icon');
    const svg = iconBox?.querySelector('svg');
    const dur = getFanDuration(device);
    if (svg && iconBox) {
      if (dur) {
        svg.classList.add('fan-spinning');
        iconBox.style.setProperty('--fan-duration', dur);
      } else {
        svg.classList.remove('fan-spinning');
        iconBox.style.removeProperty('--fan-duration');
      }
    }

    const activeSpeed = device.on ? (device.speed ?? 0) : 0;
    card.querySelectorAll('.fan-step-btn').forEach((btn) => {
      const idx = Number(btn.dataset.speed);
      btn.classList.toggle('active', activeSpeed === idx);
    });
  }

  if (device.type === 'climate') {
    const tempEl = card.querySelector('[data-role="climate-temp"]');
    const meterText = card.querySelector('[data-role="climate-meter-text"]');
    const fillEl = card.querySelector('[data-role="climate-fill"]');
    if (tempEl) tempEl.textContent = `${device.targetTemp}°C`;
    if (meterText) meterText.textContent = `${device.targetTemp}°C`;
    if (fillEl) {
      const min = device.min ?? 16;
      const max = device.max ?? 30;
      const pct = Math.round(((device.targetTemp - min) / (max - min)) * 100);
      fillEl.style.width = `${pct}%`;
    }
    card.querySelectorAll('[data-action="climate-mode"]').forEach((btn) => {
      btn.classList.toggle('active', device.mode === btn.dataset.mode);
    });
  }

  if (device.type === 'radar') {
    const sensorMode = device.sensorMode === 'manual' ? 'manual' : 'auto';
    const isAuto = sensorMode === 'auto';
    card.dataset.sensorMode = sensorMode;
    const toggleBtn = card.querySelector('[data-action="radar-mode-toggle"]');
    if (toggleBtn) {
      toggleBtn.dataset.sensorMode = sensorMode;
      toggleBtn.classList.toggle('is-auto', isAuto);
      toggleBtn.setAttribute('aria-pressed', isAuto ? 'true' : 'false');
      toggleBtn.title = isAuto
        ? 'Otomatik Sensör Modu (Manuele geçmek için dokun)'
        : 'Manuel Mod (Otomatiğe geçmek için dokun)';
      const lbl = toggleBtn.querySelector('[data-role="radar-mode-label"]');
      if (lbl) lbl.textContent = isAuto ? 'OTOMATİK' : 'MANUEL';
    }
  }
}

export function patchDeviceCard(deviceId, device) {
  const cards = document.querySelectorAll(`[data-device-card="${deviceId}"]`);
  cards.forEach((card) => patchSingleDeviceCard(card, device));
}

/**
 * Oda başlığı içindeki Tümünü Aç / Tümünü Kapat toplu kontrol butonları
 */
export function buildSpaceBulkActionsHTML(spaceId) {
  return `
    <span class="space-header-divider" aria-hidden="true"></span>
    <div class="space-bulk-actions" data-space-bulk-group="${spaceId}" role="group" aria-label="Oda toplu kontrol">
      ${buildBulkButtonsInnerHTML(spaceId)}
    </div>
  `;
}

/**
 * Yaşam Alanları veya ESP-NOW Topolojisi Görünümü
 */
export function renderDashboardContent(containerEl, snapshot, activeFilter) {
  if (activeFilter === 'topology') {
    containerEl.innerHTML = `
      <div class="topology-grid">
        ${snapshot.spaces
          .map((space) => {
            const isGw = space.node.role === 'gateway';
            const accent = isGw ? '#f59e0b' : space.theme?.accent || '#38bdf8';
            const glow = isGw ? 'rgba(245, 158, 11, 0.24)' : space.theme?.glow || 'rgba(56, 189, 248, 0.22)';
            return `
              <article class="node-card ${isGw ? 'is-gateway' : ''}" style="--space-accent:${accent};--space-accent-rgb:${hexToRgbTriplet(accent)};--space-glow:${glow}">
                <div class="node-card-head">
                  <div class="space-title-group">
                    <div class="space-icon-box">${getIcon(space.icon)}</div>
                    <div>
                      <h3>${space.name}</h3>
                      <p class="space-subtitle">${space.node.nodeId}</p>
                    </div>
                  </div>
                  <span class="node-role-badge">${isGw ? 'ANA MERKEZ' : 'MİNİ MERKEZ'}</span>
                </div>

                <div class="node-meta-list">
                  <div class="node-meta-row"><span>Protokol</span><code>${space.node.protocol}</code></div>
                  <div class="node-meta-row"><span>Cihaz Modeli</span><code>${isGw ? 'ESP32 WROOM 32D' : space.node.model || 'ESP32 C3 MINI'}</code></div>
                  <div class="node-meta-row"><span>MAC Adresi</span><code>${space.node.macAddress}</code></div>
                  <div class="node-meta-row"><span>Sinyal (RSSI)</span><code>${space.node.rssi} dBm</code></div>
                  <div class="node-meta-row"><span>Cihaz Sayısı</span><code>${space.devices.length} Bileşen</code></div>
                  <div class="node-meta-row"><span>Senkronizasyon</span><code>${snapshot.hubConnected ? 'Canlı ESP32' : 'Tasarım Modu'}</code></div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
    return;
  }

  if (activeFilter === 'scenes') {
    const scenes = Array.isArray(snapshot.scenes) ? snapshot.scenes : [];
    if (scenes.length === 0) {
      containerEl.innerHTML = `
        <div class="scenes-empty-card">
          ${getIcon('sparkle')}
          <p>Henüz kayıtlı hızlı senaryo yok. <strong>/admin → Hızlı Senaryolar</strong> üzerinden yeni senaryo ekleyebilirsiniz.</p>
        </div>
      `;
      return;
    }

    containerEl.innerHTML = `
      <div class="spaces-stack is-single-room">
        <section class="space-section" data-space-section="scenes">
          <div class="devices-grid">
            ${scenes
              .map((scene) => {
                const accent = scene.accent || '#38bdf8';
                const isActive = snapshot.activeScene === scene.id;
                const isPending = pendingScenes.has(scene.id);
                const count = Array.isArray(scene.actions) ? scene.actions.length : 0;
                const scopeShort =
                  scene.scope === 'close-others'
                    ? count > 0
                      ? `${count} Cihaz • Diğerleri Kapanır`
                      : 'Tümünü Kapat'
                    : `${count} Cihaz`;
                const subtitle = isActive ? 'Aktif Senaryo' : scopeShort;
                return `
                  <article
                    class="device-card ${isActive ? 'is-on' : ''} ${isPending ? 'is-pending is-pending-on' : ''}"
                    data-scene-card="${scene.id}"
                    data-scene-sub="${scopeShort}"
                    data-type="scene"
                    data-size="m"
                    data-right-control="power"
                    style="--space-accent:${accent};--space-accent-rgb:${hexToRgbTriplet(accent)};--card-accent:${accent};--card-accent-rgb:${hexToRgbTriplet(accent)}"
                    title="${scene.description || scene.name}"
                  >
                    <div class="device-top">
                      <div class="device-identity">
                        <div class="device-icon">
                          ${getIcon(scene.icon || 'sparkle')}
                        </div>
                        <div class="device-info">
                          <span class="device-name">${scene.name}</span>
                          <span class="device-state-text" data-role="scene-state-text">${subtitle}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        class="card-power-btn"
                        data-action="scene-trigger"
                        data-scene-id="${scene.id}"
                        title="${scene.name} Senaryosunu Uygula"
                        aria-label="${scene.name} Senaryosunu Uygula"
                      >
                        ${getIcon('power')}
                      </button>
                      <span class="card-pending-ring-btn" data-role="pending-ring" aria-label="İşlemi İptal Et" title="İptal etmek için dokun">
                        ${getIcon('x')}
                        <svg class="pending-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
                          <circle cx="24" cy="24" r="22.5"></circle>
                        </svg>
                      </span>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    `;
    return;
  }

  const visibleSpaces =
    activeFilter === 'all'
      ? snapshot.spaces
      : snapshot.spaces.filter((s) => s.id === activeFilter);

  const isSingleRoom = activeFilter !== 'all';

  containerEl.innerHTML = `
    <div class="spaces-stack ${isSingleRoom ? 'is-single-room' : ''}">
      ${visibleSpaces
        .map((space) => {
          const accent = space.theme?.accent || '#38bdf8';
          const glow = space.theme?.glow || 'rgba(56, 189, 248, 0.22)';
          const headerHTML = isSingleRoom
            ? ''
            : `
            <header class="space-header">
              <div class="space-title-group">
                <div class="space-icon-box">${getIcon(space.icon)}</div>
                <div>
                  <h3>${space.name}</h3>
                  <p class="space-subtitle">${space.subtitle}</p>
                </div>
              </div>

              <div class="space-telemetry">
                <span class="sensor-pill">${getIcon('thermometer')} <strong>${space.sensors.temperature.toFixed(1)}°C</strong></span>
                <span class="sensor-pill">${getIcon('humidity')} <strong>%${space.sensors.humidity}</strong></span>
                <span class="node-pill">${getIcon('wifi')} <span>${space.node.rssi} dBm</span></span>
                ${buildSpaceBulkActionsHTML(space.id)}
              </div>
            </header>
          `;
          const spaceWidgets = isSingleRoom ? getWidgetsForSpace(space) : [];
          const gridEntries = resolveSpaceGridEntries(space.id, space.devices, spaceWidgets);
          return `
          <section class="space-section" data-space-section="${space.id}" style="--space-accent:${accent};--space-accent-rgb:${hexToRgbTriplet(accent)};--space-glow:${glow}">
            ${headerHTML}
            <div class="devices-grid">
              ${gridEntries
                .map((entry) =>
                  entry.isWidget
                    ? buildWidgetCardHTML(space, entry.widgetMeta, entry.size)
                    : buildDeviceCardHTML(space.id, entry.device)
                )
                .join('')}
            </div>
          </section>
        `;
        })
        .join('')}
    </div>
  `;
}

/**
 * Etkileşim Olaylarını Bağla (Event Delegation — yüksek performans)
 */
export function bindDashboardEvents(containerEl, scenesEl, navEl) {
  navEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    store.setFilter(btn.dataset.filter);
  });

  scenesEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-scene-id]');
    if (!btn) return;
    openSceneExecModal(btn.dataset.sceneId);
  });

  document.getElementById('scene-exec-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'scene-exec-backdrop' && Date.now() - sceneModalOpenedAt > 250) {
      closeSceneExecModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const backdrop = document.getElementById('scene-exec-backdrop');
      if (backdrop && !backdrop.classList.contains('hidden')) {
        closeSceneExecModal();
      }
    }
  });

  let justDragged = false;

  // Kart üstüne basınca aç/kapa, Klima butonları & Düzenleme Modu Boyut/Stil Seçicileri
  containerEl.addEventListener('click', (e) => {
    if (justDragged) {
      e.preventDefault();
      return;
    }

    if (document.body.classList.contains('is-edit-mode')) {
      const sizeBtn = e.target.closest('[data-edit-size]');
      const rightBtn = e.target.closest('[data-edit-right]');
      if (!sizeBtn && !rightBtn) {
        e.preventDefault();
        return;
      }

      const card = e.target.closest('[data-device-card]');
      if (!card) return;
      const spaceId = card.dataset.spaceId;
      const deviceId = card.dataset.deviceCard;
      const nextSize = sizeBtn ? sizeBtn.dataset.editSize : card.dataset.size || 'm';
      const nextRight = rightBtn ? rightBtn.dataset.editRight : card.dataset.rightControl || 'metric';

      const space = store.snapshot?.spaces?.find((s) => s.id === spaceId);
      if (!space) return;

      if (card.dataset.type === 'widget') {
        const widgetMeta = getWidgetMeta(deviceId);
        if (!widgetMeta) return;
        card.outerHTML = buildWidgetCardHTML(space, widgetMeta, nextSize);
        return;
      }

      const baseDevice = space.devices?.find((d) => d.id === deviceId);
      if (!baseDevice) return;

      const previewDevice = {
        ...baseDevice,
        size: nextSize,
        rightControl: nextRight,
        sliderStyle: nextSize === 'l' ? 'bar' : 'surface',
      };
      card.outerHTML = buildDeviceCardHTML(spaceId, previewDevice);
      return;
    }

    const bulkBtn = e.target.closest('[data-space-toggle-all]');
    if (bulkBtn) {
      e.preventDefault();
      e.stopPropagation();
      const targetSpaceId = bulkBtn.dataset.spaceToggleAll;
      const targetOn = bulkBtn.dataset.targetOn === 'true';
      triggerSpaceBulkToggleWithSafety(targetSpaceId, targetOn);
      return;
    }

    const fanBtn = e.target.closest('[data-action="fan-step"]');
    if (fanBtn) {
      store.sendDeviceUpdate(fanBtn.dataset.spaceId, fanBtn.dataset.deviceId, {
        speed: Number(fanBtn.dataset.speed),
      });
      return;
    }

    const climateModeBtn = e.target.closest('[data-action="climate-mode"]');
    if (climateModeBtn) {
      store.sendDeviceUpdate(climateModeBtn.dataset.spaceId, climateModeBtn.dataset.deviceId, {
        mode: climateModeBtn.dataset.mode,
      });
      return;
    }

    const climateTempBtn = e.target.closest('[data-action="climate-temp"]');
    if (climateTempBtn) {
      const card = climateTempBtn.closest('[data-device-card]');
      const currentText = card?.querySelector('[data-role="device-metric"]')?.textContent || '22';
      const currentTemp = parseInt(currentText, 10) || 22;
      const delta = Number(climateTempBtn.dataset.delta);
      store.sendDeviceUpdate(climateTempBtn.dataset.spaceId, climateTempBtn.dataset.deviceId, {
        targetTemp: currentTemp + delta,
      });
      return;
    }

    const radarModeBtn = e.target.closest('[data-action="radar-mode-toggle"]');
    if (radarModeBtn) {
      e.preventDefault();
      e.stopPropagation();
      const nextMode = radarModeBtn.dataset.sensorMode === 'auto' ? 'manual' : 'auto';
      store.sendDeviceUpdate(radarModeBtn.dataset.spaceId, radarModeBtn.dataset.deviceId, {
        sensorMode: nextMode,
      });
      return;
    }

    const radarPresetBtn = e.target.closest('[data-action="radar-preset"]');
    if (radarPresetBtn) {
      e.preventDefault();
      e.stopPropagation();
      const preset = radarPresetBtn.dataset.preset;
      const patch =
        preset === 'auto'
          ? { sensorMode: 'auto' }
          : preset === 'manual-on'
            ? { sensorMode: 'manual', on: true }
            : { sensorMode: 'manual', on: false };
      store.sendDeviceUpdate(radarPresetBtn.dataset.spaceId, radarPresetBtn.dataset.deviceId, patch);
      return;
    }

    if (
      e.target.closest(
        '.touch-slider, .fan-steps, .climate-modes, .climate-bar, .radar-mode-toggle, [data-drag-handle]'
      )
    ) {
      return;
    }

    const sceneCard = e.target.closest('[data-scene-card]');
    if (sceneCard) {
      openSceneExecModal(sceneCard.dataset.sceneCard);
      return;
    }

    const card = e.target.closest('[data-device-card]');
    if (!card) return;
    if (card.dataset.type === 'widget') {
      if (card.dataset.widget === 'clock') {
        handleClockWidgetClick(e, card);
      }
      return;
    }

    const isCurrentlyOn = card.classList.contains('is-on');
    triggerDeviceToggleWithSafety(card.dataset.spaceId, card.dataset.deviceCard, !isCurrentlyOn);
  });

  // Alt bar tipi (.touch-slider / sliderStyle: 'bar') kartlar için anlık sürükleme + 60ms throttle
  containerEl.addEventListener('input', (e) => {
    const target = e.target;
    const action = target.dataset.action;
    if (action !== 'slider' && action !== 'fan-pwm') return;

    const card = target.closest('[data-device-card]');
    // Seviye ayarlama yalnızca cihaz açıkken aktif olur; kapalıyken sürüklenerek açılamaz
    if (!card || !card.classList.contains('is-on') || card.classList.contains('is-pending')) {
      target.value = '0';
      return;
    }

    const val = Number(target.value);
    const touchSlider = target.closest('.touch-slider');
    if (touchSlider) {
      touchSlider.style.setProperty('--slider-pct', `${val}%`);
      touchSlider.dataset.zero = String(val <= 0);
    }
    card.classList.toggle('is-on', val > 0);
    const metricEl = card?.querySelector('[data-role="device-metric"]');
    if (metricEl) metricEl.textContent = `%${val}`;

    if (action === 'fan-pwm' && card) {
      const liveSpeed = val === 0 ? 0 : val <= 35 ? 1 : val <= 70 ? 2 : 3;
      card.querySelectorAll('.fan-step-btn').forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.speed) === liveSpeed);
      });
    }

    const patch = action === 'fan-pwm' ? { pwm: val } : { value: val };
    store.sendDeviceUpdate(target.dataset.spaceId, target.dataset.deviceId, patch, 60);
  });

  // --- 1) Normal Mod: Tam Yüzey Arka Plan Slider (dimmer, fan, slider) ---
  // --- 2) Düzenleme Modu (body.is-edit-mode): Kart Sürükle-Bırak Sıralama ---
  let slideState = null;
  let dragState = null;

  function getCardCurrentPct(card) {
    if (!card.classList.contains('is-on')) return 0;
    const fillEl = card.querySelector('[data-role="card-surface-fill"]');
    const parsed = parseFloat(fillEl?.dataset.pct);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(100, Math.round(parsed))) : 0;
  }

  function finishSurfaceSlide() {
    if (!slideState) return;
    if (slideState.rafId) {
      cancelAnimationFrame(slideState.rafId);
      slideState.rafId = 0;
    }
    if (slideState.active) {
      applySurfaceSliderPreview(slideState.card, slideState.type, slideState.currentPct);
      slideState.card.classList.remove('is-sliding');
      slideState.card.dataset.slideHoldUntil = String(Date.now() + 350);
      const patch =
        slideState.type === 'fan' ? { pwm: slideState.currentPct } : { value: slideState.currentPct };
      store.sendDeviceUpdate(slideState.spaceId, slideState.deviceId, patch, 0);

      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 120);
    }
    slideState = null;
  }

  function cleanupDrag() {
    if (!dragState) return;
    if (dragState.active) {
      dragState.card.classList.remove('is-dragging');
      dragState.ghost?.remove();
      document.body.classList.remove('is-reordering');

      justDragged = true;
      setTimeout(() => {
        justDragged = false;
      }, 120);
    }
    dragState = null;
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

  containerEl.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;

    const card = e.target.closest('[data-device-card]');
    const grid = card?.closest('.devices-grid');
    if (!card || !grid) return;

    const isEditMode = document.body.classList.contains('is-edit-mode');

    if (isEditMode) {
      // Boyut (S/M/L) veya sağ stil (%/⏻) butonlarına basıldıysa sürükleme başlatma, click çalışsın
      if (e.target.closest('[data-edit-size], [data-edit-right]')) {
        return;
      }
      // Düzenleme modunda kartın herhangi bir yerinden veya tutamaçtan sürüklenebilir
      e.preventDefault();
      const state = {
        card,
        grid,
        spaceId: card.dataset.spaceId,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: 0,
        offsetY: 0,
        active: false,
        ghost: null,
      };
      startDrag(state, e.clientX, e.clientY);
      dragState = state;
      return;
    }

    // Normal modda yalnızca AÇIK durumdaki yüzey slider'ı olan kartlarda (dimmer, fan, slider) yatay kaydırmayı dinle
    // Kapalıyken sürüklenerek açılamaz; seviye ayarı sadece cihaz açıldıktan sonra aktiftir.
    if (!card.classList.contains('has-surface-slider')) return;
    if (!card.classList.contains('is-on') || card.classList.contains('is-pending')) return;
    if (e.target.closest('button, input, .climate-modes, .climate-bar')) return;

    slideState = {
      card,
      rect: null,
      spaceId: card.dataset.spaceId,
      deviceId: card.dataset.deviceCard,
      type: card.dataset.type,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      dragOriginX: e.clientX,
      startPct: 0,
      currentPct: -1,
      active: false,
    };
  });

  containerEl.addEventListener('contextmenu', (e) => {
    if (dragState?.active || slideState?.active || document.body.classList.contains('is-edit-mode')) {
      e.preventDefault();
    }
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      // 1) Yüzey Slider Sürükleme (Normal Mod — Basılan Noktaya Atlamadan Göreli Sürükleme)
      if (slideState && e.pointerId === slideState.pointerId) {
        const dx = e.clientX - slideState.startX;
        const dy = e.clientY - slideState.startY;
        const minSlideDx = slideState.pointerType === 'touch' ? 14 : 5;

        if (!slideState.active) {
          // Dikey kaydırma baskınsa sayfa scroll'una izin ver (CSS touch-action: pan-y)
          if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            slideState = null;
            return;
          }
          if (Math.abs(dx) > minSlideDx && Math.abs(dx) > Math.abs(dy) * 1.25) {
            cancelPendingToggle(slideState.deviceId);
            slideState.active = true;
            slideState.rect = slideState.card.getBoundingClientRect();
            slideState.startPct = getCardCurrentPct(slideState.card);
            slideState.currentPct = slideState.startPct;
            slideState.dragOriginX = e.clientX;
            slideState.card.classList.add('is-sliding');
            slideState.card.setPointerCapture?.(e.pointerId);
          } else {
            return;
          }
        }

        const width = Math.max(1, slideState.rect?.width || 1);
        const deltaPct = ((e.clientX - slideState.dragOriginX) / width) * 100;
        const rawPct = slideState.startPct + deltaPct;

        // %0 veya %100 sınırına ulaşıldığında geri dönüşte ölü bölge olmaması için referansı sınıra sabitle
        if (rawPct <= 0) {
          slideState.startPct = 0;
          slideState.dragOriginX = e.clientX;
        } else if (rawPct >= 100) {
          slideState.startPct = 100;
          slideState.dragOriginX = e.clientX;
        }

        const pct = Math.max(0, Math.min(100, Math.round(rawPct)));
        if (pct === slideState.currentPct) return;
        slideState.currentPct = pct;

        if (!slideState.rafId) {
          const activeSlide = slideState;
          activeSlide.rafId = requestAnimationFrame(() => {
            activeSlide.rafId = 0;
            if (!activeSlide.card) return;
            applySurfaceSliderPreview(activeSlide.card, activeSlide.type, activeSlide.currentPct);
          });
        }

        const patch = slideState.type === 'fan' ? { pwm: pct } : { value: pct };
        store.sendDeviceUpdate(slideState.spaceId, slideState.deviceId, patch, 55);
        return;
      }

      // 2) Kart Sıralama Sürükleme (Düzenleme Modu)
      if (!dragState || e.pointerId !== dragState.pointerId) return;

      if (dragState.ghost) {
        const x = e.clientX - dragState.offsetX;
        const y = e.clientY - dragState.offsetY;
        dragState.ghost.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      // Altındaki hedef kartı bul ve canlı olarak grid içinde yer değiştir
      const elUnder = document.elementFromPoint(e.clientX, e.clientY);
      const targetCard = elUnder?.closest('[data-device-card]');
      if (
        targetCard &&
        targetCard !== dragState.card &&
        targetCard.closest('.devices-grid') === dragState.grid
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
    if (slideState && e.pointerId === slideState.pointerId) {
      finishSurfaceSlide();
    }
    if (dragState && e.pointerId === dragState.pointerId) {
      cleanupDrag();
    }
  });

  window.addEventListener('pointercancel', () => {
    finishSurfaceSlide();
    cleanupDrag();
  });
}
