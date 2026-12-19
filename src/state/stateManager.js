import { EventEmitter } from 'node:events';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPACES_CONFIG, SCENES_CONFIG } from '../../config/spaces.config.js';
import { getBoardProfile } from '../services/esp32Manager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LAYOUT_FILE_PATH = path.join(__dirname, '../../data/layout.json');
const ADMIN_CONFIG_PATH = path.join(__dirname, '../../data/admin-config.json');

const ALLOWED_DEVICE_TYPES = ['switch', 'dimmer', 'fan', 'slider', 'climate', 'wol', 'radar'];
const ALLOWED_SIZES = ['s', 'm', 'l'];
const ALLOWED_RIGHT_CONTROLS = ['power', 'metric'];
const ALLOWED_SENSOR_MODES = ['auto', 'manual'];
const ALLOWED_CLIMATE_MODES = ['cool', 'heat', 'dry', 'auto'];
const ALLOWED_SCENE_SCOPES = ['selected-only', 'close-others'];
const ALLOWED_WIDGET_IDS = ['widget-clock', 'widget-climate-gauge', 'widget-weather'];
const DEFAULT_MASTER_WIDGETS = ['widget-clock', 'widget-climate-gauge', 'widget-weather'];
const ALLOWED_HW_DRIVERS = ['gpio', 'pcf8574', 'mcp23017'];
const ALLOWED_BOOT_STATES = ['off', 'on', 'last'];
const ALLOWED_SWITCH_MODES = ['toggle', 'momentary'];
const ALLOWED_SENSOR_KINDS = ['sht31', 'dht22', 'mq2', 'acs712', 'radar_presence'];
const ALLOWED_SENSOR_DRIVERS = ['gpio', 'i2c', 'ads1115'];
const ALLOWED_CLOCK_SOURCES = ['server', 'browser'];
const ALLOWED_HOUR_FORMATS = ['24', '12'];
const ALLOWED_CAMERA_LENS_MODES = ['dual', 'single'];
const ALLOWED_CAMERA_STREAM_MODES = ['tas-tech-dual', 'custom-rtsp', 'placeholder'];
const ALLOWED_DECK_KINDS = ['app', 'media', 'shortcut', 'iot', 'folder', 'macro', 'widget'];
const ALLOWED_DECK_ACTION_TYPES = [
  'launch_app',
  'open_folder',
  'open_url',
  'media_key',
  'hotkey',
  'system_control',
  'lock_screen',
  'multi_launch',
  'folder',
  'iot_scene',
  'iot_device',
  'iot_space',
  'text_snippet',
  'macro',
  'clock',
];
const ALLOWED_MACRO_STEP_TYPES = [
  'launch_app',
  'open_folder',
  'open_url',
  'media_key',
  'hotkey',
  'system_control',
  'lock_screen',
  'text_snippet',
  'delay',
  'iot_scene',
  'iot_device',
  'iot_space',
];
const ALLOWED_IOT_ACTIONS = ['toggle', 'on', 'off'];
const ALLOWED_MEDIA_KEYS = ['play_pause', 'next', 'prev', 'vol_up', 'vol_down', 'mute'];
const ALLOWED_SYSTEM_CONTROLS = [
  'lock_screen',
  'display_off',
  'sleep',
  'restart',
  'shutdown',
  'sign_out',
  'screenshot',
  'print_screen',
  'show_desktop',
];
const DESTRUCTIVE_SYSTEM_CONTROLS = ['shutdown', 'restart', 'sign_out'];
const ALLOWED_WINDOW_STYLES = ['normal', 'maximized', 'minimized'];

function sanitizeCustomIconPath(raw) {
  if (typeof raw !== 'string') return '';
  const s = raw.trim();
  if (/^\/deck-icons\/[a-zA-Z0-9_-]{4,64}\.(png|jpg|jpeg|webp)$/i.test(s)) {
    return s;
  }
  return '';
}

const DECK_ACTION_KIND_LABELS = {
  launch_app: 'Uyg',
  open_folder: 'Klasör',
  open_url: 'Web',
  media_key: 'Medya',
  hotkey: 'Kısayol',
  system_control: 'Sistem',
  lock_screen: 'Sistem',
  multi_launch: 'Makro',
  folder: 'Klasör',
  iot_scene: 'Senaryo',
  iot_device: 'IoT',
  iot_space: 'Oda',
  text_snippet: 'Metin',
  macro: 'Makro',
  clock: 'Saat',
};

function generateAgentToken() {
  return crypto.randomBytes(24).toString('hex');
}

const DEFAULT_DECK_PCS_CONFIG = [
  {
    id: 'pc-work',
    name: 'Çalışma PC',
    icon: 'monitor',
    accent: '#a78bfa',
    keys: [
      { id: 'k-playpause', title: 'Oynat / Duraklat', sub: 'Medya Kontrol', kind: 'media', actionType: 'media_key', target: 'play_pause', icon: 'play', accent: '#22c55e' },
      { id: 'k-vol-down', title: 'Ses Kıs', sub: 'Sistem Sesi -', kind: 'media', actionType: 'media_key', target: 'vol_down', icon: 'volumeDown', accent: '#14b8a6' },
      { id: 'k-vol-up', title: 'Ses Aç', sub: 'Sistem Sesi +', kind: 'media', actionType: 'media_key', target: 'vol_up', icon: 'volumeUp', accent: '#14b8a6' },
      { id: 'k-mute', title: 'Sessize Al', sub: 'Sesi Kapat / Aç', kind: 'media', actionType: 'media_key', target: 'mute', icon: 'volumeMute', accent: '#fb7185' },
      { id: 'k-projects', title: 'Projeler', sub: 'C:\\xampp\\htdocs', kind: 'shortcut', actionType: 'open_folder', target: 'C:\\xampp\\htdocs', icon: 'folder', accent: '#f59e0b' },
      { id: 'k-lock', title: 'Ekranı Kilitle', sub: 'Win + L Güvenlik', kind: 'shortcut', actionType: 'lock_screen', target: '', icon: 'lock', accent: '#f97316' },
    ],
  },
  {
    id: 'pc-laser',
    name: 'Atölye Lazer PC',
    icon: 'laptop',
    accent: '#fb923c',
    keys: [
      { id: 'kl-music', title: 'Oynat / Duraklat', sub: 'Atölye Medya', kind: 'media', actionType: 'media_key', target: 'play_pause', icon: 'speaker', accent: '#22c55e' },
      { id: 'kl-lock', title: 'Ekranı Kilitle', sub: 'Oturum Kilidi', kind: 'shortcut', actionType: 'lock_screen', target: '', icon: 'lock', accent: '#fb7185' },
    ],
  },
];

function sanitizeDeckTarget(actionType, rawTarget) {
  if (actionType === 'text_snippet') {
    return String(rawTarget ?? '').replace(/\0/g, '').slice(0, 1500);
  }
  const s = String(rawTarget ?? '').trim().slice(0, 420);
  if (
    actionType === 'lock_screen' ||
    actionType === 'multi_launch' ||
    actionType === 'folder' ||
    actionType === 'macro' ||
    actionType === 'iot_device' ||
    actionType === 'iot_space' ||
    actionType === 'delay' ||
    actionType === 'clock'
  ) {
    return '';
  }
  if (actionType === 'iot_scene') {
    return s.replace(/[\r\n\0]/g, '').slice(0, 64);
  }
  if (actionType === 'media_key') {
    return ALLOWED_MEDIA_KEYS.includes(s) ? s : 'play_pause';
  }
  if (actionType === 'system_control') {
    return ALLOWED_SYSTEM_CONTROLS.includes(s) ? s : 'lock_screen';
  }
  if (actionType === 'hotkey') {
    return s.replace(/[\r\n\0]/g, '').slice(0, 200);
  }
  if (actionType === 'open_url') {
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    return `https://${s}`;
  }
  // launch_app / open_folder: kontrol karakterlerini temizle
  return s.replace(/[\r\n\0]/g, '');
}

function sanitizeDeckMacroSteps(rawSteps) {
  if (!Array.isArray(rawSteps)) return [];
  const clean = [];
  for (let i = 0; i < Math.min(rawSteps.length, 20); i++) {
    const st = rawSteps[i];
    if (!st || typeof st !== 'object') continue;
    const type = ALLOWED_MACRO_STEP_TYPES.includes(st.type) ? st.type : null;
    if (!type) continue;
    const id =
      typeof st.id === 'string' && st.id.trim()
        ? st.id.trim().slice(0, 48)
        : `ms-${Date.now().toString(36)}-${i}`;
    const step = {
      id,
      type,
      target: sanitizeDeckTarget(type, st.target),
      windowStyle: ALLOWED_WINDOW_STYLES.includes(st.windowStyle) ? st.windowStyle : 'normal',
      delayMs:
        type === 'delay'
          ? Math.max(100, Math.min(30000, Math.round(Number(st.delayMs) || 1000)))
          : 0,
      iotSpaceId:
        type === 'iot_device' || type === 'iot_space'
          ? String(st.iotSpaceId || '').trim().slice(0, 48)
          : '',
      iotDeviceId:
        type === 'iot_device' ? String(st.iotDeviceId || '').trim().slice(0, 64) : '',
      iotSceneId:
        type === 'iot_scene'
          ? String(st.iotSceneId || st.target || '').trim().slice(0, 64)
          : '',
      iotAction:
        type === 'iot_device' || type === 'iot_space'
          ? ALLOWED_IOT_ACTIONS.includes(st.iotAction)
            ? st.iotAction
            : 'toggle'
          : 'toggle',
    };
    if (type === 'iot_scene' && !step.target && step.iotSceneId) {
      step.target = step.iotSceneId;
    }
    clean.push(step);
  }
  return clean;
}

function normalizeDeckKey(raw, idx = 0, { allowFolder = true } = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, 48);
  if (!title) return null;

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : `dk-${Date.now().toString(36)}-${idx}`;

  let actionType = ALLOWED_DECK_ACTION_TYPES.includes(raw.actionType)
    ? raw.actionType
    : 'launch_app';
  if (!allowFolder && actionType === 'folder') {
    actionType = 'launch_app';
  }

  const defaultKind =
    actionType === 'media_key'
      ? 'media'
      : actionType === 'launch_app'
        ? 'app'
        : actionType === 'folder'
          ? 'folder'
          : actionType === 'clock'
            ? 'widget'
            : actionType === 'macro' || actionType === 'multi_launch'
              ? 'macro'
              : actionType.startsWith('iot_')
                ? 'iot'
                : 'shortcut';
  const kind = ALLOWED_DECK_KINDS.includes(raw.kind) ? raw.kind : defaultKind;

  const accent =
    typeof raw.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.accent.trim())
      ? raw.accent.trim()
      : '#a78bfa';

  const icon =
    typeof raw.icon === 'string' && /^[a-zA-Z0-9_-]{1,32}$/.test(raw.icon.trim())
      ? raw.icon.trim()
      : actionType === 'folder'
        ? 'folder'
        : actionType === 'clock'
          ? 'clock'
          : 'zap';

  const rawColSpan = Number(raw.colSpan);
  const colSpan =
    rawColSpan === 2 || rawColSpan === 1
      ? rawColSpan
      : actionType === 'clock'
        ? 2
        : 1;

  const target = sanitizeDeckTarget(actionType, raw.target);
  const windowStyle = ALLOWED_WINDOW_STYLES.includes(raw.windowStyle) ? raw.windowStyle : 'normal';
  const customIcon = sanitizeCustomIconPath(raw.customIcon);
  const displayMode = raw.displayMode === 'text' ? 'text' : 'icon';
  const iconText = String(raw.iconText || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join('\n')
    .slice(0, 180);
  const multiTargets =
    actionType === 'multi_launch' && Array.isArray(raw.multiTargets)
      ? [...new Set(raw.multiTargets.map((x) => String(x || '').trim()).filter(Boolean))].slice(0, 10)
      : [];

  const iotSpaceId =
    actionType === 'iot_device' || actionType === 'iot_space'
      ? String(raw.iotSpaceId || '').trim().slice(0, 48)
      : '';
  const iotDeviceId =
    actionType === 'iot_device' ? String(raw.iotDeviceId || '').trim().slice(0, 64) : '';
  const iotAction =
    actionType === 'iot_device' || actionType === 'iot_space'
      ? ALLOWED_IOT_ACTIONS.includes(raw.iotAction)
        ? raw.iotAction
        : 'toggle'
      : 'toggle';

  const autoReturn = actionType === 'folder' ? Boolean(raw.autoReturn) : false;
  const children =
    actionType === 'folder' && Array.isArray(raw.children)
      ? raw.children
          .map((c, cIdx) => normalizeDeckKey(c, cIdx, { allowFolder: false }))
          .filter(Boolean)
          .slice(0, 48)
      : [];
  const macroSteps = actionType === 'macro' ? sanitizeDeckMacroSteps(raw.macroSteps) : [];
  const isDestructiveDefault =
    (actionType === 'system_control' && DESTRUCTIVE_SYSTEM_CONTROLS.includes(target)) ||
    (actionType === 'macro' &&
      macroSteps.some(
        (st) => st.type === 'system_control' && DESTRUCTIVE_SYSTEM_CONTROLS.includes(st.target)
      ));
  const confirmRequired =
    actionType === 'folder' || actionType === 'clock'
      ? false
      : typeof raw.confirmRequired === 'boolean'
        ? raw.confirmRequired
        : isDestructiveDefault;

  const base = {
    id,
    title,
    sub: String(raw.sub || '').trim().slice(0, 64),
    kind,
    kindLabel: DECK_ACTION_KIND_LABELS[actionType] || 'Tuş',
    actionType,
    target,
    windowStyle,
    customIcon,
    displayMode,
    iconText,
    multiTargets,
    colSpan,
    confirmRequired,
    icon,
    accent,
  };

  if (actionType === 'folder') {
    base.autoReturn = autoReturn;
    base.children = children;
  }
  if (actionType === 'iot_device' || actionType === 'iot_space') {
    base.iotSpaceId = iotSpaceId;
    if (actionType === 'iot_device') base.iotDeviceId = iotDeviceId;
    base.iotAction = iotAction;
  }
  if (actionType === 'macro') {
    base.macroSteps = macroSteps;
  }

  return base;
}

function normalizeDeckPc(raw, idx = 0, existing = null) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 48);
  if (!name) return null;

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : `pc-${Date.now().toString(36)}-${idx}`;

  const accent =
    typeof raw.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.accent.trim())
      ? raw.accent.trim()
      : '#a78bfa';

  const icon =
    typeof raw.icon === 'string' && /^[a-zA-Z0-9_-]{1,32}$/.test(raw.icon.trim())
      ? raw.icon.trim()
      : 'monitor';

  let agentToken = existing?.agentToken || '';
  if (typeof raw.agentToken === 'string' && raw.agentToken.trim().length >= 16) {
    agentToken = raw.agentToken.trim().slice(0, 128);
  }
  if (!agentToken) {
    agentToken = generateAgentToken();
  }

  const rawKeys = Array.isArray(raw.keys) ? raw.keys : existing?.keys || [];
  const keys = rawKeys.map((k, kIdx) => normalizeDeckKey(k, kIdx)).filter(Boolean);

  return {
    id,
    name,
    icon,
    accent,
    agentToken,
    keys,
  };
}

function isMacroStepIot(stepType) {
  return stepType === 'iot_scene' || stepType === 'iot_device' || stepType === 'iot_space';
}

function isMacroStepPc(stepType) {
  return stepType !== 'delay' && !isMacroStepIot(stepType);
}

function serializeDeckKeyForClient(k, openSet, focusedId, notifyMap = {}) {
  const macroSteps = Array.isArray(k.macroSteps) ? k.macroSteps : [];
  const hasDestructiveMacro =
    k.actionType === 'macro' &&
    macroSteps.some(
      (st) => st.type === 'system_control' && DESTRUCTIVE_SYSTEM_CONTROLS.includes(st.target)
    );
  const out = {
    id: k.id,
    title: k.title,
    sub: k.sub,
    kind: k.kind,
    kindLabel: k.kindLabel,
    actionType: k.actionType,
    windowStyle: k.windowStyle || 'normal',
    customIcon: k.customIcon || '',
    displayMode: k.displayMode === 'text' ? 'text' : 'icon',
    iconText: k.iconText || '',
    colSpan: Number(k.colSpan) === 2 ? 2 : 1,
    icon: k.icon,
    accent: k.accent,
    confirmRequired:
      k.actionType === 'folder' || k.actionType === 'clock'
        ? false
        : typeof k.confirmRequired === 'boolean'
          ? k.confirmRequired
          : (k.actionType === 'system_control' && DESTRUCTIVE_SYSTEM_CONTROLS.includes(k.target)) ||
            hasDestructiveMacro,
    repeatable:
      k.actionType === 'media_key' && (k.target === 'vol_up' || k.target === 'vol_down'),
    running: openSet.has(k.id),
    focused: focusedId === k.id,
    notifyCount: Math.max(0, Math.min(999, Math.floor(Number(notifyMap?.[k.id]) || 0))),
  };

  if (k.actionType === 'media_key' || k.actionType === 'iot_scene') {
    out.target = k.target || '';
  }
  if (k.actionType === 'iot_device' || k.actionType === 'iot_space') {
    out.iotSpaceId = k.iotSpaceId || '';
    if (k.actionType === 'iot_device') out.iotDeviceId = k.iotDeviceId || '';
    out.iotAction = k.iotAction || 'toggle';
  }
  if (k.actionType === 'macro') {
    out.macroStepCount = macroSteps.length;
    out.hasIotSteps = macroSteps.some((st) => isMacroStepIot(st.type));
    out.hasPcSteps = macroSteps.some((st) => isMacroStepPc(st.type));
  }
  if (k.actionType === 'folder') {
    out.autoReturn = Boolean(k.autoReturn);
    out.children = Array.isArray(k.children)
      ? k.children.map((c) => serializeDeckKeyForClient(c, openSet, focusedId, notifyMap))
      : [];
    const childNotifSum = out.children.reduce((acc, c) => acc + (Number(c.notifyCount) || 0), 0);
    out.notifyCount = Math.min(999, childNotifSum);
  }

  return out;
}

function serializeDeckPcForClient(pc, runtimeInfo = null) {
  const isOnline = Boolean(runtimeInfo?.online);
  const openSet = new Set(isOnline && Array.isArray(runtimeInfo?.openKeys) ? runtimeInfo.openKeys : []);
  const focusedId = isOnline && typeof runtimeInfo?.focusedKeyId === 'string' ? runtimeInfo.focusedKeyId : '';
  const notifyMap =
    isOnline && runtimeInfo?.notifications && typeof runtimeInfo.notifications === 'object'
      ? runtimeInfo.notifications
      : {};
  return {
    id: pc.id,
    name: pc.name,
    icon: pc.icon,
    accent: pc.accent,
    online: isOnline,
    hostname: runtimeInfo?.hostname || '',
    keys: pc.keys.map((k) => serializeDeckKeyForClient(k, openSet, focusedId, notifyMap)),
  };
}

function serializeDeckPcForAdmin(pc, runtimeInfo = null) {
  return {
    id: pc.id,
    name: pc.name,
    icon: pc.icon,
    accent: pc.accent,
    agentToken: pc.agentToken,
    online: Boolean(runtimeInfo?.online),
    hostname: runtimeInfo?.hostname || '',
    connectedAt: runtimeInfo?.connectedAt || null,
    discoveredAppsCount: Array.isArray(runtimeInfo?.discoveredApps) ? runtimeInfo.discoveredApps.length : 0,
    keys: pc.keys.map((k) => ({ ...k })),
  };
}

const DEFAULT_CAMERAS_CONFIG = [
  {
    id: 'cam-1',
    name: 'Kamera 01 • Ön Giriş',
    location: 'Ön Cephe & Giriş Kapısı',
    enabled: true,
    streamMode: 'tas-tech-dual',
    accent: '#fb7185',
    ip: '192.168.1.100',
    port: 554,
    username: '',
    password: '',
    rssi: '-52 dBm',
    lensMode: 'dual',
    capabilities: { ptz: true, audio: true, nightVision: true, motion: true },
    lenses: [
      { id: 'cam-1-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1280×720', streamUrl: '' },
      { id: 'cam-1-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1280×720', streamUrl: '' },
    ],
  },
  {
    id: 'cam-2',
    name: 'Kamera 02 • Atölye Ana Hat',
    location: 'Ana Üretim Koridoru',
    enabled: true,
    streamMode: 'placeholder',
    accent: '#38bdf8',
    ip: '192.168.1.101',
    port: 554,
    username: '',
    password: '',
    rssi: '-56 dBm',
    lensMode: 'dual',
    capabilities: { ptz: true, audio: true, nightVision: true, motion: true },
    lenses: [
      { id: 'cam-2-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1280×720', streamUrl: '' },
      { id: 'cam-2-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1280×720', streamUrl: '' },
    ],
  },
  {
    id: 'cam-3',
    name: 'Kamera 03 • Lazer & Montaj',
    location: 'Lazer Kesim & Montaj Bölümü',
    enabled: true,
    streamMode: 'placeholder',
    accent: '#fb923c',
    ip: '192.168.1.102',
    port: 554,
    username: '',
    password: '',
    rssi: '-60 dBm',
    lensMode: 'dual',
    capabilities: { ptz: true, audio: false, nightVision: true, motion: true },
    lenses: [
      { id: 'cam-3-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1280×720', streamUrl: '' },
      { id: 'cam-3-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1280×720', streamUrl: '' },
    ],
  },
  {
    id: 'cam-4',
    name: 'Kamera 04 • Arka Çevre',
    location: 'Arka Bahçe & Yükleme Alanı',
    enabled: true,
    streamMode: 'placeholder',
    accent: '#34d399',
    ip: '192.168.1.103',
    port: 554,
    username: '',
    password: '',
    rssi: '-64 dBm',
    lensMode: 'dual',
    capabilities: { ptz: true, audio: true, nightVision: true, motion: true },
    lenses: [
      { id: 'cam-4-fixed', label: 'Sabit Lens', role: 'fixed', channel: 'Kanal 1 • 2.8mm', res: '1280×720', streamUrl: '' },
      { id: 'cam-4-ptz', label: 'PTZ Lens', role: 'ptz', channel: 'Kanal 2 • 360°', res: '1280×720', streamUrl: '' },
    ],
  },
];

function sanitizeCameraHost(raw) {
  const s = String(raw || '').trim().slice(0, 120);
  if (!s) return '';
  return s.replace(/[^\w.:-]/g, '');
}

function sanitizeCameraPort(raw) {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 1 || n > 65535) return 554;
  return n;
}

function sanitizeCameraLens(raw, camId, role, fallbackLabel, fallbackChannel) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    id: typeof src.id === 'string' && src.id.trim() ? src.id.trim().slice(0, 64) : `${camId}-${role}`,
    label: String(src.label || fallbackLabel).trim().slice(0, 40) || fallbackLabel,
    role,
    channel: String(src.channel || fallbackChannel).trim().slice(0, 48) || fallbackChannel,
    res: String(src.res || '1280×720').trim().slice(0, 32) || '1280×720',
    streamUrl: String(src.streamUrl || '').trim().slice(0, 260),
  };
}

function normalizeCamera(raw, index = 0, existing = null) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 64);
  if (!name) return null;

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 48)
      : `cam-${Date.now().toString(36)}-${index}`;

  const lensMode = ALLOWED_CAMERA_LENS_MODES.includes(raw.lensMode) ? raw.lensMode : 'dual';
  const streamMode = ALLOWED_CAMERA_STREAM_MODES.includes(raw.streamMode) ? raw.streamMode : 'placeholder';
  const rawLenses = Array.isArray(raw.lenses) ? raw.lenses : [];
  const fixedSrc = rawLenses.find((l) => l?.role === 'fixed') || rawLenses[0] || {};
  const ptzSrc = rawLenses.find((l) => l?.role === 'ptz') || rawLenses[1] || {};

  const fixedLens = sanitizeCameraLens(fixedSrc, id, 'fixed', 'Sabit Lens', 'Kanal 1 • 2.8mm');
  const ptzLens = sanitizeCameraLens(ptzSrc, id, 'ptz', 'PTZ Lens', 'Kanal 2 • 360°');
  const lenses = lensMode === 'single' ? [fixedLens] : [fixedLens, ptzLens];

  const caps = raw.capabilities && typeof raw.capabilities === 'object' ? raw.capabilities : {};
  const accent =
    typeof raw.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.accent.trim())
      ? raw.accent.trim()
      : '#fb7185';

  // Şifre yönetimi: clearPassword=true ise temizle, yeni şifre geldiyse güncelle, boş bırakıldıysa mevcut şifreyi koru
  let password = existing ? String(existing.password || '') : '';
  if (raw.clearPassword === true) {
    password = '';
  } else if (typeof raw.password === 'string' && raw.password.length > 0) {
    password = raw.password.slice(0, 128);
  }

  return {
    id,
    name,
    location: String(raw.location || '').trim().slice(0, 72),
    enabled: raw.enabled !== false,
    streamMode,
    accent,
    ip: sanitizeCameraHost(raw.ip),
    port: sanitizeCameraPort(raw.port),
    username: String(raw.username || '').trim().slice(0, 64),
    password,
    rssi: String(raw.rssi || '-55 dBm').trim().slice(0, 24) || '-55 dBm',
    lensMode,
    capabilities: {
      ptz: Boolean(caps.ptz),
      audio: Boolean(caps.audio),
      nightVision: Boolean(caps.nightVision),
      motion: Boolean(caps.motion),
    },
    lenses,
  };
}

function serializeCameraForClient(cam) {
  return {
    id: cam.id,
    name: cam.name,
    location: cam.location,
    enabled: cam.enabled,
    streamMode: cam.streamMode || 'placeholder',
    accent: cam.accent,
    ip: cam.ip,
    port: cam.port,
    rssi: cam.rssi,
    lensMode: cam.lensMode,
    capabilities: { ...cam.capabilities },
    lenses: cam.lenses.map((l) => ({
      id: l.id,
      label: l.label,
      role: l.role,
      channel: l.channel,
      res: l.res,
    })),
  };
}

function serializeCameraForAdmin(cam) {
  return {
    id: cam.id,
    name: cam.name,
    location: cam.location,
    enabled: cam.enabled,
    streamMode: cam.streamMode || 'placeholder',
    accent: cam.accent,
    ip: cam.ip,
    port: cam.port,
    username: cam.username,
    hasPassword: Boolean(cam.password),
    rssi: cam.rssi,
    lensMode: cam.lensMode,
    capabilities: { ...cam.capabilities },
    lenses: cam.lenses.map((l) => ({
      id: l.id,
      label: l.label,
      role: l.role,
      channel: l.channel,
      res: l.res,
      streamUrl: l.streamUrl || '',
    })),
  };
}

const ALLOWED_DECK_LAYOUT_MODES = ['grid', 'row', 'column'];

function getDefaultDeckGridSettings() {
  return {
    landscapeCols: 6,
    portraitCols: 4,
    layoutMode: 'grid', // 'grid' (ızgara) | 'row' (tek satır yan yana) | 'column' (alt alta dikey)
    scrollEnabled: false,
    showIcon: true,
    showTitle: true,
    showSub: true,
    showBadge: true,
    showAddSlot: true,
    defaultPcId: '',
  };
}

function sanitizeDeckGridSettings(raw, current = null) {
  const base = current ? { ...getDefaultDeckGridSettings(), ...current } : getDefaultDeckGridSettings();
  if (!raw || typeof raw !== 'object') return base;
  const lc = Number(raw.landscapeCols);
  if (Number.isFinite(lc)) {
    base.landscapeCols = Math.max(1, Math.min(10, Math.round(lc)));
  }
  const pc = Number(raw.portraitCols);
  if (Number.isFinite(pc)) {
    base.portraitCols = Math.max(1, Math.min(10, Math.round(pc)));
  }
  if (typeof raw.layoutMode === 'string' && ALLOWED_DECK_LAYOUT_MODES.includes(raw.layoutMode)) {
    base.layoutMode = raw.layoutMode;
  }
  if (typeof raw.scrollEnabled === 'boolean') {
    base.scrollEnabled = raw.scrollEnabled;
  }
  if (typeof raw.showIcon === 'boolean') {
    base.showIcon = raw.showIcon;
  }
  if (typeof raw.showTitle === 'boolean') {
    base.showTitle = raw.showTitle;
  }
  if (typeof raw.showSub === 'boolean') {
    base.showSub = raw.showSub;
  }
  if (typeof raw.showBadge === 'boolean') {
    base.showBadge = raw.showBadge;
  }
  if (typeof raw.showAddSlot === 'boolean') {
    base.showAddSlot = raw.showAddSlot;
  }
  if (typeof raw.defaultPcId === 'string') {
    base.defaultPcId = raw.defaultPcId.trim().slice(0, 48);
  }
  // En az ikon veya başlık görünür olmalı
  if (!base.showIcon && !base.showTitle) {
    base.showIcon = true;
  }
  return base;
}

function getDefaultWidgetSettings() {
  return {
    weather: {
      location: String(process.env.WEATHER_LOCATION || 'Aydın, Efeler').trim().slice(0, 60),
      lat: Number(process.env.WEATHER_LAT) || 37.8444,
      lon: Number(process.env.WEATHER_LON) || 27.8458,
      timezone: String(process.env.WEATHER_TIMEZONE || 'Europe/Istanbul').trim().slice(0, 48),
      refreshMinutes: 15,
    },
    clock: {
      syncSource: 'server',
      timezone: String(process.env.WEATHER_TIMEZONE || 'Europe/Istanbul').trim().slice(0, 48),
      hourFormat: '24',
      showSeconds: true,
      offsetMinutes: 0,
      timerPresetsMin: [1, 5, 10, 15, 30],
      soundEnabled: true,
    },
    climate: {
      minTemp: 10,
      maxTemp: 35,
      coolBelow: 19,
      warmAbove: 24,
    },
  };
}

function sanitizeSensorCalibration(raw) {
  const tempRaw = Number(raw?.tempOffset);
  const humRaw = Number(raw?.humidityOffset);
  const tempOffset = Number.isFinite(tempRaw)
    ? Math.max(-10, Math.min(10, Math.round(tempRaw * 10) / 10))
    : 0;
  const humidityOffset = Number.isFinite(humRaw)
    ? Math.max(-25, Math.min(25, Math.round(humRaw)))
    : 0;
  return { tempOffset, humidityOffset };
}

function sanitizeWidgetSettings(raw, current = null) {
  const base = current ? structuredClone(current) : getDefaultWidgetSettings();
  if (!raw || typeof raw !== 'object') return base;

  if (raw.weather && typeof raw.weather === 'object') {
    const w = raw.weather;
    if (typeof w.location === 'string' && w.location.trim()) {
      base.weather.location = w.location.trim().slice(0, 60);
    }
    if (w.lat !== undefined) {
      const lat = Number(w.lat);
      if (Number.isFinite(lat) && lat >= -90 && lat <= 90) {
        base.weather.lat = Math.round(lat * 10000) / 10000;
      }
    }
    if (w.lon !== undefined) {
      const lon = Number(w.lon);
      if (Number.isFinite(lon) && lon >= -180 && lon <= 180) {
        base.weather.lon = Math.round(lon * 10000) / 10000;
      }
    }
    if (typeof w.timezone === 'string' && /^[A-Za-z0-9_/+.-]{2,48}$/.test(w.timezone.trim())) {
      base.weather.timezone = w.timezone.trim();
    }
    if (w.refreshMinutes !== undefined) {
      const rm = Number(w.refreshMinutes);
      if (Number.isFinite(rm)) {
        base.weather.refreshMinutes = Math.max(5, Math.min(180, Math.round(rm)));
      }
    }
  }

  if (raw.clock && typeof raw.clock === 'object') {
    const c = raw.clock;
    if (ALLOWED_CLOCK_SOURCES.includes(c.syncSource)) {
      base.clock.syncSource = c.syncSource;
    }
    if (typeof c.timezone === 'string' && /^[A-Za-z0-9_/+.-]{2,48}$/.test(c.timezone.trim())) {
      base.clock.timezone = c.timezone.trim();
    }
    if (ALLOWED_HOUR_FORMATS.includes(String(c.hourFormat))) {
      base.clock.hourFormat = String(c.hourFormat);
    }
    if (typeof c.showSeconds === 'boolean') {
      base.clock.showSeconds = c.showSeconds;
    }
    if (c.offsetMinutes !== undefined) {
      const om = Number(c.offsetMinutes);
      if (Number.isFinite(om)) {
        base.clock.offsetMinutes = Math.max(-720, Math.min(720, Math.round(om)));
      }
    }
    if (Array.isArray(c.timerPresetsMin)) {
      const cleanPresets = [
        ...new Set(
          c.timerPresetsMin
            .map((v) => Math.round(Number(v)))
            .filter((v) => Number.isFinite(v) && v >= 1 && v <= 180)
        ),
      ]
        .sort((a, b) => a - b)
        .slice(0, 6);
      if (cleanPresets.length > 0) {
        base.clock.timerPresetsMin = cleanPresets;
      }
    }
    if (typeof c.soundEnabled === 'boolean') {
      base.clock.soundEnabled = c.soundEnabled;
    }
  }

  if (raw.climate && typeof raw.climate === 'object') {
    const cl = raw.climate;
    let minT = cl.minTemp !== undefined ? Number(cl.minTemp) : base.climate.minTemp;
    let maxT = cl.maxTemp !== undefined ? Number(cl.maxTemp) : base.climate.maxTemp;
    let coolB = cl.coolBelow !== undefined ? Number(cl.coolBelow) : base.climate.coolBelow;
    let warmA = cl.warmAbove !== undefined ? Number(cl.warmAbove) : base.climate.warmAbove;
    if (!Number.isFinite(minT)) minT = 10;
    if (!Number.isFinite(maxT)) maxT = 35;
    minT = Math.max(-10, Math.min(25, Math.round(minT)));
    maxT = Math.max(minT + 10, Math.min(60, Math.round(maxT)));
    if (!Number.isFinite(coolB)) coolB = 19;
    if (!Number.isFinite(warmA)) warmA = 24;
    coolB = Math.max(minT + 1, Math.min(maxT - 3, Math.round(coolB * 10) / 10));
    warmA = Math.max(coolB + 1, Math.min(maxT - 1, Math.round(warmA * 10) / 10));
    base.climate = { minTemp: minT, maxTemp: maxT, coolBelow: coolB, warmAbove: warmA };
  }

  return base;
}

function sanitizeWidgets(val, fallback = []) {
  if (!Array.isArray(val)) return [...fallback];
  const seen = new Set();
  const result = [];
  for (const id of val) {
    if (typeof id === 'string' && ALLOWED_WIDGET_IDS.includes(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

function resolveDefaultSpaceWidgets(space) {
  if (Array.isArray(space?.widgets)) {
    return sanitizeWidgets(space.widgets);
  }
  return space?.id === 'hub-main' ? [...DEFAULT_MASTER_WIDGETS] : [];
}

function sanitizeMac(val) {
  if (typeof val !== 'string') return '';
  const clean = val.trim().toUpperCase().replace(/[^0-9A-F:-]/g, '').slice(0, 17);
  return clean;
}

function sanitizeHoldTime(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 60;
  return Math.max(5, Math.min(600, Math.round(num)));
}

function sanitizeHexColor(val, fallback = '#38bdf8') {
  const hex = String(val || '').trim();
  return /^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback;
}

function sanitizeSceneActions(actions) {
  if (!Array.isArray(actions)) return [];
  const seen = new Set();
  const clean = [];
  for (const act of actions) {
    if (!act || typeof act !== 'object') continue;
    const spaceId = typeof act.spaceId === 'string' ? act.spaceId.trim() : '';
    const deviceId = typeof act.deviceId === 'string' ? act.deviceId.trim() : '';
    if (!spaceId || !deviceId) continue;
    const key = `${spaceId}::${deviceId}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const entry = {
      spaceId,
      deviceId,
      on: Boolean(act.on),
    };
    if (typeof act.value === 'number' && Number.isFinite(act.value)) {
      entry.value = Math.max(0, Math.min(100, Math.round(act.value)));
    }
    if (typeof act.pwm === 'number' && Number.isFinite(act.pwm)) {
      entry.pwm = Math.max(0, Math.min(100, Math.round(act.pwm)));
    }
    if (typeof act.targetTemp === 'number' && Number.isFinite(act.targetTemp)) {
      entry.targetTemp = Math.max(10, Math.min(35, Math.round(act.targetTemp)));
    }
    if (typeof act.mode === 'string' && ALLOWED_CLIMATE_MODES.includes(act.mode)) {
      entry.mode = act.mode;
    }
    if (typeof act.sensorMode === 'string' && ALLOWED_SENSOR_MODES.includes(act.sensorMode)) {
      entry.sensorMode = act.sensorMode;
    }
    clean.push(entry);
  }
  return clean;
}

function normalizeScene(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const id =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(raw.id.trim())
      ? raw.id.trim()
      : `scene-${Date.now().toString(36)}-${fallbackIdx}`;
  const name = sanitizeText(raw.name, 36);
  if (!name) return null;
  return {
    id,
    name,
    description: sanitizeText(raw.description, 90, ''),
    icon: sanitizeIcon(raw.icon, 'sparkle'),
    accent: sanitizeHexColor(raw.accent, '#38bdf8'),
    scope: ALLOWED_SCENE_SCOPES.includes(raw.scope) ? raw.scope : 'selected-only',
    safetyDelaySec: sanitizeDelay(raw.safetyDelaySec, true),
    actions: sanitizeSceneActions(raw.actions),
  };
}

function hexToGlow(hex, alpha = 0.22) {
  if (typeof hex !== 'string') return `rgba(56, 189, 248, ${alpha})`;
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return `rgba(56, 189, 248, ${alpha})`;
  const num = parseInt(match[1], 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function sanitizeText(val, maxLen = 60, fallback = '') {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim().slice(0, maxLen);
  return clean || fallback;
}

function sanitizeIcon(val, fallback = 'bulb') {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim();
  return /^[a-zA-Z0-9_-]{1,32}$/.test(clean) ? clean : fallback;
}

function sanitizeDelay(val, allowNull = false) {
  if (allowNull && (val === null || val === undefined || val === '')) {
    return null;
  }
  const num = Number(val);
  if (!Number.isFinite(num)) return allowNull ? null : 0;
  const clamped = Math.max(0, Math.min(10, num));
  return Math.round(clamped * 10) / 10;
}

function sanitizeBusAddress(val, fallback = '0x20') {
  if (typeof val !== 'string') return fallback;
  const clean = val.trim().toLowerCase();
  return /^0x[0-9a-f]{2}$/.test(clean) ? clean : fallback;
}

function sanitizeChannel(val, driver = 'pcf8574') {
  const num = Number(val);
  if (!Number.isInteger(num)) return 0;
  const max = driver === 'mcp23017' ? 15 : driver === 'ads1115' ? 3 : 7;
  return Math.max(0, Math.min(max, num));
}

function sanitizeHardwareConfig(raw, boardModel = 'ESP32 C3 MINI') {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.enabled === false) return null;

  const profile = getBoardProfile(boardModel);
  const driver = ALLOWED_HW_DRIVERS.includes(raw.driver) ? raw.driver : 'gpio';
  const hw = {
    driver,
    activeLow: raw.activeLow !== undefined ? Boolean(raw.activeLow) : true,
    bootState: ALLOWED_BOOT_STATES.includes(raw.bootState) ? raw.bootState : 'off',
  };

  if (driver === 'gpio') {
    const gpioNum = Number(raw.gpio);
    if (!Number.isInteger(gpioNum) || !profile.safeGpios.includes(gpioNum)) {
      return null;
    }
    hw.gpio = gpioNum;
  } else {
    hw.busAddress = sanitizeBusAddress(raw.busAddress, '0x20');
    hw.channel = sanitizeChannel(raw.channel, driver);
  }

  if (raw.wallSwitch && typeof raw.wallSwitch === 'object' && raw.wallSwitch.enabled) {
    const wsDriver = ALLOWED_HW_DRIVERS.includes(raw.wallSwitch.driver) ? raw.wallSwitch.driver : 'gpio';
    const ws = {
      enabled: true,
      mode: ALLOWED_SWITCH_MODES.includes(raw.wallSwitch.mode) ? raw.wallSwitch.mode : 'toggle',
      driver: wsDriver,
    };
    const allowedInputGpios = [...profile.safeGpios, ...(profile.inputOnlyGpios || [])];
    if (wsDriver === 'gpio') {
      const wsGpio = Number(raw.wallSwitch.gpio);
      if (Number.isInteger(wsGpio) && allowedInputGpios.includes(wsGpio)) {
        ws.gpio = wsGpio;
        hw.wallSwitch = ws;
      }
    } else {
      ws.busAddress = sanitizeBusAddress(raw.wallSwitch.busAddress, '0x21');
      ws.channel = sanitizeChannel(raw.wallSwitch.channel, wsDriver);
      hw.wallSwitch = ws;
    }
  }

  return hw;
}

function sanitizeSensorsConfig(list, boardModel = 'ESP32 C3 MINI') {
  if (!Array.isArray(list)) return [];
  const profile = getBoardProfile(boardModel);
  const allowedInputGpios = [...profile.safeGpios, ...(profile.inputOnlyGpios || [])];
  const clean = [];
  const seenIds = new Set();

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== 'object') continue;
    const kind = ALLOWED_SENSOR_KINDS.includes(item.kind) ? item.kind : null;
    if (!kind) continue;

    const id =
      typeof item.id === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(item.id.trim())
        ? item.id.trim()
        : `sens-${kind}-${i + 1}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const driver = ALLOWED_SENSOR_DRIVERS.includes(item.driver) ? item.driver : 'i2c';
    const entry = {
      id,
      name: sanitizeText(item.name, 40, kind.toUpperCase()),
      kind,
      driver,
    };

    if (driver === 'gpio') {
      const gpioNum = Number(item.gpio);
      if (!Number.isInteger(gpioNum) || !allowedInputGpios.includes(gpioNum)) continue;
      entry.gpio = gpioNum;
    } else if (driver === 'ads1115') {
      entry.busAddress = sanitizeBusAddress(item.busAddress, '0x48');
      entry.channel = sanitizeChannel(item.channel, 'ads1115');
    } else {
      entry.busAddress = sanitizeBusAddress(item.busAddress, '0x44');
    }

    if (item.threshold !== undefined && item.threshold !== null && item.threshold !== '') {
      const th = Number(item.threshold);
      if (Number.isFinite(th) && th >= 0) {
        entry.threshold = Math.round(th * 10) / 10;
      }
    }

    if (item.emergencyAction && typeof item.emergencyAction === 'object') {
      entry.emergencyAction = {
        forceFanMax: sanitizeText(item.emergencyAction.forceFanMax, 48, '') || null,
        cutRelay: sanitizeText(item.emergencyAction.cutRelay, 48, '') || null,
        notifyServer: item.emergencyAction.notifyServer !== false,
      };
    }

    clean.push(entry);
  }

  return clean;
}

function normalizeNode(rawNode, fallbackIdx = 0) {
  const base = rawNode && typeof rawNode === 'object' ? { ...rawNode } : {};
  const configVersion = Number.isInteger(base.configVersion) && base.configVersion > 0 ? base.configVersion : 1;
  const syncedVersion =
    Number.isInteger(base.syncedVersion) && base.syncedVersion >= 0 ? base.syncedVersion : configVersion;
  return {
    nodeId: sanitizeText(base.nodeId, 32, `ESP32-MINI-${String(fallbackIdx).padStart(2, '0')}`),
    role: base.role || (fallbackIdx === 0 ? 'gateway' : 'mini'),
    model: sanitizeText(base.model, 32, fallbackIdx === 0 ? 'ESP32 WROOM 32D' : 'ESP32 C3 MINI'),
    protocol: sanitizeText(base.protocol, 40, fallbackIdx === 0 ? 'Wi-Fi + ESP-NOW Master' : 'ESP-NOW Peer'),
    macAddress: sanitizeMac(base.macAddress) || `AA:BB:CC:00:${String(fallbackIdx).padStart(2, '0')}:01`,
    online: base.online !== undefined ? Boolean(base.online) : true,
    rssi: Number.isFinite(Number(base.rssi)) ? Math.round(Number(base.rssi)) : -55,
    firmware: sanitizeText(base.firmware, 24, 'v0.1-design'),
    ip: typeof base.ip === 'string' && base.ip.trim() ? base.ip.trim().slice(0, 45) : null,
    transport: sanitizeText(base.transport, 24, 'simulation'),
    isRealHardware: Boolean(base.isRealHardware),
    lastSeenAt: Number.isFinite(Number(base.lastSeenAt)) ? Number(base.lastSeenAt) : null,
    configVersion,
    syncedVersion,
    syncStatus: syncedVersion >= configVersion ? 'synced' : 'pending',
    sensorsConfig: sanitizeSensorsConfig(base.sensorsConfig, base.model),
  };
}

function makePinKey(driver, gpio, busAddress, channel) {
  if (driver === 'gpio') return `gpio:${gpio}`;
  if (driver === 'i2c') return `i2c:${String(busAddress || '').toLowerCase()}`;
  return `${driver}:${String(busAddress || '').toLowerCase()}:ch${channel}`;
}

function formatPinLabel(driver, gpio, busAddress, channel) {
  if (driver === 'gpio') return `GPIO ${gpio}`;
  if (driver === 'i2c') return `I2C (${busAddress})`;
  return `${driver.toUpperCase()} ${busAddress} • CH${channel}`;
}

function normalizeDeviceForType(device, nextType) {
  const type = ALLOWED_DEVICE_TYPES.includes(nextType) ? nextType : 'switch';
  device.type = type;
  device.size = ALLOWED_SIZES.includes(device.size) ? device.size : 'm';
  device.rightControl = ALLOWED_RIGHT_CONTROLS.includes(device.rightControl)
    ? device.rightControl
    : type === 'switch' || type === 'wol' || type === 'radar'
      ? 'power'
      : 'metric';
  if (type === 'switch' || type === 'wol' || type === 'radar') {
    device.rightControl = 'power';
  }
  if (type === 'wol') {
    device.macAddress = sanitizeMac(device.macAddress) || '00:11:22:33:44:55';
  }
  if (type === 'radar') {
    device.sensorMode = ALLOWED_SENSOR_MODES.includes(device.sensorMode) ? device.sensorMode : 'auto';
    device.motionDetected = Boolean(device.motionDetected);
    device.holdTimeSec = sanitizeHoldTime(device.holdTimeSec);
  }

  if (type === 'dimmer' || type === 'slider') {
    device.min = typeof device.min === 'number' ? device.min : 0;
    device.max = typeof device.max === 'number' ? device.max : 100;
    device.unit = '%';
    device.value = typeof device.value === 'number' ? device.value : device.on ? 75 : 0;
    device.sliderStyle = device.size === 'l' ? 'bar' : 'surface';
  } else if (type === 'fan') {
    device.pwm = typeof device.pwm === 'number' ? device.pwm : device.on ? 50 : 0;
    device.speed = device.pwm === 0 ? 0 : device.pwm <= 35 ? 1 : device.pwm <= 70 ? 2 : 3;
    device.autoMode = Boolean(device.autoMode);
    device.sliderStyle = device.size === 'l' ? 'bar' : 'surface';
  } else if (type === 'climate') {
    device.min = typeof device.min === 'number' && device.min >= 10 ? device.min : 16;
    device.max = typeof device.max === 'number' && device.max <= 35 ? device.max : 30;
    device.targetTemp =
      typeof device.targetTemp === 'number' && device.targetTemp >= device.min && device.targetTemp <= device.max
        ? device.targetTemp
        : 22;
    device.mode = ['cool', 'heat', 'dry', 'auto'].includes(device.mode) ? device.mode : 'cool';
  }

  if (device.safetyDelaySec !== undefined && device.safetyDelaySec !== null) {
    device.safetyDelaySec = sanitizeDelay(device.safetyDelaySec, true);
  } else {
    device.safetyDelaySec = null;
  }
  if (type === 'wol') {
    delete device.hardware;
  }
  return device;
}

/**
 * Merkezi Durum Yöneticisi (State Store)
 * Tüm bağlı tarayıcılar arasında anlık senkronizasyon sağlar.
 * Gelecekte ESP32 Ana Merkez (/ws/hub) bağlandığında doğrudan bu store üzerinden
 * çift yönlü (bidirectional) senkronizasyon yapılacaktır.
 */
class StateManager extends EventEmitter {
  constructor() {
    super();
    this.spaces = structuredClone(SPACES_CONFIG).map((s, idx) => ({
      ...s,
      node: normalizeNode(s.node, idx),
      sensorCalibration: sanitizeSensorCalibration(s.sensorCalibration),
      widgets: resolveDefaultSpaceWidgets(s),
    }));
    this.scenes = structuredClone(SCENES_CONFIG)
      .map((sc, idx) => normalizeScene(sc, idx))
      .filter(Boolean);
    this.cameras = structuredClone(DEFAULT_CAMERAS_CONFIG)
      .map((cam, idx) => normalizeCamera(cam, idx))
      .filter(Boolean);
    this.deckPcs = structuredClone(DEFAULT_DECK_PCS_CONFIG)
      .map((pc, idx) => normalizeDeckPc(pc, idx))
      .filter(Boolean);
    this.deckRuntimeProvider = null;
    this.settings = {
      safetyDelaySec: 3, // Genel güvenlik geri sayım süresi (sn, 0 = kapalı)
      widgets: getDefaultWidgetSettings(),
      deckGrid: getDefaultDeckGridSettings(),
    };
    this.activeScene = null;
    this.hubConnected = false; // Gerçek ESP32 Ana Merkez bağlı mı?
    this.lastSyncAt = Date.now();
    this.configUpdatedAt = null;
    const loadedAdminConfig = this.loadAdminConfigFromDisk();
    if (!loadedAdminConfig) {
      this.loadLayoutFromDisk();
    }
  }

  getRecordCounts() {
    const spaces = this.spaces.length;
    const devices = this.spaces.reduce((acc, s) => acc + (Array.isArray(s.devices) ? s.devices.length : 0), 0);
    const scenes = this.scenes.length;
    const cameras = this.cameras.length;
    const deckPcs = this.deckPcs.length;
    const deckKeys = this.deckPcs.reduce((acc, p) => acc + (Array.isArray(p.keys) ? p.keys.length : 0), 0);
    return { spaces, devices, scenes, cameras, deckPcs, deckKeys };
  }

  loadAdminConfigFromDisk() {
    try {
      if (!fs.existsSync(ADMIN_CONFIG_PATH)) {
        console.warn('[StateManager] data/admin-config.json bulunamadı; varsayılan yapılandırma kullanılıyor.');
        return false;
      }
      const raw = fs.readFileSync(ADMIN_CONFIG_PATH, 'utf8');
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') {
        console.error('[StateManager] data/admin-config.json geçersiz JSON nesnesi içeriyor.');
        return false;
      }

      if (saved.settings && typeof saved.settings === 'object') {
        this.settings.safetyDelaySec = sanitizeDelay(saved.settings.safetyDelaySec, false);
        this.settings.widgets = sanitizeWidgetSettings(saved.settings.widgets, this.settings.widgets);
        this.settings.deckGrid = sanitizeDeckGridSettings(saved.settings.deckGrid, this.settings.deckGrid);
      }

      if (Array.isArray(saved.spaces) && saved.spaces.length > 0) {
        this.spaces = saved.spaces.map((s, idx) => {
          const node = normalizeNode(s.node, idx);
          return {
            ...s,
            node,
            sensorCalibration: sanitizeSensorCalibration(s.sensorCalibration),
            widgets: resolveDefaultSpaceWidgets(s),
            devices: Array.isArray(s.devices)
              ? s.devices.map((d) => {
                  const dev = normalizeDeviceForType({ ...d }, d.type);
                  if (dev.type !== 'wol' && d.hardware) {
                    const cleanHw = sanitizeHardwareConfig(d.hardware, node.model);
                    if (cleanHw) dev.hardware = cleanHw;
                    else delete dev.hardware;
                  }
                  return dev;
                })
              : [],
          };
        });
      }
      if (Array.isArray(saved.scenes)) {
        this.scenes = saved.scenes
          .map((sc, idx) => normalizeScene(sc, idx))
          .filter(Boolean);
      }
      if (Array.isArray(saved.cameras)) {
        this.cameras = saved.cameras
          .map((cam, idx) => normalizeCamera(cam, idx))
          .filter(Boolean);
      }
      if (Array.isArray(saved.deckPcs)) {
        this.deckPcs = saved.deckPcs
          .map((pc, idx) => normalizeDeckPc(pc, idx))
          .filter(Boolean);
      }
      this.configUpdatedAt = typeof saved.updatedAt === 'number' ? saved.updatedAt : Date.now();
      const k = this.getRecordCounts();
      console.log(
        `[StateManager] admin-config.json yüklendi → ${k.spaces} oda, ${k.devices} cihaz, ${k.scenes} senaryo, ${k.cameras} kamera, ${k.deckPcs} Deck PC (${k.deckKeys} tuş)`
      );
      return true;
    } catch (err) {
      console.error('[StateManager] data/admin-config.json yüklenirken hata oluştu:', err?.message || err);
      return false;
    }
  }

  saveAdminConfigToDisk() {
    try {
      const dir = path.dirname(ADMIN_CONFIG_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const now = Date.now();
      this.configUpdatedAt = now;
      const payload = {
        settings: this.settings,
        spaces: this.spaces,
        scenes: this.scenes,
        cameras: this.cameras,
        deckPcs: this.deckPcs,
        updatedAt: now,
      };
      fs.writeFileSync(ADMIN_CONFIG_PATH, JSON.stringify(payload, null, 2), 'utf8');
    } catch (err) {
      console.error('[StateManager] data/admin-config.json yazılamadı:', err?.message || err);
    }
  }

  buildLayoutObject() {
    const data = {};
    for (const space of this.spaces) {
      data[space.id] = space.devices.map((d) => ({
        id: d.id,
        size: d.size || 'm',
        rightControl: d.rightControl || 'metric',
      }));
    }
    return data;
  }

  loadLayoutFromDisk() {
    try {
      if (!fs.existsSync(LAYOUT_FILE_PATH)) return;
      const raw = fs.readFileSync(LAYOUT_FILE_PATH, 'utf8');
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;

      for (const space of this.spaces) {
        const items = saved[space.id];
        if (!Array.isArray(items)) continue;
        this.applySpaceLayoutItems(space, items);
      }
    } catch (err) {
      console.error('[StateManager] data/layout.json okunamadı:', err?.message || err);
    }
  }

  saveLayoutToDisk() {
    try {
      const dir = path.dirname(LAYOUT_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = this.buildLayoutObject();
      fs.writeFileSync(LAYOUT_FILE_PATH, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error('[StateManager] data/layout.json yazılamadı:', err?.message || err);
    }
  }

  exportBackupBundle() {
    return {
      format: 'tfr-iot-backup',
      version: 1,
      exportedAt: Date.now(),
      counts: this.getRecordCounts(),
      config: {
        settings: structuredClone(this.settings),
        spaces: structuredClone(this.spaces),
        scenes: structuredClone(this.scenes),
        cameras: structuredClone(this.cameras),
        deckPcs: structuredClone(this.deckPcs),
        updatedAt: this.configUpdatedAt || Date.now(),
      },
      layout: this.buildLayoutObject(),
    };
  }

  importBackupBundle(rawInput, source = 'admin:backup-import') {
    if (!rawInput || typeof rawInput !== 'object') {
      return { ok: false, error: 'Geçersiz yedek dosyası (JSON nesnesi bekleniyor).' };
    }

    const cfg =
      rawInput.format === 'tfr-iot-backup' && rawInput.config && typeof rawInput.config === 'object'
        ? rawInput.config
        : rawInput;

    const hasAnyKnownSection =
      Array.isArray(cfg.spaces) ||
      Array.isArray(cfg.scenes) ||
      Array.isArray(cfg.cameras) ||
      Array.isArray(cfg.deckPcs) ||
      (cfg.settings && typeof cfg.settings === 'object');

    if (!hasAnyKnownSection) {
      return {
        ok: false,
        error: 'Yedek dosyasında geçerli bir yapılandırma (spaces, cameras, deckPcs veya settings) bulunamadı.',
      };
    }

    const nextSettings = structuredClone(this.settings);
    if (cfg.settings && typeof cfg.settings === 'object') {
      if (cfg.settings.safetyDelaySec !== undefined) {
        nextSettings.safetyDelaySec = sanitizeDelay(cfg.settings.safetyDelaySec, false);
      }
      if (cfg.settings.widgets && typeof cfg.settings.widgets === 'object') {
        nextSettings.widgets = sanitizeWidgetSettings(cfg.settings.widgets, nextSettings.widgets);
      }
      if (cfg.settings.deckGrid && typeof cfg.settings.deckGrid === 'object') {
        nextSettings.deckGrid = sanitizeDeckGridSettings(cfg.settings.deckGrid, nextSettings.deckGrid);
      }
    }

    let nextSpaces = this.spaces;
    if (Array.isArray(cfg.spaces)) {
      if (cfg.spaces.length === 0) {
        return { ok: false, error: 'Yedekte en az 1 oda (space) bulunmalıdır.' };
      }
      const seenSpaceIds = new Set();
      const parsedSpaces = [];
      for (let idx = 0; idx < cfg.spaces.length; idx++) {
        const s = cfg.spaces[idx];
        if (!s || typeof s !== 'object') continue;
        const id =
          typeof s.id === 'string' && s.id.trim()
            ? s.id.trim().slice(0, 48)
            : `space-${Date.now().toString(36)}-${idx}`;
        if (seenSpaceIds.has(id)) continue;
        seenSpaceIds.add(id);

        const node = normalizeNode(s.node, idx);
        const accent =
          typeof s.theme?.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(s.theme.accent.trim())
            ? s.theme.accent.trim()
            : '#38bdf8';
        const glow =
          typeof s.theme?.glow === 'string' && s.theme.glow.trim()
            ? s.theme.glow.trim().slice(0, 64)
            : 'rgba(56, 189, 248, 0.22)';

        const seenDevIds = new Set();
        const devices = [];
        if (Array.isArray(s.devices)) {
          for (const d of s.devices) {
            if (!d || typeof d !== 'object') continue;
            const devId =
              typeof d.id === 'string' && d.id.trim()
                ? d.id.trim().slice(0, 64)
                : `dev-${Date.now().toString(36)}-${devices.length}`;
            if (seenDevIds.has(devId)) continue;
            seenDevIds.add(devId);
            const dev = normalizeDeviceForType({ ...d, id: devId }, d.type);
            if (dev.type !== 'wol' && d.hardware) {
              const cleanHw = sanitizeHardwareConfig(d.hardware, node.model);
              if (cleanHw) dev.hardware = cleanHw;
              else delete dev.hardware;
            }
            devices.push(dev);
          }
        }

        parsedSpaces.push({
          ...s,
          id,
          name: sanitizeText(s.name, 40) || `Oda ${idx + 1}`,
          subtitle: sanitizeText(s.subtitle, 80) || '',
          icon: sanitizeIcon(s.icon, 'home'),
          theme: { accent, glow },
          node,
          sensors:
            s.sensors && typeof s.sensors === 'object'
              ? {
                  temperature: Number.isFinite(Number(s.sensors.temperature)) ? Number(s.sensors.temperature) : 22,
                  humidity: Number.isFinite(Number(s.sensors.humidity)) ? Number(s.sensors.humidity) : 45,
                  airQuality: sanitizeText(s.sensors.airQuality, 24) || 'İyi',
                }
              : { temperature: 22, humidity: 45, airQuality: 'İyi' },
          sensorCalibration: sanitizeSensorCalibration(s.sensorCalibration),
          widgets: resolveDefaultSpaceWidgets(s),
          devices,
        });
      }
      if (parsedSpaces.length === 0) {
        return { ok: false, error: 'Yedekte geçerli oda verisi okunamadı.' };
      }
      nextSpaces = parsedSpaces;
    }

    const nextScenes = Array.isArray(cfg.scenes)
      ? cfg.scenes.map((sc, idx) => normalizeScene(sc, idx)).filter(Boolean)
      : this.scenes;

    const nextCameras = Array.isArray(cfg.cameras)
      ? cfg.cameras.map((cam, idx) => normalizeCamera(cam, idx)).filter(Boolean)
      : this.cameras;

    const nextDeckPcs = Array.isArray(cfg.deckPcs)
      ? cfg.deckPcs.map((pc, idx) => normalizeDeckPc(pc, idx)).filter(Boolean)
      : this.deckPcs;

    this.settings = nextSettings;
    this.spaces = nextSpaces;
    this.scenes = nextScenes;
    this.cameras = nextCameras;
    this.deckPcs = nextDeckPcs;

    if (rawInput.layout && typeof rawInput.layout === 'object') {
      for (const space of this.spaces) {
        const items = rawInput.layout[space.id];
        if (Array.isArray(items)) {
          this.applySpaceLayoutItems(space, items);
        }
      }
    }

    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    this.broadcastFullSnapshot(source);

    const counts = this.getRecordCounts();
    console.log(
      `[StateManager] Yedek içeri aktarıldı (${source}) → ${counts.spaces} oda, ${counts.devices} cihaz, ${counts.scenes} senaryo, ${counts.cameras} kamera, ${counts.deckPcs} Deck PC (${counts.deckKeys} tuş)`
    );
    return {
      ok: true,
      counts,
      adminSnapshot: this.getAdminSnapshot(),
    };
  }

  applySpaceLayoutItems(space, items) {
    const deviceMap = new Map(space.devices.map((d) => [d.id, d]));
    const reordered = [];

    for (const entry of items) {
      const id = typeof entry === 'string' ? entry : entry?.id;
      if (!id || !deviceMap.has(id)) continue;
      const dev = deviceMap.get(id);
      deviceMap.delete(id);

      if (entry && typeof entry === 'object') {
        if (['s', 'm', 'l'].includes(entry.size)) {
          dev.size = entry.size;
          if (dev.type === 'dimmer' || dev.type === 'slider' || dev.type === 'fan') {
            dev.sliderStyle = entry.size === 'l' ? 'bar' : 'surface';
          }
        }
        if (['metric', 'power'].includes(entry.rightControl)) {
          dev.rightControl = entry.rightControl;
        }
      }
      reordered.push(dev);
    }

    for (const leftover of deviceMap.values()) {
      reordered.push(leftover);
    }
    space.devices = reordered;
  }

  setDeckRuntimeProvider(fn) {
    this.deckRuntimeProvider = typeof fn === 'function' ? fn : null;
  }

  getDeckRuntimeInfo(pcId) {
    return this.deckRuntimeProvider ? this.deckRuntimeProvider(pcId) : null;
  }

  getSnapshot() {
    return {
      spaces: this.spaces,
      scenes: this.scenes,
      cameras: this.cameras.map(serializeCameraForClient),
      deckPcs: this.deckPcs.map((pc) => serializeDeckPcForClient(pc, this.getDeckRuntimeInfo(pc.id))),
      settings: this.settings,
      activeScene: this.activeScene,
      hubConnected: this.hubConnected,
      lastSyncAt: this.lastSyncAt,
      serverTimeMs: Date.now(),
      mode: this.hubConnected ? 'live-esp32' : 'design-simulation',
    };
  }

  getAdminSnapshot() {
    return {
      ...this.getSnapshot(),
      cameras: this.cameras.map(serializeCameraForAdmin),
      deckPcs: this.deckPcs.map((pc) => serializeDeckPcForAdmin(pc, this.getDeckRuntimeInfo(pc.id))),
    };
  }

  getCameraRaw(cameraId) {
    return this.cameras.find((c) => c.id === cameraId) || null;
  }

  getDeckPcRaw(pcId) {
    return this.deckPcs.find((p) => p.id === pcId) || null;
  }

  findDeckPcByToken(token) {
    if (typeof token !== 'string' || token.length < 16) return null;
    const providedBuf = Buffer.from(token, 'utf8');
    for (const pc of this.deckPcs) {
      if (!pc.agentToken) continue;
      const expectedBuf = Buffer.from(pc.agentToken, 'utf8');
      if (providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf)) {
        return pc;
      }
    }
    return null;
  }

  broadcastFullSnapshot(source = 'admin') {
    this.lastSyncAt = Date.now();
    const payload = {
      type: 'state:snapshot',
      ...this.getSnapshot(),
      source,
    };
    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Tek bir cihazın durumunu günceller ve tüm istemcilere yayınlar
   */
  updateDevice(spaceId, deviceId, patch, source = 'client') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return null;

    const device = space.devices.find((d) => d.id === deviceId);
    if (!device) return null;

    // Güvenli alan bazlı güncelleme (whitelist)
    if (device.type === 'radar') {
      const explicitMode =
        typeof patch.sensorMode === 'string' && ALLOWED_SENSOR_MODES.includes(patch.sensorMode)
          ? patch.sensorMode
          : null;
      if (explicitMode) {
        device.sensorMode = explicitMode;
      }
      if (typeof patch.motionDetected === 'boolean') {
        device.motionDetected = patch.motionDetected;
        if (device.sensorMode === 'auto' && typeof patch.on !== 'boolean') {
          device.on = device.motionDetected;
        }
      }
      if (typeof patch.holdTimeSec === 'number' && Number.isFinite(patch.holdTimeSec)) {
        device.holdTimeSec = sanitizeHoldTime(patch.holdTimeSec);
      }
      if (typeof patch.on === 'boolean') {
        // Otomatik moddayken güç butonuna basılırsa manuel (vavien) moda geçerek lambayı sabit aç/kapa
        if (!explicitMode && device.sensorMode === 'auto') {
          device.sensorMode = 'manual';
        }
        device.on = patch.on;
      } else if (explicitMode === 'auto') {
        device.on = Boolean(device.motionDetected);
      }
    } else if (typeof patch.on === 'boolean') {
      device.on = patch.on;
      if (device.type === 'fan') {
        if (!device.on) {
          if (device.pwm > 0) device.lastPwm = device.pwm;
          device.speed = 0;
          device.pwm = 0;
        } else if (device.pwm === 0) {
          const restored = device.lastPwm || 50;
          device.pwm = restored;
          device.speed = restored <= 35 ? 1 : restored <= 70 ? 2 : 3;
        }
      } else if (device.type === 'dimmer' || device.type === 'slider') {
        if (!device.on) {
          if (device.value > 0) device.lastValue = device.value;
          device.value = 0;
        } else if (device.value === 0) {
          device.value = device.lastValue || 80;
        }
      }
    }

    if (typeof patch.value === 'number' && Number.isFinite(patch.value)) {
      const min = device.min ?? 0;
      const max = device.max ?? 100;
      device.value = Math.max(min, Math.min(max, Math.round(patch.value)));
      device.on = device.value > 0;
    }

    if (device.type === 'fan') {
      if (typeof patch.speed === 'number' && Number.isFinite(patch.speed)) {
        const clamped = Math.max(0, Math.min(3, Math.round(patch.speed)));
        device.speed = clamped;
        device.on = clamped > 0;
        const speedToPwm = { 0: 0, 1: 30, 2: 55, 3: 90 };
        if (typeof patch.pwm !== 'number') {
          device.pwm = speedToPwm[clamped];
        }
      }
      if (typeof patch.pwm === 'number' && Number.isFinite(patch.pwm)) {
        device.pwm = Math.max(0, Math.min(100, Math.round(patch.pwm)));
        device.on = device.pwm > 0;
        if (device.pwm === 0) device.speed = 0;
        else if (device.pwm <= 35) device.speed = 1;
        else if (device.pwm <= 70) device.speed = 2;
        else device.speed = 3;
      }
    }

    if (device.type === 'climate') {
      if (typeof patch.targetTemp === 'number' && Number.isFinite(patch.targetTemp)) {
        const min = device.min ?? 16;
        const max = device.max ?? 30;
        device.targetTemp = Math.max(min, Math.min(max, Math.round(patch.targetTemp)));
        device.on = true;
      }
      if (typeof patch.mode === 'string' && ['cool', 'heat', 'dry', 'auto'].includes(patch.mode)) {
        device.mode = patch.mode;
        device.on = true;
      }
    }

    this.activeScene = null;
    this.lastSyncAt = Date.now();

    const eventPayload = {
      type: 'device:updated',
      spaceId,
      deviceId,
      device: structuredClone(device),
      source,
      timestamp: this.lastSyncAt,
    };

    this.emit('state:changed', eventPayload);
    return eventPayload;
  }

  /**
   * Belirli bir odadaki tüm cihazları tek seferde açar veya kapatır
   */
  toggleSpaceDevices(spaceId, on, source = 'client') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return null;

    const targetOn = Boolean(on);
    for (const device of space.devices) {
      device.on = targetOn;
      if (device.type === 'radar' && !targetOn) {
        device.motionDetected = false;
      } else if (device.type === 'fan') {
        if (!targetOn) {
          if (device.pwm > 0) device.lastPwm = device.pwm;
          device.speed = 0;
          device.pwm = 0;
        } else if (!device.pwm) {
          const restored = device.lastPwm || 50;
          device.pwm = restored;
          device.speed = restored <= 35 ? 1 : restored <= 70 ? 2 : 3;
        }
      } else if (device.type === 'dimmer' || device.type === 'slider') {
        if (!targetOn) {
          if (device.value > 0) device.lastValue = device.value;
          device.value = 0;
        } else if (!device.value) {
          device.value = device.lastValue || 80;
        }
      }
    }

    this.activeScene = null;
    this.lastSyncAt = Date.now();

    const payload = {
      type: 'space:toggled',
      spaceId,
      on: targetOn,
      devices: structuredClone(space.devices),
      source,
      timestamp: this.lastSyncAt,
    };

    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Bir odadaki cihaz kartlarının sıralamasını, boyutlarını (s/m/l) ve sağ kontrol stillerini günceller
   */
  saveSpaceLayout(spaceId, items, source = 'client') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !Array.isArray(items)) return null;

    this.applySpaceLayoutItems(space, items);
    this.saveLayoutToDisk();
    this.saveAdminConfigToDisk();
    this.lastSyncAt = Date.now();

    const payload = {
      type: 'space:layout',
      spaceId,
      devices: structuredClone(space.devices),
      source,
      timestamp: this.lastSyncAt,
    };

    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Geriye dönük uyumluluk: yalnızca ID dizisiyle sıralama
   */
  reorderDevices(spaceId, deviceIds, source = 'client') {
    return this.saveSpaceLayout(spaceId, deviceIds, source);
  }

  /**
   * Özel veya yerleşik hızlı senaryoyu tüm sistem cihazlarına uygular
   */
  applyScene(sceneId, source = 'client') {
    const scene = this.scenes.find((s) => s.id === sceneId);
    if (!scene) return null;

    const actionByPair = new Map();
    const actionByDevice = new Map();
    for (const act of scene.actions || []) {
      actionByPair.set(`${act.spaceId}::${act.deviceId}`, act);
      actionByDevice.set(act.deviceId, act);
    }

    const closeOthers = scene.scope === 'close-others';

    for (const space of this.spaces) {
      for (const device of space.devices) {
        const act = actionByPair.get(`${space.id}::${device.id}`) || actionByDevice.get(device.id);

        if (act) {
          if (device.type === 'radar') {
            if (act.sensorMode === 'auto') {
              device.sensorMode = 'auto';
              device.on = Boolean(device.motionDetected);
            } else {
              device.sensorMode = 'manual';
              device.on = Boolean(act.on);
            }
          } else if (device.type === 'dimmer' || device.type === 'slider') {
            const min = device.min ?? 0;
            const max = device.max ?? 100;
            if (act.on) {
              const targetVal =
                typeof act.value === 'number'
                  ? Math.max(min, Math.min(max, Math.round(act.value)))
                  : device.lastValue || 80;
              device.value = targetVal;
              device.on = targetVal > 0;
              if (targetVal > 0) device.lastValue = targetVal;
            } else {
              if (device.value > 0) device.lastValue = device.value;
              device.value = 0;
              device.on = false;
            }
          } else if (device.type === 'fan') {
            if (act.on) {
              const targetPwm =
                typeof act.pwm === 'number'
                  ? Math.max(0, Math.min(100, Math.round(act.pwm)))
                  : device.lastPwm || 55;
              device.pwm = targetPwm;
              device.on = targetPwm > 0;
              device.speed = targetPwm === 0 ? 0 : targetPwm <= 35 ? 1 : targetPwm <= 70 ? 2 : 3;
              if (targetPwm > 0) device.lastPwm = targetPwm;
            } else {
              if (device.pwm > 0) device.lastPwm = device.pwm;
              device.pwm = 0;
              device.speed = 0;
              device.autoMode = false;
              device.on = false;
            }
          } else if (device.type === 'climate') {
            if (act.on) {
              device.on = true;
              const min = device.min ?? 16;
              const max = device.max ?? 30;
              if (typeof act.targetTemp === 'number') {
                device.targetTemp = Math.max(min, Math.min(max, Math.round(act.targetTemp)));
              }
              if (typeof act.mode === 'string' && ALLOWED_CLIMATE_MODES.includes(act.mode)) {
                device.mode = act.mode;
              }
            } else {
              device.on = false;
            }
          } else {
            // switch / wol
            device.on = Boolean(act.on);
          }
          continue;
        }

        if (!closeOthers) continue;

        // 'Seçilmeyen diğer tüm cihazları kapat' koruması:
        // - WOL (Bilgisayar/Sunucu) yanlışlıkla kapanmaması için hariç tutulur
        // - Radar sensörlü lambalar Otomatik sensör bekleme modunda kalır
        if (device.type === 'wol') {
          continue;
        }
        if (device.type === 'radar') {
          device.sensorMode = 'auto';
          device.motionDetected = false;
          device.on = false;
          continue;
        }

        device.on = false;
        if (device.type === 'fan') {
          if (device.pwm > 0) device.lastPwm = device.pwm;
          device.speed = 0;
          device.pwm = 0;
          device.autoMode = false;
        } else if (device.type === 'dimmer' || device.type === 'slider') {
          if (device.value > 0) device.lastValue = device.value;
          device.value = 0;
        }
      }
    }

    this.activeScene = scene.id;
    this.lastSyncAt = Date.now();

    const payload = {
      type: 'state:snapshot',
      ...this.getSnapshot(),
      source,
    };

    this.emit('state:changed', payload);
    return payload;
  }

  /**
   * Admin: Yeni hızlı senaryo oluşturur
   */
  createScene(data, source = 'admin') {
    if (!data || typeof data !== 'object') return null;
    const id = `scene-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const scene = normalizeScene({ ...data, id });
    if (!scene) return null;

    this.scenes.push(scene);
    this.saveAdminConfigToDisk();
    return { scene: structuredClone(scene), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Mevcut hızlı senaryoyu günceller
   */
  updateScene(sceneId, patch, source = 'admin') {
    const idx = this.scenes.findIndex((s) => s.id === sceneId);
    if (idx === -1 || !patch || typeof patch !== 'object') return null;

    const current = this.scenes[idx];
    const merged = normalizeScene({
      ...current,
      ...patch,
      id: current.id,
      actions: patch.actions !== undefined ? patch.actions : current.actions,
    });
    if (!merged) return null;

    this.scenes[idx] = merged;
    this.saveAdminConfigToDisk();
    return { scene: structuredClone(merged), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Hızlı senaryoyu siler
   */
  deleteScene(sceneId, source = 'admin') {
    const idx = this.scenes.findIndex((s) => s.id === sceneId);
    if (idx === -1) return null;

    this.scenes.splice(idx, 1);
    if (this.activeScene === sceneId) {
      this.activeScene = null;
    }
    this.saveAdminConfigToDisk();
    return { deletedId: sceneId, snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Hızlı senaryoların sırasını günceller
   */
  reorderScenes(sceneIds, source = 'admin') {
    if (!Array.isArray(sceneIds)) return null;
    const map = new Map(this.scenes.map((s) => [s.id, s]));
    const next = [];
    for (const id of sceneIds) {
      if (typeof id === 'string' && map.has(id)) {
        next.push(map.get(id));
        map.delete(id);
      }
    }
    for (const leftover of map.values()) next.push(leftover);
    this.scenes = next;
    this.saveAdminConfigToDisk();
    return { scenes: structuredClone(this.scenes), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Yeni güvenlik kamerası ekler
   */
  createCamera(data, source = 'admin') {
    if (!data || typeof data !== 'object') return null;
    const id = `cam-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const camera = normalizeCamera({ ...data, id }, this.cameras.length);
    if (!camera) return null;

    this.cameras.push(camera);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      camera: serializeCameraForAdmin(camera),
      snapshot: this.getAdminSnapshot(),
    };
  }

  /**
   * Admin: Mevcut kamerayı günceller
   */
  updateCamera(cameraId, patch, source = 'admin') {
    const idx = this.cameras.findIndex((c) => c.id === cameraId);
    if (idx === -1 || !patch || typeof patch !== 'object') return null;

    const current = this.cameras[idx];
    const merged = normalizeCamera(
      {
        ...current,
        ...patch,
        id: current.id,
        capabilities:
          patch.capabilities !== undefined
            ? { ...current.capabilities, ...patch.capabilities }
            : current.capabilities,
        lenses: patch.lenses !== undefined ? patch.lenses : current.lenses,
      },
      idx,
      current
    );
    if (!merged) return null;

    this.cameras[idx] = merged;
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      camera: serializeCameraForAdmin(merged),
      snapshot: this.getAdminSnapshot(),
    };
  }

  /**
   * Admin: Kamerayı siler
   */
  deleteCamera(cameraId, source = 'admin') {
    const idx = this.cameras.findIndex((c) => c.id === cameraId);
    if (idx === -1) return null;

    this.cameras.splice(idx, 1);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      deletedId: cameraId,
      snapshot: this.getAdminSnapshot(),
    };
  }

  /**
   * Admin: Kamera sıralamasını günceller
   */
  reorderCameras(cameraIds, source = 'admin') {
    if (!Array.isArray(cameraIds)) return null;
    const map = new Map(this.cameras.map((c) => [c.id, c]));
    const next = [];
    for (const id of cameraIds) {
      if (typeof id === 'string' && map.has(id)) {
        next.push(map.get(id));
        map.delete(id);
      }
    }
    for (const leftover of map.values()) next.push(leftover);
    this.cameras = next;
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      cameras: this.cameras.map(serializeCameraForAdmin),
      snapshot: this.getAdminSnapshot(),
    };
  }

  // --- Admin: Stream Deck PC & Tuş Yönetimi ---
  createDeckPc(data, source = 'admin') {
    if (!data || typeof data !== 'object') return null;
    const id = `pc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const rawInitialKeys = Array.isArray(data.initialKeys) ? data.initialKeys.slice(0, 24) : [];
    const initialKeys = rawInitialKeys.map((item, idx) => ({
      ...item,
      id: `dk-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    }));
    const pc = normalizeDeckPc({ ...data, id, keys: initialKeys }, this.deckPcs.length);
    if (!pc) return null;

    this.deckPcs.push(pc);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      pc: serializeDeckPcForAdmin(pc, this.getDeckRuntimeInfo(pc.id)),
      snapshot: this.getAdminSnapshot(),
    };
  }

  updateDeckPc(pcId, patch, source = 'admin') {
    const idx = this.deckPcs.findIndex((p) => p.id === pcId);
    if (idx === -1 || !patch || typeof patch !== 'object') return null;

    const current = this.deckPcs[idx];
    const merged = normalizeDeckPc(
      {
        ...current,
        ...patch,
        id: current.id,
        agentToken: current.agentToken,
        keys: current.keys,
      },
      idx,
      current
    );
    if (!merged) return null;

    this.deckPcs[idx] = merged;
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      pc: serializeDeckPcForAdmin(merged, this.getDeckRuntimeInfo(merged.id)),
      snapshot: this.getAdminSnapshot(),
    };
  }

  deleteDeckPc(pcId, source = 'admin') {
    const idx = this.deckPcs.findIndex((p) => p.id === pcId);
    if (idx === -1) return null;

    this.deckPcs.splice(idx, 1);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      deletedId: pcId,
      snapshot: this.getAdminSnapshot(),
    };
  }

  regenerateDeckPcToken(pcId, source = 'admin') {
    const pc = this.deckPcs.find((p) => p.id === pcId);
    if (!pc) return null;

    pc.agentToken = generateAgentToken();
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      pc: serializeDeckPcForAdmin(pc, this.getDeckRuntimeInfo(pc.id)),
      snapshot: this.getAdminSnapshot(),
    };
  }

  findDeckKeyLocation(pc, keyId) {
    if (!pc || !Array.isArray(pc.keys) || typeof keyId !== 'string') return null;
    const rootIdx = pc.keys.findIndex((k) => k.id === keyId);
    if (rootIdx !== -1) {
      return { list: pc.keys, index: rootIdx, key: pc.keys[rootIdx], parentFolder: null };
    }
    for (const k of pc.keys) {
      if (k.actionType === 'folder' && Array.isArray(k.children)) {
        const childIdx = k.children.findIndex((c) => c.id === keyId);
        if (childIdx !== -1) {
          return { list: k.children, index: childIdx, key: k.children[childIdx], parentFolder: k };
        }
      }
    }
    return null;
  }

  createDeckKey(pcId, data, source = 'admin') {
    const pc = this.deckPcs.find((p) => p.id === pcId);
    if (!pc || !data || typeof data !== 'object') return null;

    const parentFolderId = typeof data.parentFolderId === 'string' ? data.parentFolderId.trim() : '';
    let targetList = pc.keys;
    let allowFolder = true;
    if (parentFolderId) {
      const folder = pc.keys.find((k) => k.id === parentFolderId && k.actionType === 'folder');
      if (!folder) return null;
      if (!Array.isArray(folder.children)) folder.children = [];
      targetList = folder.children;
      allowFolder = false;
    }

    const id = `dk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    const key = normalizeDeckKey({ ...data, id }, targetList.length, { allowFolder });
    if (!key) return null;

    targetList.push(key);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      key: { ...key },
      parentFolderId: parentFolderId || null,
      snapshot: this.getAdminSnapshot(),
    };
  }

  createDeckKeysBatch(pcId, items, source = 'admin', parentFolderId = '') {
    const pc = this.deckPcs.find((p) => p.id === pcId);
    if (!pc || !Array.isArray(items) || items.length === 0) return null;

    const folderId = typeof parentFolderId === 'string' ? parentFolderId.trim() : '';
    let targetList = pc.keys;
    let allowFolder = true;
    if (folderId) {
      const folder = pc.keys.find((k) => k.id === folderId && k.actionType === 'folder');
      if (!folder) return null;
      if (!Array.isArray(folder.children)) folder.children = [];
      targetList = folder.children;
      allowFolder = false;
    }

    const existingSigs = new Set(
      targetList.map((k) => `${k.actionType}::${String(k.target || '').trim().toLowerCase()}`)
    );
    const added = [];
    const baseTs = Date.now().toString(36);

    for (let i = 0; i < Math.min(items.length, 24); i++) {
      const raw = items[i];
      if (!raw || typeof raw !== 'object') continue;
      const id = `dk-${baseTs}-${i}-${Math.random().toString(36).slice(2, 5)}`;
      const normalized = normalizeDeckKey({ ...raw, id }, targetList.length + added.length, {
        allowFolder,
      });
      if (!normalized) continue;

      const sig = `${normalized.actionType}::${String(normalized.target || '').trim().toLowerCase()}`;
      if (existingSigs.has(sig)) continue;

      existingSigs.add(sig);
      targetList.push(normalized);
      added.push({ ...normalized });
    }

    if (added.length > 0) {
      this.saveAdminConfigToDisk();
      this.broadcastFullSnapshot(source);
    }

    return {
      added,
      addedCount: added.length,
      skippedCount: Math.max(0, Math.min(items.length, 24) - added.length),
      snapshot: this.getAdminSnapshot(),
    };
  }

  updateDeckKey(pcId, keyId, patch, source = 'admin') {
    const pc = this.deckPcs.find((p) => p.id === pcId);
    if (!pc || !patch || typeof patch !== 'object') return null;

    const loc = this.findDeckKeyLocation(pc, keyId);
    if (!loc) return null;

    const current = loc.key;
    const allowFolder = !loc.parentFolder;
    const merged = normalizeDeckKey(
      {
        ...current,
        ...patch,
        id: current.id,
        children:
          patch.children !== undefined ? patch.children : current.children,
      },
      loc.index,
      { allowFolder }
    );
    if (!merged) return null;

    loc.list[loc.index] = merged;
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      key: { ...merged },
      parentFolderId: loc.parentFolder?.id || null,
      snapshot: this.getAdminSnapshot(),
    };
  }

  deleteDeckKey(pcId, keyId, source = 'admin') {
    const pc = this.deckPcs.find((p) => p.id === pcId);
    if (!pc) return null;

    const loc = this.findDeckKeyLocation(pc, keyId);
    if (!loc) return null;

    loc.list.splice(loc.index, 1);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      deletedId: keyId,
      parentFolderId: loc.parentFolder?.id || null,
      snapshot: this.getAdminSnapshot(),
    };
  }

  reorderDeckKeys(pcId, keyIds, source = 'admin', parentFolderId = '') {
    const pc = this.deckPcs.find((p) => p.id === pcId);
    if (!pc || !Array.isArray(keyIds)) return null;

    const folderId = typeof parentFolderId === 'string' ? parentFolderId.trim() : '';
    let targetFolder = null;
    if (folderId) {
      targetFolder = pc.keys.find((k) => k.id === folderId && k.actionType === 'folder');
      if (!targetFolder) return null;
      if (!Array.isArray(targetFolder.children)) targetFolder.children = [];
    }

    const currentList = targetFolder ? targetFolder.children : pc.keys;
    const map = new Map(currentList.map((k) => [k.id, k]));
    const next = [];
    for (const id of keyIds) {
      if (typeof id === 'string' && map.has(id)) {
        next.push(map.get(id));
        map.delete(id);
      }
    }
    for (const leftover of map.values()) next.push(leftover);

    if (targetFolder) {
      targetFolder.children = next;
    } else {
      pc.keys = next;
    }
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      keys: next.map((k) => ({ ...k })),
      parentFolderId: targetFolder?.id || null,
      snapshot: this.getAdminSnapshot(),
    };
  }

  /**
   * Admin: Genel sistem güvenlik ve widget ayarlarını günceller
   */
  updateSettings(patch, source = 'admin') {
    if (!patch || typeof patch !== 'object') return null;
    if (patch.safetyDelaySec !== undefined) {
      this.settings.safetyDelaySec = sanitizeDelay(patch.safetyDelaySec, false);
    }
    if (patch.widgets && typeof patch.widgets === 'object') {
      this.settings.widgets = sanitizeWidgetSettings(patch.widgets, this.settings.widgets);
    }
    if (patch.deckGrid && typeof patch.deckGrid === 'object') {
      this.settings.deckGrid = sanitizeDeckGridSettings(patch.deckGrid, this.settings.deckGrid);
    }
    this.saveAdminConfigToDisk();
    return this.broadcastFullSnapshot(source);
  }

  updateDeckGridSettings(patch, source = 'admin') {
    if (!patch || typeof patch !== 'object') return null;
    this.settings.deckGrid = sanitizeDeckGridSettings(patch, this.settings.deckGrid);
    this.saveAdminConfigToDisk();
    this.broadcastFullSnapshot(source);
    return {
      deckGrid: { ...this.settings.deckGrid },
      snapshot: this.getAdminSnapshot(),
    };
  }

  /**
   * Admin: Widget ayarları (Hava Durumu, Saat, İklim Kadranı) + oda bazlı sensör kalibrasyonlarını topluca günceller
   */
  updateWidgetConfig(data, source = 'admin') {
    if (!data || typeof data !== 'object') return null;

    if (data.weather || data.clock || data.climate) {
      this.settings.widgets = sanitizeWidgetSettings(
        {
          weather: data.weather,
          clock: data.clock,
          climate: data.climate,
        },
        this.settings.widgets
      );
    }

    if (data.calibrations && typeof data.calibrations === 'object') {
      for (const space of this.spaces) {
        if (data.calibrations[space.id]) {
          space.sensorCalibration = sanitizeSensorCalibration(data.calibrations[space.id]);
        }
      }
    }

    this.saveAdminConfigToDisk();
    return this.broadcastFullSnapshot(source);
  }

  /**
   * Admin: Yeni oda oluşturur
   */
  createSpace(data, source = 'admin') {
    if (!data || typeof data !== 'object') return null;
    const name = sanitizeText(data.name, 40);
    if (!name) return null;

    const id = `space-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const accent = /^#[0-9a-f]{6}$/i.test(String(data.accent || '').trim())
      ? String(data.accent).trim()
      : '#38bdf8';
    const nextIdx = this.spaces.length;

    const newSpace = {
      id,
      name,
      subtitle: sanitizeText(data.subtitle, 80, `Mini Merkez #${nextIdx}`),
      icon: sanitizeIcon(data.icon, 'home'),
      theme: {
        accent,
        glow: hexToGlow(accent),
      },
      node: normalizeNode(
        {
          nodeId: `ESP32-MINI-${String(nextIdx).padStart(2, '0')}`,
          role: 'mini',
          model: 'ESP32 C3 MINI',
          protocol: 'ESP-NOW Peer',
          macAddress: `AA:BB:CC:00:${String(nextIdx).padStart(2, '0')}:01`,
          online: true,
          rssi: -58,
          firmware: 'v0.1-design',
        },
        nextIdx
      ),
      sensors: {
        temperature: 22.0,
        humidity: 45,
        airQuality: 'İyi',
      },
      widgets: sanitizeWidgets(data.widgets, []),
      devices: [],
    };

    this.spaces.push(newSpace);
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { space: structuredClone(newSpace), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Mevcut oda bilgilerini günceller
   */
  updateSpace(spaceId, patch, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !patch || typeof patch !== 'object') return null;

    if (patch.name !== undefined) {
      const cleanName = sanitizeText(patch.name, 40);
      if (cleanName) space.name = cleanName;
    }
    if (patch.subtitle !== undefined) {
      space.subtitle = sanitizeText(patch.subtitle, 80, space.subtitle || '');
    }
    if (patch.icon !== undefined) {
      space.icon = sanitizeIcon(patch.icon, space.icon || 'home');
    }
    if (patch.accent !== undefined) {
      const hex = String(patch.accent).trim();
      if (/^#[0-9a-f]{6}$/i.test(hex)) {
        space.theme = { accent: hex, glow: hexToGlow(hex) };
      }
    }
    if (patch.widgets !== undefined) {
      space.widgets = sanitizeWidgets(patch.widgets, []);
    }

    this.saveAdminConfigToDisk();
    return { space: structuredClone(space), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Odayı siler (sistemde en az 1 oda kalması zorunludur)
   */
  deleteSpace(spaceId, source = 'admin') {
    if (this.spaces.length <= 1) return { error: 'Sistemde en az bir oda bulunmalıdır.' };
    const idx = this.spaces.findIndex((s) => s.id === spaceId);
    if (idx === -1) return null;

    this.spaces.splice(idx, 1);
    for (const scene of this.scenes) {
      if (Array.isArray(scene.actions)) {
        scene.actions = scene.actions.filter((a) => a.spaceId !== spaceId);
      }
    }
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { deletedId: spaceId, snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Bir odadaki ESP32'de kullanılan tüm GPIO / I2C pin/kanallarını döner (çakışma önleme)
   */
  getSpacePinUsage(spaceId, excludeDeviceId = null) {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return {};
    const usage = {};

    for (const dev of space.devices) {
      if (excludeDeviceId && dev.id === excludeDeviceId) continue;
      const hw = dev.hardware;
      if (!hw) continue;

      const outKey = makePinKey(hw.driver, hw.gpio, hw.busAddress, hw.channel);
      usage[outKey] = {
        key: outKey,
        pinLabel: formatPinLabel(hw.driver, hw.gpio, hw.busAddress, hw.channel),
        ownerId: dev.id,
        ownerName: dev.name,
        kind: 'output',
      };

      if (hw.wallSwitch?.enabled) {
        const ws = hw.wallSwitch;
        const wsKey = makePinKey(ws.driver, ws.gpio, ws.busAddress, ws.channel);
        usage[wsKey] = {
          key: wsKey,
          pinLabel: formatPinLabel(ws.driver, ws.gpio, ws.busAddress, ws.channel),
          ownerId: dev.id,
          ownerName: `${dev.name} (Duvar Anahtarı)`,
          kind: 'wallSwitch',
        };
      }
    }

    for (const sens of space.node?.sensorsConfig || []) {
      if (sens.driver === 'gpio') {
        const sKey = makePinKey('gpio', sens.gpio);
        usage[sKey] = {
          key: sKey,
          pinLabel: `GPIO ${sens.gpio}`,
          ownerId: sens.id,
          ownerName: `${sens.name} (Sensör)`,
          kind: 'sensor',
        };
      } else if (sens.driver === 'ads1115') {
        const sKey = makePinKey('ads1115', null, sens.busAddress, sens.channel);
        usage[sKey] = {
          key: sKey,
          pinLabel: `ADS1115 ${sens.busAddress} • A${sens.channel}`,
          ownerId: sens.id,
          ownerName: `${sens.name} (Sensör)`,
          kind: 'sensor',
        };
      }
    }

    return usage;
  }

  validateDeviceHardware(space, hw, excludeDeviceId = null) {
    if (!hw) return null;
    const usage = this.getSpacePinUsage(space.id, excludeDeviceId);
    const outKey = makePinKey(hw.driver, hw.gpio, hw.busAddress, hw.channel);
    if (usage[outKey]) {
      return `Pin çakışması: ${usage[outKey].pinLabel} zaten "${usage[outKey].ownerName}" tarafından kullanılıyor.`;
    }
    if (hw.wallSwitch?.enabled) {
      const ws = hw.wallSwitch;
      const wsKey = makePinKey(ws.driver, ws.gpio, ws.busAddress, ws.channel);
      if (wsKey === outKey) {
        return `Pin çakışması: Duvar anahtarı girişi cihaz çıkışıyla aynı pin (${formatPinLabel(ws.driver, ws.gpio, ws.busAddress, ws.channel)}) olamaz.`;
      }
      if (usage[wsKey]) {
        return `Pin çakışması: ${usage[wsKey].pinLabel} zaten "${usage[wsKey].ownerName}" tarafından kullanılıyor.`;
      }
    }
    return null;
  }

  markSpaceConfigDirty(space) {
    if (!space?.node) return;
    space.node.configVersion = (space.node.configVersion || 1) + 1;
    space.node.syncStatus = 'pending';
  }

  /**
   * Admin: Keşfedilen veya mevcut bir ESP32 kartını odaya bağlar / değiştirir (mevcut pin haritasını korur)
   */
  assignNodeToSpace(spaceId, nodeInfo, source = 'admin:esp32') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !nodeInfo || typeof nodeInfo !== 'object') return null;

    const cleanMac = sanitizeMac(nodeInfo.macAddress);
    if (!cleanMac) return { error: 'Geçerli bir MAC adresi gereklidir.' };

    // Aynı MAC başka bir odada takılıysa uyar (çift atama engeli)
    const otherSpace = this.spaces.find(
      (s) => s.id !== spaceId && sanitizeMac(s.node?.macAddress) === cleanMac
    );
    if (otherSpace) {
      return { error: `Bu ESP32 (${cleanMac}) zaten "${otherSpace.name}" odasına bağlı.` };
    }

    space.node = normalizeNode(
      {
        ...space.node,
        macAddress: cleanMac,
        model: nodeInfo.model || space.node?.model || 'ESP32 C3 MINI',
        firmware: nodeInfo.firmware || space.node?.firmware || 'v1.0.0',
        rssi: nodeInfo.rssi ?? space.node?.rssi ?? -52,
        ip: nodeInfo.ip ?? null,
        transport: nodeInfo.transport || 'simulation',
        isRealHardware: Boolean(nodeInfo.isRealHardware),
        online: nodeInfo.online !== undefined ? Boolean(nodeInfo.online) : true,
        lastSeenAt: nodeInfo.lastSeenAt || Date.now(),
        configVersion: (space.node?.configVersion || 1) + 1,
        syncedVersion: space.node?.syncedVersion || 0,
      },
      this.spaces.indexOf(space)
    );
    space.node.syncStatus = 'pending';

    this.saveAdminConfigToDisk();
    return { space: structuredClone(space), snapshot: this.broadcastFullSnapshot(source) };
  }

  markSpaceNodeSynced(spaceId, source = 'admin:esp32') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space?.node) return null;
    space.node.syncedVersion = space.node.configVersion || 1;
    space.node.syncStatus = 'synced';
    space.node.lastSeenAt = Date.now();
    this.saveAdminConfigToDisk();
    return { space: structuredClone(space), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Oda bazlı donanım sensörlerini (SHT31, DHT22, MQ-2, ACS712, Radar) günceller
   */
  updateSpaceSensors(spaceId, sensorsList, source = 'admin:esp32') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !Array.isArray(sensorsList)) return null;

    const cleanSensors = sanitizeSensorsConfig(sensorsList, space.node?.model);

    // Mevcut cihaz pinleriyle ve sensörlerin kendi aralarındaki çakışmayı kontrol et
    const deviceOnlyUsage = {};
    for (const dev of space.devices) {
      if (!dev.hardware) continue;
      const outKey = makePinKey(dev.hardware.driver, dev.hardware.gpio, dev.hardware.busAddress, dev.hardware.channel);
      deviceOnlyUsage[outKey] = dev.name;
      if (dev.hardware.wallSwitch?.enabled) {
        const ws = dev.hardware.wallSwitch;
        const wsKey = makePinKey(ws.driver, ws.gpio, ws.busAddress, ws.channel);
        deviceOnlyUsage[wsKey] = `${dev.name} (Duvar Anahtarı)`;
      }
    }

    const seenSensorPins = new Map();
    for (const sens of cleanSensors) {
      if (sens.driver === 'gpio') {
        const key = makePinKey('gpio', sens.gpio);
        if (deviceOnlyUsage[key]) {
          return { error: `Pin çakışması: GPIO ${sens.gpio} zaten "${deviceOnlyUsage[key]}" tarafından kullanılıyor.` };
        }
        if (seenSensorPins.has(key)) {
          return { error: `Pin çakışması: GPIO ${sens.gpio} birden fazla sensöre atanamaz.` };
        }
        seenSensorPins.set(key, sens.name);
      } else if (sens.driver === 'ads1115') {
        const key = makePinKey('ads1115', null, sens.busAddress, sens.channel);
        if (seenSensorPins.has(key)) {
          return { error: `Kanal çakışması: ADS1115 ${sens.busAddress} A${sens.channel} birden fazla sensöre atanamaz.` };
        }
        seenSensorPins.set(key, sens.name);
      }
    }

    space.node.sensorsConfig = cleanSensors;
    this.markSpaceConfigDirty(space);
    this.saveAdminConfigToDisk();
    return { space: structuredClone(space), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Belirli bir odaya yeni cihaz ekler
   */
  createDevice(spaceId, data, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !data || typeof data !== 'object') return null;

    const name = sanitizeText(data.name, 40);
    if (!name) return null;

    const type = ALLOWED_DEVICE_TYPES.includes(data.type) ? data.type : 'switch';
    const id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    let cleanHardware = null;
    if (type !== 'wol' && data.hardware) {
      cleanHardware = sanitizeHardwareConfig(data.hardware, space.node?.model);
      if (cleanHardware) {
        const conflictErr = this.validateDeviceHardware(space, cleanHardware, null);
        if (conflictErr) return { error: conflictErr };
      }
    }

    const device = normalizeDeviceForType(
      {
        id,
        name,
        type,
        icon: sanitizeIcon(
          data.icon,
          type === 'fan'
            ? 'fan'
            : type === 'climate'
              ? 'acUnit'
              : type === 'wol'
                ? 'wol'
                : type === 'radar'
                  ? 'radar'
                  : 'bulb'
        ),
        size: ALLOWED_SIZES.includes(data.size) ? data.size : 'm',
        rightControl: ALLOWED_RIGHT_CONTROLS.includes(data.rightControl)
          ? data.rightControl
          : type === 'switch' || type === 'wol' || type === 'radar'
            ? 'power'
            : 'metric',
        macAddress: type === 'wol' ? sanitizeMac(data.macAddress) : undefined,
        sensorMode:
          type === 'radar' && ALLOWED_SENSOR_MODES.includes(data.sensorMode)
            ? data.sensorMode
            : type === 'radar'
              ? 'auto'
              : undefined,
        holdTimeSec: type === 'radar' ? sanitizeHoldTime(data.holdTimeSec) : undefined,
        motionDetected: type === 'radar' ? false : undefined,
        safetyDelaySec: sanitizeDelay(data.safetyDelaySec, true),
        hardware: cleanHardware || undefined,
        on: false,
      },
      type
    );

    space.devices.push(device);
    if (cleanHardware) {
      this.markSpaceConfigDirty(space);
    }
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { device: structuredClone(device), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Cihaz adı, türü, ikonu, boyutu, sağ kontrol stili, donanım pini ve güvenlik süresini günceller
   */
  updateDeviceConfig(spaceId, deviceId, patch, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space || !patch || typeof patch !== 'object') return null;

    const device = space.devices.find((d) => d.id === deviceId);
    if (!device) return null;

    const nextType = patch.type !== undefined ? patch.type : device.type;

    let hardwareChanged = false;
    if (patch.hardware !== undefined) {
      if (nextType === 'wol' || patch.hardware === null || patch.hardware?.enabled === false) {
        if (device.hardware) hardwareChanged = true;
        delete device.hardware;
      } else {
        const cleanHw = sanitizeHardwareConfig(patch.hardware, space.node?.model);
        if (cleanHw) {
          const conflictErr = this.validateDeviceHardware(space, cleanHw, device.id);
          if (conflictErr) return { error: conflictErr };
          if (JSON.stringify(device.hardware || null) !== JSON.stringify(cleanHw)) {
            hardwareChanged = true;
          }
          device.hardware = cleanHw;
        } else {
          if (device.hardware) hardwareChanged = true;
          delete device.hardware;
        }
      }
    }

    if (patch.name !== undefined) {
      const cleanName = sanitizeText(patch.name, 40);
      if (cleanName) device.name = cleanName;
    }
    if (patch.icon !== undefined) {
      device.icon = sanitizeIcon(patch.icon, device.icon || 'bulb');
    }
    if (patch.size !== undefined && ALLOWED_SIZES.includes(patch.size)) {
      device.size = patch.size;
    }
    if (patch.rightControl !== undefined && ALLOWED_RIGHT_CONTROLS.includes(patch.rightControl)) {
      device.rightControl = patch.rightControl;
    }
    if (patch.safetyDelaySec !== undefined) {
      device.safetyDelaySec = sanitizeDelay(patch.safetyDelaySec, true);
    }
    if (patch.macAddress !== undefined) {
      device.macAddress = sanitizeMac(patch.macAddress);
    }
    if (patch.sensorMode !== undefined && ALLOWED_SENSOR_MODES.includes(patch.sensorMode)) {
      device.sensorMode = patch.sensorMode;
    }
    if (patch.holdTimeSec !== undefined) {
      device.holdTimeSec = sanitizeHoldTime(patch.holdTimeSec);
    }

    normalizeDeviceForType(device, nextType);
    if (hardwareChanged) {
      this.markSpaceConfigDirty(space);
    }

    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { device: structuredClone(device), snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Admin: Odadan bir cihazı siler
   */
  deleteDevice(spaceId, deviceId, source = 'admin') {
    const space = this.spaces.find((s) => s.id === spaceId);
    if (!space) return null;
    const idx = space.devices.findIndex((d) => d.id === deviceId);
    if (idx === -1) return null;

    space.devices.splice(idx, 1);
    for (const scene of this.scenes) {
      if (Array.isArray(scene.actions)) {
        scene.actions = scene.actions.filter(
          (a) => !(a.spaceId === spaceId && a.deviceId === deviceId)
        );
      }
    }
    this.saveAdminConfigToDisk();
    this.saveLayoutToDisk();
    return { deletedId: deviceId, snapshot: this.broadcastFullSnapshot(source) };
  }

  /**
   * Gelecekteki ESP32 Ana Merkez telemetri & tam senkronizasyon kancası
   */
  setHubConnected(connected) {
    this.hubConnected = connected;
    this.lastSyncAt = Date.now();
    this.emit('state:changed', {
      type: 'hub:status',
      hubConnected: this.hubConnected,
      lastSyncAt: this.lastSyncAt,
    });
  }
}

export const stateManager = new StateManager();
